@echo off
rem Lance Paraprix dans sa propre fenetre d'application (moteur Edge ou Chrome deja present sur Windows, rien a installer).
setlocal
set "PAGE=file:///%~dp0app\index.html"
set "PAGE=%PAGE:\=/%"
set "PROFIL=%LOCALAPPDATA%\Paraprix"
set "NAV="
for %%N in ("%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Microsoft\Edge\Application\msedge.exe" "%ProgramFiles%\Google\Chrome\Application\chrome.exe" "%ProgramFiles(x86)%\Google\Chrome\Application\chrome.exe" "%LOCALAPPDATA%\Google\Chrome\Application\chrome.exe") do (
  if not defined NAV if exist "%%~N" set "NAV=%%~N"
)
if not defined NAV (
  echo Paraprix a besoin de Microsoft Edge ou de Google Chrome.
  pause
  exit /b 1
)
start "" "%NAV%" --app="%PAGE%" --user-data-dir="%PROFIL%" --window-size=420,880 --window-position=200,40 --no-first-run --no-default-browser-check --disable-sync --overscroll-history-navigation=0 --disable-features=Translate,msImplicitSignin
exit /b 0
