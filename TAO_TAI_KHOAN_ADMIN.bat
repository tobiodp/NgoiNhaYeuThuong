@echo off
chcp 65001 >nul
title Ngoi Nha Yeu Thuong - Tao tai khoan Thay/Co
cd /d "%~dp0"

echo.
echo ==============================================================
echo   TAO THEM TAI KHOAN THAY/CO HOAC QUAN TRI VIEN
echo ==============================================================
echo.

where node >nul 2>nul
if errorlevel 1 (
  echo [!] May tinh chua cai Node.js. Hay chay CHAY_UNG_DUNG.bat truoc.
  pause
  exit /b 1
)

if not exist "node_modules\express\package.json" (
  echo [!] Thu vien chua duoc cai dat. Hay bam dup CHAY_UNG_DUNG.bat truoc.
  pause
  exit /b 1
)

node scripts\init-env.js
if errorlevel 1 (
  echo [LOI] Khong the kiem tra file .env.
  pause
  exit /b 1
)

echo.
echo Ghi chu cac vai tro:
echo   - admin       : Quan tri vien (toan quyen + tao them nhan su tren web)
echo   - coordinator : Dieu phoi vien (phan cong thu cho giao vien)
echo   - responder   : Thay/Co tu van (doc va tra loi thu duoc giao)
echo.
node scripts\create-user.js

echo.
pause
