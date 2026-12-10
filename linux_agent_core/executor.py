"""Linux command execution with bounded runtime and output."""
from __future__ import annotations
import os
import signal
import subprocess

MAX_SECONDS = 1800
MAX_OUTPUT = 30000

def _kill_group(process: subprocess.Popen) -> None:
    try:
        os.killpg(process.pid, signal.SIGKILL)
    except ProcessLookupError:
        pass

def execute(command: str, timeout: int = MAX_SECONDS) -> tuple[str, int]:
    if not isinstance(command, str) or not command.strip():
        return "Rejected malformed empty command.", 125
    try:
        # A new session has no terminal, so password prompts fail instead of hanging.
        process = subprocess.Popen(
            ["bash", "--noprofile", "--norc", "-c", command],
            stdin=subprocess.DEVNULL, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
            text=True, encoding="utf-8", errors="replace", start_new_session=True,
        )
    except OSError as exc:
        return f"Could not start Bash: {exc}", 127
    timed_out = False
    try:
        stdout, stderr = process.communicate(timeout=timeout)
    except subprocess.TimeoutExpired:
        # Kill the children too: they hold the output pipes open.
        timed_out = True
        _kill_group(process)
        try:
            stdout, stderr = process.communicate(timeout=5)
        except subprocess.TimeoutExpired:
            stdout, stderr = "", ""
    except BaseException:
        _kill_group(process)
        raise
    output = stdout
    if stderr:
        output += ("\n" if output else "") + stderr
    if timed_out:
        return (output + "\nCommand timed out; process was terminated.")[-MAX_OUTPUT:], 124
    return output[-MAX_OUTPUT:], process.returncode
