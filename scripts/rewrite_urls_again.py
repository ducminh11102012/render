#!/usr/bin/env python3
"""
Re-run URL rewrite on ALL files in claude-static/ (including newly downloaded chunks).
The downloaded chunk files still contain absolute CDN URLs that need to be converted to local paths.
"""
import os
from pathlib import Path

STATIC_ROOT = Path("/home/z/my-project/claude-static")

rewrite_count = 0
files_modified = 0

for root, dirs, files in os.walk(STATIC_ROOT):
    for fname in files:
        if not (fname.endswith('.js') or fname.endswith('.css')):
            continue
        fpath = Path(root) / fname
        try:
            with open(fpath, 'r', encoding='utf-8', errors='ignore') as f:
                content = f.read()
        except Exception:
            continue

        if 'https://assets-proxy.anthropic.com/' not in content:
            continue

        # Replace all absolute CDN URLs with local paths
        new_content = content.replace(
            'https://assets-proxy.anthropic.com/',
            '/assets-proxy.anthropic.com/'
        )

        if new_content != content:
            count = content.count('https://assets-proxy.anthropic.com/')
            rewrite_count += count
            files_modified += 1
            with open(fpath, 'w', encoding='utf-8') as f:
                f.write(new_content)

print(f"Rewrote {rewrite_count} URLs across {files_modified} files")

# Verify no absolute URLs remain
remaining = 0
for root, dirs, files in os.walk(STATIC_ROOT):
    for fname in files:
        if not (fname.endswith('.js') or fname.endswith('.css')):
            continue
        fpath = Path(root) / fname
        try:
            with open(fpath, 'r', encoding='utf-8', errors='ignore') as f:
                content = f.read()
            if 'https://assets-proxy.anthropic.com/' in content:
                remaining += content.count('https://assets-proxy.anthropic.com/')
        except Exception:
            pass

print(f"Remaining absolute URLs: {remaining}")
