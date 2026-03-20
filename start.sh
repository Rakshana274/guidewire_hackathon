#!/bin/bash
echo ""
echo "🛡️  GigShield — Starting up..."
echo ""

# Check Node
if ! command -v node &> /dev/null; then
  echo "❌ Node.js not found. Install from https://nodejs.org"
  exit 1
fi

echo "📦 Installing backend dependencies..."
cd "$(dirname "$0")/backend"
npm install --silent

echo "📦 Installing frontend dependencies..."
cd "../frontend"
npm install --silent

echo ""
echo "🚀 Starting backend on port 5000..."
cd "../backend"
npm start &
BACKEND_PID=$!

sleep 2

echo "🌐 Starting frontend on port 3000..."
cd "../frontend"
npm start &
FRONTEND_PID=$!

echo ""
echo "════════════════════════════════════════"
echo "  GigShield is running!"
echo "  App   → http://localhost:3000"
echo "  API   → http://localhost:5000"
echo ""
echo "  Worker: rajan@example.com / password123"
echo "  Admin:  admin@gigshield.in / admin123"
echo "════════════════════════════════════════"
echo ""
echo "Press Ctrl+C to stop all servers"

trap "kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; echo 'Stopped.'" EXIT
wait
