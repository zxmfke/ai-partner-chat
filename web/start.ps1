# AI Partner Chat - Start Script (Windows PowerShell)
# Starts both backend and frontend servers

$ErrorActionPreference = "Stop"

$ScriptDir = Split-Path -Parent $MyInvocation.MyCommand.Path
$ProjectRoot = Split-Path -Parent $ScriptDir

Write-Host "🚀 启动 AI Partner Chat..." -ForegroundColor Cyan
Write-Host ""

# Check if Python venv exists
$VenvPath = Join-Path $ProjectRoot "venv"
if (-not (Test-Path $VenvPath)) {
    Write-Host "📦 创建 Python 虚拟环境..." -ForegroundColor Yellow
    python -m venv $VenvPath
}

# Install backend dependencies
Write-Host "📦 安装后端依赖..." -ForegroundColor Yellow
$PipPath = Join-Path $VenvPath "Scripts\pip.exe"
$RequirementsPath = Join-Path $ScriptDir "backend\requirements.txt"
& $PipPath install -q -r $RequirementsPath

# Install frontend dependencies if needed
$NodeModulesPath = Join-Path $ScriptDir "frontend\node_modules"
if (-not (Test-Path $NodeModulesPath)) {
    Write-Host "📦 安装前端依赖..." -ForegroundColor Yellow
    Push-Location (Join-Path $ScriptDir "frontend")
    npm install
    Pop-Location
}

Write-Host ""
Write-Host "🔧 启动后端服务 (端口 8000)..." -ForegroundColor Green

# Start backend
$UvicornPath = Join-Path $VenvPath "Scripts\uvicorn.exe"
Push-Location $ProjectRoot
$BackendJob = Start-Job -ScriptBlock {
    param($uvicorn, $projectRoot)
    Set-Location $projectRoot
    & $uvicorn web.backend.main:app --host 0.0.0.0 --port 8000
} -ArgumentList $UvicornPath, $ProjectRoot
Pop-Location

Write-Host "🎨 启动前端服务 (端口 5173)..." -ForegroundColor Green

# Start frontend
Push-Location (Join-Path $ScriptDir "frontend")
$FrontendJob = Start-Job -ScriptBlock {
    param($frontendDir)
    Set-Location $frontendDir
    npm run dev
} -ArgumentList (Join-Path $ScriptDir "frontend")
Pop-Location

Write-Host ""
Write-Host "✅ 服务已启动!" -ForegroundColor Green
Write-Host "   - 前端: http://localhost:5173" -ForegroundColor Cyan
Write-Host "   - 后端: http://localhost:8000" -ForegroundColor Cyan
Write-Host ""
Write-Host "按 Ctrl+C 停止所有服务..." -ForegroundColor Yellow

# Monitor jobs
try {
    while ($true) {
        Receive-Job -Job $BackendJob -ErrorAction SilentlyContinue
        Receive-Job -Job $FrontendJob -ErrorAction SilentlyContinue
        Start-Sleep -Seconds 1
    }
}
finally {
    Write-Host ""
    Write-Host "🛑 停止服务..." -ForegroundColor Red
    Stop-Job -Job $BackendJob -ErrorAction SilentlyContinue
    Stop-Job -Job $FrontendJob -ErrorAction SilentlyContinue
    Remove-Job -Job $BackendJob -ErrorAction SilentlyContinue
    Remove-Job -Job $FrontendJob -ErrorAction SilentlyContinue
}

