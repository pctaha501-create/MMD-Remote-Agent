"""Shared, cross-platform HTTPS transport for the MMD Remote Agent."""
from __future__ import annotations

import json
import os
import time
import urllib.error
import urllib.request

GATEWAY = "https://ssh.the-end.shop"
TRANSIENT_HTTP = {
    408, 425, 429, 500, 502, 503, 504,
    520, 521, 522, 523, 524, 525, 526, 527, 530,
}


def http_json(path: str, method="POST", payload=None, token=None, timeout=25, max_attempts=None):
    """Send JSON to the gateway, rebuilding the request for every retry.

    A lost response does not imply the server failed to process a POST. Callers
    that upload command results therefore rely on the gateway's idempotent ACK.
    """
    data = None if payload is None else json.dumps(payload).encode("utf-8")
    headers = {
        "Accept": "application/json",
        "Connection": "close",
        "User-Agent": "MMD-Remote-Agent/2.5",
    }
    if data is not None:
        headers["Content-Type"] = "application/json"
    if token:
        headers["Authorization"] = "Bearer " + token

    backoff, attempt = 2, 0
    while True:
        attempt += 1
        # Construct a fresh Request each time; never reuse a possibly consumed
        # request after a peer reset or an incomplete response body.
        request = urllib.request.Request(
            GATEWAY + path, data=data, headers=headers, method=method
        )
        try:
            with urllib.request.urlopen(request, timeout=timeout) as response:
                raw = response.read(1024 * 1024)
                return response.status, json.loads(raw.decode("utf-8")) if raw else {}
        except urllib.error.HTTPError as exc:
            raw = exc.read(4096).decode("utf-8", "replace")
            if exc.code in TRANSIENT_HTTP and not (max_attempts and attempt >= max_attempts):
                try:
                    detail = json.loads(raw) if raw else {"error": str(exc)}
                except Exception:
                    detail = {"error": raw or str(exc)}
                print(
                    f"\n[!] {path} returned HTTP {exc.code}: {detail}; "
                    f"retrying attempt {attempt} in {backoff}s...",
                    flush=True,
                )
                time.sleep(backoff)
                backoff = min(backoff * 2, 30)
                continue
            try:
                detail = json.loads(raw)
            except Exception:
                detail = {"error": raw or str(exc)}
            return exc.code, detail
        except (
            urllib.error.URLError, TimeoutError, ConnectionError, OSError,
            json.JSONDecodeError,
        ) as exc:
            if max_attempts and attempt >= max_attempts:
                raise ConnectionError(f"{path}: gateway unavailable after {attempt} attempts: {exc}") from exc
            print(
                f"\n[!] {path} connection/response error: {exc}; "
                f"retrying attempt {attempt} in {backoff}s...",
                flush=True,
            )
            time.sleep(backoff)
            backoff = min(backoff * 2, 30)


# Retrying the same upload cannot fix these answers.
PERMANENT_RESULT_HTTP = {400, 403, 404, 409, 410, 413, 422}
SHORT_OUTPUT_LIMITS = (8000, 2000, 0)


def _save(path, value):
    path.parent.mkdir(parents=True, exist_ok=True)
    temporary = path.with_name(path.name + ".tmp")
    temporary.write_text(json.dumps(value, ensure_ascii=False), encoding="utf-8")
    os.replace(temporary, path)


def upload_result(payload, token, spill_dir, timeout=30):
    """Upload one command result without blocking the agent forever.

    Returns "delivered", "shortened" (the full copy was saved in spill_dir),
    "refused" (saved in spill_dir) or "retry" (nothing was accepted; keep it).
    """
    from pathlib import Path
    spill_dir = Path(spill_dir)
    try:
        status, data = http_json("/agent/result", payload=payload, token=token,
                                 timeout=timeout, max_attempts=3)
    except ConnectionError:
        status, data = None, None
    if status == 200 and isinstance(data, dict) and data.get("ok") is True:
        return "delivered"
    if status in PERMANENT_RESULT_HTTP:
        _save(spill_dir / f"rejected-result-{time.time_ns()}.json", payload)
        return "refused"
    if status is None:
        # Some networks reset large uploads: send the end of the output instead.
        for limit in SHORT_OUTPUT_LIMITS:
            if len(payload["output"]) <= limit:
                continue
            tail = payload["output"][-limit:] if limit else ""
            short = {"id": payload["id"], "exit_code": payload["exit_code"],
                     "output": "[Output shortened because the upload failed. The full result is saved on the device.]\n" + tail}
            try:
                status, data = http_json("/agent/result", payload=short, token=token,
                                         timeout=timeout, max_attempts=2)
            except ConnectionError:
                continue
            if status == 200 and isinstance(data, dict) and data.get("ok") is True:
                _save(spill_dir / f"full-result-{time.time_ns()}.json", payload)
                return "shortened"
            break
    return "retry"
