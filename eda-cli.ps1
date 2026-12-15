# eda-cli.ps1 — PowerShell 入口，转发给 eda-cli.mjs
# 用法: .\eda-cli.ps1 health | windows | select <id> | exec "<js>" | save | start
$scriptDir = Split-Path -Parent $MyInvocation.MyCommand.Definition
& node "$scriptDir\eda-cli.mjs" @args
exit $LASTEXITCODE
