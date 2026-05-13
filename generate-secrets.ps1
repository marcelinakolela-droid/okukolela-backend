# Gerar segredos aleatórios fortes para Railway (Windows PowerShell)

Write-Host "Gerando segredos JWT para Railway..." -ForegroundColor Cyan
Write-Host ""

# Gerar JWT_ACCESS_SECRET usando caracteres aleatórios
$accessSecret = -join ((65..90) + (97..122) + (48..57) | Get-Random -Count 64 | ForEach-Object {[char]$_})
Write-Host "JWT_ACCESS_SECRET:" -ForegroundColor Yellow
Write-Host "$accessSecret" -ForegroundColor Green
Write-Host ""

# Gerar JWT_REFRESH_SECRET usando caracteres aleatórios
$refreshSecret = -join ((65..90) + (97..122) + (48..57) | Get-Random -Count 64 | ForEach-Object {[char]$_})
Write-Host "JWT_REFRESH_SECRET:" -ForegroundColor Yellow
Write-Host "$refreshSecret" -ForegroundColor Green
Write-Host ""

Write-Host "Copie cada valor inteiro e cole em Railway > Variables" -ForegroundColor Cyan
