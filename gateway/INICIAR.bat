@echo off
cd /d "%~dp0"
if not exist node.exe (
 echo Copie o node.exe portatil para esta pasta.
 pause
 exit /b 1
)
node.exe gateway.js
pause
