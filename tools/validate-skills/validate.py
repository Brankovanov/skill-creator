"""Validate the structure and local Markdown links of Agent Skills."""

import argparse
import re
import shutil
import subprocess
import sys
import unicodedata
from pathlib import Path
from urllib.parse import unquote, urlsplit

import yaml


ROOT = Path(__file__).resolve().parents[2]
ALLOWED_FIELDS = {"name", "description", "license", "compatibility", "metadata", "allowed-tools"}
LINK = re.compile(r'\[[^\]]+\]\((<[^>]+>|[^)\s]+)(?:\s+["\'][^)]*["\'])?\)')
REFERENCE = re.compile(r'^\s{0,3}\[[^\]]+\]:\s*(<[^>]+>|[^\s]+)')
INLINE_CODE = re.compile(r"(`+).*?\1")


class UniqueKeyLoader(yaml.SafeLoader):
    def construct_mapping(self, node, deep=False):
        self.flatten_mapping(node)
        seen = set()
        for key_node, _ in node.value:
            key = self.construct_object(key_node, deep=deep)
            try:
                duplicate = key in seen
                seen.add(key)
            except TypeError as exc:
                raise yaml.constructor.ConstructorError(
                    "while constructing a mapping", node.start_mark,
                    "unhashable mapping key", key_node.start_mark,
                ) from exc
            if duplicate:
                raise yaml.constructor.ConstructorError(
                    "while constructing a mapping", node.start_mark,
                    f"duplicate key: {key!r}", key_node.start_mark,
                )
        return super().construct_mapping(node, deep=deep)


def validate_metadata(data, skill_dir):
    errors = []
    if not isinstance(data, dict):
        return ["frontmatter must be a YAML mapping"]
    if any(not isinstance(key, str) for key in data):
        errors.append("frontmatter field names must be strings")
    extra = {key for key in data if isinstance(key, str)} - ALLOWED_FIELDS
    if extra:
        errors.append(f"unsupported frontmatter fields: {', '.join(sorted(extra))}")

    name = data.get("name")
    if not isinstance(name, str) or not name:
        errors.append("name must be a non-empty string")
    else:
        normalized = unicodedata.normalize("NFKC", name)
        if (
            len(normalized) > 64
            or normalized != normalized.lower()
            or normalized.startswith("-")
            or normalized.endswith("-")
            or "--" in normalized
            or not all(char.isalnum() or char == "-" for char in normalized)
        ):
            errors.append("name must be 1-64 lowercase alphanumeric characters or hyphens, without leading, trailing, or consecutive hyphens")
        if normalized != unicodedata.normalize("NFKC", skill_dir.name):
            errors.append(f"name {name!r} does not match directory {skill_dir.name!r}")

    description = data.get("description")
    if not isinstance(description, str) or not description.strip() or len(description) > 1024:
        errors.append("description must be a non-empty string of at most 1024 characters")

    if "compatibility" in data:
        compatibility = data["compatibility"]
        if not isinstance(compatibility, str) or not compatibility.strip() or len(compatibility) > 500:
            errors.append("compatibility must be a non-empty string of at most 500 characters")
    for field in ("license", "allowed-tools"):
        if field in data and not isinstance(data[field], str):
            errors.append(f"{field} must be a string")
    if "metadata" in data:
        metadata = data["metadata"]
        if not isinstance(metadata, dict) or not all(
            isinstance(key, str) and isinstance(value, str)
            for key, value in metadata.items()
        ):
            errors.append("metadata must be a mapping of strings to strings")
    return errors


def validate_links(skill_dir, markdown):
    errors = []
    try:
        lines = markdown.read_text(encoding="utf-8").splitlines()
    except (OSError, UnicodeError) as exc:
        return [f"{markdown}: cannot read Markdown: {exc}"]

    fence = None
    for number, line in enumerate(lines, 1):
        marker = re.match(r"^\s*(`{3,}|~{3,})", line)
        if marker:
            token = marker.group(1)
            if fence is None:
                fence = token
            elif token[0] == fence[0] and len(token) >= len(fence):
                fence = None
            continue
        if fence is not None:
            continue
        content = INLINE_CODE.sub("", line)
        targets = [match.group(1) for match in LINK.finditer(content)]
        reference = REFERENCE.match(content)
        if reference:
            targets.append(reference.group(1))
        for value in targets:
            target = value.strip("<>")
            if re.match(r"^[A-Za-z]:[\\/]", target):
                errors.append(f"{markdown}:{number}: absolute file path is not portable: {target}")
                continue
            try:
                parsed = urlsplit(target)
            except ValueError as exc:
                errors.append(f"{markdown}:{number}: invalid link {target!r}: {exc}")
                continue
            if parsed.scheme or parsed.netloc or not parsed.path:
                continue
            path = Path(unquote(parsed.path))
            if path.is_absolute():
                errors.append(f"{markdown}:{number}: absolute file path is not portable: {target}")
                continue
            try:
                resolved = (markdown.parent / path).resolve()
            except (OSError, RuntimeError) as exc:
                errors.append(f"{markdown}:{number}: cannot resolve link {target!r}: {exc}")
                continue
            if not resolved.is_relative_to(skill_dir.resolve()):
                errors.append(f"{markdown}:{number}: link escapes skill directory: {target}")
            elif not resolved.exists():
                errors.append(f"{markdown}:{number}: missing linked path: {target}")
    return errors


def validate_skill(skill_dir):
    errors = []
    warnings = []
    skill_md = skill_dir / "SKILL.md"
    if not skill_md.is_file():
        return [f"{skill_dir}: missing required SKILL.md"], warnings
    try:
        if not skill_md.resolve().is_relative_to(skill_dir.resolve()):
            return [f"{skill_md}: file resolves outside the skill directory"], warnings
        text = skill_md.read_text(encoding="utf-8")
    except (OSError, UnicodeError, RuntimeError) as exc:
        return [f"{skill_md}: cannot read file: {exc}"], warnings

    lines = text.splitlines()
    if len(lines) >= 500:
        warnings.append(f"{skill_md}: {len(lines)} lines; the specification recommends fewer than 500")
    if not lines or lines[0].strip() != "---":
        errors.append(f"{skill_md}: YAML frontmatter must start with ---")
    else:
        end = next((index for index in range(1, len(lines)) if lines[index].strip() == "---"), None)
        if end is None:
            errors.append(f"{skill_md}: missing closing YAML frontmatter delimiter")
        else:
            try:
                data = yaml.load("\n".join(lines[1:end]), Loader=UniqueKeyLoader)
                errors.extend(f"{skill_md}: {error}" for error in validate_metadata(data, skill_dir))
            except yaml.YAMLError as exc:
                errors.append(f"{skill_md}: invalid YAML frontmatter: {exc}")

    for markdown in sorted(skill_dir.rglob("*.md")):
        try:
            if not markdown.resolve().is_relative_to(skill_dir.resolve()):
                errors.append(f"{markdown}: file resolves outside the skill directory")
                continue
        except (OSError, RuntimeError) as exc:
            errors.append(f"{markdown}: cannot resolve file: {exc}")
            continue
        errors.extend(validate_links(skill_dir, markdown))
    return errors, warnings


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--collection", type=Path, default=ROOT / "packages" / "skills", help="directory containing skill directories")
    parser.add_argument("--skill", type=Path, action="append", default=[], help="additional skill directory to validate; may be repeated")
    args = parser.parse_args()

    if not args.collection.is_dir():
        print(f"ERROR: collection is not a directory: {args.collection}", file=sys.stderr)
        return 1
    try:
        skills = sorted(path for path in args.collection.iterdir() if path.is_dir())
    except OSError as exc:
        print(f"ERROR: cannot list collection {args.collection}: {exc}", file=sys.stderr)
        return 1
    if not skills:
        print(f"ERROR: no skill directories found in {args.collection}", file=sys.stderr)
        return 1
    targets = [(skill, True) for skill in skills] + [(skill, False) for skill in args.skill]
    reference = shutil.which("skills-ref")
    failed = False
    for skill, from_collection in targets:
        if from_collection:
            try:
                if not skill.resolve().is_relative_to(args.collection.resolve()):
                    print(f"ERROR: {skill}: skill directory resolves outside the collection", file=sys.stderr)
                    failed = True
                    continue
            except (OSError, RuntimeError) as exc:
                print(f"ERROR: {skill}: cannot resolve directory: {exc}", file=sys.stderr)
                failed = True
                continue
        errors, warnings = validate_skill(skill)
        for warning in warnings:
            print(f"WARNING: {warning}")
        for error in errors:
            print(f"ERROR: {error}", file=sys.stderr)
        if reference and not errors:
            try:
                result = subprocess.run(
                    [reference, "validate", str(skill)], capture_output=True,
                    text=True, encoding="utf-8", errors="replace", check=False,
                )
            except OSError as exc:
                errors.append(f"{skill}: could not run skills-ref: {exc}")
                print(f"ERROR: {errors[-1]}", file=sys.stderr)
            else:
                if result.returncode:
                    errors.append(f"{skill}: skills-ref failed")
                    print(f"ERROR: {errors[-1]}\n{result.stdout}{result.stderr}", file=sys.stderr)
                else:
                    print(f"PASS: skills-ref: {skill}")
        if errors:
            failed = True
        else:
            print(f"PASS: structural checks: {skill}")
    if not reference:
        print("NOT RUN: skills-ref is not available on PATH")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
