@echo off
chcp 65001 >nul
setlocal enabledelayedexpansion
title Ngoi Nha Yeu Thuong - Khoi dong he thong
cd /d "%~dp0"

echo.
echo ==============================================================
echo        NGOI NHA YEU THUONG - KHOI DONG HE THONG
echo ==============================================================
echo.

where node >nul 2>nul
if errorlevel 1 goto NO_NODE

for /f "delims=" %%v in ('node -p "process.versions.node.split('.')[0]"') do set "NODE_MAJOR=%%v"
if not defined NODE_MAJOR goto BAD_NODE
if %NODE_MAJOR% LSS 20 goto OLD_NODE

echo [OK] Da tim thay Node.js phien ban %NODE_MAJOR%.x

if exist "node_modules\express\package.json" goto SKIP_INSTALL
echo.
echo [1/4] Dang tai va cai dat thu vien lan dau (can mang Internet)...
call npm install
if errorlevel 1 goto INSTALL_ERR
echo [OK] Da cai dat xong thu vien.
goto STEP_ENV

:SKIP_INSTALL
echo [OK] Thu vien he thong da san sang.

:STEP_ENV
echo.
echo [2/4] Dang kiem tra file cau hinh va khoa bao mat...
node scripts\init-env.js
if errorlevel 1 goto ENV_ERR

echo.
echo [3/4] Dang kiem tra tai khoan Quan tri vien...
node scripts\ensure-first-admin.js
if errorlevel 1 goto ADMIN_ERR

set "APP_PORT=3000"
if exist ".env" (
  for /f "usebackq tokens=1,* delims==" %%a in (".env") do (
    if /i "%%a"=="PORT" (
      set "RAW_PORT=%%b"
      set "RAW_PORT=!RAW_PORT: =!"
      if not "!RAW_PORT!"=="" set "APP_PORT=!RAW_PORT!"
    )
  )
)

echo.
echo ==============================================================
echo [4/4] HE THONG DANG CHAY TAI:
echo   - Trang Hoc sinh : http://localhost:%APP_PORT%
echo   - Trang Thay/Co  : http://localhost:%APP_PORT%/admin
echo.
echo   LUU Y QUAN TRONG:
echo   Trinh duyet se tu dong mo trong giay lat.
echo   KHONG tat cua so den nay trong luc dang su dung trang web!
echo   Khi nao muon dung han, hay bam Ctrl + C hoac dong cua so nay.
echo ==============================================================
echo.

start "" /b cmd /c "timeout /t 2 /nobreak >nul && start http://localhost:%APP_PORT%"
node server.js
if errorlevel 1 goto SERVER_ERR
goto END_OK

:NO_NODE
echo [!] May tinh nay CHUA cai dat Node.js.
echo     Thay/Co chi can tai ban Node.js LTS tai: https://nodejs.org
echo     Sau khi cai dat xong (bam Next - Next - Finish), hay dong
echo     cua so nay va bam dup lai vao CHAY_UNG_DUNG.bat.
echo.
set /p "OPEN_NODE=Ban co muon mo trang tai Node.js ngay bay gio khong? (Y/N): "
if /i "%OPEN_NODE%"=="Y" start https://nodejs.org
echo.
pause
exit /b 1

:OLD_NODE
echo [!] Phien ban Node.js tren may (%NODE_MAJOR%.x) da cu.
echo     He thong yeu cau Node.js phien ban 20 tro len (ban LTS).
echo     Vui long tai ban moi tai: https://nodejs.org
echo.
set /p "OPEN_NODE=Ban co muon mo trang tai Node.js ngay bay gio khong? (Y/N): "
if /i "%OPEN_NODE%"=="Y" start https://nodejs.org
echo.
pause
exit /b 1

:BAD_NODE
echo [!] Khong doc duoc phien ban Node.js. Vui long cai lai Node.js LTS tai https://nodejs.org
echo.
pause
exit /b 1

:INSTALL_ERR
echo.
echo [LOI] Khong the cai dat thu vien (npm install that bai).
echo       Hay kiem tra ket noi Internet roi thu bam dup lai file nay.
echo.
pause
exit /b 1

:ENV_ERR
echo.
echo [LOI] Khong the khoi tao file .env. Vui long kiem tra quyen ghi trong thu muc nay.
echo.
pause
exit /b 1

:ADMIN_ERR
echo.
echo [LOI] Khong the tao tai khoan Quan tri vien dau tien.
echo.
pause
exit /b 1

:SERVER_ERR
echo.
echo [LOI] May chu da dung dot ngot hoac cong %APP_PORT% dang duoc su dung
echo       boi mot cua so khac. Hay kiem tra xem co cua so nao khac
echo       dang chay web nay khong roi thu lai.
echo.
pause
exit /b 1

:END_OK
echo.
echo May chu da dung an toan.
pause
exit /b 0
