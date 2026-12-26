# Common to install and run. Probe the real imports, not just python --version.
function Initialize-Kcp {
    $exe = Join-Path $Root 'runtime\python\python.exe'
    if ($env:SASR_PYTHON) { $exe = $env:SASR_PYTHON }
    elseif (-not (Test-Path -LiteralPath $exe)) { $exe = 'python' }
    $bridge = Join-Path $Root 'runtime\kcp\bridge.py'
    try {
        $version = & $exe -B -c "import sys; print(sys.version.split()[0]); sys.exit(sys.version_info < (3,10))"
        if ($LASTEXITCODE -ne 0 -or !$version) { throw 'Python 3.10+ required' }
        & $exe -B $bridge --help | Out-Null
        if ($LASTEXITCODE -ne 0) { throw 'bridge.py failed to load' }
    } catch {
        Die "KCP Python check failed ($exe): $_. Extract the complete portable ZIP or set SASR_PYTHON to python.exe."
    }
    $env:SASR_PYTHON = $exe
    Ok "Python $version / KCP ($exe)"
}
