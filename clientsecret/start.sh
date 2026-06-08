#!/bin/bash

cd "$(dirname "$0")"

echo "🚀 Startar Client Secret Expiry Checker..."

node server.js &
BACKEND_PID=$!
echo "✅ Backend startad (PID $BACKEND_PID) → http://localhost:3001"

npx vite &
FRONTEND_PID=$!
echo "✅ Frontend startad (PID $FRONTEND_PID) → http://localhost:5173"

echo ""
echo "Tryck Ctrl+C för att stänga av båda."

trap "echo ''; echo 'Stänger av...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" INT TERM

wait
