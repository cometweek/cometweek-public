"""Restructure an existing backend feature folder into the hexagonal + clean + DDD layout.

Moves files by a JSON plan and rewrites every import in backend/ that points at a moved module.
File contents are kept except for the rewritten import lines. Every layout folder is always created,
except tests/, which is created only when the plan moves a test into it. data/ is never created.
Folders outside the layout are deleted once only blank .py files are left in them. A leftover file with
content is kept (KEEP) unless the plan lists it in "delete". The target's own __init__.py always stays.
Dry run by default; pass --apply to change files.

Plan (paths relative to the target folder), from a file or "-" for stdin:
    {"moves": {"controller/mail_controller.py": "adapter/inbound/api/v1/router/mail_router.py"},
     "delete": ["old/notes.txt"]}
"moves" may be empty ({}) to only add missing folders and clean up; "delete" is optional.

--check only reports internal imports in backend/ whose module does not exist.
"""

from __future__ import annotations

import argparse
import ast
import codecs
import json
import shutil
import subprocess
import sys
from pathlib import Path

SKIPPED_DIRS = {".git", ".venv", "venv", "__pycache__", "node_modules"}
MAX_LINE = 100

# Same folders as tweek-clean. Anything else in the target is an old folder (tests/ only while it is blank).
LAYOUT_DIRS = (
    "adapter/inbound/agent",
    "adapter/inbound/api/v1/presenter",
    "adapter/inbound/api/v1/router",
    "adapter/inbound/api/v1/schema",
    "adapter/inbound/api/v1/view_model",
    "adapter/outbound/mapper",
    "adapter/outbound/orm",
    "adapter/outbound/repositories",
    "domain/constants",
    "domain/entities",
    "domain/strategies",
    "domain/vos",
    "use_cases/dtos",
    "use_cases/interactors",
    "use_cases/ports/input",
    "use_cases/ports/output",
    "use_cases/services",
)
TESTS_DIR = "tests"


def is_link(path: Path) -> bool:
    is_junction = getattr(path, "is_junction", None)
    return path.is_symlink() or bool(is_junction and is_junction())


def project_root() -> Path:
    for candidate in Path(__file__).resolve().parents:
        if (candidate / ".git").exists():
            return candidate
    raise ValueError("Project root (.git) not found; pass --root.")


def backend_files(root: Path) -> list[Path]:
    backend = root / "backend"
    return sorted(
        path
        for path in backend.rglob("*.py")
        if not SKIPPED_DIRS.intersection(path.relative_to(backend).parts)
    )


def module_of(root: Path, path: Path) -> str:
    parts = list(path.relative_to(root).with_suffix("").parts)
    if parts[-1] == "__init__":
        parts.pop()
    return ".".join(parts)


def canonical(root: Path, module: str | None) -> tuple[str | None, bool]:
    """Return (backend.* module, written without the backend. prefix) for internal modules, else (None, False)."""
    if not module:
        return None, False
    first = module.split(".")[0]
    if first == "backend":
        return module, False
    if (root / "backend" / first).is_dir() or (root / "backend" / f"{first}.py").is_file():
        return f"backend.{module}", True
    return None, False


def resolve_relative(importer: str, is_package: bool, level: int, module: str | None) -> str:
    parts = importer.split(".") if is_package else importer.split(".")[:-1]
    if level - 1 > len(parts) - 1:
        raise ValueError("relative import beyond top-level package")
    if level > 1:
        parts = parts[: len(parts) - (level - 1)]
    base = ".".join(parts)
    return f"{base}.{module}" if module else base


def relative_from(importer: str, is_package: bool, target: str) -> str | None:
    package = importer.split(".") if is_package else importer.split(".")[:-1]
    parts = target.split(".")
    common = 0
    while common < min(len(package), len(parts)) and package[common] == parts[common]:
        common += 1
    if common == 0:
        return None
    return "." * (len(package) - common + 1) + ".".join(parts[common:])


def module_exists(root: Path, module: str) -> bool:
    path = root.joinpath(*module.split("."))
    return path.with_suffix(".py").is_file() or path.is_dir()


def format_import(module_text: str, names: list[str], indent: str, eol: str) -> str:
    line = f"from {module_text} import {', '.join(names)}"
    if len(indent) + len(line) <= MAX_LINE or names == ["*"]:
        return indent + line
    body = "".join(f"{indent}    {name},{eol}" for name in names)
    return f"{indent}from {module_text} import ({eol}{body}{indent})"


def line_ending(line: str) -> str:
    if line.endswith("\r\n"):
        return "\r\n"
    return "\n" if line.endswith("\n") else ""


class Rewriter:
    def __init__(self, root: Path, module_map: dict[str, str]):
        self.root = root
        self.module_map = module_map
        self.import_changes: list[str] = []
        self.manual: list[str] = []
        self.notes: list[str] = []

    def rewrite(self, old_path: Path, new_path: Path) -> tuple[str, bool] | None:
        """Return (new text, had BOM) when the file must be written, else None."""
        raw = old_path.read_bytes()
        has_bom = raw.startswith(codecs.BOM_UTF8)
        text = raw[len(codecs.BOM_UTF8):].decode("utf-8") if has_bom else raw.decode("utf-8")
        tree = ast.parse(text, filename=str(old_path))
        lines = text.splitlines(keepends=True)
        is_package = old_path.name == "__init__.py"
        importer_old = module_of(self.root, old_path)
        importer_new = module_of(self.root, new_path)
        label = old_path.relative_to(self.root)
        edits: list[tuple[int, int, str]] = []

        nodes = sorted(
            (node for node in ast.walk(tree) if isinstance(node, (ast.Import, ast.ImportFrom))),
            key=lambda node: node.lineno,
        )
        for node in nodes:
            if isinstance(node, ast.Import):
                for alias in node.names:
                    base, _ = canonical(self.root, alias.name)
                    if base in self.module_map:
                        self.manual.append(f"{label}:{node.lineno} 'import {alias.name}' (수동 수정 필요)")
                continue
            new_text = self._rewrite_from(node, importer_old, importer_new, is_package, old_path != new_path)
            if new_text is None:
                continue
            start, end = node.lineno - 1, node.end_lineno - 1
            prefix = lines[start].encode("utf-8")[: node.col_offset].decode("utf-8")
            tail = lines[end].encode("utf-8")[node.end_col_offset:].decode("utf-8").strip()
            if prefix.strip() or (tail and not tail.startswith("#")):
                self.manual.append(f"{label}:{node.lineno} 한 줄에 다른 코드가 있는 import (수동 수정 필요)")
                continue
            if any("#" in line for line in lines[start:end]):
                self.notes.append(f"{label}:{node.lineno} 여러 줄 import 안의 주석이 빠짐")
            eol = line_ending(lines[end]) or line_ending(lines[start]) or "\n"
            statements = [format_import(module_text, names, prefix, eol) for module_text, names in new_text]
            comment = f"  {tail}" if tail else ""
            replacement = eol.join(statements) + comment + line_ending(lines[end])
            old_statement = "".join(lines[start:end + 1]).strip()
            self.import_changes.append(f"{label}:{node.lineno}\n      - {old_statement}\n      + {replacement.strip()}")
            edits.append((start, end, replacement))

        if old_path != new_path and "__file__" in text:
            self.notes.append(f"{label} 가 __file__ 기준 경로를 씀: 이동 후 데이터 경로가 맞는지 확인 필요")
        if not edits:
            return None
        for start, end, replacement in sorted(edits, reverse=True):
            lines[start:end + 1] = [replacement]
        return "".join(lines), has_bom

    def _rewrite_from(
        self, node: ast.ImportFrom, importer_old: str, importer_new: str, is_package: bool, importer_moved: bool
    ) -> list[tuple[str, list[str]]] | None:
        if node.level:
            try:
                base = resolve_relative(importer_old, is_package, node.level, node.module)
            except ValueError:
                return None
            short = False
        else:
            base, short = canonical(self.root, node.module)
            if base is None:
                return None

        changed = bool(node.level) and importer_moved
        groups: dict[str, list[str]] = {}
        for alias in node.names:
            full = f"{base}.{alias.name}"
            if alias.name != "*" and full in self.module_map:
                new_base, _, new_name = self.module_map[full].rpartition(".")
                asname = alias.asname or (alias.name if new_name != alias.name else None)
                changed = changed or new_base != base or new_name != alias.name
            else:
                new_base = self.module_map.get(base, base)
                new_name, asname = alias.name, alias.asname
                changed = changed or new_base != base
            groups.setdefault(new_base, []).append(f"{new_name} as {asname}" if asname else new_name)
        if not changed:
            return None

        result: list[tuple[str, list[str]]] = []
        for new_base, names in groups.items():
            module_text = relative_from(importer_new, is_package, new_base) if node.level else None
            if module_text is None:
                module_text = new_base.removeprefix("backend.") if short else new_base
            result.append((module_text, names))
        return result


def check_imports(root: Path) -> list[str]:
    broken: list[str] = []
    for path in backend_files(root):
        try:
            tree = ast.parse(path.read_bytes().decode("utf-8-sig"), filename=str(path))
        except (SyntaxError, UnicodeDecodeError) as error:
            broken.append(f"{path.relative_to(root)}: 파싱 실패 ({error})")
            continue
        importer = module_of(root, path)
        is_package = path.name == "__init__.py"
        for node in ast.walk(tree):
            modules: list[str] = []
            if isinstance(node, ast.ImportFrom):
                if node.level:
                    try:
                        modules.append(resolve_relative(importer, is_package, node.level, node.module))
                    except ValueError:
                        broken.append(f"{path.relative_to(root)}:{node.lineno} 최상위 패키지를 넘는 상대 import")
                else:
                    base, _ = canonical(root, node.module)
                    modules.extend([base] if base else [])
            elif isinstance(node, ast.Import):
                for alias in node.names:
                    base, _ = canonical(root, alias.name)
                    modules.extend([base] if base else [])
            for module in modules:
                if not module_exists(root, module):
                    broken.append(f"{path.relative_to(root)}:{node.lineno} 없는 모듈 {module}")
    return broken


def resolve_target(root: Path, target: str) -> Path:
    backend = (root / "backend").resolve()
    path = root / target.strip().strip("/\\")
    if not path.is_dir() or is_link(path):
        raise ValueError(f"Target folder not found: {target}")
    resolved = path.resolve(strict=True)
    if not resolved.is_relative_to(backend) or resolved == backend:
        raise ValueError(f"Target must be a folder inside backend/: {target}")
    return resolved


def load_plan(plan_source: str) -> tuple[dict[str, str], list[str]]:
    text = sys.stdin.read() if plan_source == "-" else Path(plan_source).read_text(encoding="utf-8-sig")
    plan = json.loads(text)
    if not isinstance(plan, dict) or not isinstance(plan.get("moves"), dict):
        raise ValueError('Plan needs a "moves" object.')
    deletes = plan.get("delete", [])
    if not isinstance(deletes, list) or not all(isinstance(item, str) for item in deletes):
        raise ValueError('"delete" must be a list of file paths.')
    return plan["moves"], deletes


def load_deletes(target: Path, raw_deletes: list[str], moves: dict[Path, Path]) -> set[Path]:
    """Files with content that the user approved for deletion."""
    layout = layout_paths(target, moves)
    deletes: set[Path] = set()
    for text in raw_deletes:
        relative = Path(text)
        path = target / relative
        if relative.is_absolute() or ".." in relative.parts or SKIPPED_DIRS.intersection(relative.parts):
            raise ValueError(f"Plan paths must stay inside the target: {text}")
        if not path.is_file() or is_link(path) or not path.resolve().is_relative_to(target):
            raise ValueError(f"File to delete not found: {text}")
        if path in moves or path == target / "__init__.py":
            raise ValueError(f"File cannot be deleted: {text}")
        if path.parent != target and path.parent in layout:
            raise ValueError(f"Files in the new layout are not deleted: {text}")
        deletes.add(path)
    return deletes


def has_content(folder: Path) -> bool:
    return any(
        path.is_file() and "__pycache__" not in path.parts and (path.suffix != ".py" or path.read_bytes().strip())
        for path in folder.rglob("*")
    )


def layout_paths(target: Path, moves: dict[Path, Path]) -> set[Path]:
    """The target, every layout folder and the folders above them; tests/ only when it is needed."""
    paths = {target}
    tests = target / TESTS_DIR
    if any(path.is_relative_to(tests) for path in moves.values()) or (tests.is_dir() and has_content(tests)):
        paths.add(tests)
    for relative in LAYOUT_DIRS:
        current = target
        for part in Path(relative).parts:
            current = current / part
            paths.add(current)
    return paths


def imported_modules(root: Path, sources: dict[Path, tuple[Path, str]]) -> set[str]:
    """Every internal module the given files import after the rewrite."""
    modules: set[str] = set()
    for new_path, text in sources.values():
        importer, is_package = module_of(root, new_path), new_path.name == "__init__.py"
        for node in ast.walk(ast.parse(text, filename=str(new_path))):
            if isinstance(node, ast.Import):
                modules.update(base for alias in node.names if (base := canonical(root, alias.name)[0]))
            elif isinstance(node, ast.ImportFrom):
                if node.level:
                    try:
                        base = resolve_relative(importer, is_package, node.level, node.module)
                    except ValueError:
                        continue
                else:
                    base, _ = canonical(root, node.module)
                if base:
                    modules.add(base)
                    modules.update(f"{base}.{alias.name}" for alias in node.names)
    return modules


class Cleaner:
    """Collect old folders and files to delete; nothing is touched here."""

    def __init__(self, root: Path, target: Path, moves: dict[Path, Path], approved: set[Path], used: set[str]):
        self.root = root
        self.target = target
        self.layout = layout_paths(target, moves)
        self.moves = moves
        self.approved = approved
        self.used = used
        self.files: list[Path] = []
        self.folders: list[Path] = []
        self.kept: list[str] = []
        self._sweep(target)

    def _blocker(self, path: Path) -> str | None:
        """Why the file or folder tree has to stay, or None when it can go."""
        if is_link(path):
            return "링크"
        if path in self.moves or path.name == "__pycache__":
            return None
        module = module_of(self.root, path) if path.suffix == ".py" or path.is_dir() else None
        if module and any(name == module or name.startswith(f"{module}.") for name in self.used):
            return "아직 import하는 코드가 있음"
        if path.is_dir():
            for child in sorted(path.iterdir()):
                reason = self._blocker(child)
                if reason:
                    return reason if " <- " in reason else f"{reason} <- {child.relative_to(self.root)}"
            return None
        if path in self.approved or (path.suffix == ".py" and not path.read_bytes().strip()):
            return None
        return "내용이 있는 파일"

    def _delete_tree(self, folder: Path) -> None:
        for child in sorted(folder.iterdir()):
            if child.is_dir() and child.name != "__pycache__":
                self._delete_tree(child)
            elif child.is_file() and child not in self.moves:
                self.files.append(child)
        self.folders.append(folder)

    def _sweep(self, folder: Path) -> None:
        for child in sorted(folder.iterdir()):
            if child.name == "__pycache__" or child in self.moves:
                continue
            if child.is_dir() and child in self.layout:
                self._sweep(child)
                continue
            # Files next to the layout: only the target's own level is cleaned, packages keep __init__.py.
            if child.is_file() and (child.name == "__init__.py" or folder != self.target):
                if child in self.approved:
                    self._keep_or_delete_file(child)
                continue
            if child.is_file():
                self._keep_or_delete_file(child)
                continue
            reason = self._blocker(child)
            if reason is None:
                self._delete_tree(child)
                continue
            self.kept.append(f"{child.relative_to(self.root)} ({reason})")
            touched = [path for path in (*self.moves, *self.approved) if path.is_relative_to(child)]
            if touched and not is_link(child):
                self._sweep(child)

    def _keep_or_delete_file(self, path: Path) -> None:
        reason = self._blocker(path)
        if reason is None:
            self.files.append(path)
        else:
            self.kept.append(f"{path.relative_to(self.root)} ({reason})")

    def apply(self) -> None:
        for path in self.files:
            path.unlink()
        for folder in self.folders:
            cache = folder / "__pycache__"
            if cache.is_dir() and not is_link(cache):
                shutil.rmtree(cache)
            folder.rmdir()  # Fails instead of deleting anything that was not listed.


def load_moves(root: Path, target: Path, raw_moves: dict[str, str]) -> dict[Path, Path]:
    moves: dict[Path, Path] = {}
    for source_text, destination_text in raw_moves.items():
        source = target / source_text
        destination = target / destination_text
        for relative in (Path(source_text), Path(destination_text)):
            if relative.is_absolute() or ".." in relative.parts or SKIPPED_DIRS.intersection(relative.parts):
                raise ValueError(f"Plan paths must stay inside the target: {relative}")
        if not source.is_file() or is_link(source):
            raise ValueError(f"Source file not found: {source.relative_to(root)}")
        if source.name == "__init__.py":
            raise ValueError(f"__init__.py is not moved: {source.relative_to(root)}")
        if source == destination:
            continue
        if destination.exists() or destination in moves.values():
            raise ValueError(f"Destination already exists or is used twice: {destination.relative_to(root)}")
        if destination.suffix != source.suffix:
            raise ValueError(f"Extension must not change: {source_text} -> {destination_text}")
        if source.suffix == ".py":
            stem = destination.stem
            if not (stem.isidentifier() and stem.islower()) or destination.with_suffix("").is_dir():
                raise ValueError(f"Destination must be a free snake_case module name: {destination_text}")
        for folder in Path(destination_text).parent.parts:
            if not folder.isidentifier():
                raise ValueError(f"Folder names must be identifiers: {destination_text}")
        moves[source] = destination
    return moves


def package_dirs(root: Path, folders: list[Path]) -> list[Path]:
    """Every folder from backend/ down to each given folder, parents first."""
    backend = root / "backend"
    directories: list[Path] = []
    for folder in folders:
        current = backend
        for part in folder.relative_to(backend).parts:
            current = current / part
            if current not in directories:
                directories.append(current)
    return directories


def git_move(root: Path, source: Path, destination: Path) -> str:
    destination.parent.mkdir(parents=True, exist_ok=True)
    result = subprocess.run(
        ["git", "mv", "--", str(source), str(destination)], cwd=root, capture_output=True, text=True
    )
    if result.returncode == 0:
        return "git mv"
    source.rename(destination)
    return "rename"


def main() -> int:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("--target", help="Project-relative feature folder under backend/")
    parser.add_argument("--plan", help='Plan JSON file, or "-" for stdin')
    parser.add_argument("--apply", action="store_true", help="Change files (default: dry run)")
    parser.add_argument("--check", action="store_true", help="Only report broken internal imports")
    parser.add_argument("--root", type=Path, help="Explicit project root (optional for standalone testing)")
    args = parser.parse_args()
    try:
        root = (args.root if args.root is not None else project_root()).resolve(strict=True)
        if not (root / "backend").is_dir():
            raise ValueError("Project root must contain backend/.")
        if args.check:
            broken = check_imports(root)
            for line in broken:
                print(f"BROKEN  {line}")
            print(f"Check: {len(broken)} broken internal import(s).")
            return 1 if broken else 0
        if not args.target or not args.plan:
            raise ValueError("--target and --plan are required (or use --check).")

        target = resolve_target(root, args.target)
        raw_moves, raw_deletes = load_plan(args.plan)
        moves = load_moves(root, target, raw_moves)
        approved = load_deletes(target, raw_deletes, moves)
        module_map = {
            module_of(root, source): module_of(root, destination)
            for source, destination in moves.items()
            if source.suffix == ".py"
        }
        rewriter = Rewriter(root, module_map)
        writes: dict[Path, tuple[Path, str, bool]] = {}
        for path in backend_files(root):
            new_path = moves.get(path, path)
            rewritten = rewriter.rewrite(path, new_path)
            if rewritten is not None:
                text, has_bom = rewritten
                ast.parse(text, filename=str(new_path))
                writes[path] = (new_path, text, has_bom)

        directories = package_dirs(
            root, [path.parent for path in moves.values()] + [target / relative for relative in LAYOUT_DIRS]
        )
        for directory in directories:
            if is_link(directory) or (directory.exists() and not directory.is_dir()):
                raise ValueError(f"Directory conflict: {directory.relative_to(root)}")
        new_inits = [directory / "__init__.py" for directory in directories if not (directory / "__init__.py").exists()]
        sources = {
            path: writes[path][:2] if path in writes else (moves.get(path, path), path.read_bytes().decode("utf-8-sig"))
            for path in backend_files(root)
            if path not in approved
        }
        cleaner = Cleaner(root, target, moves, approved, imported_modules(root, sources))

        print(f"Target: {target.relative_to(root)} ({'APPLY' if args.apply else 'DRY RUN'})")
        for source, destination in moves.items():
            print(f"MOVE    {source.relative_to(target)} -> {destination.relative_to(target)}")
        for init in new_inits:
            print(f"INIT    {init.relative_to(root)}")
        for change in rewriter.import_changes:
            print(f"IMPORT  {change}")
        for line in rewriter.manual:
            print(f"MANUAL  {line}")
        for line in rewriter.notes:
            print(f"NOTE    {line}")
        for path in cleaner.files:
            print(f"DELETE  {path.relative_to(root)}{' (내용 있음, 승인 필요)' if path in approved else ''}")
        for folder in cleaner.folders:
            print(f"DELETE  {folder.relative_to(root)}{chr(92)} (폴더)")
        for line in cleaner.kept:
            print(f"KEEP    {line}")
        print(
            f"Summary: {len(moves)} move(s), {len(rewriter.import_changes)} import(s), "
            f"{len(new_inits)} __init__.py, {len(rewriter.manual)} manual, "
            f"{len(cleaner.files)} file(s) and {len(cleaner.folders)} folder(s) to delete, {len(cleaner.kept)} kept."
        )
        if not args.apply:
            print("Dry run only. Re-run with --apply after approval.")
            return 0

        for init in new_inits:
            init.parent.mkdir(parents=True, exist_ok=True)
            with init.open("x", encoding="utf-8", newline="\n"):
                pass
        for source, destination in moves.items():
            git_move(root, source, destination)
        for new_path, text, has_bom in writes.values():
            new_path.write_bytes((codecs.BOM_UTF8 if has_bom else b"") + text.encode("utf-8"))
        cleaner.apply()
        print("Applied.")
        return 0
    except (ValueError, OSError, SyntaxError, UnicodeDecodeError, json.JSONDecodeError) as error:
        print(f"ERROR: {error}", file=sys.stderr)
        return 1


if __name__ == "__main__":
    raise SystemExit(main())
