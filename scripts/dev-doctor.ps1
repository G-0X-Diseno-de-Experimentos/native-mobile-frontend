param(
  [string]$BackendRoot
)

$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '..')).Path
$minimumNodeVersion = [Version]'22.11.0'
$checks = New-Object System.Collections.Generic.List[object]

function Add-Check {
  param(
    [string]$Name,
    [string]$Status,
    [string]$Details,
    [bool]$Required = $true
  )

  $checks.Add([PSCustomObject]@{
      Check = $Name
      Status = $Status
      Details = $Details
      Required = $Required
    })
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

function Test-MetroServer {
  param(
    [int]$Port = 8081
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

function Get-EnvValue {
  param(
    [string]$Path,
    [string]$Key
  )

  if (-not (Test-Path -LiteralPath $Path)) {
    return $null
  }

  $line = Get-Content $Path | Where-Object { $_ -match "^\s*$([regex]::Escape($Key))=" } | Select-Object -First 1
  if (-not $line) {
    return $null
  }

  return ($line -split '=', 2)[1]
}

$nodePath = Resolve-CommandPath @('node.exe', 'node')
if ($nodePath) {
  $nodeVersionText = (& $nodePath -v).Trim()
  try {
    $nodeVersion = [Version]($nodeVersionText -replace '^v', '')
    if ($nodeVersion -ge $minimumNodeVersion) {
      Add-Check -Name 'Node.js' -Status 'OK' -Details "$nodeVersionText at $nodePath"
    } else {
      Add-Check -Name 'Node.js' -Status 'WARN' -Details "$nodeVersionText found, but the project expects >= v22.11.0"
    }
  } catch {
    Add-Check -Name 'Node.js' -Status 'WARN' -Details "$nodeVersionText found, but the version could not be parsed"
  }
} else {
  Add-Check -Name 'Node.js' -Status 'MISSING' -Details 'Install Node.js 22.11+ and reopen PowerShell.'
}

$npmPath = Resolve-CommandPath @('npm.cmd', 'npm')
if ($npmPath) {
  $npmVersion = (& $npmPath -v).Trim()
  Add-Check -Name 'npm' -Status 'OK' -Details "$npmVersion at $npmPath"
} else {
  Add-Check -Name 'npm' -Status 'MISSING' -Details 'npm was not found in PATH.'
}

$javaHome = Resolve-JavaHome
if ($javaHome) {
  $javaVersion = Invoke-NativeText -FilePath (Join-Path $javaHome 'bin\java.exe') -Arguments @('-version') | Select-Object -First 1
  Add-Check -Name 'Java' -Status 'OK' -Details "$javaHome ($javaVersion)"
} else {
  Add-Check -Name 'Java' -Status 'MISSING' -Details 'Install JDK 17+ or Android Studio with JBR.'
}

$androidSdkRoot = Resolve-AndroidSdkRoot
if ($androidSdkRoot) {
  Add-Check -Name 'Android SDK' -Status 'OK' -Details $androidSdkRoot
} else {
  Add-Check -Name 'Android SDK' -Status 'MISSING' -Details 'Android SDK was not found in LOCALAPPDATA or environment variables.'
}

if ($androidSdkRoot) {
  $adbPath = Join-Path $androidSdkRoot 'platform-tools\adb.exe'
  $emulatorPath = Join-Path $androidSdkRoot 'emulator\emulator.exe'
  $avdManagerPath = Join-Path $androidSdkRoot 'cmdline-tools\latest\bin\avdmanager.bat'

  if (Test-Path -LiteralPath $adbPath) {
    Add-Check -Name 'adb' -Status 'OK' -Details $adbPath
  } else {
    Add-Check -Name 'adb' -Status 'MISSING' -Details 'Install Android SDK Platform-Tools.'
  }

  if (Test-Path -LiteralPath $emulatorPath) {
    Add-Check -Name 'Emulator binary' -Status 'OK' -Details $emulatorPath
    $avds = @(Invoke-NativeText -FilePath $emulatorPath -Arguments @('-list-avds') | Where-Object { $_.Trim() })
    if ($avds.Count -gt 0) {
      Add-Check -Name 'AVDs' -Status 'OK' -Details ($avds -join ', ')
    } else {
      Add-Check -Name 'AVDs' -Status 'MISSING' -Details 'No Android Virtual Devices were found. Create one in Android Studio.'
    }
  } else {
    Add-Check -Name 'Emulator binary' -Status 'MISSING' -Details 'Install Android Emulator from the SDK Manager.'
  }

  if (Test-Path -LiteralPath $avdManagerPath) {
    Add-Check -Name 'avdmanager' -Status 'OK' -Details $avdManagerPath -Required $false
  } else {
    Add-Check -Name 'avdmanager' -Status 'WARN' -Details 'Command-line tools are missing or installed in a different folder.' -Required $false
  }
}

$apiBaseUrl = Get-EnvValue -Path (Join-Path $projectRoot '.env') -Key 'API_BASE_URL'
if ($apiBaseUrl) {
  Add-Check -Name 'API_BASE_URL' -Status 'OK' -Details $apiBaseUrl -Required $false
} else {
  Add-Check -Name 'API_BASE_URL' -Status 'WARN' -Details 'The mobile .env file does not define API_BASE_URL.' -Required $false
}

if (Test-MetroServer) {
  Add-Check -Name 'Metro' -Status 'OK' -Details 'Metro is already running on http://127.0.0.1:8081' -Required $false
} else {
  Add-Check -Name 'Metro' -Status 'INFO' -Details 'Metro is not running yet. Start it with npm start or npm run dev:android.' -Required $false
}

$dockerPath = Resolve-CommandPath @('docker.exe', 'docker')
if ($dockerPath) {
  Add-Check -Name 'Docker CLI' -Status 'OK' -Details $dockerPath -Required $false
  try {
    Invoke-NativeText -FilePath $dockerPath -Arguments @('info') | Out-Null
    if ($LASTEXITCODE -ne 0) {
      throw 'docker info failed'
    }
    Add-Check -Name 'Docker daemon' -Status 'OK' -Details 'Docker Desktop is running.' -Required $false
  } catch {
    Add-Check -Name 'Docker daemon' -Status 'WARN' -Details 'Docker is installed but the daemon is not responding.' -Required $false
  }
} else {
  Add-Check -Name 'Docker CLI' -Status 'WARN' -Details 'Docker is not installed. You will need it for the backend Docker Compose flow.' -Required $false
}

$resolvedBackendRoot = Resolve-BackendRoot
if ($resolvedBackendRoot) {
  Add-Check -Name 'Backend repo' -Status 'OK' -Details $resolvedBackendRoot -Required $false
  if (Test-BackendReady) {
    Add-Check -Name 'Backend health' -Status 'OK' -Details 'Backend responds on http://127.0.0.1:8080/v3/api-docs' -Required $false
  } else {
    Add-Check -Name 'Backend health' -Status 'INFO' -Details 'Backend repo was found, but the API is not running on port 8080.' -Required $false
  }
} else {
  Add-Check -Name 'Backend repo' -Status 'INFO' -Details 'Backend repo was not auto-detected. Set TEXTILFLOW_BACKEND_ROOT if needed.' -Required $false
}

Write-Host ''
Write-Host 'TextilFlow Mobile Doctor'
Write-Host "Project: $projectRoot"
Write-Host ''
$checks | Select-Object Check, Status, Details | Format-Table -AutoSize

$blockingIssues = @($checks | Where-Object { $_.Required -and $_.Status -eq 'MISSING' })
if ($blockingIssues.Count -gt 0) {
  Write-Host ''
  Write-Host 'Blocking issues found:'
  $blockingIssues | ForEach-Object { Write-Host "- $($_.Check): $($_.Details)" }
  exit 1
}

exit 0
