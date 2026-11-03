@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is missing. Install Node.js LTS and reopen VS Code.
  exit /b 1
)
node scripts/check-install.mjs
if errorlevel 1 exit /b 1
call npx --yes pnpm@11.25.0 run dev
exit /b %errorlevel%
