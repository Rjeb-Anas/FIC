@echo off
setlocal
cd /d "%~dp0"
set "PHP=C:\xampp\php\php.exe"
if not exist "%PHP%" set "PHP=php.exe"
echo File Integrity Checker
echo Adresse locale : http://127.0.0.1:8734/
echo Garde cette fenetre ouverte. Pour arreter le serveur, ferme-la.
if /i not "%~1"=="--sans-navigateur" start "" /b powershell.exe -NoProfile -Command "Start-Sleep -Seconds 1; Start-Process 'http://127.0.0.1:8734/'"
"%PHP%" -d "session.save_path=%TEMP%" -d "upload_tmp_dir=%TEMP%" -d upload_max_filesize=10M -d post_max_size=22M -S 127.0.0.1:8734 -t public
if errorlevel 1 (
    echo Verifie que PHP est installe et que le port 8734 est libre.
    pause
)
