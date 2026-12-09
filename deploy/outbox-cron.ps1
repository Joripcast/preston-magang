param(
  [string]$BaseUrl = "https://preston.gsi.co.id",
  [Parameter(Mandatory = $true)][string]$AdminEmail,
  [Parameter(Mandatory = $true)][string]$AdminPassword
)

$ErrorActionPreference = "Stop"

$loginBody = @{
  email    = $AdminEmail
  password = $AdminPassword
} | ConvertTo-Json

$session = New-Object Microsoft.PowerShell.Commands.WebRequestSession
$loginResp = Invoke-RestMethod -Uri "$BaseUrl/api/v1/auth/login" -Method Post -ContentType "application/json" -Body $loginBody -WebSession $session

if (-not $loginResp.success) {
  throw "Login admin gagal saat memproses outbox."
}

$outboxResp = Invoke-RestMethod -Uri "$BaseUrl/api/v1/admin/outbox/process" -Method Post -WebSession $session
$outboxResp | ConvertTo-Json -Depth 5
