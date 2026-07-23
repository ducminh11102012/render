#!/usr/bin/env python3
"""
1. Rewrite all JS/CSS bundles to replace absolute CDN URLs with local paths.
2. Download any missing chunk files referenced in the bundles.
"""
import os
import re
import json
import urllib.request
import concurrent.futures
from pathlib import Path

STATIC_ROOT = Path("/home/z/my-project/claude-static")
ASSETS_DIR = STATIC_ROOT / "assets-proxy.anthropic.com/claude-ai/v2/assets/v1"
CDN_BASE = "https://assets-proxy.anthropic.com/claude-ai/v2/assets/v1/"
LOCAL_BASE = "/assets-proxy.anthropic.com/claude-ai/v2/assets/v1/"

# ============= STEP 1: Rewrite URLs in all JS/CSS files =============
print("=" * 60)
print("STEP 1: Rewriting absolute CDN URLs to local paths")
print("=" * 60)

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
            print(f"  Rewrote {count:4d} URLs in {fpath.relative_to(STATIC_ROOT)}")

print(f"\nTotal: rewrote {rewrite_count} URLs across {files_modified} files")

# ============= STEP 2: Find and download missing chunk files =============
print("\n" + "=" * 60)
print("STEP 2: Finding missing chunk files referenced in bundles")
print("=" * 60)

# Re-scan all JS files for asset references (after rewriting, URLs are now local)
asset_pattern = r'[\"\']\./?([a-zA-Z0-9][a-zA-Z0-9_\-\.]*?\.(?:js|css|woff2?|woff|ttf|otf|png|svg|jpg|jpeg|ico))[\"\']'
abs_pattern = r'/assets-proxy\.anthropic\.com/claude-ai/v2/assets/v1/([a-zA-Z0-9][a-zA-Z0-9_\-\.]*?\.(?:js|css|woff2?|woff|ttf|otf|png|svg|jpg|jpeg|ico))'

all_assets = set()
for root, dirs, files in os.walk(ASSETS_DIR):
    for fname in files:
        if not fname.endswith('.js'):
            continue
        fpath = Path(root) / fname
        try:
            with open(fpath, 'r', encoding='utf-8', errors='ignore') as f:
                content = f.read()
            all_assets.update(re.findall(asset_pattern, content))
            all_assets.update(re.findall(abs_pattern, content))
        except Exception:
            pass

existing = set(os.listdir(ASSETS_DIR))
missing = all_assets - existing
present = all_assets & existing

print(f"Total asset references found: {len(all_assets)}")
print(f"Available locally: {len(present)}")
print(f"Missing (need to download): {len(missing)}")

# ============= STEP 3: Download missing files in parallel =============
if missing:
    print("\n" + "=" * 60)
    print(f"STEP 3: Downloading {len(missing)} missing files from CDN")
    print("=" * 60)

    def download_file(filename):
        url = CDN_BASE + filename
        dst = ASSETS_DIR / filename
        try:
            req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
            with urllib.request.urlopen(req, timeout=30) as resp:
                data = resp.read()
            with open(dst, 'wb') as f:
                f.write(data)
            return (filename, len(data), None)
        except Exception as e:
            return (filename, 0, str(e))

    success = 0
    failed = 0
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as executor:
        futures = {executor.submit(download_file, f): f for f in sorted(missing)}
        for future in concurrent.futures.as_completed(futures):
            fname, size, err = future.result()
            if err:
                print(f"  ✗ FAILED: {fname} - {err}")
                failed += 1
            else:
                success += 1
                if success % 20 == 0:
                    print(f"  ✓ Downloaded {success}/{len(missing)} files...")

    print(f"\nDownload complete: {success} succeeded, {failed} failed")
else:
    print("\n✓ All referenced files are available locally")

# Final summary
print("\n" + "=" * 60)
print("FINAL SUMMARY")
print("=" * 60)
final_files = set(os.listdir(ASSETS_DIR))
print(f"Total files in assets directory: {len(final_files)}")
print(f"Total references in bundles: {len(all_assets)}")
print(f"Still missing: {len(all_assets - final_files)}")
if all_assets - final_files:
    print("Missing files:")
    for f in sorted(all_assets - final_files)[:10]:
        print(f"  - {f}")
