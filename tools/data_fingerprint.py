#!/usr/bin/env python3
"""Fingerprint of Game DESIGN's delivery in data/game-design/ (read-only).
Recipe: SHA-256 over units.json, wargear.json, dramatis-personae.json, then the gangs/*.json files sorted by name; for each file feed
its relative path (UTF-8), a zero byte, the file bytes, a zero byte. Prints the first 16 hex characters. See docs/data-issues-for-game-design.md."""
import hashlib, os, pathlib
G = pathlib.Path(__file__).resolve().parent.parent / 'data' / 'game-design'
files = ['units.json', 'wargear.json', 'dramatis-personae.json'] + ['gangs/' + f for f in sorted(os.listdir(G / 'gangs')) if f.endswith('.json')]
h = hashlib.sha256()
for f in files:
    h.update(f.encode()); h.update(b'\0'); h.update((G / f).read_bytes()); h.update(b'\0')
print(h.hexdigest()[:16], f'({len(files)} files)')
