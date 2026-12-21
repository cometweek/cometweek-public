"""Apply .claude/rules/naming_convention.md to empty .py files under backend/.

- Empty .py file -> PascalCase class skeleton (controllers and __init__.py are skipped).
- Folder of an empty .py file without __init__.py -> add an empty __init__.py (not in controller folders).
- Files that already have content are never touched.

Used two ways:
- PostToolUse hook (stdin JSON) for files Claude writes.
- Watcher for files created in an editor: python .claude/hooks/naming_convention.py --watch
"""
import json
import os
import sys
import time
from datetime import datetime
from pathlib import Path

PROJECT_ROOT = Path(__file__).resolve().parents[2]
BACKEND_ROOT = PROJECT_ROOT / "backend"
SKIP_DIRS = {"venv", ".venv", "__pycache__", "node_modules", ".git"}
INTERVAL_SECONDS = 1.0


def to_pascal_case(stem: str) -> str:
    return "".join(part[:1].upper() + part[1:] for part in stem.split("_") if part)


def apply_rule(path: Path) -> list[str]:
    """Apply the rule to one file and return a message for each change made."""
    path = path.resolve()
    if path.suffix != ".py" or path.name == "__init__.py" or not path.is_file():
        return []
    if not path.is_relative_to(BACKEND_ROOT) or SKIP_DIRS.intersection(path.relative_to(BACKEND_ROOT).parts):
        return []
    if path.read_text(encoding="utf-8-sig").strip():
        return []

    messages = []
    init_path = path.parent / "__init__.py"
    if path.parent != BACKEND_ROOT and path.parent.name != "controller" and not init_path.exists():
        init_path.touch()
        messages.append(f"{init_path.relative_to(PROJECT_ROOT)} 추가")
    if not path.name.endswith("_controller.py"):
        class_name = to_pascal_case(path.stem)
        path.write_text(
            f"class {class_name}:\n\n    def __init__(self):\n        pass\n",
            encoding="utf-8",
            newline="\n",
        )
        messages.append(f"{path.relative_to(PROJECT_ROOT)}에 class {class_name} 골격 추가")
    return messages


def scan_once() -> None:
    for directory, subdirectories, files in os.walk(BACKEND_ROOT):
        subdirectories[:] = [name for name in subdirectories if name not in SKIP_DIRS]
        for name in files:
            if not name.endswith(".py"):
                continue
            try:
                messages = apply_rule(Path(directory) / name)
            except (OSError, UnicodeDecodeError):
                # 저장 중이거나 잠긴 파일은 다음 검사 때 다시 본다.
                continue
            for message in messages:
                print(f"[{datetime.now():%H:%M:%S}] {message}", flush=True)


def watch() -> None:
    print(f"naming_convention: {BACKEND_ROOT} 감시 시작 (Ctrl+C로 종료)", flush=True)
    while True:
        scan_once()
        time.sleep(INTERVAL_SECONDS)


def run_hook() -> None:
    payload = json.loads(sys.stdin.buffer.read().decode("utf-8"))
    file_path = payload.get("tool_input", {}).get("file_path")
    messages = apply_rule(Path(file_path)) if file_path else []
    if messages:
        sys.stdout.buffer.write(json.dumps({
            "hookSpecificOutput": {
                "hookEventName": "PostToolUse",
                "additionalContext": "naming_convention: " + ", ".join(messages),
            },
        }, ensure_ascii=False).encode("utf-8"))


if __name__ == "__main__":
    if "--watch" in sys.argv[1:]:
        try:
            watch()
        except KeyboardInterrupt:
            pass
    else:
        run_hook()
