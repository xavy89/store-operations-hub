#!/usr/bin/env python3
"""Build a reproducible, installable ZIP without local dependencies or secrets."""
from pathlib import Path
import hashlib
import re
import zipfile

ROOT = Path(__file__).resolve().parents[1]
SLUG = "store-operations-hub"
header = (ROOT / f"{SLUG}.php").read_text()
match = re.search(r"^\s*\* Version:\s*(\S+)", header, re.MULTILINE)
if not match:
    raise SystemExit("Plugin version header is missing")
version = match.group(1)
required = [f"{SLUG}.php", "assets/hub.js", "assets/hub.css", "LICENSE.txt", "readme.txt"]
for name in required:
    if not (ROOT / name).is_file():
        raise SystemExit(f"Missing release input: {name}; build the UI first")

roots = ["assets", "includes", "licenses", "source", "docs"]
files = {ROOT / name for name in [f"{SLUG}.php", "README.md", "readme.txt", "LICENSE.txt", "THIRD-PARTY.md", "CHANGELOG.md"]}
for name in roots:
    files.update(p for p in (ROOT / name).rglob("*") if p.is_file())
excluded = {"node_modules", ".git", ".cache", "dist"}
files = sorted(p for p in files if p.is_file() and not any(part in excluded for part in p.relative_to(ROOT).parts))
for p in files:
    if p.is_symlink() or p.name.startswith(".env") or p.suffix in {".key", ".pem", ".sql", ".db"}:
        raise SystemExit(f"Refusing unexpected release input: {p.relative_to(ROOT)}")

output = ROOT / "dist"
output.mkdir(exist_ok=True)
archive = output / f"{SLUG}-{version}.zip"
with zipfile.ZipFile(archive, "w", compression=zipfile.ZIP_DEFLATED, compresslevel=9) as z:
    for p in files:
        info = zipfile.ZipInfo(f"{SLUG}/{p.relative_to(ROOT).as_posix()}", (1980, 1, 1, 0, 0, 0))
        info.compress_type = zipfile.ZIP_DEFLATED
        info.external_attr = 0o100644 << 16
        z.writestr(info, p.read_bytes())
digest = hashlib.sha256(archive.read_bytes()).hexdigest()
(output / f"{archive.name}.sha256").write_text(f"{digest}  {archive.name}\n")
with zipfile.ZipFile(archive) as z:
    if z.testzip() is not None:
        raise SystemExit("ZIP integrity verification failed")
print(f"Created {archive.name}: {len(files)} files, {archive.stat().st_size} bytes")
print(f"SHA256: {digest}")
