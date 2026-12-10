"""Linux agent lifecycle and gateway protocol."""
from __future__ import annotations
import argparse
import sys
import time
from device_enrollment import enroll_device
from . import config, journal
from .approval import approve_locally
from .executor import execute
from .transport import http_json, GATEWAY

POLL_SECONDS = 2
VERSION = "3.0.2-linux"
# Retrying the same upload cannot fix these answers.
PERMANENT_RESULT_HTTP = {400, 403, 404, 409, 410, 413, 422}
# Output lengths to try, in order, when the connection drops during an upload.
SHORT_OUTPUT_LIMITS = (8000, 2000, 0)

def enroll(existing_token: str | None = None) -> str:
    token = enroll_device(http_json, config.read_seed, config.write_seed, "linux", existing_token)
    config.write_token(token)
    return token

def resolve_approval(job: dict, token: str, decision: str) -> str:
    status, data = http_json("/agent/approval", payload={"id":job["id"], "decision":decision}, token=token)
    if status != 200 or not isinstance(data, dict):
        raise RuntimeError(f"Approval update failed: HTTP {status} {data}")
    return data.get("approval_status", "pending")

def deliver(token: str) -> bool:
    value = journal.pending()
    if value is None:
        return True
    try:
        status, data = http_json("/agent/result", payload=value, token=token, timeout=30)
    except ConnectionError as exc:
        if deliver_shortened(value, token):
            return True
        raise exc
    if status == 200 and isinstance(data, dict) and data.get("ok") is True:
        journal.clear_pending()
        journal.finish()
        print(f"[+] Result acknowledged by gateway: {value['id']}", flush=True)
        return True
    if status in PERMANENT_RESULT_HTTP:
        set_aside(value, token, status, data)
        return True
    print(f"[!] Result retained locally; gateway returned HTTP {status}: {data}", flush=True)
    if status == 401:
        enroll(token)
    return False

def deliver_shortened(value: dict, token: str) -> bool:
    """Some networks reset large uploads: send the end of the output instead."""
    for limit in SHORT_OUTPUT_LIMITS:
        if len(value["output"]) <= limit:
            continue
        tail = value["output"][-limit:] if limit else ""
        short = {"id":value["id"], "exit_code":value["exit_code"],
                 "output":"[Output shortened because the upload failed. The full result is saved on the device.]\n" + tail}
        try:
            status, data = http_json("/agent/result", payload=short, token=token, timeout=30)
        except ConnectionError:
            continue
        if status == 200 and isinstance(data, dict) and data.get("ok") is True:
            path = journal.quarantine("full-result")
            journal.finish()
            print(f"[+] Shortened result delivered: {value['id']}; full copy saved to {path}", flush=True)
            return True
        break
    return False

def set_aside(value: dict, token: str, status: int, data) -> None:
    """Keep a refused result on disk so it cannot stop the agent from polling."""
    path = journal.quarantine()
    journal.finish()
    print(f"[!] Gateway refused result {value['id']} (HTTP {status}: {str(data)[:300]}); saved to {path}", file=sys.stderr, flush=True)
    notice = {"id":value["id"], "exit_code":value["exit_code"],
              "output":f"The gateway refused the command output (HTTP {status}). It is saved on the device: {path.name}"}
    try:
        http_json("/agent/result", payload=notice, token=token, timeout=30)
    except Exception as exc:
        print(f"[!] Could not report the refused result: {exc}", file=sys.stderr, flush=True)

def process_job(job: dict, token: str, quota: int) -> int:
    job_id, command = job.get("id"), job.get("command")
    if not isinstance(job_id, str) or not isinstance(command, str) or not command.strip():
        print("[!] Ignoring malformed gateway job.", file=sys.stderr)
        return quota
    approval = job.get("approval_status") or "pending"
    if approval == "pending":
        if quota > 0:
            approval = resolve_approval(job, token, "approve")
            if approval == "approved":
                quota -= 1
                print(f"[+] Local auto-approval quota remaining: {quota}", flush=True)
        else:
            decision = approve_locally(job)
            if decision is None:
                time.sleep(POLL_SECONDS)
                return quota
            approval = resolve_approval(job, token, decision)
    if approval == "rejected":
        journal.save_pending({"id":job_id, "output":"Execution rejected by local approval policy.", "exit_code":125})
        return quota
    if approval != "approved":
        print(f"[!] Job {job_id} is not approved ({approval}); command was not executed.", flush=True)
        time.sleep(POLL_SECONDS)
        return quota
    # Persist intent before starting Bash. A restart during execution will never replay it.
    journal.begin(job_id)
    output, code = execute(command)
    journal.save_pending({"id":job_id, "output":output, "exit_code":code})
    journal.finish()
    print(f"[+] Command finished: {job_id} (exit {code})", flush=True)
    if output:
        print(output, flush=True)
    return quota

def run(args) -> int:
    token = config.read_token()
    if args.pair or not token:
        token = enroll(token)
    else:
        try:
            token = enroll(token)
        except Exception as exc:
            print(f"[!] Enrollment refresh unavailable; using saved credential: {exc}", file=sys.stderr)
    recovered = journal.recover_interrupted()
    print(f"MMD Remote Agent {VERSION}")
    print("Gateway:", GATEWAY)
    print("Device is online; local approval is required unless a quota was explicitly supplied.")
    if recovered:
        print("[!] Recovered an interrupted job as unknown outcome; it will not be re-executed.")
    quota = args.auto_approval
    backoff = 2
    while True:
        try:
            if journal.pending() is not None:
                if not deliver(token):
                    token = config.read_token() or token
                    time.sleep(backoff)
                    backoff = min(backoff * 2, 30)
                    continue
                backoff = 2
            status, data = http_json("/agent/poll", payload={"os":"linux", "version":VERSION}, token=token, timeout=30)
            if status == 401:
                config.remove(config.TOKEN_FILE)
                token = enroll()
                continue
            if status != 200 or not isinstance(data, dict):
                raise RuntimeError(f"Gateway poll failed: HTTP {status} {data}")
            job = data.get("job")
            if job:
                quota = process_job(job, token, quota)
                backoff = 2
            else:
                time.sleep(POLL_SECONDS)
        except KeyboardInterrupt:
            print("\nAgent stopped safely.")
            return 0
        except Exception as exc:
            print(f"[!] {exc}; retrying in {backoff}s", file=sys.stderr, flush=True)
            time.sleep(backoff)
            backoff = min(backoff * 2, 30)

def main(argv=None) -> int:
    parser = argparse.ArgumentParser(description="MMD Remote Agent — modular Linux client")
    parser.add_argument("--pair", "--re-pair", dest="pair", action="store_true", help="request owner-approved secure enrollment")
    parser.add_argument("--auto-approval", type=int, default=0, metavar="N", help="locally approve the next N commands; resets on restart")
    args = parser.parse_args(argv)
    if args.auto_approval < 0:
        parser.error("--auto-approval must be zero or greater")
    return run(args)
