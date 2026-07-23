#!/bin/bash
# Start dev server in fully detached mode and verify pages load.
set -e
cd /home/z/my-project

# Kill any previous server
pkill -f "next dev" 2>/dev/null || true
sleep 1

# Start with full detachment
setsid bash -c './node_modules/.bin/next dev -p 3000 > /tmp/claude-dev.log 2>&1' < /dev/null &
SERVER_PID=$!
disown $SERVER_PID 2>/dev/null || true

# Wait for it to be ready
for i in {1..30}; do
  if ss -tlnp 2>/dev/null | grep -q ":3000"; then
    echo "Server listening (attempt $i)"
    break
  fi
  sleep 0.5
done

# Give it 2 more seconds to fully boot
sleep 2

# Test all pages
echo ""
echo "=== Page tests ==="
for path in /chat /signin /signup /dashboard /admin; do
  code=$(curl -s -o /tmp/page${path//\//-}.html -w "%{http_code}" http://127.0.0.1:3000$path)
  size=$(stat -c%s /tmp/page${path//\//-}.html 2>/dev/null || echo 0)
  echo "$path: HTTP $code, ${size}B"
done

echo ""
echo "=== Server still alive? ==="
ps -ef | grep -E "next-server" | grep -v grep | head -3
echo ""
echo "=== Last log entries ==="
tail -15 /tmp/claude-dev.log
