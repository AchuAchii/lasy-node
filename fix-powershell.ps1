# Script to fix PowerShell Execution Policy for npm
# Run this script as Administrator

Write-Host "Checking current execution policy..." -ForegroundColor Cyan
$currentPolicy = Get-ExecutionPolicy -Scope CurrentUser
Write-Host "Current policy: $currentPolicy" -ForegroundColor Yellow

if ($currentPolicy -eq "Restricted") {
    Write-Host "`nExecution policy is Restricted. This prevents npm from working." -ForegroundColor Red
    Write-Host "`nTo fix this, you have two options:" -ForegroundColor Yellow
    Write-Host ""
    Write-Host "Option 1 (Recommended): Change policy for Current User only" -ForegroundColor Green
    Write-Host "Run this command in PowerShell (as Administrator):" -ForegroundColor Cyan
    Write-Host "  Set-ExecutionPolicy -ExecutionPolicy RemoteSigned -Scope CurrentUser" -ForegroundColor White
    Write-Host ""
    Write-Host "Option 2: Bypass policy for this session only" -ForegroundColor Green
    Write-Host "Run this command in your current PowerShell:" -ForegroundColor Cyan
    Write-Host "  Set-ExecutionPolicy -ExecutionPolicy Bypass -Scope Process" -ForegroundColor White
    Write-Host ""
    Write-Host "After changing the policy, close and reopen PowerShell, then try npm again." -ForegroundColor Yellow
} else {
    Write-Host "Execution policy seems OK. If npm still doesn't work, try restarting PowerShell." -ForegroundColor Green
}

Write-Host "`nPress any key to exit..."
$null = $Host.UI.RawUI.ReadKey("NoEcho,IncludeKeyDown")

