# AI Partner Chat - Web UI

基于 Claude Code CLI 的个性化对话 Web 界面。

## 功能

- 💬 **聊天**：与 AI 伙伴对话，自动加载画像和检索相关笔记
- 📝 **笔记管理**：浏览、搜索、创建、编辑笔记
- 🎭 **画像配置**：编辑用户画像和 AI 画像

## 架构

```
前端 (React) → 后端 (FastAPI) → Claude CLI → Claude Code 执行 SKILL
```

所有 AI 交互都通过 Claude Code CLI 完成，保持与直接使用 Claude Code 相同的体验。

## 快速开始

### 前置条件

- Node.js 18+
- Python 3.9+
- Claude Code CLI (已登录)

### 启动服务

**Windows (PowerShell):**
```powershell
.\web\start.ps1
```

**Linux/macOS:**
```bash
chmod +x web/start.sh
./web/start.sh
```

### 手动启动

1. **启动后端**
   ```bash
   cd <project_root>
   python -m venv venv
   ./venv/bin/pip install -r web/backend/requirements.txt
   ./venv/bin/uvicorn web.backend.main:app --port 8000
   ```

2. **启动前端**
   ```bash
   cd web/frontend
   npm install
   npm run dev
   ```

3. 访问 http://localhost:5173

## API 端点

### 聊天
- `POST /api/chat/conversations` - 创建对话
- `GET /api/chat/conversations` - 列出对话
- `GET /api/chat/conversations/{id}` - 获取对话
- `DELETE /api/chat/conversations/{id}` - 删除对话
- `POST /api/chat/conversations/{id}/messages` - 发送消息（流式响应）

### 笔记
- `GET /api/notes` - 列出笔记
- `GET /api/notes/{filename}` - 获取笔记
- `POST /api/notes` - 创建笔记
- `PUT /api/notes/{filename}` - 更新笔记
- `DELETE /api/notes/{filename}` - 删除笔记
- `POST /api/notes/search` - 语义搜索

### 配置
- `GET /api/config/personas/{type}` - 获取画像
- `PUT /api/config/personas/{type}` - 更新画像
- `POST /api/config/personas/{type}/reset` - 重置画像

## 技术栈

### 后端
- FastAPI
- Uvicorn
- Python subprocess (调用 Claude CLI)

### 前端
- React 18
- TypeScript
- Tailwind CSS
- React Router
- React Markdown
- Lucide Icons

## 数据存储

- 对话记录：`<project_root>/chat_history/`
- 笔记：`<project_root>/notes/`
- 画像配置：`<project_root>/config/`
- 向量数据库：`<project_root>/vector_db/`

