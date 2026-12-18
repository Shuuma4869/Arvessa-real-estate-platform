# Run from the signed-in Windows user's normal PowerShell session.
param(
    [Parameter(Mandatory)][IPAddress]$Address,
    [ValidateRange(1024,65535)][int]$Port = 3057
)
$ErrorActionPreference = 'Stop'
$octets = $Address.GetAddressBytes()
$isPrivate = $octets.Length -eq 4 -and (
    $octets[0] -eq 10 -or
    ($octets[0] -eq 172 -and $octets[1] -ge 16 -and $octets[1] -le 31) -or
    ($octets[0] -eq 192 -and $octets[1] -eq 168)
)
if (!$isPrivate) { throw 'Choose the private IPv4 address of your own Wi-Fi interface.' }
$ip = Get-NetIPAddress -IPAddress $Address.IPAddressToString -AddressFamily IPv4
$profile = Get-NetConnectionProfile -InterfaceIndex $ip.InterfaceIndex
if ($profile.NetworkCategory -ne 'Private') { throw 'Connect to a trusted private network first.' }

Push-Location (Join-Path $PSScriptRoot '..')
try {
    if (!(Test-Path -LiteralPath '.next/BUILD_ID')) { throw 'Build the production frontend first.' }
    Write-Host "Demo: http://${Address}:${Port}/spatial-review"
    Write-Host "Measurements: http://${Address}:${Port}/spatial-review?review=1"
    & node node_modules/next/dist/bin/next start --hostname $Address.IPAddressToString --port $Port
    exit $LASTEXITCODE
} finally { Pop-Location }
