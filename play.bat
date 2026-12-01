@echo off
setlocal
cd /d "%~dp0"
echo ============================================
echo   PROJECT WARPDRIFT v0.7 - CHROMATIC APEX
echo ============================================
if exist "dist\index.html" (
  echo Starting local server for built bundle on http://localhost:4173 ...
  start "" http://localhost:4173/
  python -m http.server 4173 --directory dist
  exit /b 0
)
echo Built dist not found. Starting Vite dev server...
start "" http://localhost:5173/
pnpm dev
