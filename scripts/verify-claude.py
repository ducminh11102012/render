#!/usr/bin/env python3
"""Verify Claude UI is serving correctly — uses urllib instead of curl."""
import urllib.request, os, sys, re

BASE = "http://127.0.0.1:3000"

def fetch(path, timeout=8):
    try:
        with urllib.request.urlopen(BASE + path, timeout=timeout) as r:
            return r.status, r.read()
    except Exception as e:
        return 0, str(e).encode()

print("=== Pages ===")
for p in ["/chat", "/signin", "/signup", "/dashboard", "/admin"]:
    code, body = fetch(p)
    print(f"  {p}: HTTP {code}, {len(body)}B")

print("\n=== Fonts ===")
for f in ["AnthropicSans", "AnthropicSerif", "Anthropicons"]:
    code, body = fetch(f"/fonts/{f}.woff2")
    print(f"  /fonts/{f}.woff2: HTTP {code}, {len(body)}B")

print("\n=== /chat HTML inspection ===")
code, body = fetch("/chat")
html = body.decode("utf-8", errors="replace")
# Save for inspection
with open("/tmp/chat.html", "w") as fp:
    fp.write(html)

# CSS link
m = re.search(r'href="(/_next/static/[^"]*\.css[^"]*)"', html)
css_url = m.group(1) if m else None
print(f"  CSS link: {css_url}")

# Font markers
for marker in ["@font-face", "Anthropic Sans", "Anthropic Serif", "Anthropicons",
                "claude-sidebar", "claude-composer", "Clocking in", "How can I help",
                "claude-clay", "claude-pill", "claude-font-serif"]:
    found = marker in html
    print(f"  {'✓' if found else '✗'} {marker!r} in HTML")

print("\n=== Fetch CSS ===")
if css_url:
    code, body = fetch(css_url)
    css = body.decode("utf-8", errors="replace")
    with open("/tmp/served.css", "w") as fp:
        fp.write(css)
    print(f"  CSS size: {len(css)}B")
    print(f"  @font-face count: {css.count('@font-face')}")
    font_urls = re.findall(r'/fonts/[A-Za-z]+\.woff2[^)"\']*', css)
    print(f"  Font URLs in CSS: {font_urls[:5]}")
else:
    print("  No CSS link found!")

print("\n=== Server still running? ===")
import subprocess
r = subprocess.run(["ss", "-tlnp"], capture_output=True, text=True)
for line in r.stdout.split("\n"):
    if ":3000" in line:
        print("  " + line.strip())
