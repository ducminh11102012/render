#!/usr/bin/env python3
"""Analyze missing asset files referenced by the index JS bundle - final version."""
import os
import re
import json

ASSETS_DIR = "/home/z/my-project/extracted/assets-proxy.anthropic.com/claude-ai/v2/assets/v1"

existing = set(os.listdir(ASSETS_DIR))
print(f"Total files in v1 directory: {len(existing)}")

# Collect all JS file contents
all_contents = []
for fname in existing:
    if fname.endswith('.js'):
        try:
            with open(os.path.join(ASSETS_DIR, fname), 'r', encoding='utf-8', errors='ignore') as f:
                all_contents.append(f.read())
        except Exception:
            pass

combined = "\n".join(all_contents)

# Match both "./filename.ext" and "filename.ext" patterns
# Filenames can have dots, hyphens, underscores, alphanumerics
asset_pattern = r'[\"\']\./?([a-zA-Z0-9][a-zA-Z0-9_\-\.]*?\.(?:js|css|woff2|woff|ttf|otf))[\"\']'
all_assets = set(re.findall(asset_pattern, combined))

# Also match absolute URL references
abs_pattern = r'https://assets-proxy\.anthropic\.com/claude-ai/v2/assets/v1/([a-zA-Z0-9][a-zA-Z0-9_\-\.]*?\.(?:js|css|woff2|woff|ttf|otf))'
all_assets.update(re.findall(abs_pattern, combined))

print(f"Total asset references found: {len(all_assets)}")

missing = all_assets - existing
present = all_assets & existing

print(f"Referenced and present locally: {len(present)}")
print(f"Referenced but MISSING locally: {len(missing)}")

print("\n=== MISSING FILES (need to download from CDN) ===")
for f in sorted(missing):
    print(f"  - {f}")

# Save missing list to JSON
with open("/home/z/my-project/scripts/missing_files.json", "w") as f:
    json.dump(sorted(missing), f, indent=2)

print(f"\nMissing list saved to /home/z/my-project/scripts/missing_files.json")
print(f"\nTotal: {len(missing)} files to download")
