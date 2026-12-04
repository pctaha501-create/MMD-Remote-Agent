"""Shared, cross-platform HTTPS transport for the MMD Remote Agent."""
from __future__ import annotations

import json
import time
import urllib.error
import urllib.request

GATEWAY = "https://ssh.the-end.shop"
TRANSIENT_HTTP = {
    408, 425, 429, 500, 502, 503, 504,
    520, 521, 522, 523, 524, 525, 526, 527, 530,
}


def http_json(path: str, method="POST", payload=None, token=None, timeout=25):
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
            if exc.code in TRANSIENT_HTTP:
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
            print(
                f"\n[!] {path} connection/response error: {exc}; "
                f"retrying attempt {attempt} in {backoff}s...",
                flush=True,
            )
            time.sleep(backoff)
            backoff = min(backoff * 2, 30)
