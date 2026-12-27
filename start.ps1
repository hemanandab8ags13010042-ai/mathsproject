Write-Host "Starting STRUCTURAX (Flask Backend + React Frontend)..." -ForegroundColor Cyan

$root = Split-Path -Parent $MyInvocation.MyCommand.Path

# Launch Flask API on port 5000
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\backend'; py -3.14 app.py" -WindowStyle Normal

Start-Sleep -Seconds 2

# Launch Vite React frontend on port 5173
Start-Process powershell -ArgumentList "-NoExit", "-Command", "cd '$root\frontend'; npm run dev" -WindowStyle Normal

Write-Host "Backend API:  http://127.0.0.1:5000/api/health" -ForegroundColor Green
Write-Host "Frontend App: http://localhost:5173" -ForegroundColor Green
