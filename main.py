import argparse
import ctypes
import ctypes.wintypes as wt
import json
import msvcrt
import os
import secrets
import subprocess
import sys
import time
import textwrap
import urllib.error
import urllib.request
from pathlib import Path
from device_enrollment import enroll_device
from agent_transport import http_json, upload_result, _save

GATEWAY = "https://ssh.the-end.shop"
APP_DIR = Path(os.environ.get("APPDATA", str(Path.home()))) / "MMD-Remote-Agent"
TOKEN_FILE = APP_DIR / "device.dat"
KEY_FILE = APP_DIR / "device.key"
POLL_SECONDS = 2
PENDING_FILE = APP_DIR / "pending-result.json"
MAX_COMMAND_SECONDS = 1800

class DATA_BLOB(ctypes.Structure):
    _fields_ = [("cbData", wt.DWORD), ("pbData", ctypes.POINTER(ctypes.c_byte))]

crypt32 = ctypes.WinDLL("Crypt32.dll", use_last_error=True)
kernel32 = ctypes.WinDLL("Kernel32.dll", use_last_error=True)
crypt32.CryptProtectData.argtypes = [ctypes.POINTER(DATA_BLOB), wt.LPCWSTR, ctypes.POINTER(DATA_BLOB), wt.LPVOID, wt.LPVOID, wt.DWORD, ctypes.POINTER(DATA_BLOB)]
crypt32.CryptProtectData.restype = wt.BOOL
crypt32.CryptUnprotectData.argtypes = [ctypes.POINTER(DATA_BLOB), ctypes.POINTER(wt.LPWSTR), ctypes.POINTER(DATA_BLOB), wt.LPVOID, wt.LPVOID, wt.DWORD, ctypes.POINTER(DATA_BLOB)]
crypt32.CryptUnprotectData.restype = wt.BOOL
kernel32.LocalFree.argtypes = [wt.HLOCAL]
kernel32.LocalFree.restype = wt.HLOCAL

def blob(data: bytes):
    buf = ctypes.create_string_buffer(data)
    return DATA_BLOB(len(data), ctypes.cast(buf, ctypes.POINTER(ctypes.c_byte))), buf

def dpapi_protect(data: bytes) -> bytes:
    source, keep = blob(data)
    result = DATA_BLOB()
    if not crypt32.CryptProtectData(ctypes.byref(source), "MMD Remote Agent", None, None, None, 0, ctypes.byref(result)):
        raise ctypes.WinError(ctypes.get_last_error())
    try:
        return ctypes.string_at(result.pbData, result.cbData)
    finally:
        kernel32.LocalFree(result.pbData)

def dpapi_unprotect(data: bytes) -> bytes:
    source, keep = blob(data)
    result = DATA_BLOB()
    description = wt.LPWSTR()
    if not crypt32.CryptUnprotectData(ctypes.byref(source), ctypes.byref(description), None, None, None, 0, ctypes.byref(result)):
        raise ctypes.WinError(ctypes.get_last_error())
    try:
        return ctypes.string_at(result.pbData, result.cbData)
    finally:
        kernel32.LocalFree(result.pbData)
        if description:
            kernel32.LocalFree(description)

def load_device_seed():
    try:
        return dpapi_unprotect(KEY_FILE.read_bytes())
    except FileNotFoundError:
        return None
    except Exception:
        try:
            backup = KEY_FILE.with_name("device.key.corrupt." + time.strftime("%Y%m%d-%H%M%S"))
            KEY_FILE.replace(backup)
            print(f"\\n[!] Device key was unreadable; preserved backup: {backup}")
        except Exception:
            pass
        return None

def save_device_seed(seed: bytes):
    APP_DIR.mkdir(parents=True, exist_ok=True)
    KEY_FILE.write_bytes(dpapi_protect(seed))



COLOR_ENABLED=True
COLORS={"cyan":"\033[96m","blue":"\033[94m","green":"\033[92m","yellow":"\033[93m","red":"\033[91m","white":"\033[97m","muted":"\033[90m","bold":"\033[1m","reset":"\033[0m"}
def paint(value,tone="white",bold=False):
    if not COLOR_ENABLED:return str(value)
    return COLORS.get(tone,COLORS["white"])+(COLORS["bold"] if bold else "")+str(value)+COLORS["reset"]
def enable_terminal():
    if os.name=="nt":
        try:
            h=ctypes.windll.kernel32.GetStdHandle(-11);mode=wt.DWORD()
            if ctypes.windll.kernel32.GetConsoleMode(h,ctypes.byref(mode)):ctypes.windll.kernel32.SetConsoleMode(h,mode.value|4)
            ctypes.windll.kernel32.SetConsoleTitleW("MMD Remote Agent | Secure MCP Gateway")
        except Exception:pass
def panel(title,lines,tone="cyan",width=72):
    inner=width-4
    print(paint("  ╭"+"─"*(width-2)+"╮",tone));print(paint("  │ "+title[:inner].ljust(inner)+" │",tone,True));print(paint("  ├"+"─"*(width-2)+"┤",tone))
    for line in lines:
        for chunk in textwrap.wrap(str(line),width=inner) or [""]:print("  │ "+chunk.ljust(inner)+" │")
    print(paint("  ╰"+"─"*(width-2)+"╯",tone))
def banner():
    print();panel("MMD  /  REMOTE AGENT",["SECURE MCP GATEWAY  ·  WINDOWS COMMAND BRIDGE",GATEWAY,"Commands require approval unless a limited auto-approval quota is explicitly enabled in the dashboard."],"cyan");print()

def pair(previous_token=None):
    token = enroll_device(http_json, load_device_seed, save_device_seed, "windows", previous_token)
    APP_DIR.mkdir(parents=True, exist_ok=True)
    TOKEN_FILE.write_bytes(dpapi_protect(token.encode("utf-8")))
    print(paint("  ✓ Device approved. Credential protected with Windows DPAPI.", "green", True))
    return token

def load_token():
    try:
        return dpapi_unprotect(TOKEN_FILE.read_bytes()).decode("utf-8").strip()
    except FileNotFoundError:
        return None
    except Exception as exc:
        try:
            if TOKEN_FILE.exists():
                backup = TOKEN_FILE.with_name("device.dat.corrupt." + time.strftime("%Y%m%d-%H%M%S"))
                TOKEN_FILE.replace(backup)
                print(f"\n[!] Saved credential could not be decrypted; preserved backup: {backup}")
        except Exception as backup_error:
            print(f"\n[!] Saved credential could not be read or backed up: {backup_error}")
        return None

def run_powershell(command: str):
    try:
        result = subprocess.run(
            ["powershell.exe", "-NoLogo", "-NoProfile", "-NonInteractive", "-ExecutionPolicy", "Bypass", "-Command", command],
            capture_output=True, text=True, encoding="utf-8", errors="replace",
            timeout=MAX_COMMAND_SECONDS, creationflags=getattr(subprocess, "CREATE_NO_WINDOW", 0)
        )
        output = result.stdout
        if result.stderr:
            output += ("\n" if output else "") + result.stderr
        return output[-30000:], result.returncode
    except subprocess.TimeoutExpired as exc:
        out = exc.stdout or ""
        if isinstance(out, bytes):
            out = out.decode("utf-8", "replace")
        return str(out) + "\nCommand timed out.", 124
    except Exception as exc:
        return f"Execution error: {exc}", 1

def approve(job):
    command=str(job.get("command",""));panel("MCP COMMAND  /  LOCAL APPROVAL REQUIRED",["Job ID: "+str(job.get("id","unknown")),"Review every line before approving."],"yellow")
    print(paint("  COMMAND","cyan",True));print(paint("  "+"─"*68,"cyan"))
    for line in textwrap.wrap(command,width=66,break_long_words=True,replace_whitespace=False) or [""]:print("  │ "+line.ljust(66)+" │")
    print(paint("  "+"─"*68,"cyan"))
    # Safe arrow-key selector: NO is selected by default.
    if not sys.stdin.isatty() or not sys.stdout.isatty():
        print(paint("  Type YES (uppercase) to execute. Any other input rejects it.","yellow",True))
        try: answer=input(paint("  Approval  > ","white",True)).strip()
        except EOFError: answer=""
        return answer=="YES"
    choices=["YES  - Execute command","NO   - Reject command"]
    selected=1
    print(paint("  Use ↑/↓ to choose, Enter to confirm, Esc to reject.","muted"))
    while True:
        for i,label in enumerate(choices):
            marker="❯" if i==selected else " "
            tone="green" if i==0 else "red"
            sys.stdout.write("\r\x1b[2K"+paint("  "+marker+" "+label,tone,i==selected)+"\n")
        sys.stdout.flush()
        sys.stdout.write("\x1b[2A")
        key=msvcrt.getwch()
        if key in ("\x00","\xe0"):
            scan=msvcrt.getwch()
            if scan=="H": selected=(selected-1)%2
            elif scan=="P": selected=(selected+1)%2
        elif key=="\x1b":
            sys.stdout.write("\x1b[2B")
            print(paint("  Rejected (Esc).","red",True));return False
        elif key=="\r":
            sys.stdout.write("\x1b[2B")
            print(paint("  Selected: "+("YES" if selected==0 else "NO"),"green" if selected==0 else "red",True))
            return selected==0

def deliver_pending(token):
    """Upload the saved result. A failure never stops the agent from polling."""
    try:
        payload=json.loads(PENDING_FILE.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return True
    except (OSError,ValueError):
        PENDING_FILE.replace(PENDING_FILE.with_name("pending-result.corrupt-"+str(int(time.time()))+".json"));return True
    outcome=upload_result(payload,token,APP_DIR)
    if outcome=="retry":
        print(paint("  ! Result could not be uploaded yet; it stays saved and will be retried.","yellow"),flush=True);return False
    PENDING_FILE.unlink(missing_ok=True)
    note={"delivered":"✓ Result delivered","shortened":"✓ Shortened result delivered (full copy saved in "+str(APP_DIR)+")","refused":"! Gateway refused the result; saved in "+str(APP_DIR)}[outcome]
    print(paint(f"  {note}  ·  Job {payload['id']}","yellow" if outcome=="refused" else "green",True),flush=True);return True

def resolve_approval(job, token, decision):
    status, data = http_json("/agent/approval", payload={"id": job.get("id"), "decision": decision}, token=token)
    if status != 200 or not isinstance(data, dict):
        raise RuntimeError(f"Approval decision failed: HTTP {status} {data}")
    return data.get("approval_status")

def main(argv=None):
    global COLOR_ENABLED
    parser=argparse.ArgumentParser(description="MMD Remote Agent - secure Windows MCP command bridge")
    parser.add_argument("--pair","--re-pair",dest="force_pair",action="store_true",help="create a fresh cryptographic device enrollment")
    parser.add_argument("--no-color",action="store_true",help="disable terminal colors")
    parser.add_argument("--auto-approval", type=int, default=0, metavar="N", help="automatically approve the next N commands locally (0 disables this; quota resets on restart)")
    args=parser.parse_args(argv);COLOR_ENABLED=not args.no_color
    if args.auto_approval < 0:
        parser.error("--auto-approval must be 0 or a positive integer")
    auto_approval_remaining = args.auto_approval
    if os.name!="nt":print("This runner currently supports Windows only.");return 1
    try:
        if not ctypes.windll.shell32.IsUserAnAdmin():print(paint("ERROR: Run this terminal as Administrator.","red",True));return 1
    except Exception:print("ERROR: Could not verify Administrator privileges.");return 1
    enable_terminal();banner();token=load_token()
    if args.force_pair:
        print(paint("  Checking secure device identity...","yellow"))
        try:token=pair(previous_token=token)
        except Exception as exc:
            if token:print(paint(f"  Identity refresh unavailable; continuing with saved credential: {exc}","yellow"))
            else:print(paint(f"  Enrollment failed: {exc}","red"));return 1
    elif token:
        try:token=pair(previous_token=token)
        except Exception as exc:print(paint(f"  Identity refresh unavailable; continuing with saved credential: {exc}","yellow"))
    else:
        token=pair()
    print();panel("AGENT ONLINE",["Gateway  : "+GATEWAY,"Security : Local approval required unless a numeric local quota is set","Auto-approval quota: "+str(auto_approval_remaining),"Status   : Waiting for MCP commands","Exit     : Ctrl+C"],"green")
    print(paint("  Tip: run  python main.py --pair  to re-enroll this device using its cryptographic key.","muted"));print();backoff=2
    while True:
        try:
            if PENDING_FILE.exists():deliver_pending(token)
            status,data=http_json("/agent/poll",payload={"os":"windows","version":"2.2.1-windows"},token=token,timeout=30)
            if status==401:
                print(paint("\n  ! Saved connection is no longer valid. Starting secure re-pairing...","yellow",True));TOKEN_FILE.unlink(missing_ok=True);token=pair();backoff=2;continue
            if status!=200:raise RuntimeError(f"Gateway HTTP {status}: {data}")
            backoff=2;job=data.get("job") if isinstance(data,dict) else None
            if not job:time.sleep(POLL_SECONDS);continue
            command=job.get("command");job_id=job.get("id")
            if not isinstance(command,str) or not command.strip() or not isinstance(job_id,str):print(paint("  ! Ignoring malformed job received from gateway.","yellow"));time.sleep(1);continue
            approval=job.get("approval_status") or "pending"
            if approval=="pending":
                if auto_approval_remaining > 0:
                    print(paint(f"\n  ! Local auto-approval: approving command ({auto_approval_remaining} quota remaining before this command).", "yellow", True))
                    approval=resolve_approval(job,token,"approve")
                    if approval=="approved":
                        auto_approval_remaining -= 1
                        print(paint(f"  Auto-approval quota remaining: {auto_approval_remaining}", "muted"))
                else:
                    approval=resolve_approval(job,token,"approve" if approve(job) else "reject")
            if approval=="approved":print(paint("\n  ✓ Approved — executing in PowerShell...","green",True));output,exit_code=run_powershell(command)
            else:print(paint("\n  ✕ Rejected — command was not executed.","red",True));output,exit_code="Execution rejected by approval policy.",125
            payload={"id":job_id,"output":output,"exit_code":exit_code}
            _save(PENDING_FILE,payload)
            if output.strip():print(paint("  ── COMMAND OUTPUT ──","muted"));print(output.rstrip());print(paint("  ───────────────────","muted"))
            deliver_pending(token)
        except KeyboardInterrupt:print(paint("\n  ● Agent disconnected safely.","muted"));return 0
        except Exception as exc:print(paint(f"  ! Connection error: {exc}","red"),file=sys.stderr);print(paint(f"    Retrying in {backoff}s...","muted"),file=sys.stderr);time.sleep(backoff);backoff=min(backoff*2,30)

if __name__ == "__main__":
    raise SystemExit(main())
