#!/usr/bin/env python3
"""MMD Remote Agent for Linux (Ubuntu/Kali); standard library only."""
from __future__ import annotations
import argparse
import json
import os
import secrets
import subprocess
import sys
import time
import textwrap
import termios
import tty
import urllib.error
import urllib.request
from pathlib import Path
from device_enrollment import enroll_device

GATEWAY = "https://ssh.the-end.shop"
POLL_SECONDS = 2
MAX_COMMAND_SECONDS = 1800
MAX_OUTPUT_CHARS = 30000
CONFIG_DIR = Path.home() / ".config" / "mmd-remote-agent"
TOKEN_FILE = CONFIG_DIR / "token"
KEY_FILE = CONFIG_DIR / "device.key"
TRANSIENT_HTTP = {408, 425, 429, 500, 502, 503, 504, 520, 521, 522, 523, 524, 525, 526, 527, 530}
PERMANENT_RESULT_HTTP = {400, 401, 403, 404, 409, 410, 422}

COLOR_ENABLED = True
COLORS = {"cyan":"\033[96m","blue":"\033[94m","green":"\033[92m","yellow":"\033[93m","red":"\033[91m","white":"\033[97m","muted":"\033[90m","bold":"\033[1m","reset":"\033[0m"}

def paint(value, tone="white", bold=False):
    if not COLOR_ENABLED or not sys.stdout.isatty(): return str(value)
    return COLORS.get(tone, COLORS["white"]) + (COLORS["bold"] if bold else "") + str(value) + COLORS["reset"]

def panel(title, lines, tone="cyan", width=72):
    inner=width-4
    print(paint("  ╭"+"─"*(width-2)+"╮",tone))
    print(paint("  │ "+title[:inner].ljust(inner)+" │",tone,True))
    print(paint("  ├"+"─"*(width-2)+"┤",tone))
    for line in lines:
        for chunk in textwrap.wrap(str(line),width=inner) or [""]:
            print("  │ "+chunk.ljust(inner)+" │")
    print(paint("  ╰"+"─"*(width-2)+"╯",tone))

def banner():
    print()
    panel("MMD  /  REMOTE AGENT",["SECURE MCP GATEWAY  ·  LINUX COMMAND BRIDGE",GATEWAY,"Commands require approval unless a limited auto-approval quota is explicitly enabled."],"cyan")
    print()

def http_json(path: str, payload=None, token=None, timeout=25):
    data = None if payload is None else json.dumps(payload).encode("utf-8")
    headers = {"Accept": "application/json"}
    if data is not None:
        headers["Content-Type"] = "application/json"
    if token:
        headers["Authorization"] = "Bearer " + token
    request = urllib.request.Request(GATEWAY + path, data=data, headers=headers, method="POST")
    backoff, attempt = 2, 0
    while True:
        attempt += 1
        try:
            with urllib.request.urlopen(request, timeout=timeout) as response:
                raw = response.read(1024 * 1024)
                return response.status, json.loads(raw.decode("utf-8")) if raw else {}
        except urllib.error.HTTPError as exc:
            raw = exc.read(4096).decode("utf-8", "replace")
            if exc.code in TRANSIENT_HTTP:
                detail = None
                try:
                    detail = json.loads(raw)
                except Exception:
                    detail = {"error": raw or str(exc)}
                print(paint(f"\n  ! {path} returned HTTP {exc.code}: {detail}; retrying attempt {attempt} in {backoff}s...", "yellow"), flush=True)
                time.sleep(backoff)
                backoff = min(backoff * 2, 30)
                continue
            try:
                detail = json.loads(raw)
            except Exception:
                detail = {"error": raw or str(exc)}
            return exc.code, detail
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError, json.JSONDecodeError) as exc:
            print(paint(f"\n  ! {path} connection/response error: {exc}; retrying attempt {attempt} in {backoff}s...", "yellow"), flush=True)
            time.sleep(backoff)
            backoff = min(backoff * 2, 30)

def save_token(token: str):
    CONFIG_DIR.mkdir(mode=0o700, parents=True, exist_ok=True)
    os.chmod(CONFIG_DIR, 0o700)
    fd = os.open(TOKEN_FILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "w", encoding="utf-8") as stream:
        stream.write(token)
    os.chmod(TOKEN_FILE, 0o600)

def load_token():
    try:
        return TOKEN_FILE.read_text(encoding="utf-8").strip() or None
    except FileNotFoundError:
        return None

def load_device_seed():
    try:
        seed = KEY_FILE.read_bytes()
        return seed if len(seed) == 32 else None
    except FileNotFoundError:
        return None

def save_device_seed(seed: bytes):
    CONFIG_DIR.mkdir(mode=0o700, parents=True, exist_ok=True)
    os.chmod(CONFIG_DIR, 0o700)
    fd = os.open(KEY_FILE, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    with os.fdopen(fd, "wb") as stream:
        stream.write(seed)
    os.chmod(KEY_FILE, 0o600)

def pair(previous_token=None):
    token = enroll_device(http_json, load_device_seed, save_device_seed, "linux", previous_token)
    save_token(token)
    return token

def resolve_approval(job, token, decision):
    status, data = http_json("/agent/approval", {"id": job["id"], "decision": decision}, token)
    if status != 200:
        raise RuntimeError(f"Approval update failed: HTTP {status} {data}")
    return data.get("approval_status", "pending")


def approve_job(job, token):
    command=str(job.get("command",""))
    panel("MCP COMMAND  /  LOCAL APPROVAL REQUIRED",["Job ID: "+str(job.get("id","unknown")),"Review every line before approving."],"yellow")
    print(paint("  COMMAND","cyan",True)); print(paint("  "+"─"*68,"cyan"))
    for line in textwrap.wrap(command,width=66,break_long_words=True,replace_whitespace=False) or [""]:
        print("  │ "+line.ljust(66)+" │")
    print(paint("  "+"─"*68,"cyan"))
    if not sys.stdin.isatty() or not sys.stdout.isatty():
        print(paint("  Type YES (uppercase) to execute. Any other input rejects it.","yellow",True))
        try: answer=input(paint("  Approval  > ","white",True)).strip()
        except EOFError: answer=""
        decision="approve" if answer=="YES" else "reject"
        return resolve_approval(job,token,decision)
    choices=["YES  - Execute command","NO   - Reject command"]
    selected=1
    print(paint("  Use ↑/↓ to choose, Enter to confirm, Esc to reject.","muted"))
    fd=sys.stdin.fileno(); old=termios.tcgetattr(fd)
    try:
        tty.setraw(fd)
        while True:
            for i,label in enumerate(choices):
                marker="❯" if i==selected else " "
                tone="green" if i==0 else "red"
                sys.stdout.write("\r\x1b[2K"+paint("  "+marker+" "+label,tone,i==selected)+"\n")
            sys.stdout.flush(); sys.stdout.write("\x1b[2A")
            key=sys.stdin.read(1)
            if key=="\x1b":
                seq=sys.stdin.read(2) if sys.stdin.isatty() else ""
                if seq=="[A": selected=(selected-1)%2
                elif seq=="[B": selected=(selected+1)%2
                else:
                    sys.stdout.write("\x1b[2B"); print(paint("  Rejected (Esc).","red",True))
                    return resolve_approval(job,token,"reject")
            elif key in ("\r","\n"):
                sys.stdout.write("\x1b[2B")
                decision="approve" if selected==0 else "reject"
                print(paint("  Selected: "+decision.upper(),"green" if selected==0 else "red",True))
                return resolve_approval(job,token,decision)
    finally:
        termios.tcsetattr(fd,termios.TCSADRAIN,old)

def run_shell(command):
    try:
        result=subprocess.run(["bash","--noprofile","--norc","-c",command],stdin=subprocess.DEVNULL,
                              capture_output=True,text=True,encoding="utf-8",errors="replace",timeout=MAX_COMMAND_SECONDS)
        output=result.stdout
        if result.stderr: output += ("\n" if output else "") + result.stderr
        return output[-MAX_OUTPUT_CHARS:],result.returncode
    except subprocess.TimeoutExpired as exc:
        output=exc.stdout or ""
        if isinstance(output,bytes): output=output.decode("utf-8","replace")
        return str(output)+"\nCommand timed out.",124
    except Exception as exc:
        return f"Command execution error: {exc}",1

def main(argv=None):
    global COLOR_ENABLED
    parser = argparse.ArgumentParser(description="MMD Remote Agent - secure Linux MCP command bridge")
    parser.add_argument("--pair", "--re-pair", dest="force_pair", action="store_true", help="create a fresh cryptographic device enrollment")
    parser.add_argument("--no-color", action="store_true", help="disable terminal colors")
    parser.add_argument("--auto-approval", type=int, default=0, metavar="N", help="automatically approve the next N commands locally (0 disables this; quota resets on restart)")
    args = parser.parse_args(argv)
    COLOR_ENABLED = not args.no_color
    if args.auto_approval < 0:
        parser.error("--auto-approval must be 0 or a positive integer")
    auto_approval_remaining = args.auto_approval
    banner()
    token = load_token()
    if args.force_pair:
        print(paint("  Checking secure device identity...", "yellow"))
        token = pair(token)
    elif token:
        try:
            token = pair(token)
        except Exception as exc:
            print(f"[!] Identity refresh unavailable; continuing with saved credential: {exc}")
    else:
        token = pair()
    print(); panel("AGENT ONLINE",["Gateway  : "+GATEWAY,"Security : Local approval required unless a numeric local quota is set","Auto-approval quota: "+str(auto_approval_remaining),"Status   : Waiting for MCP commands","Exit     : Ctrl+C"],"green")
    print(paint("  Tip: run  python3 linux_agent.py --pair  to re-enroll this device using its cryptographic key.","muted")); print()
    backoff = 2
    while True:
        try:
            status, data = http_json("/agent/poll", {"os": "linux", "version": "2.4.0-linux"}, token, timeout=30)
            if status == 401:
                print("[!] Saved device token expired; starting secure re-pair.")
                TOKEN_FILE.unlink(missing_ok=True)
                token = pair()
                backoff = 2
                continue
            if status != 200:
                raise RuntimeError(f"Gateway HTTP {status}: {data}")
            backoff = 2
            job = data.get("job") if isinstance(data, dict) else None
            if not job:
                time.sleep(POLL_SECONDS)
                continue
            command, job_id = job.get("command"), job.get("id")
            if not isinstance(command, str) or not command.strip() or not isinstance(job_id, str):
                print("[!] Ignoring malformed job.")
                time.sleep(1)
                continue
            approval = job.get("approval_status") or "pending"
            if approval == "pending":
                if auto_approval_remaining > 0:
                    print(f"[!] Local auto-approval: approving command ({auto_approval_remaining} quota remaining before this command).", flush=True)
                    approval = resolve_approval(job, token, "approve")
                    if approval == "approved":
                        auto_approval_remaining -= 1
                        print(f"[+] Auto-approval quota remaining: {auto_approval_remaining}", flush=True)
                else:
                    approval = approve_job(job, token)
            if approval == "approved":
                print(paint("\n  ✓ Approved — executing in Bash...","green",True))
                output, exit_code = run_shell(command)
            elif approval == "rejected":
                print(paint(f"\n  ✕ Rejected — command was not executed.","red",True))
                output, exit_code = "Execution rejected by approval policy.", 125
            else:
                raise RuntimeError(
                    f"Gateway did not finalize approval for job {job_id}: {approval!r}; "
                    "command was NOT executed"
                )
            print(paint(f"\n  COMMAND FINISHED  ·  Job {job_id}  ·  Exit code {exit_code}", "green" if exit_code==0 else "yellow", True), flush=True)
            if output.strip():
                print(paint("  ── LOCAL COMMAND OUTPUT (shown before upload) ──", "muted"), flush=True)
                print(output.rstrip(), flush=True)
                print(paint("  ───────────────────────────────────────────────", "muted"), flush=True)
            payload = {"id": job_id, "output": output, "exit_code": exit_code}
            attempt, delay = 0, 2
            while True:
                attempt += 1
                rs, result = http_json("/agent/result", payload, token, timeout=25)
                if rs == 200 and isinstance(result, dict) and result.get("ok") is True:
                    print(paint(f"  ✓ Result delivered  ·  Job {job_id}  ·  Exit code {exit_code}","green" if exit_code==0 else "yellow",True))
                    if output.strip():
                        print(paint("  ── COMMAND OUTPUT ──","muted")); print(output.rstrip()); print(paint("  ───────────────────","muted"))
                    break
                print(f"[!] Result upload attempt {attempt} failed: HTTP {rs}")
                if rs in PERMANENT_RESULT_HTTP:
                    print(paint("  CRITICAL: Result could not be uploaded. Keep this window open and check the connection.","red",True))
                    break
                time.sleep(delay)
                delay = min(delay * 2, 30)
        except KeyboardInterrupt:
            print(paint("\n  ● Agent disconnected safely.","muted"))
            return 0
        except Exception as exc:
            print(paint(f"  ! Connection error: {exc}","red"), file=sys.stderr); print(paint(f"    Retrying in {backoff}s...","muted"), file=sys.stderr)
            time.sleep(backoff)
            backoff = min(backoff * 2, 30)

if __name__ == "__main__":
    raise SystemExit(main())
