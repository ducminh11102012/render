#!/usr/bin/env python3
"""
Process the saved new.html:
1. Rewrite absolute asset URLs to local paths
2. Identify files referenced in HTML but missing locally
3. Output the rewritten HTML to public/index.html
"""
import os
import re
import json
from pathlib import Path

EXTRACTED = Path("/home/z/my-project/extracted")
PUBLIC = Path("/home/z/my-project/public")
SRC_HTML = EXTRACTED / "claude.ai" / "new.html"
DST_HTML = PUBLIC / "index.html"

# Read source HTML
with open(SRC_HTML, "r", encoding="utf-8") as f:
    html = f.read()

print(f"Source HTML size: {len(html)} chars")

# Find all asset URLs in the HTML
asset_url_pattern = r'https://assets-proxy\.anthropic\.com/claude-ai/v2/assets/v1/([a-zA-Z0-9_\-\.]+\.(?:js|css|woff2?|png|svg|jpg|jpeg|ico))'
referenced_assets = set(re.findall(asset_url_pattern, html))
print(f"Assets referenced in HTML: {len(referenced_assets)}")

# Check which are available locally
LOCAL_ASSETS_DIR = PUBLIC / "assets-proxy.anthropic.com/claude-ai/v2/assets/v1"
local_files = set(os.listdir(LOCAL_ASSETS_DIR)) if LOCAL_ASSETS_DIR.exists() else set()
print(f"Local files available: {len(local_files)}")

missing_in_html = referenced_assets - local_files
present_in_html = referenced_assets & local_files
print(f"Referenced in HTML and present locally: {len(present_in_html)}")
print(f"Referenced in HTML but MISSING locally: {len(missing_in_html)}")

if missing_in_html:
    print("\n=== MISSING (will 404 locally) ===")
    for f in sorted(missing_in_html):
        print(f"  - {f}")

# Save missing list
missing_list = sorted(missing_in_html)
with open("/home/z/my-project/scripts/missing_in_html.json", "w") as f:
    json.dump(missing_list, f, indent=2)

# Rewrite URLs: replace https://assets-proxy.anthropic.com/ with /assets-proxy.anthropic.com/
rewritten_html = html.replace(
    "https://assets-proxy.anthropic.com/",
    "/assets-proxy.anthropic.com/"
)

# Also rewrite https://claude.ai/ to /claude.ai/ for the og:image (we don't have it, but consistent)
rewritten_html = rewritten_html.replace(
    "https://claude.ai/images/claude_ogimage.png",
    "/claude.ai/images/claude_ogimage.png"  # will 404 but doesn't break rendering
)

# Remove nonce attributes (they're for CSP, won't work cross-origin)
rewritten_html = re.sub(r'\s+nonce="[^"]*"', '', rewritten_html)

# Remove crossorigin attributes from same-origin loads (not needed, may cause issues)
# Actually keep crossorigin for module scripts - it's needed for ES module CORS
# rewritten_html = rewritten_html.replace(' crossorigin', '')

# Write the rewritten HTML
with open(DST_HTML, "w", encoding="utf-8") as f:
    f.write(rewritten_html)

print(f"\n✓ Rewritten HTML saved to {DST_HTML}")
print(f"  Final size: {len(rewritten_html)} chars")

# Verify by counting local URL references
local_refs = rewritten_html.count("/assets-proxy.anthropic.com/")
abs_refs = rewritten_html.count("https://assets-proxy.anthropic.com/")
print(f"  Local refs: {local_refs}, Remaining absolute refs: {abs_refs}")
