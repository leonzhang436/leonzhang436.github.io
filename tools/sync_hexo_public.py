"""Sync Hexo-generated `public/` output into repository root for GitHub Pages.

Safely copies built site artifacts from `<repo>/public/` to `<repo>/` while
strictly preserving Hexo project source files, scripts, config, and git metadata.
"""
from __future__ import annotations

import os
import shutil
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
PUBLIC_DIR = os.path.join(ROOT, "public")

PROTECTED_TOP_LEVEL = {
    ".git",
    ".github",
    ".gitignore",
    "README.md",
    "_config.yml",
    "db.json",
    "node_modules",
    "package.json",
    "package-lock.json",
    "public",
    "scaffolds",
    "scripts",
    "source",
    "themes",
    "tools",
}


def sync_public_to_root() -> int:
    if not os.path.isdir(PUBLIC_DIR):
        print(f"ERROR: public directory not found at {PUBLIC_DIR}", file=sys.stderr)
        return 1

    copied = 0
    for entry in os.listdir(PUBLIC_DIR):
        if entry in PROTECTED_TOP_LEVEL:
            print(f"Skipping protected top-level entry: {entry}")
            continue
        src = os.path.join(PUBLIC_DIR, entry)
        dst = os.path.join(ROOT, entry)
        if os.path.isdir(src):
            shutil.copytree(src, dst, dirs_exist_ok=True)
            for _, _, files in os.walk(src):
                copied += len(files)
        else:
            shutil.copy2(src, dst)
            copied += 1

    print(f"Synced {copied} files from public/ -> repository root ({ROOT}).")
    return 0


if __name__ == "__main__":
    raise SystemExit(sync_public_to_root())
