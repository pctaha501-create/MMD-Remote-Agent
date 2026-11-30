//go:build windows

package main

import (
    "bufio"
    "crypto/ed25519"
    "crypto/rand"
    "encoding/base64"
    "os/user"
    "runtime"
    "bytes"
    "context"
    "encoding/json"
    "errors"
    "fmt"
    "io"
    "net/http"
    "os"
    "os/exec"
    "os/signal"
    "path/filepath"
    "strings"
    "syscall"
    "time"
)

const gateway = "https://ssh.the-end.shop"
type job struct { ID string; Command string }
type pollResponse struct { Job *job; State string }
type agent struct { token string; client *http.Client }

func newAgent(token string) *agent {
    return &agent{token: token, client: &http.Client{Timeout: 35*time.Second, Transport: &http.Transport{
        Proxy: http.ProxyFromEnvironment, MaxIdleConns: 2, IdleConnTimeout: 20*time.Second, TLSHandshakeTimeout: 10*time.Second,
    }}}
}
func tokenPath() (string, error) {
    dir, err := os.UserConfigDir()
    if err != nil { return "", err }
    return filepath.Join(dir, "MMD-Remote-Agent", "device.dat"), nil
}
func loadSavedToken() string {
    path, err := tokenPath(); if err != nil { return "" }
    encrypted, err := os.ReadFile(path); if err != nil { return "" }
    plain, err := unprotect(encrypted); if err != nil { return "" }
    return strings.TrimSpace(string(plain))
}
func saveToken(token string) error {
    path, err := tokenPath(); if err != nil { return err }
    encrypted, err := protect([]byte(token)); if err != nil { return err }
    if err := os.MkdirAll(filepath.Dir(path), 0700); err != nil { return err }
    return os.WriteFile(path, encrypted, 0600)
}
func clearSavedToken() {
    path, err := tokenPath(); if err == nil { _ = os.Remove(path) }
}
func keyPath() (string, error) {
    dir, err := os.UserConfigDir()
    if err != nil { return "", err }
    return filepath.Join(dir, "MMD-Remote-Agent", "device.key"), nil
}
func loadSeed() []byte {
    path, err := keyPath(); if err != nil { return nil }
    encrypted, err := os.ReadFile(path); if err != nil { return nil }
    seed, err := unprotect(encrypted)
    if err != nil || len(seed) != ed25519.SeedSize {
        backup := path + ".corrupt." + time.Now().Format("20060102-150405")
        _ = os.Rename(path, backup)
        return nil
    }
    return seed
}
func saveSeed(seed []byte) error {
    if len(seed) != ed25519.SeedSize { return errors.New("invalid Ed25519 seed length") }
    path, err := keyPath(); if err != nil { return err }
    encrypted, err := protect(seed); if err != nil { return err }
    if err := os.MkdirAll(filepath.Dir(path), 0700); err != nil { return err }
    return os.WriteFile(path, encrypted, 0600)
}
func (a *agent) requestPublic(ctx context.Context, path string, body any, out any, authToken string) error {
    raw, err := json.Marshal(body); if err != nil { return err }
    req, err := http.NewRequestWithContext(ctx, http.MethodPost, gateway+path, bytes.NewReader(raw))
    if err != nil { return err }
    req.Header.Set("Accept", "application/json")
    req.Header.Set("Content-Type", "application/json")
    if authToken != "" { req.Header.Set("Authorization", "Bearer "+authToken) }
    resp, err := a.client.Do(req); if err != nil { return err }
    defer resp.Body.Close()
    if resp.StatusCode < 200 || resp.StatusCode >= 300 {
        data, _ := io.ReadAll(io.LimitReader(resp.Body, 2048))
        return fmt.Errorf("enrollment request failed (HTTP %d): %s", resp.StatusCode, strings.TrimSpace(string(data)))
    }
    if out != nil { return json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(out) }
    return nil
}
func collectIdentity() map[string]any {
    hostname, _ := os.Hostname()
    current, _ := user.Current()
    whoami, _ := exec.Command("whoami").Output()
    version, _ := exec.Command("cmd.exe", "/c", "ver").Output()
    username := ""
    if current != nil { username = current.Username }
    return map[string]any{
        "os": "windows", "name": hostname, "hostname": hostname,
        "platform": "windows", "release": runtime.GOOS, "arch": runtime.GOARCH,
        "user": username, "whoami": strings.TrimSpace(string(whoami)),
        "windows_version": strings.TrimSpace(string(version)), "agent": "MMD Remote Agent",
    }
}
func (a *agent) enrollDevice(existingToken string) (string, error) {
    seed := loadSeed()
    if len(seed) != ed25519.SeedSize {
        seed = make([]byte, ed25519.SeedSize)
        if _, err := rand.Read(seed); err != nil { return "", err }
        if err := saveSeed(seed); err != nil { return "", err }
    }
    privateKey := ed25519.NewKeyFromSeed(seed)
    publicKey := privateKey.Public().(ed25519.PublicKey)
    ctx := context.Background()
    start := struct {
        EnrollmentID string `json:"enrollment_id"`
        Challenge string `json:"challenge"`
        AlreadyApproved bool `json:"already_approved"`
    }{}
    payload := map[string]any{"public_key": base64.RawURLEncoding.EncodeToString(publicKey), "identity": collectIdentity()}
    if err := a.requestPublic(ctx, "/agent/enroll/start", payload, &start, existingToken); err != nil { return "", err }
    if start.EnrollmentID == "" { return "", errors.New("gateway did not return an enrollment ID") }
    if start.Challenge != "" {
        message := []byte("mmd-enroll|" + start.EnrollmentID + "|" + start.Challenge)
        proof := ed25519.Sign(privateKey, message)
        ack := map[string]any{}
        if err := a.requestPublic(ctx, "/agent/enroll/complete", map[string]string{
            "enrollment_id": start.EnrollmentID,
            "signature": base64.RawURLEncoding.EncodeToString(proof),
        }, &ack, ""); err != nil { return "", err }
    }
    fmt.Println("Device identity created. Waiting for owner approval; no commands can run yet.")
    deadline := time.Now().Add(15*time.Minute)
    for time.Now().Before(deadline) {
        status := struct {
            Status string `json:"status"`
            Challenge string `json:"challenge"`
        }{}
        if err := a.requestPublic(ctx, "/agent/enroll/status", map[string]string{"enrollment_id": start.EnrollmentID}, &status, ""); err != nil {
            if strings.Contains(err.Error(), "HTTP 410") { return "", errors.New("device enrollment expired; restart the agent") }
            return "", err
        }
        if status.Status == "rejected" { return "", errors.New("the owner rejected this device") }
        if status.Status == "approved" && status.Challenge != "" {
            message := []byte("mmd-claim|" + start.EnrollmentID + "|" + status.Challenge)
            proof := ed25519.Sign(privateKey, message)
            result := struct {
                DeviceID string `json:"device_id"`
                DeviceToken string `json:"device_token"`
            }{}
            err := a.requestPublic(ctx, "/agent/enroll/claim", map[string]string{
                "enrollment_id": start.EnrollmentID,
                "signature": base64.RawURLEncoding.EncodeToString(proof),
            }, &result, "")
            if err == nil && result.DeviceToken != "" {
                fmt.Println("Device approved and securely enrolled. Device ID:", result.DeviceID)
                return result.DeviceToken, nil
            }
            if err != nil && (strings.Contains(err.Error(), "HTTP 401") || strings.Contains(err.Error(), "HTTP 410")) {
                time.Sleep(2*time.Second)
                continue
            }
            if err != nil { return "", err }
        }
        time.Sleep(2*time.Second)
    }
    return "", errors.New("owner approval timed out after 15 minutes")
}
func (a *agent) request(ctx context.Context, path string, body any, out any) error {
    var rd io.Reader
    if body != nil {
        b, err := json.Marshal(body); if err != nil { return err }
        rd = bytes.NewReader(b)
    }
    req, err := http.NewRequestWithContext(ctx, http.MethodPost, gateway+path, rd)
    if err != nil { return err }
    req.Header.Set("Authorization", "Bearer "+a.token)
    req.Header.Set("Accept", "application/json")
    if body != nil { req.Header.Set("Content-Type", "application/json") }
    resp, err := a.client.Do(req); if err != nil { return err }
    defer resp.Body.Close()
    if resp.StatusCode < 200 || resp.StatusCode >= 300 {
        data, _ := io.ReadAll(io.LimitReader(resp.Body, 2048))
        return fmt.Errorf("gateway returned HTTP %d: %s", resp.StatusCode, strings.TrimSpace(string(data)))
    }
    if out != nil { return json.NewDecoder(io.LimitReader(resp.Body, 1<<20)).Decode(out) }
    _, err = io.Copy(io.Discard, resp.Body)
    return err
}
func (a *agent) runCommand(command string) (string, int) {
    ctx, cancel := context.WithTimeout(context.Background(), 30*time.Minute); defer cancel()
    cmd := exec.CommandContext(ctx, "powershell.exe", "-NoLogo", "-NoProfile", "-NonInteractive", "-Command", command)
    var out bytes.Buffer
    cmd.Stdout, cmd.Stderr = &out, &out
    err := cmd.Run()
    if ctx.Err() != nil { return out.String()+"\nCommand timed out or was cancelled.", 124 }
    if err == nil { return out.String(), 0 }
    var exitErr *exec.ExitError
    if errors.As(err, &exitErr) { return out.String(), exitErr.ExitCode() }
    return out.String()+"\n"+err.Error(), 1
}
func confirm(j job) bool {
    fmt.Println("\n============================================================")
    fmt.Println("NEW COMMAND — LOCAL APPROVAL REQUIRED")
    fmt.Println("Job:", j.ID)
    fmt.Println("------------------------------------------------------------")
    fmt.Println(j.Command)
    fmt.Println("------------------------------------------------------------")
    fmt.Print("Type YES to execute this command; anything else rejects it: ")
    line, _ := bufio.NewReader(os.Stdin).ReadString('\n')
    return strings.EqualFold(strings.TrimSpace(line), "YES")
}
func main() {
    fmt.Println("============================================================")
    fmt.Println("                 MMD REMOTE AGENT")
    fmt.Println("============================================================")
    if !isAdmin() {
        fmt.Fprintln(os.Stderr, "ERROR: Run this application as Administrator.")
        os.Exit(1)
    }
    fmt.Println("Administrator: OK")
    token := loadSavedToken()
    a := newAgent(token)
    seed := loadSeed()
    if token == "" || len(seed) != ed25519.SeedSize {
        if token != "" { fmt.Println("Legacy device detected; upgrading its identity in place.") }
        var err error
        token, err = a.enrollDevice(token)
        if err != nil { fmt.Fprintln(os.Stderr, "ERROR:", err); os.Exit(2) }
        if err := saveToken(token); err != nil {
            fmt.Fprintln(os.Stderr, "WARNING: Could not securely save the device token:", err)
        }
        a.token = token
    } else { fmt.Println("Saved secure connection found.") }
    ctx, stop := signal.NotifyContext(context.Background(), os.Interrupt, syscall.SIGTERM)
    defer stop()
    fmt.Println("Gateway:", gateway)
    fmt.Println("Waiting for MCP commands... (Ctrl+C to exit)")
    backoff := 2*time.Second
    for {
        if ctx.Err() != nil { fmt.Println("\nDisconnected."); return }
        var p pollResponse
        err := a.request(ctx, "/agent/poll", nil, &p)
        if err != nil {
            if strings.Contains(err.Error(), "HTTP 401") {
                fmt.Println("The saved connection is no longer valid.")
                clearSavedToken()
                newToken, pairErr := a.enrollDevice("")
                if pairErr != nil { fmt.Fprintln(os.Stderr, "ERROR:", pairErr); return }
                a.token = newToken
                if saveErr := saveToken(newToken); saveErr != nil {
                    fmt.Fprintln(os.Stderr, "WARNING: Could not securely save the device token:", saveErr)
                }
                backoff = 2*time.Second
                continue
            }
            fmt.Fprintf(os.Stderr, "Connection error: %v | retry in %s\n", err, backoff)
            select { case <-ctx.Done(): return; case <-time.After(backoff): }
            if backoff < 30*time.Second { backoff *= 2; if backoff > 30*time.Second { backoff = 30*time.Second } }
            continue
        }
        backoff = 2*time.Second
        if p.Job == nil {
            select { case <-ctx.Done(): return; case <-time.After(2*time.Second): }
            continue
        }
        var output string
        var exitCode int
        if confirm(*p.Job) {
            fmt.Println("Executing...")
            output, exitCode = a.runCommand(p.Job.Command)
        } else { output, exitCode = "Execution rejected locally by the user.", 125 }
        payload := map[string]any{"id":p.Job.ID, "output":output, "exit_code":exitCode}
        sent := false
        for attempt := 1; attempt <= 5; attempt++ {
            err = a.request(ctx, "/agent/result", payload, nil)
            if err == nil { sent = true; break }
            fmt.Fprintf(os.Stderr, "Result upload attempt %d failed: %v\n", attempt, err)
            select { case <-ctx.Done(): return; case <-time.After(time.Duration(attempt)*2*time.Second): }
        }
        if sent { fmt.Printf("Result sent. Job=%s ExitCode=%d\n", p.Job.ID, exitCode) } else {
            fmt.Fprintln(os.Stderr, "CRITICAL: result could not be uploaded; keep this window open and check gateway connectivity.")
        }
    }
}
