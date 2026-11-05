# Push AI Tutor + Flutter App to GitHub
Write-Host "===================================================================" -ForegroundColor Cyan
Write-Host "  Pushing AI Tutor + Flutter App to GitHub" -ForegroundColor Cyan
Write-Host "  Target: https://github.com/phonk4509-blip/a.i-tutor" -ForegroundColor Cyan
Write-Host "===================================================================" -ForegroundColor Cyan
Write-Host ""

$git = "$PSScriptRoot\tools\git\cmd\git.exe"

& $git push -u origin main

if ($LASTEXITCODE -eq 0) {
    Write-Host ""
    Write-Host "===================================================================" -ForegroundColor Green
    Write-Host "  [SUCCESS] Code pushed to GitHub!" -ForegroundColor Green
    Write-Host "  GitHub Actions has started building your Android APK." -ForegroundColor Green
    Write-Host ""
    Write-Host "  Check build status and download APK here:" -ForegroundColor Yellow
    Write-Host "  https://github.com/phonk4509-blip/a.i-tutor/actions" -ForegroundColor Yellow
    Write-Host "===================================================================" -ForegroundColor Green
} else {
    Write-Host ""
    Write-Host "===================================================================" -ForegroundColor Yellow
    Write-Host "  [ACTION NEEDED] GitHub authentication is required." -ForegroundColor Yellow
    Write-Host "  If you have a GitHub Personal Access Token (PAT):" -ForegroundColor White
    Write-Host "    & `"$git`" push https://<TOKEN>@github.com/phonk4509-blip/a.i-tutor.git main" -ForegroundColor Cyan
    Write-Host "===================================================================" -ForegroundColor Yellow
}

Read-Host -Prompt "Press Enter to exit"

