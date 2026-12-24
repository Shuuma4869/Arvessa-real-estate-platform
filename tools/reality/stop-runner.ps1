$dir = [IO.Directory]::CreateDirectory("$PSScriptRoot/../../.agent-work/reality/runner")
[IO.File]::WriteAllText((Join-Path $dir.FullName "stop"),"Stop after current step")
