param(
  [string]$DeviceId,
  [string]$EmulatorName,
  [string]$BackendRoot,
  [switch]$SkipBackend,
  [int]$MetroPort = 8081
)

$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path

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

function Resolve-CommandPath {
  param(
    [string[]]$Names
  )

  foreach ($name in $Names) {
    $command = Get-Command $name -ErrorAction SilentlyContinue | Select-Object -First 1
    if ($command) {
      return $command.Source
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
      return (Resolve-Path $candidate).Path
    }
  }

  return $null
}

function Convert-WebContentToString {
  param(
    [Parameter(Mandatory = $true)]
    $Content
  )

  if ($Content -is [byte[]]) {
    return [System.Text.Encoding]::UTF8.GetString($Content)
  }

  return [string]$Content
}

function Test-PortListening {
  param(
    [int]$Port
  )

  return @(Get-NetTCPConnection -LocalPort $Port -State Listen -ErrorAction SilentlyContinue).Count -gt 0
}

function Test-MetroServer {
  param(
    [int]$Port
  )

  try {
    $response = Invoke-WebRequest -UseBasicParsing -Uri "http://127.0.0.1:$Port/status" -TimeoutSec 2
    $content = Convert-WebContentToString -Content $response.Content
    return $content -match 'packager-status:running'
  } catch {
    return $false
  }
}

function Test-BackendReady {
  try {
    $response = Invoke-WebRequest -UseBasicParsing -Uri 'http://127.0.0.1:8080/v3/api-docs' -TimeoutSec 3
    return $response.StatusCode -eq 200
  } catch {
    return $false
  }
}

function Resolve-BackendRoot {
  $candidates = New-Object System.Collections.Generic.List[string]
  foreach ($candidate in @(
      $BackendRoot,
      $env:TEXTILFLOW_BACKEND_ROOT,
      (Join-Path $projectRoot '..\backend'),
      (Join-Path $projectRoot '..\..\backend')
    )) {
    if ($candidate) {
      $candidates.Add($candidate)
    }
  }

  $scanRoot = Join-Path $projectRoot '..\..'
  if (Test-Path -LiteralPath $scanRoot) {
    Get-ChildItem -LiteralPath $scanRoot -Directory -ErrorAction SilentlyContinue |
      ForEach-Object {
        $candidate = Join-Path $_.FullName 'backend'
        if (Test-Path -LiteralPath $candidate) {
          $candidates.Add($candidate)
        }
      }
  }

  $bestCandidate = $null
  $bestScore = -1
  foreach ($candidate in ($candidates | Select-Object -Unique)) {
    $dockerComposePath = Join-Path $candidate 'docker-compose.yml'
    $pomPath = Join-Path $candidate 'pom.xml'
    if (
      -not $candidate -or
      -not (Test-Path -LiteralPath $candidate) -or
      (
        -not (Test-Path -LiteralPath $dockerComposePath) -and
        -not (Test-Path -LiteralPath $pomPath)
      )
    ) {
      continue
    }

    $score = 0
    if ((Split-Path $candidate -Leaf) -eq 'backend') {
      $score += 1
    }
    if ($candidate.ToLowerInvariant().Contains('textilflow')) {
      $score += 5
    }
    if ((Test-Path -LiteralPath $dockerComposePath) -and (Select-String -Path $dockerComposePath -Pattern 'textilflow' -SimpleMatch -Quiet)) {
      $score += 10
    }
    if ((Test-Path -LiteralPath $pomPath) -and (Select-String -Path $pomPath -Pattern 'textilflow' -SimpleMatch -Quiet)) {
      $score += 10
    }

    if ($score -gt $bestScore) {
      $bestScore = $score
      $bestCandidate = (Resolve-Path $candidate).Path
    }
  }

  if ($bestCandidate) {
    return $bestCandidate
  }

  return $null
}

function Get-ConnectedDeviceIds {
  param(
    [string]$AdbPath
  )

  $deviceIds = @()
  $lines = Invoke-NativeText -FilePath $AdbPath -Arguments @('devices')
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

function Wait-Until {
  param(
    [scriptblock]$Condition,
    [int]$TimeoutSeconds = 180,
    [int]$IntervalSeconds = 3
  )

  $deadline = (Get-Date).AddSeconds($TimeoutSeconds)
  while ((Get-Date) -lt $deadline) {
    if (& $Condition) {
      return $true
    }
    Start-Sleep -Seconds $IntervalSeconds
  }

  return $false
}

function Ensure-Backend {
  if ($SkipBackend) {
    Write-Host 'Omitiendo arranque del backend por -SkipBackend.'
    return
  }

  if (Test-BackendReady) {
    Write-Host 'Backend ya esta listo en http://127.0.0.1:8080'
    return
  }

  $resolvedBackendRoot = Resolve-BackendRoot
  if (-not $resolvedBackendRoot) {
    Write-Warning 'No se encontro el backend automaticamente. Inicia el backend manualmente o define TEXTILFLOW_BACKEND_ROOT.'
    return
  }

  $dockerPath = Resolve-CommandPath @('docker.exe', 'docker')
  if (-not $dockerPath) {
    throw 'Docker no esta instalado. Instala Docker Desktop o usa -SkipBackend.'
  }

  Write-Host "Levantando backend en $resolvedBackendRoot"
  Push-Location $resolvedBackendRoot
  try {
    & $dockerPath compose up -d --build
  } finally {
    Pop-Location
  }

  $backendReady = Wait-Until -TimeoutSeconds 240 -Condition { Test-BackendReady }
  if (-not $backendReady) {
    throw 'El backend no quedo listo en http://127.0.0.1:8080'
  }

  Write-Host 'Backend listo.'
}

function Ensure-Metro {
  if (Test-MetroServer -Port $MetroPort) {
    Write-Host "Metro ya esta listo en http://127.0.0.1:$MetroPort"
    return
  }

  if (Test-PortListening -Port $MetroPort) {
    throw "El puerto $MetroPort esta ocupado por otro proceso que no es Metro."
  }

  $timestamp = Get-Date -Format 'yyyyMMdd-HHmmss'
  $metroLog = Join-Path $projectRoot "metro-dev-$timestamp.log"
  $metroCommand = "Set-Location '$projectRoot'; npm.cmd start -- --port $MetroPort *> '$metroLog'"

  Write-Host "Levantando Metro en el puerto $MetroPort"
  Start-Process -FilePath 'powershell.exe' -ArgumentList '-NoProfile', '-ExecutionPolicy', 'Bypass', '-Command', $metroCommand -WindowStyle Hidden | Out-Null

  $metroReady = Wait-Until -TimeoutSeconds 120 -Condition { Test-MetroServer -Port $MetroPort }
  if (-not $metroReady) {
    throw "Metro no quedo listo en el puerto $MetroPort. Revisa $metroLog"
  }

  Write-Host "Metro listo. Log: $metroLog"
}

$androidSdkRoot = Resolve-AndroidSdkRoot
if (-not $androidSdkRoot) {
  throw 'No se encontro Android SDK. Instala Android Studio o configura ANDROID_SDK_ROOT.'
}

$adbPath = Join-Path $androidSdkRoot 'platform-tools\adb.exe'
if (-not (Test-Path -LiteralPath $adbPath)) {
  throw 'No se encontro adb.exe. Instala Android SDK Platform-Tools.'
}

Ensure-Backend

$connectedDevices = @((Get-ConnectedDeviceIds -AdbPath $adbPath) | ForEach-Object { $_ })
if (-not $DeviceId -and $connectedDevices.Count -eq 0) {
  $startEmulatorScript = Join-Path $PSScriptRoot 'start-emulator.ps1'
  if ($EmulatorName) {
    & $startEmulatorScript -Name $EmulatorName
  } else {
    & $startEmulatorScript
  }
  $connectedDevices = @((Get-ConnectedDeviceIds -AdbPath $adbPath) | ForEach-Object { $_ })
}

if (-not $DeviceId) {
  if ($connectedDevices.Count -eq 0) {
    throw 'No se encontro ningun dispositivo Android disponible.'
  }

  if ($connectedDevices.Count -gt 1) {
    Write-Warning "Hay varios dispositivos conectados ($($connectedDevices -join ', ')). Se usara $($connectedDevices[0])."
  }

  $DeviceId = [string]$connectedDevices[0]
}

Ensure-Metro

$runAndroidScript = Join-Path $PSScriptRoot 'run-android.ps1'
& powershell.exe -NoProfile -ExecutionPolicy Bypass -File $runAndroidScript run --device $DeviceId
exit $LASTEXITCODE
