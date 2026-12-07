$repo = Split-Path -Parent $PSScriptRoot
$python = Join-Path $repo '.venv/Scripts/python.exe'
if (!(Test-Path -LiteralPath $python -PathType Leaf)) {
    Write-Error 'Create the repository virtual environment with uv sync --locked first.'
    exit 2
}

Push-Location -LiteralPath $repo
try {
    & $python -m orrery @args
    exit $LASTEXITCODE
} finally {
    Pop-Location
}
