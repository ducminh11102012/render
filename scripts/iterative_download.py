#!/usr/bin/env python3
"""
Iteratively:
1. Scan ALL JS/CSS files for asset references
2. Download any missing files from the CDN
3. Rewrite absolute URLs to local paths in newly downloaded files
4. Repeat until no more missing files
"""
import os
import re
import urllib.request
import concurrent.futures
from pathlib import Path

STATIC_ROOT = Path("/home/z/my-project/claude-static")
ASSETS_DIR = STATIC_ROOT / "assets-proxy.anthropic.com/claude-ai/v2/assets/v1"
CDN_BASE = "https://assets-proxy.anthropic.com/claude-ai/v2/assets/v1/"

def rewrite_urls_in_file(fpath):
    """Rewrite absolute CDN URLs to local paths in a single file."""
    try:
        with open(fpath, 'r', encoding='utf-8', errors='ignore') as f:
            content = f.read()
        if 'https://assets-proxy.anthropic.com/' not in content:
            return 0
        count = content.count('https://assets-proxy.anthropic.com/')
        new_content = content.replace(
            'https://assets-proxy.anthropic.com/',
            '/assets-proxy.anthropic.com/'
        )
        with open(fpath, 'w', encoding='utf-8') as f:
            f.write(new_content)
        return count
    except Exception:
        return 0

def scan_all_references():
    """Scan all JS/CSS files and return set of referenced asset filenames."""
    asset_pattern = r'[\"\']\./?([a-zA-Z0-9][a-zA-Z0-9_\-\.]*?\.(?:js|css|woff2?|woff|ttf|otf|png|svg|jpg|jpeg|ico))[\"\']'
    abs_pattern = r'/assets-proxy\.anthropic\.com/claude-ai/v2/assets/v1/([a-zA-Z0-9][a-zA-Z0-9_\-\.]*?\.(?:js|css|woff2?|woff|ttf|otf|png|svg|jpg|jpeg|ico))'

    all_assets = set()
    for root, dirs, files in os.walk(ASSETS_DIR):
        for fname in files:
            if not (fname.endswith('.js') or fname.endswith('.css')):
                continue
            fpath = Path(root) / fname
            try:
                with open(fpath, 'r', encoding='utf-8', errors='ignore') as f:
                    content = f.read()
                all_assets.update(re.findall(asset_pattern, content))
                all_assets.update(re.findall(abs_pattern, content))
            except Exception:
                pass
    return all_assets

def download_file(filename):
    """Download a single file from the CDN."""
    url = CDN_BASE + filename
    dst = ASSETS_DIR / filename
    try:
        req = urllib.request.Request(url, headers={'User-Agent': 'Mozilla/5.0'})
        with urllib.request.urlopen(req, timeout=30) as resp:
            data = resp.read()
        with open(dst, 'wb') as f:
            f.write(data)
        # Immediately rewrite URLs in the newly downloaded file
        rewrite_urls_in_file(dst)
        return (filename, len(data), None)
    except Exception as e:
        return (filename, 0, str(e))

# Iterative download loop
max_iterations = 5
for iteration in range(1, max_iterations + 1):
    print(f"\n{'='*60}")
    print(f"Iteration {iteration}")
    print(f"{'='*60}")

    existing = set(os.listdir(ASSETS_DIR))
    all_refs = scan_all_references()
    missing = all_refs - existing

    print(f"Total files: {len(existing)}")
    print(f"Total references: {len(all_refs)}")
    print(f"Missing: {len(missing)}")

    if not missing:
        print("✓ All referenced files are available!")
        break

    print(f"\nDownloading {len(missing)} missing files...")
    success = 0
    failed = 0
    failed_files = []
    with concurrent.futures.ThreadPoolExecutor(max_workers=10) as executor:
        futures = {executor.submit(download_file, f): f for f in sorted(missing)}
        for future in concurrent.futures.as_completed(futures):
            fname, size, err = future.result()
            if err:
                print(f"  ✗ FAILED: {fname} - {err}")
                failed += 1
                failed_files.append(fname)
            else:
                success += 1

    print(f"Downloaded: {success}, Failed: {failed}")

    if failed == len(missing):
        print("No more files can be downloaded. Stopping.")
        break

# Final summary
print(f"\n{'='*60}")
print("FINAL SUMMARY")
print(f"{'='*60}")
existing = set(os.listdir(ASSETS_DIR))
all_refs = scan_all_references()
missing = all_refs - existing
print(f"Total files in assets directory: {len(existing)}")
print(f"Total references: {len(all_refs)}")
print(f"Still missing: {len(missing)}")
if missing:
    print("Missing files (will 404):")
    for f in sorted(missing)[:20]:
        print(f"  - {f}")
