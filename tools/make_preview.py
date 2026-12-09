#!/usr/bin/env python3
"""Writes preview/necromunda-companion-preview-<hash>.zip from dist/ and docs/. Internal worker logs (docs/round*-progress.md) are left out (N2-7)."""
import pathlib, zipfile
ROOT = pathlib.Path(__file__).resolve().parent.parent
H = (ROOT / 'dist' / 'build.txt').read_text().strip()
out = ROOT / 'preview' / f'necromunda-companion-preview-{H}.zip'
skip = lambda p: p.name.startswith('round') and p.name.endswith('-progress.md')
with zipfile.ZipFile(out, 'w', zipfile.ZIP_DEFLATED) as z:
    for base in ('dist', 'docs'):
        for p in sorted((ROOT / base).rglob('*')):
            if p.is_file() and not skip(p): z.write(p, p.relative_to(ROOT).as_posix())
print(out.relative_to(ROOT))
