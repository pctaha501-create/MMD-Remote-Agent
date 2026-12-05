"""Bounded-retry HTTPS JSON transport for the Linux agent."""
from __future__ import annotations
import json
import time
import urllib.error
import urllib.request

GATEWAY = "https://ssh.the-end.shop"
TRANSIENT_HTTP = {408, 425, 429, 500, 502, 503, 504, 520, 521, 522, 523, 524, 525, 526, 527, 530}

def http_json(path: str, method: str = "POST", payload=None, token=None, timeout: int = 25):
    body = None if payload is None else json.dumps(payload, ensure_ascii=False).encode("utf-8")
    headers = {"Accept":"application/json", "Connection":"close", "User-Agent":"MMD-Remote-Agent/3.0-linux"}
    if body is not None:
        headers["Content-Type"] = "application/json"
    if token:
        headers["Authorization"] = "Bearer " + token
    last_error = None
    for attempt in range(3):
        request = urllib.request.Request(GATEWAY + path, data=body, headers=headers, method=method)
        try:
            with urllib.request.urlopen(request, timeout=timeout) as response:
                raw = response.read(1024 * 1024)
                try:
                    parsed = json.loads(raw.decode("utf-8")) if raw else {}
                except (UnicodeDecodeError, json.JSONDecodeError) as exc:
                    raise RuntimeError(f"{path}: gateway returned invalid JSON") from exc
                return response.status, parsed
        except urllib.error.HTTPError as exc:
            raw = exc.read(8192).decode("utf-8", "replace")
            try:
                detail = json.loads(raw) if raw else {"error":str(exc)}
            except json.JSONDecodeError:
                detail = {"error":raw or str(exc)}
            if exc.code not in TRANSIENT_HTTP or attempt == 2:
                return exc.code, detail
            last_error = f"HTTP {exc.code}: {detail}"
        except (urllib.error.URLError, TimeoutError, ConnectionError, OSError) as exc:
            last_error = str(exc)
            if attempt == 2:
                break
        if attempt < 2:
            time.sleep(min(2 ** attempt, 4))
    raise ConnectionError(f"{path}: gateway unavailable after 3 attempts: {last_error}")
