"""Dependency-free Ed25519 device identity and enrollment for MMD Remote Agent."""
from __future__ import annotations

import getpass
import hashlib
import platform
import secrets
import subprocess
import time
from pathlib import Path

_Q = 2 ** 255 - 19
_L = 2 ** 252 + 27742317777372353535851937790883648493
_D = (-121665 * pow(121666, _Q - 2, _Q)) % _Q
_I = pow(2, (_Q - 1) // 4, _Q)


def _xrecover(y: int) -> int:
    xx = (y * y - 1) * pow(_D * y * y + 1, _Q - 2, _Q) % _Q
    x = pow(xx, (_Q + 3) // 8, _Q)
    if (x * x - xx) % _Q:
        x = x * _I % _Q
    if x & 1:
        x = _Q - x
    return x


_BY = (4 * pow(5, _Q - 2, _Q)) % _Q
_B = (_xrecover(_BY), _BY)


def _add(p, q):
    x1, y1 = p
    x2, y2 = q
    product = (_D * x1 * x2 * y1 * y2) % _Q
    x3 = (x1 * y2 + x2 * y1) * pow(1 + product, _Q - 2, _Q) % _Q
    y3 = (y1 * y2 + x1 * x2) * pow(1 - product, _Q - 2, _Q) % _Q
    return x3, y3


def _scalar_mult(point, scalar: int):
    result = (0, 1)
    while scalar:
        if scalar & 1:
            result = _add(result, point)
        point = _add(point, point)
        scalar >>= 1
    return result


def _encode_point(point) -> bytes:
    x, y = point
    encoded = bytearray(y.to_bytes(32, "little"))
    encoded[31] |= (x & 1) << 7
    return bytes(encoded)


def ed25519_public_key(seed: bytes) -> bytes:
    if len(seed) != 32:
        raise ValueError("Ed25519 seed must contain exactly 32 bytes")
    digest = hashlib.sha512(seed).digest()
    scalar = int.from_bytes(digest[:32], "little")
    scalar &= (1 << 254) - 8
    scalar |= 1 << 254
    return _encode_point(_scalar_mult(_B, scalar))


def ed25519_sign(seed: bytes, message: bytes) -> bytes:
    if len(seed) != 32:
        raise ValueError("Ed25519 seed must contain exactly 32 bytes")
    digest = hashlib.sha512(seed).digest()
    scalar = int.from_bytes(digest[:32], "little")
    scalar &= (1 << 254) - 8
    scalar |= 1 << 254
    public_key = _encode_point(_scalar_mult(_B, scalar))
    nonce = int.from_bytes(hashlib.sha512(digest[32:] + message).digest(), "little") % _L
    encoded_r = _encode_point(_scalar_mult(_B, nonce))
    challenge = int.from_bytes(hashlib.sha512(encoded_r + public_key + message).digest(), "little") % _L
    response = (nonce + challenge * scalar) % _L
    return encoded_r + response.to_bytes(32, "little")


def b64url(data: bytes) -> str:
    import base64
    return base64.urlsafe_b64encode(data).decode("ascii").rstrip("=")


def _probe(command: list[str]) -> str | None:
    try:
        result = subprocess.run(command, capture_output=True, text=True, timeout=3, check=False)
        value = (result.stdout or result.stderr).strip()
        return value[:512] if value else None
    except Exception:
        return None


def collect_identity(os_name: str | None = None) -> dict:
    system = (os_name or platform.system()).lower()
    data = {
        "os": system,
        "name": platform.node() or None,
        "hostname": platform.node() or None,
        "platform": platform.platform()[:256],
        "release": platform.release()[:128],
        "version": platform.version()[:256],
        "arch": platform.machine()[:64],
        "python": platform.python_version(),
        "user": getpass.getuser()[:128],
        "whoami": _probe(["whoami"]),
        "collected_at": int(time.time()),
    }
    if system == "linux":
        data["id"] = _probe(["id"])
        data["uname"] = _probe(["uname", "-a"])
        try:
            values = {}
            for line in Path("/etc/os-release").read_text(encoding="utf-8", errors="replace").splitlines():
                if "=" in line:
                    key, value = line.split("=", 1)
                    values[key] = value.strip().strip('"')
            data["distribution"] = values.get("PRETTY_NAME") or values.get("NAME")
            data["distribution_version"] = values.get("VERSION_ID")
        except OSError:
            pass
    elif system == "windows":
        data["windows_version"] = _probe(["cmd.exe", "/c", "ver"])
    return data


def enroll_device(http_json, load_seed, save_seed, os_name: str | None = None, existing_token: str | None = None) -> str:
    """Enroll a device, wait for owner approval, and claim its bearer credential."""
    seed = load_seed()
    if seed is None:
        seed = secrets.token_bytes(32)
        save_seed(seed)
    public_key = ed25519_public_key(seed)
    public_text = b64url(public_key)
    identity = collect_identity(os_name)

    status, data = http_json(
        "/agent/enroll/start",
        payload={"public_key": public_text, "identity": identity},
        token=existing_token,
    )
    if status != 200 or not isinstance(data, dict) or not data.get("enrollment_id"):
        raise RuntimeError(f"Device enrollment could not start: HTTP {status} {data}")

    enrollment_id = data["enrollment_id"]
    challenge = data.get("challenge")
    if challenge:
        proof = ed25519_sign(seed, f"mmd-enroll|{enrollment_id}|{challenge}".encode())
        status, data = http_json(
            "/agent/enroll/complete",
            payload={"enrollment_id": enrollment_id, "signature": b64url(proof)},
            token=None,
        )
        if status != 200:
            raise RuntimeError(f"Device identity proof failed: HTTP {status} {data}")

    print("\nMMD Remote Agent — secure device enrollment")
    print(f"Device: {identity.get('name') or identity.get('hostname') or 'Unknown'} ({identity.get('os')})")
    print("Identity probes are read-only. Waiting for owner approval; no commands can run yet.")
    deadline = time.monotonic() + 900
    while time.monotonic() < deadline:
        status, data = http_json(
            "/agent/enroll/status",
            payload={"enrollment_id": enrollment_id},
            token=None,
        )
        if status == 410:
            raise RuntimeError("Enrollment expired. Restart the agent to create a fresh request.")
        if status != 200 or not isinstance(data, dict):
            raise RuntimeError(f"Enrollment status failed: HTTP {status} {data}")
        state = data.get("status")
        if state == "rejected":
            raise RuntimeError("The owner rejected this device enrollment.")
        if state == "approved":
            claim_challenge = data.get("challenge")
            if not isinstance(claim_challenge, str):
                time.sleep(2)
                continue
            signature = ed25519_sign(
                seed, f"mmd-claim|{enrollment_id}|{claim_challenge}".encode()
            )
            status, result = http_json(
                "/agent/enroll/claim",
                payload={"enrollment_id": enrollment_id, "signature": b64url(signature)},
                token=None,
            )
            token = result.get("device_token") if isinstance(result, dict) else None
            if status == 200 and isinstance(token, str) and len(token) >= 32:
                print(f"Device approved and securely enrolled. Device ID: {result.get('device_id')}")
                return token
            if status in (401, 410):
                time.sleep(2)
                continue
            raise RuntimeError(f"Could not claim the approved device: HTTP {status} {result}")
        time.sleep(2)
    raise TimeoutError("The owner has not approved this device within 15 minutes.")
