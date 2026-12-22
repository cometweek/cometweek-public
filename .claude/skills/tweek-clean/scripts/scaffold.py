"""Scaffold the hexagonal + clean + DDD feature layout (titanic/seoul pattern) into a feature folder.

The feature name is the target folder name, e.g. backend/spokes/abc -> abc.
- data/ and tests/ are created only with --with-data / --with-tests.
- Every folder from backend/ down to each leaf gets an empty __init__.py.
- Each new module gets a PascalCase class skeleton with a default __init__ (abc_input_dto.py -> AbcInputDto).
- *_controller.py files stay empty (.claude/rules/naming_convention.md).
- Files with content are never modified; empty .py files get the skeleton.
"""

from __future__ import annotations

import argparse
import ast
import sys
from pathlib import Path

# Folder (relative to the feature) -> module names, "{f}" is the feature name.
LAYOUT: dict[str, tuple[str, ...]] = {
    "adapter/inbound/agent": ("{f}_agent_controller", "{f}_agent_presenter", "{f}_intent_keywords"),
    "adapter/inbound/api/v1/presenter": ("{f}_presenter",),
    "adapter/inbound/api/v1/router": ("{f}_router",),
    "adapter/inbound/api/v1/schema": ("{f}_schema",),
    "adapter/inbound/api/v1/view_model": ("{f}_view_model",),
    "adapter/outbound/mapper": ("{f}_mapper",),
    "adapter/outbound/orm": ("{f}_orm",),
    "adapter/outbound/repositories": ("supabase_{f}_repository",),
    "domain/constants": (),
    "domain/entities": ("{f}_entity",),
    "domain/strategies": (),
    "domain/vos": (),
    "use_cases/dtos": ("{f}_input_dto", "{f}_output_dto"),
    "use_cases/interactors": ("{f}_interactor",),
    "use_cases/ports/input": ("{f}_use_case",),
    "use_cases/ports/output": ("{f}_repository_port",),
    "use_cases/services": ("{f}_service",),
}

SKIPPED_DIRS = {".git", ".venv", "venv", "__pycache__", "node_modules"}


def is_link(path: Path) -> bool:
    """Symlinks and Windows junctions are refused so writes never escape the project."""
    is_junction = getattr(path, "is_junction", None)
    return path.is_symlink() or bool(is_junction and is_junction())


def project_root() -> Path:
    """Walk up from this script to the folder that contains .git."""
    for candidate in Path(__file__).resolve().parents:
        if (candidate / ".git").exists():
            return candidate
    raise ValueError("Project root (.git) not found; pass --root.")


def resolve_target(root: Path, target: str) -> Path:
    """Accept an existing project-relative folder path, or a folder name that is unique under backend/."""
    backend = root / "backend"
    direct = root / target
    if direct.is_dir():
        candidates = [direct]
    else:
        candidates = [
            path
            for path in backend.rglob(target)
            if path.is_dir() and not SKIPPED_DIRS.intersection(path.relative_to(root).parts)
        ]
    if not candidates:
        raise ValueError(f"Target folder not found (create the feature folder first): {target}")
    if len(candidates) > 1:
        listed = ", ".join(str(path.relative_to(root)) for path in candidates)
        raise ValueError(f"Target name is ambiguous ({listed}); pass a project-relative path.")
    resolved = candidates[0].resolve(strict=True)
    if is_link(candidates[0]) or not resolved.is_relative_to(backend.resolve()) or resolved == backend.resolve():
        raise ValueError(f"Target must be a real folder inside backend/: {target}")
    if SKIPPED_DIRS.intersection(resolved.relative_to(root).parts):
        raise ValueError(f"Target is inside an excluded folder: {target}")
    if not resolved.name.isidentifier() or not resolved.name.islower():
        raise ValueError(f"Feature folder name must be a snake_case identifier: {resolved.name}")
    return resolved


def to_pascal_case(stem: str) -> str:
    return "".join(part[:1].upper() + part[1:] for part in stem.split("_") if part)


def skeleton(stem: str) -> str:
    if stem.endswith("_controller"):
        return ""
    return f"class {to_pascal_case(stem)}:\n\n    def __init__(self):\n        pass\n"


def build_plan(root: Path, target: Path, extras: tuple[str, ...] = ()) -> tuple[list[Path], dict[Path, str]]:
    feature = target.name
    backend = (root / "backend").resolve()

    # Packages: backend/ down to the target, then the target down to each leaf, parents first.
    directories: list[Path] = [backend]
    for part in target.relative_to(backend).parts:
        directories.append(directories[-1] / part)
    plan: dict[Path, str] = {}
    for relative, modules in {**LAYOUT, **dict.fromkeys(extras, ())}.items():
        current = target
        for part in Path(relative).parts:
            current = current / part
            if current not in directories:
                directories.append(current)
        for module in modules:
            stem = module.format(f=feature)
            plan[current / f"{stem}.py"] = skeleton(stem)
    init_plan = {directory / "__init__.py": "" for directory in directories}
    return directories, {**init_plan, **plan}


def scaffold(root: Path, target: Path, extras: tuple[str, ...] = ()) -> tuple[list[Path], list[Path], list[Path]]:
    created: list[Path] = []
    filled: list[Path] = []
    preserved: list[Path] = []
    directories, plan = build_plan(root, target, extras)

    # Validate everything before touching the filesystem.
    for directory in directories:
        if is_link(directory) or (directory.exists() and not directory.is_dir()):
            raise ValueError(f"Directory conflict: {directory}")
    for path, source in plan.items():
        if is_link(path) or (path.exists() and not path.is_file()):
            raise ValueError(f"File conflict: {path}")
        ast.parse(source, filename=str(path))

    for directory in directories:
        directory.mkdir(exist_ok=True)
    for path, source in plan.items():
        if path.exists():
            # Existing empty module from before the rule: give it the same skeleton.
            if source and not path.read_text(encoding="utf-8-sig").strip():
                path.write_text(source, encoding="utf-8", newline="\n")
                filled.append(path)
            else:
                preserved.append(path)
            continue
        # Exclusive creation: never truncate an existing file.
        try:
            with path.open("x", encoding="utf-8", newline="\n") as handle:
                handle.write(source)
            created.append(path)
        except FileExistsError:
            preserved.append(path)
    return created, filled, preserved


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--target", required=True, help="Existing project-relative path or unique folder name under backend/")
    parser.add_argument("--with-data", action="store_true", help="Also create data/ (only when there is a dataset)")
    parser.add_argument("--with-tests", action="store_true", help="Also create tests/ (only when there is something to test)")
    parser.add_argument("--root", type=Path, help="Explicit project root (optional for standalone testing)")
    args = parser.parse_args()
    try:
        root = (args.root if args.root is not None else project_root()).resolve(strict=True)
        if not (root / "backend").is_dir():
            raise ValueError("Project root must contain backend/.")
        target = resolve_target(root, args.target.strip().strip("/\\"))
        extras = tuple(name for name, wanted in (("data", args.with_data), ("tests", args.with_tests)) if wanted)
        created, filled, preserved = scaffold(root, target, extras)
        print(f"Target: {target.relative_to(root)} (feature: {target.name})")
        for path in created:
            print(f"CREATED    {path.relative_to(root)}")
        for path in filled:
            print(f"FILLED     {path.relative_to(root)} (empty file got the class skeleton)")
        for path in preserved:
            print(f"PRESERVED  {path.relative_to(root)}")
        print(f"Done: {len(created)} created, {len(filled)} filled, {len(preserved)} preserved.")
        return 0
    except (ValueError, OSError, UnicodeDecodeError) as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
