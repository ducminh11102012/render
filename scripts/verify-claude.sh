#!/bin/bash
# Comprehensive test script
set +e
cd /home/z/my-project

# Fetch all pages
echo "=== Pages ==="
curl -s --max-time 8 -o /tmp/p_chat.html -w "/chat: %{http_code} %{size_download}B\n" http://127.0.0.1:3000/chat
curl -s --max-time 8 -o /tmp/p_signin.html -w "/signin: %{http_code} %{size_download}B\n" http://127.0.0.1:3000/signin
curl -s --max-time 8 -o /tmp/p_signup.html -w "/signup: %{http_code} %{size_download}B\n" http://127.0.0.1:3000/signup

echo ""
echo "=== Font files ==="
for f in AnthropicSans AnthropicSerif Anthropicons; do
  curl -s --max-time 5 -o /tmp/$f.woff2 -w "$f.woff2: %{http_code} %{size_download}B\n" "http://127.0.0.1:3000/fonts/$f.woff2"
done

echo ""
echo "=== Check HTML for CSS link + font markers ==="
CSS_URL=$(grep -oE 'href="/_next/static/[^"]*\.css[^"]*"' /tmp/p_chat.html | head -1 | sed 's/href="//;s/"$//')
echo "CSS link found: $CSS_URL"

echo ""
echo "=== Fetch the CSS and check for @font-face ==="
curl -s --max-time 8 "http://127.0.0.1:3000$CSS_URL" > /tmp/served.css
echo "Served CSS size: $(wc -c < /tmp/served.css) bytes"
echo "@font-face count: $(grep -c '@font-face' /tmp/served.css)"
echo "/fonts/ refs in CSS:"
grep -oE '/fonts/[^")]*\.woff2[^")]*' /tmp/served.css | head -5

echo ""
echo "=== Claude markers in /chat HTML ==="
grep -oE 'Anthropic Sans|Anthropic Serif|claude-sidebar|claude-composer|claude-clay|Clocking in|How can I help|claude-pill' /tmp/p_chat.html | sort -u

echo ""
echo "=== Server tail ==="
tail -10 /tmp/claude-dev.log
