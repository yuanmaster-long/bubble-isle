@echo off
cd /d "%~dp0"
echo Open http://127.0.0.1:4277/ in a browser.
node serve.mjs
if errorlevel 1 pause
