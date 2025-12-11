#!/bin/bash

# AI Partner Chat - Start Script
# Starts both backend and frontend servers

set -e

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
PROJECT_ROOT="$(dirname "$SCRIPT_DIR")"

echo "🚀 启动 AI Partner Chat..."
echo ""

# Check if Python venv exists
if [ ! -d "$PROJECT_ROOT/venv" ]; then
    echo "📦 创建 Python 虚拟环境..."
    python3 -m venv "$PROJECT_ROOT/venv"
fi

# Install backend dependencies
echo "📦 安装后端依赖..."
"$PROJECT_ROOT/venv/bin/pip" install -q -r "$SCRIPT_DIR/backend/requirements.txt"

# Install frontend dependencies if needed
if [ ! -d "$SCRIPT_DIR/frontend/node_modules" ]; then
    echo "📦 安装前端依赖..."
    cd "$SCRIPT_DIR/frontend" && npm install
fi

echo ""
echo "🔧 启动后端服务 (端口 8000)..."
cd "$PROJECT_ROOT"
"$PROJECT_ROOT/venv/bin/uvicorn" web.backend.main:app --host 0.0.0.0 --port 8000 &
BACKEND_PID=$!

echo "🎨 启动前端服务 (端口 5173)..."
cd "$SCRIPT_DIR/frontend"
npm run dev &
FRONTEND_PID=$!

echo ""
echo "✅ 服务已启动!"
echo "   - 前端: http://localhost:5173"
echo "   - 后端: http://localhost:8000"
echo ""
echo "按 Ctrl+C 停止所有服务..."

# Handle shutdown
trap "echo ''; echo '🛑 停止服务...'; kill $BACKEND_PID $FRONTEND_PID 2>/dev/null; exit 0" SIGINT SIGTERM

# Wait for processes
wait

