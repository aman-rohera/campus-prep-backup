$root = Split-Path -Parent $MyInvocation.MyCommand.Path
$backendDir = Join-Path $root "backend"
$frontendDir = Join-Path $root "frontend"
$pythonExe = Join-Path $backendDir ".venv\Scripts\python.exe"

if (-not (Test-Path $pythonExe)) {
    Write-Error "Virtual environment not found at $pythonExe"
    exit 1
}

Write-Host "Installing backend dependencies..."
Push-Location $backendDir
& $pythonExe -m pip install -r requirements.txt
Pop-Location

Write-Host "Installing frontend dependencies..."
Push-Location $frontendDir
npm install
Pop-Location

Write-Host "Starting Django backend on http://127.0.0.1:8000 ..."
Start-Process powershell -WorkingDirectory $backendDir -ArgumentList "-NoExit", "-Command", "& '$pythonExe' manage.py runserver"

Write-Host "Starting Vite frontend on http://localhost:5173 ..."
Start-Process powershell -WorkingDirectory $frontendDir -ArgumentList "-NoExit", "-Command", "npm run dev"
