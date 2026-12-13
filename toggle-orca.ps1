# Starts the orca. Run it again and she closes and frees the memory.
$root = $PSScriptRoot
Remove-Item Env:ELECTRON_RUN_AS_NODE -ErrorAction SilentlyContinue
Start-Process -FilePath "$root\node_modules\electron\dist\electron.exe" -ArgumentList ('"' + $root + '"') -WorkingDirectory $root
