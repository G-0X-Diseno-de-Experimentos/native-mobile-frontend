param(
  [ValidateSet('run', 'build', 'clean')]
  [string]$Mode = 'run',

  [Parameter(ValueFromRemainingArguments = $true)]
  [string[]]$CliArgs
)

$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$aliasDrive = 'X:'
$aliasRoot = "$aliasDrive\"

$existingMapping = & cmd /c "subst $aliasDrive" 2>$null
if ($LASTEXITCODE -eq 0 -and $existingMapping) {
  if ($existingMapping -notmatch [regex]::Escape($projectRoot)) {
    & cmd /c "subst $aliasDrive /d" | Out-Null
  }
}

if (-not (Test-Path -LiteralPath $aliasRoot)) {
  & cmd /c "subst $aliasDrive `"$projectRoot`"" | Out-Null
}

function Add-PathEntry {
  param(
    [string]$Entry
  )

  if (-not $Entry -or -not (Test-Path -LiteralPath $Entry)) {
    return
  }

  $segments = @($env:Path -split ';' | Where-Object { $_ })
  if ($segments -notcontains $Entry) {
    $env:Path = "$Entry;$env:Path"
  }
}

function Test-PortListening {
  param(
    [int]$Port
  )

  return @(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue).Count -gt 0
}

function Test-MetroServer {
  param(
    [int]$Port = 8081
  )

  try {
    $response = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$Port/status" -TimeoutSec 2
    $content = if ($response.Content -is [byte[]]) {
      [System.Text.Encoding]::UTF8.GetString($response.Content)
    } else {
      [string]$response.Content
    }

    return $content -match 'packager-status:running'
  } catch {
    return $false
  }
}

function Resolve-JavaHome {
  $candidates = @()

  if ($env:JAVA_HOME) {
    $candidates += $env:JAVA_HOME
  }

  $candidates += @(
    'C:\Program Files\Android\Android Studio\jbr',
    (Join-Path $env:LOCALAPPDATA 'Programs\Android Studio\jbr')
  )

  $jdkRoot = 'C:\Program Files\Java'
  if (Test-Path -LiteralPath $jdkRoot) {
    $candidates += Get-ChildItem -LiteralPath $jdkRoot -Directory -ErrorAction SilentlyContinue |
      Sort-Object Name -Descending |
      ForEach-Object { $_.FullName }
  }

  foreach ($candidate in $candidates) {
    if ($candidate -and (Test-Path -LiteralPath (Join-Path $candidate 'bin\java.exe'))) {
      return $candidate
    }
  }

  return $null
}

function Resolve-AndroidSdkRoot {
  $candidates = @(
    $env:ANDROID_SDK_ROOT,
    $env:ANDROID_HOME,
    (Join-Path $env:LOCALAPPDATA 'Android\Sdk')
  )

  foreach ($candidate in $candidates) {
    if ($candidate -and (Test-Path -LiteralPath $candidate)) {
      return $candidate
    }
  }

  return $null
}

function Get-ExplicitDeviceId {
  param(
    [string[]]$CliInputArgs
  )

  if (-not $CliInputArgs) {
    return $null
  }

  for ($index = 0; $index -lt $CliInputArgs.Count; $index++) {
    $arg = $CliInputArgs[$index]

    if (($arg -eq '--device' -or $arg -eq '--deviceId') -and $index + 1 -lt $CliInputArgs.Count) {
      return $CliInputArgs[$index + 1]
    }

    if ($arg -like '--device=*') {
      return $arg.Substring('--device='.Length)
    }

    if ($arg -like '--deviceId=*') {
      return $arg.Substring('--deviceId='.Length)
    }
  }

  $joinedArgs = [string]::Join(' ', $CliInputArgs)
  $match = [regex]::Match($joinedArgs, '(?:^|\s)--(?:device|deviceId)(?:=|\s+)(?<deviceId>\S+)')
  if ($match.Success) {
    return $match.Groups['deviceId'].Value
  }

  return $null
}

function Get-ConnectedDeviceIds {
  $adbCommand = Get-Command adb.exe -ErrorAction SilentlyContinue
  if (-not $adbCommand) {
    return @()
  }

  $deviceIds = @()
  $lines = & $adbCommand.Source devices 2>$null

  foreach ($line in $lines) {
    $trimmedLine = $line.Trim()
    if (-not $trimmedLine -or $trimmedLine -match '^List of devices attached') {
      continue
    }

    $columns = $trimmedLine -split '\s+'
    if ($columns.Count -ge 2 -and $columns[1] -eq 'device') {
      $deviceIds += $columns[0]
    }
  }

  return $deviceIds
}

$env:ANDROID_SDK_ROOT = Resolve-AndroidSdkRoot
if (-not $env:ANDROID_SDK_ROOT) {
  throw 'No se encontro Android SDK. Instala Android Studio o configura ANDROID_SDK_ROOT.'
}

$env:ANDROID_HOME = $env:ANDROID_SDK_ROOT
Add-PathEntry (Join-Path $env:ANDROID_SDK_ROOT 'platform-tools')
Add-PathEntry (Join-Path $env:ANDROID_SDK_ROOT 'emulator')
Add-PathEntry (Join-Path $env:ANDROID_SDK_ROOT 'cmdline-tools\latest\bin')
Add-PathEntry (Join-Path $env:ANDROID_SDK_ROOT 'cmdline-tools\bin')

$resolvedJavaHome = Resolve-JavaHome
if (-not $resolvedJavaHome) {
  throw 'No se encontro un JDK valido. Instala JDK 17+ o usa el JBR de Android Studio.'
}

$env:JAVA_HOME = $resolvedJavaHome
Add-PathEntry (Join-Path $env:JAVA_HOME 'bin')

if ($Mode -eq 'run') {
  $requestedDeviceId = Get-ExplicitDeviceId -CliInputArgs $CliArgs
  if (-not $requestedDeviceId -and $env:ANDROID_SERIAL) {
    $requestedDeviceId = $env:ANDROID_SERIAL
  }

  $connectedDeviceIds = Get-ConnectedDeviceIds

  if ($requestedDeviceId) {
    if ($connectedDeviceIds.Count -gt 0 -and $connectedDeviceIds -notcontains $requestedDeviceId) {
      throw "El dispositivo '$requestedDeviceId' no aparece en adb devices."
    }

    $env:ANDROID_SERIAL = $requestedDeviceId
  } elseif ($connectedDeviceIds.Count -eq 1) {
    $env:ANDROID_SERIAL = $connectedDeviceIds[0]
  } elseif ($connectedDeviceIds.Count -gt 1) {
    $devices = $connectedDeviceIds -join ', '
    throw "Hay varios dispositivos conectados ($devices). Ejecuta npm run android -- --device <serial> o desconecta los demas."
  }

  if ($env:ANDROID_SERIAL) {
    Write-Host "Usando dispositivo Android: $env:ANDROID_SERIAL"
  }

  $metroPort = 8081
  $metroReady = Test-MetroServer -Port $metroPort
  $portOccupied = Test-PortListening -Port $metroPort

  if ($portOccupied -and -not $metroReady) {
    throw "El puerto $metroPort esta ocupado por otro proceso. Libera ese puerto o levanta Metro correctamente antes de correr Android."
  }

  Set-Location -LiteralPath $aliasRoot
  if ($metroReady) {
    & npx.cmd react-native run-android --active-arch-only --port $metroPort --no-packager @CliArgs
  } else {
    & npx.cmd react-native run-android --active-arch-only @CliArgs
  }
} else {
  Set-Location -LiteralPath (Join-Path $aliasRoot 'android')
  if ($Mode -eq 'clean') {
    & .\gradlew.bat clean --no-daemon
  } else {
    & .\gradlew.bat assembleDebug --no-daemon -PreactNativeArchitectures=x86_64
  }
}

exit $LASTEXITCODE
