# Launch AgriWise AI Backend (FastAPI) and Frontend (Vite) in separate terminals
$root = Split-Path -Parent $MyInvocation.MyCommand.Path

Write-Host "Starting AgriWise AI FastAPI backend on http://127.0.0.1:8000 ..." -ForegroundColor Green
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\backend'; .\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --port 8000"

Write-Host "Starting AgriWise AI Vite frontend on http://localhost:5173 ..." -ForegroundColor Cyan
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\frontend'; npm run dev"
