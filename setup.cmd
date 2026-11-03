@echo off
setlocal
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js is missing. Install Node.js LTS and reopen VS Code.
  exit /b 1
)
node scripts/check-install.mjs --runtime-only
if errorlevel 1 exit /b 1
echo Installing project dependencies. Large downloads may take several minutes.
call npx --yes pnpm@11.25.0 install --frozen-lockfile --prod=false --network-concurrency=2 --fetch-timeout=600000 --reporter=append-only
if errorlevel 1 goto failed
node scripts/check-install.mjs
if errorlevel 1 goto failed
call npx --yes pnpm@11.25.0 run typecheck
if errorlevel 1 goto failed
call npx --yes pnpm@11.25.0 run db:setup
if errorlevel 1 goto failed
echo.
echo Setup completed successfully.
echo Start the site with: .\start-dev.cmd
exit /b 0
:failed
echo.
echo Setup did not complete. Copy the final terminal error before retrying.
exit /b 1
