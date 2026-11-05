@echo off
chcp 65001 > nul
title Push AI Tutor & Flutter App to GitHub
echo ===================================================================
echo   Pushing AI Tutor + Flutter App to GitHub
echo   Target: https://github.com/phonk4509-blip/a.i-tutor
echo ===================================================================
echo.

cd /d "%~dp0"
set "GIT_EXE=%~dp0tools\git\cmd\git.exe"

"%GIT_EXE%" push -u origin main

if %ERRORLEVEL% equ 0 (
    echo.
    echo ===================================================================
    echo   [SUCCESS] Code pushed to GitHub!
    echo   GitHub Actions has started building your Android APK.
    echo.
    echo   Check build status and download APK here:
    echo   https://github.com/phonk4509-blip/a.i-tutor/actions
    echo ===================================================================
) else (
    echo.
    echo ===================================================================
    echo   [ACTION NEEDED] Authentication required to push to GitHub.
    echo.
    echo   If prompted in browser, click "Authorize".
    echo   Or if using a GitHub Personal Access Token (PAT):
    echo     tools\git\cmd\git.exe push https://^<YOUR_TOKEN^>@github.com/phonk4509-blip/a.i-tutor.git main
    echo ===================================================================
)

echo.
pause

