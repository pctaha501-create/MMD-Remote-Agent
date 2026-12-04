"""Private Linux agent storage with atomic, durable writes."""
from __future__ import annotations
import json
import os
from pathlib import Path

CONFIG_DIR = Path.home() / ".config" / "mmd-remote-agent"
TOKEN_FILE = CONFIG_DIR / "token"
KEY_FILE = CONFIG_DIR / "device.key"
PENDING_FILE = CONFIG_DIR / "pending-result.json"
ACTIVE_FILE = CONFIG_DIR / "active-job.json"

def ensure_private_dir() -> None:
    CONFIG_DIR.mkdir(mode=0o700, parents=True, exist_ok=True)
    os.chmod(CONFIG_DIR, 0o700)

def _atomic_write(path: Path, data: bytes) -> None:
    ensure_private_dir()
    tmp = path.with_name(path.name + ".tmp")
    fd = os.open(tmp, os.O_WRONLY | os.O_CREAT | os.O_TRUNC, 0o600)
    try:
        with os.fdopen(fd, "wb") as stream:
            stream.write(data)
            stream.flush()
            os.fsync(stream.fileno())
        os.replace(tmp, path)
        os.chmod(path, 0o600)
        dirfd = os.open(CONFIG_DIR, os.O_RDONLY)
        try:
            os.fsync(dirfd)
        finally:
            os.close(dirfd)
    except Exception:
        try:
            tmp.unlink(missing_ok=True)
        finally:
            raise

def read_token() -> str | None:
    try:
        value = TOKEN_FILE.read_text(encoding="utf-8").strip()
        return value or None
    except FileNotFoundError:
        return None

def write_token(token: str) -> None:
    _atomic_write(TOKEN_FILE, token.encode("utf-8"))

def read_seed() -> bytes | None:
    try:
        seed = KEY_FILE.read_bytes()
    except FileNotFoundError:
        return None
    if len(seed) != 32:
        raise ValueError("Stored device key is invalid; refusing to replace it automatically.")
    return seed

def write_seed(seed: bytes) -> None:
    if len(seed) != 32:
        raise ValueError("Ed25519 seed must be exactly 32 bytes.")
    _atomic_write(KEY_FILE, seed)

def read_json(path: Path) -> dict | None:
    try:
        value = json.loads(path.read_text(encoding="utf-8"))
    except FileNotFoundError:
        return None
    if not isinstance(value, dict):
        raise ValueError(f"Invalid state file: {path}")
    return value

def write_json(path: Path, value: dict) -> None:
    _atomic_write(path, json.dumps(value, ensure_ascii=False, separators=(",", ":")).encode("utf-8"))

def remove(path: Path) -> None:
    path.unlink(missing_ok=True)
