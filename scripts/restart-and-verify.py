#!/usr/bin/env python3
"""Restart server, wait for ready, verify pages, then leave it running."""
import subprocess, time, urllib.request, re, os, signal

PROJECT = "/home/z/my-project"

# Kill any existing
subprocess.run(["pkill", "-f", "next dev"], capture_output=True)
time.sleep(2)

# Start fresh with full detachment
log = open("/tmp/claude-dev.log", "w")
proc = subprocess.Popen(
    ["bash", "-c", f"cd {PROJECT} && ./node_modules/.bin/next dev -p 3000"],
    stdout=log, stderr=subprocess.STDOUT,
    stdin=subprocess.DEVNULL,
    start_new_session=True,  # detach
)
print(f"Started dev server PID={proc.pid}")

# Wait for "Ready"
for i in range(40):
    time.sleep(0.5)
    try:
        with urllib.request.urlopen("http://127.0.0.1:3000/chat", timeout=3) as r:
            if r.status == 200:
                print(f"Server ready (attempt {i+1})")
                break
    except Exception:
        continue
else:
    print("Server did not become ready in 20s")
    print("Log tail:")
    log.flush()
    with open("/tmp/claude-dev.log") as f:
        print(f.read()[-2000:])

time.sleep(2)

def fetch(path, timeout=10):
    try:
        with urllib.request.urlopen("http://127.0.0.1:3000" + path, timeout=timeout) as r:
            return r.status, r.read()
    except Exception as e:
        return 0, str(e).encode()

print("\n=== Pages ===")
for p in ["/chat", "/signin", "/signup"]:
    code, body = fetch(p)
    print(f"  {p}: HTTP {code}, {len(body)}B")

print("\n=== Fonts ===")
for f in ["AnthropicSans", "AnthropicSerif", "Anthropicons"]:
    code, body = fetch(f"/fonts/{f}.woff2")
    print(f"  /fonts/{f}.woff2: HTTP {code}, {len(body)}B")

print("\n=== /chat HTML inspection ===")
code, body = fetch("/chat")
html = body.decode("utf-8", errors="replace")
with open("/tmp/chat.html", "w") as fp:
    fp.write(html)

# CSS link
m = re.search(r'href="(/_next/static/[^"]*\.css[^"]*)"', html)
css_url = m.group(1) if m else None
print(f"  CSS link: {css_url}")

# Font markers in HTML
for marker in ["@font-face", "Anthropic Sans", "Anthropic Serif", "Anthropicons",
                "claude-sidebar", "claude-composer", "Clocking in", "How can I help",
                "claude-clay", "claude-pill", "claude-font-serif", "claude-btn-primary"]:
    found = marker in html
    print(f"  {'✓' if found else '✗'} {marker!r}")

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
    print("  No CSS link found in HTML!")

# Verify the server stays up after the script exits
print("\n=== Server should stay running (detached) ===")
import os
print(f"  PID {proc.pid} alive: {proc.poll() is None}")
