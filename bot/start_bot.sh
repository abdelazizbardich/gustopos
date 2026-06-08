#!/usr/bin/env bash
set -e

PYTHON="/c/Users/azizt/AppData/Local/Programs/Python/Python312/python.exe"
SCRIPT_DIR="$(cd "$(dirname "$0")" && pwd)"

cd "$SCRIPT_DIR"

# Create venv if missing
if [ ! -f ".venv/Scripts/python.exe" ]; then
  echo "Creating virtual environment..."
  "$PYTHON" -m venv .venv
  .venv/Scripts/pip install --quiet -r requirements.txt
  .venv/Scripts/pip install --quiet "bcrypt==4.0.1"
  echo "Dependencies installed."
fi

# Load token from root .env
if [ -f "../.env" ]; then
  export $(grep -v '^#' ../.env | grep TELEGRAM_BOT_TOKEN | xargs)
fi

if [ -z "$TELEGRAM_BOT_TOKEN" ] || [ "$TELEGRAM_BOT_TOKEN" = "your-telegram-bot-token-here" ]; then
  echo ""
  echo "ERROR: TELEGRAM_BOT_TOKEN is not set in .env"
  echo "  1. Open .env in the project root"
  echo "  2. Set TELEGRAM_BOT_TOKEN=<your token from @BotFather>"
  echo ""
  exit 1
fi

export API_BASE_URL="http://127.0.0.1:8000/api/v1"

echo "Starting GustoPOS Telegram bot..."
.venv/Scripts/python bot.py
