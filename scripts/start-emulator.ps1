param(
  [string]$Name
)

$ErrorActionPreference = 'Stop'

function Invoke-NativeText {
  param(
    [string]$FilePath,
    [string[]]$Arguments = @()
  )

  $quotedArgs = $Arguments | ForEach-Object {
    '"' + ($_.Replace('"', '""')) + '"'
  }
  $commandLine = '"' + $FilePath.Replace('"', '""') + '" ' + ($quotedArgs -join ' ') + ' 2>&1'
  return & cmd.exe /d /c $commandLine
}

function Resolve-AndroidSdkRoot {
  $candidates = @(
    $env:ANDROID_SDK_ROOT,
    $env:ANDROID_HOME,
    (Join-Path $env:LOCALAPPDATA 'Android\Sdk')
  )

  foreach ($candidate in $candidates) {
    if ($candidate -and (Test-Path -LiteralPath $candidate)) {
      return (Resolve-Path $candidate).Path
    }
  }

  return $null
}

function Get-ConnectedEmulatorSerials {
  param(
    [string]$AdbPath
  )

  $serials = @()
  $lines = Invoke-NativeText -FilePath $AdbPath -Arguments @('devices')
  foreach ($line in $lines) {
    $trimmedLine = $line.Trim()
    if ($trimmedLine -match '^emulator-\d+\s+device$') {
      $serials += ($trimmedLine -split '\s+')[0]
    }
  }

  return ,$serials
}

$androidSdkRoot = Resolve-AndroidSdkRoot
if (-not $androidSdkRoot) {
  throw 'No se encontro Android SDK. Instala Android Studio o configura ANDROID_SDK_ROOT.'
}

$emulatorPath = Join-Path $androidSdkRoot 'emulator\emulator.exe'
$adbPath = Join-Path $androidSdkRoot 'platform-tools\adb.exe'

if (-not (Test-Path -LiteralPath $emulatorPath)) {
  throw 'No se encontro emulator.exe. Instala Android Emulator desde el SDK Manager.'
}

if (-not (Test-Path -LiteralPath $adbPath)) {
  throw 'No se encontro adb.exe. Instala Android SDK Platform-Tools.'
}

$connectedEmulators = Get-ConnectedEmulatorSerials -AdbPath $adbPath
if ($connectedEmulators.Count -gt 0) {
  Write-Host "Ya hay un emulador conectado: $($connectedEmulators -join ', ')"
  exit 0
}

$availableAvds = @(Invoke-NativeText -FilePath $emulatorPath -Arguments @('-list-avds') | Where-Object { $_.Trim() })
if ($availableAvds.Count -eq 0) {
  throw 'No hay AVDs disponibles. Crea uno desde Android Studio > Device Manager.'
}

$preferredAvds = @()
if ($Name) {
  $preferredAvds += $Name
}
$preferredAvds += @('Medium_Phone_API_36.0', 'Medium_Phone')

$targetAvd = $null
foreach ($candidate in $preferredAvds) {
  if ($availableAvds -contains $candidate) {
    $targetAvd = $candidate
    break
  }
}

if (-not $targetAvd) {
  $targetAvd = $availableAvds[0]
}

Write-Host "Abriendo emulador Android: $targetAvd"
Start-Process -FilePath $emulatorPath -ArgumentList '-avd', $targetAvd, '-no-snapshot', '-no-boot-anim'

$deadline = (Get-Date).AddMinutes(3)
$serial = $null
do {
  Start-Sleep -Seconds 5
  $serial = Get-ConnectedEmulatorSerials -AdbPath $adbPath | Select-Object -First 1
} while (-not $serial -and (Get-Date) -lt $deadline)

if (-not $serial) {
  throw "El AVD '$targetAvd' no se conecto a adb a tiempo."
}

$bootDeadline = (Get-Date).AddMinutes(3)
do {
  Start-Sleep -Seconds 5
  $bootCompleted = (Invoke-NativeText -FilePath $adbPath -Arguments @('-s', $serial, 'shell', 'getprop', 'sys.boot_completed') | Out-String).Trim()
} while ($bootCompleted -ne '1' -and (Get-Date) -lt $bootDeadline)

Write-Host "Emulador listo: $serial"
exit 0
