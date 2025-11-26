#!/bin/bash

# Colors for output
GREEN='\033[0;32m'
YELLOW='\033[1;33m'
RED='\033[0;31m'
BLUE='\033[0;34m'
NC='\033[0m' # No Color

echo -e "${BLUE}╔════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║  Towns Bot + ngrok Local Development      ║${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════╝${NC}"
echo ""

# Check if ngrok is installed
if ! command -v ngrok &> /dev/null; then
    echo -e "${RED}❌ ngrok is not installed!${NC}"
    echo ""
    echo "To install ngrok:"
    echo "  • macOS: brew install ngrok"
    echo "  • Or download from: https://ngrok.com/download"
    echo ""
    exit 1
fi

# Check if .env file exists
if [ ! -f .env ]; then
    echo -e "${RED}❌ .env file not found!${NC}"
    echo ""
    echo "Please create a .env file with:"
    echo "  APP_PRIVATE_DATA=your_bot_private_data"
    echo "  JWT_SECRET=your_jwt_secret"
    echo ""
    exit 1
fi

# Get port from .env or use default
PORT=${PORT:-3000}

echo -e "${YELLOW}📋 Setup Checklist:${NC}"
echo ""

# Check if ngrok is authenticated
if ! ngrok config check &> /dev/null; then
    echo -e "${YELLOW}⚠️  ngrok might not be authenticated${NC}"
    echo "   Run: ngrok config add-authtoken <your_token>"
    echo "   Get token from: https://dashboard.ngrok.com/get-started/your-authtoken"
    echo ""
fi

# Start ngrok in the background
echo -e "${GREEN}🚀 Starting ngrok tunnel on port ${PORT}...${NC}"
ngrok http ${PORT} --log=stdout > /tmp/ngrok.log 2>&1 &
NGROK_PID=$!

# Wait for ngrok to start
sleep 3

# Get the ngrok URL
NGROK_URL=$(curl -s http://localhost:4040/api/tunnels | grep -o 'https://[^"]*ngrok[^"]*' | head -1)

if [ -z "$NGROK_URL" ]; then
    echo -e "${RED}❌ Failed to get ngrok URL${NC}"
    echo "Check if ngrok started correctly: http://localhost:4040"
    kill $NGROK_PID 2>/dev/null
    exit 1
fi

echo -e "${GREEN}✅ ngrok tunnel created!${NC}"
echo ""
echo -e "${BLUE}╔════════════════════════════════════════════╗${NC}"
echo -e "${BLUE}║  Public URL: ${GREEN}${NGROK_URL}${BLUE}${NC}"
echo -e "${BLUE}╚════════════════════════════════════════════╝${NC}"
echo ""
echo -e "${YELLOW}📝 Bot Configuration:${NC}"
echo "   • Webhook URL: ${NGROK_URL}/webhook"
echo "   • Miniapp URL: ${NGROK_URL}/showcase.html"
echo "   • ngrok Dashboard: http://localhost:4040"
echo ""
echo -e "${YELLOW}⚙️  Starting bot with BASE_URL=${NGROK_URL}...${NC}"
echo ""
echo "━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━━"
echo ""

# Export BASE_URL and start the bot
export BASE_URL=$NGROK_URL

# Cleanup function
cleanup() {
    echo ""
    echo -e "${YELLOW}🛑 Shutting down...${NC}"
    kill $NGROK_PID 2>/dev/null
    exit 0
}

trap cleanup INT TERM

# Start the bot
bun run --watch src/index.ts

# If bot exits, cleanup
cleanup

