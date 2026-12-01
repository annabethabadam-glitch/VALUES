#!/usr/bin/env python3
"""Validate the planning pack, not application behavior; standard library only."""
from pathlib import Path
import re
import sys
from urllib.parse import unquote, urlsplit

ROOT = Path(__file__).resolve().parents[1]
REQUIRED = (
    "project-overview.md", "architecture.md", "product-requirements.md",
    "database-schema.md", "api-documentation.md", "code-standards.md",
    "ui-rules.md", "security-guidelines.md", "storage-architecture.md",
    "testing-strategy.md", "deployment-guide.md", "build-plan.md",
    "progress-tracker.md", "sprint-backlog.md", "product-backlog.md",
    "sentry-configuration.md", "reference-research.md",
)
SCOPE_DIRS = (
    "src/app", "src/components", "src/modules", "src/platform",
    "prisma/migrations", "workers/file-processing",
    "tests/unit", "tests/integration", "tests/e2e",
)


def validate(root: Path) -> list[str]:
    errors = []
    for name in REQUIRED:
        path = root / "docs" / name
        if not path.is_file():
            errors.append(f"Missing required document: docs/{name}")
            continue
        text = path.read_text(encoding="utf-8")
        if not text.startswith("# ") or len(text.split()) < 80:
            errors.append(f"Missing title or substantive content: docs/{name}")
        if text.count("```") % 2:
            errors.append(f"Unbalanced code fences: docs/{name}")
    overview = root / "docs" / "project-overview.md"
    if overview.is_file():
        text = overview.read_text(encoding="utf-8")
        for name in REQUIRED:
            if name != "project-overview.md" and f"]({name})" not in text:
                errors.append(f"Review index omits {name}")
        for number in range(1, 11):
            if f"D{number:02}" not in text:
                errors.append(f"Missing decision D{number:02}")
    for directory in SCOPE_DIRS:
        path = root / directory / "README.md"
        if not path.is_file() or "not implemented" not in path.read_text().lower():
            errors.append(f"Missing honest scope marker: {directory}/README.md")
    files = [root / "README.md", *sorted((root / "docs").glob("*.md"))]
    for path in files:
        if not path.is_file():
            errors.append(f"Missing file: {path.relative_to(root)}")
            continue
        text = path.read_text(encoding="utf-8")
        # Inline Markdown links only; remote URLs and anchors are intentionally not fetched.
        for target in re.findall(r"\[[^\]]*\]\(([^\s)]+)\)", text):
            parsed = urlsplit(target)
            if parsed.scheme or parsed.netloc or not parsed.path:
                continue
            linked = (path.parent / unquote(parsed.path)).resolve()
            if not linked.is_relative_to(root.resolve()) or not linked.exists():
                errors.append(f"Broken/escaping link in {path.relative_to(root)}: {target}")
    return errors


def main() -> int:
    errors = validate(ROOT)
    if errors:
        print("Planning checks failed:\n- " + "\n- ".join(errors), file=sys.stderr)
        return 1
    print(f"PASS: {len(REQUIRED)} planning documents, review index, D01–D10, "
          f"{len(SCOPE_DIRS)} scope markers and local Markdown links.")
    print("Not checked: remote links, application code or runtime integrations.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
