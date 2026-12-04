#!/usr/bin/env python3
"""Linux entry point for MMD Remote Agent. Windows uses main.py."""
from linux_agent_core.runtime import main

if __name__ == "__main__":
    raise SystemExit(main())
