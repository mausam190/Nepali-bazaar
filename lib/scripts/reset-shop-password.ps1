$ErrorActionPreference = 'Stop'
$shopEmail = 'mausamlama19@gmail.com'
$shopRuntime = Join-Path $env:TEMP 'nepal-shop-node-runtime\node-v24.22.0-win-x64\node.exe'
if (-not (Test-Path -LiteralPath $shopRuntime)) {
    $shopRuntime = (Get-Command node -ErrorAction Stop).Source
}
$resetHelper = Join-Path $PSScriptRoot 'reset-shop-password.cjs'

Write-Host "Reset the shop password for $shopEmail"
Write-Host 'Enter a new password twice. Input is masked.'

$firstSecure = $null
$secondSecure = $null
$firstPlain = $null
$secondPlain = $null
$payloadBytes = $null
$encodedPayload = $null
$resetExitCode = 1
try {
    $firstSecure = Read-Host 'New password (8-128 characters)' -AsSecureString
    $secondSecure = Read-Host 'Confirm new password' -AsSecureString
    $firstPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($firstSecure)
    try { $firstPlain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($firstPointer) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($firstPointer) }
    $secondPointer = [Runtime.InteropServices.Marshal]::SecureStringToBSTR($secondSecure)
    try { $secondPlain = [Runtime.InteropServices.Marshal]::PtrToStringBSTR($secondPointer) }
    finally { [Runtime.InteropServices.Marshal]::ZeroFreeBSTR($secondPointer) }

    # Base64 preserves Unicode over Windows PowerShell's native stdin pipe.
    # The payload is kept in process memory, never command arguments or a file.
    $payloadBytes = [Text.Encoding]::UTF8.GetBytes((@{
        email = $shopEmail
        password = $firstPlain
        confirmation = $secondPlain
    } | ConvertTo-Json -Compress))
    $encodedPayload = [Convert]::ToBase64String($payloadBytes)
    $encodedPayload | & $shopRuntime $resetHelper
    $resetExitCode = $LASTEXITCODE
}
finally {
    if ($firstSecure) { $firstSecure.Dispose() }
    if ($secondSecure) { $secondSecure.Dispose() }
    if ($payloadBytes) { [Array]::Clear($payloadBytes, 0, $payloadBytes.Length) }
    $firstPlain = $null
    $secondPlain = $null
    $encodedPayload = $null
}
exit $resetExitCode
