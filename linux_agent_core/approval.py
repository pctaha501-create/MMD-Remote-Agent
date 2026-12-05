"""Explicit, local command approval."""
from __future__ import annotations
import sys
import textwrap

def approve_locally(job: dict) -> str | None:
    if not sys.stdin.isatty():
        return None
    command = str(job.get("command", ""))
    print("\n" + "=" * 72)
    print("MMD REMOTE AGENT — COMMAND APPROVAL")
    print("Job:", job.get("id", "unknown"))
    print("-" * 72)
    for line in textwrap.wrap(command, width=68, replace_whitespace=False) or [""]:
        print(line)
    print("-" * 72)
    try:
        answer = input("Type YES to execute; anything else rejects: ").strip()
    except EOFError:
        return None
    return "approve" if answer == "YES" else "reject"
