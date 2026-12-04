"""Linux command execution with bounded runtime and output."""
from __future__ import annotations
import subprocess

MAX_SECONDS = 1800
MAX_OUTPUT = 30000

def execute(command: str, timeout: int = MAX_SECONDS) -> tuple[str, int]:
    if not isinstance(command, str) or not command.strip():
        return "Rejected malformed empty command.", 125
    try:
        result = subprocess.run(
            ["bash", "--noprofile", "--norc", "-c", command],
            stdin=subprocess.DEVNULL, capture_output=True, text=True,
            encoding="utf-8", errors="replace", timeout=timeout, check=False,
        )
        output = result.stdout
        if result.stderr:
            output += ("\n" if output else "") + result.stderr
        return output[-MAX_OUTPUT:], result.returncode
    except subprocess.TimeoutExpired as exc:
        output = exc.stdout or ""
        if isinstance(output, bytes):
            output = output.decode("utf-8", "replace")
        message = str(output) + "\nCommand timed out; process was terminated."
        return message[-MAX_OUTPUT:], 124
    except OSError as exc:
        return f"Could not start Bash: {exc}", 127
