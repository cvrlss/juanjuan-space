# Launch the website through the device's restricted connection.
param([switch]$CheckOnly)
$ErrorActionPreference = 'Stop'
$uri = 'http://juanjuan.localhost:19662/'
$forward = '127.0.0.1:19662:127.0.0.1:19662'
$peer = 'jjviewer@47.93.144.215'
$client = Join-Path $env:WINDIR 'System32\OpenSSH\ssh.exe'
$curl = Join-Path $env:WINDIR 'System32\curl.exe'

function Test-JuanjuanHealth {
    $answer = & $curl --noproxy '*' --max-time 4 --silent --resolve 'juanjuan.localhost:19662:127.0.0.1' ($uri + 'healthz')
    return ($LASTEXITCODE -eq 0 -and $answer -eq 'juanjuan-ready')
}
function Get-JuanjuanListener {
    $listener = Get-NetTCPConnection -State Listen -LocalPort 19662 -LocalAddress '127.0.0.1' -ErrorAction SilentlyContinue
    if (-not $listener) { return }
    $proc = Get-CimInstance Win32_Process -Filter "ProcessId=$($listener.OwningProcess)"
    if ($proc.ExecutablePath -ne $client -or $proc.CommandLine -notlike "*$forward*" -or $proc.CommandLine -notlike "*$peer*") {
        throw 'Port 19662 is already in use by another application.'
    }
    return $proc.ProcessId
}
foreach ($name in 'win','known_hosts') {
    if (-not (Test-Path -LiteralPath (Join-Path $PSScriptRoot $name) -PathType Leaf)) {
        throw "Missing file $name"
    }
}
$running = Get-JuanjuanListener
if (-not $running) {
    $options = @('-N','-T','-F','none','-o','BatchMode=yes','-o','IdentitiesOnly=yes','-o','ExitOnForwardFailure=yes',
        '-o','ConnectTimeout=10','-o','ServerAliveInterval=15','-o','ServerAliveCountMax=2','-o','StrictHostKeyChecking=yes',
        '-o','UserKnownHostsFile=./known_hosts','-i','./win','-L',$forward,$peer)
    $process = Start-Process -FilePath $client -ArgumentList $options -WorkingDirectory $PSScriptRoot -WindowStyle Hidden -RedirectStandardError (Join-Path $PSScriptRoot 'connection.log') -PassThru
    for ($i=0; $i -lt 25; $i++) {
        Start-Sleep -Milliseconds 450
        if ($process.HasExited) { throw 'Connection failed. See connection.log in the Juanjuan-Private folder.' }
        if (Test-JuanjuanHealth) { break }
    }
    if ((Get-JuanjuanListener) -ne $process.Id) { throw 'Could not verify private connection.' }
}
if (-not (Test-JuanjuanHealth)) { throw 'Site unreachable. Check network and retry in 30 seconds.' }
if ($CheckOnly) { Write-Output 'Private website ready'; return }
$edge = Join-Path ([Environment]::GetFolderPath('ProgramFilesX86')) 'Microsoft\Edge\Application\msedge.exe'
if (Test-Path -LiteralPath $edge) { Start-Process -FilePath $edge -ArgumentList $uri }
else { Start-Process -FilePath $uri }
