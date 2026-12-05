"""Crash-safe one-job journal and result outbox."""
from __future__ import annotations
import time
from . import config

def pending() -> dict | None:
    value = config.read_json(config.PENDING_FILE)
    if value is not None and (not isinstance(value.get("id"), str) or not isinstance(value.get("output"), str) or not isinstance(value.get("exit_code"), int)):
        raise ValueError("Pending-result journal is malformed; preserving it for manual recovery.")
    return value

def save_pending(value: dict) -> None:
    if not isinstance(value.get("id"), str) or not isinstance(value.get("output"), str) or not isinstance(value.get("exit_code"), int):
        raise ValueError("Refusing to persist an invalid command result.")
    config.write_json(config.PENDING_FILE, value)

def clear_pending() -> None:
    config.remove(config.PENDING_FILE)

def quarantine(prefix: str = "rejected-result"):
    path = config.PENDING_FILE.with_name(f"{prefix}-{time.time_ns()}.json")
    config.PENDING_FILE.replace(path)
    return path

def begin(job_id: str) -> None:
    config.write_json(config.ACTIVE_FILE, {"id":job_id, "state":"executing"})

def finish() -> None:
    config.remove(config.ACTIVE_FILE)

def recover_interrupted() -> bool:
    active = config.read_json(config.ACTIVE_FILE)
    if active is None:
        return False
    if pending() is None:
        job_id = active.get("id")
        if not isinstance(job_id, str):
            raise ValueError("Interrupted-job journal is malformed; preserving it.")
        save_pending({
            "id":job_id,
            "output":"Agent restarted while this command was executing. Its outcome is unknown; the command was NOT run again to avoid duplicate side effects.",
            "exit_code":125,
        })
    finish()
    return True
