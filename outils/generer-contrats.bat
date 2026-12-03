@echo off
rem Regenere les contrats PDF de test (dossier contrats-test) a partir de contrat.html.
setlocal EnableDelayedExpansion
set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" (echo Microsoft Edge est introuvable. & pause & exit /b 1)
set "OUT=%~dp0..\contrats-test"
if not exist "%OUT%" mkdir "%OUT%"
set "PAGE=file:///%~dp0contrat.html"
set "PAGE=%PAGE:\=/%"
set "PAGE=!PAGE: =%%20!"
echo Page : !PAGE!
call :pdf 0 Contrat_Nuvea_Essentiel_Maya_Laurent
call :pdf 1 Contrat_Kerlys_Confort_Lucas_Martin
call :pdf 2 Contrat_Ardeane_Serenite_Ines_Morel
echo Contrats generes dans "%OUT%"
exit /b 0

:pdf
"%EDGE%" --headless --disable-gpu --no-pdf-header-footer --user-data-dir="%TEMP%\paraprix-pdf" --print-to-pdf="%OUT%\%2.pdf" "%PAGE%#%1"
exit /b
