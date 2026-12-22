# Arranque automático de Hoshi Server al iniciar sesión en Windows (oculto, sin ventana).
#   npm run server:auto                 lo activa (o lo reinicia, si ya estaba)
#   npm run server:auto -- -Quitar      lo para y lo quita
param([switch]$Quitar, [string]$Nombre = 'Hoshi Server', [string]$ArchivoEnv = '.env')
$ErrorActionPreference = 'Stop'

# Para la tarea y el servidor que haya abierto ella (Windows no cierra los programas "hijos").
# Un servidor abierto a mano con "npm run server" no se toca.
function Parar {
  $lanzadores = @(Get-CimInstance Win32_Process -Filter "Name='wscript.exe'" |
    Where-Object { $_.CommandLine -like '*oculto.vbs*' -and $_.CommandLine -like "*`"$ArchivoEnv`"*" })
  $hijos = @($lanzadores | ForEach-Object { Get-CimInstance Win32_Process -Filter "ParentProcessId=$($_.ProcessId)" })
  Stop-ScheduledTask -TaskName $Nombre -ErrorAction SilentlyContinue
  $hijos | Where-Object Name -eq 'node.exe' | ForEach-Object { Stop-Process -Id $_.ProcessId -Force -ErrorAction SilentlyContinue }
}

$existe = Get-ScheduledTask -TaskName $Nombre -ErrorAction SilentlyContinue
if ($existe) { Parar }
if ($Quitar) {
  if ($existe) { Unregister-ScheduledTask -TaskName $Nombre -Confirm:$false }
  'Arranque automático quitado.'
  return
}

$usuario = [Security.Principal.WindowsIdentity]::GetCurrent().Name
$accion = New-ScheduledTaskAction -Execute "$env:SystemRoot\System32\wscript.exe" -WorkingDirectory $PSScriptRoot `
  -Argument "//B //Nologo `"$PSScriptRoot\oculto.vbs`" `"$ArchivoEnv`""
$cuando = New-ScheduledTaskTrigger -AtLogOn -User $usuario
$quien = New-ScheduledTaskPrincipal -UserId $usuario -LogonType Interactive -RunLevel Limited
# Sin límite de tiempo y también con batería
$ajustes = New-ScheduledTaskSettingsSet -ExecutionTimeLimit ([TimeSpan]::Zero) -AllowStartIfOnBatteries `
  -DontStopIfGoingOnBatteries -MultipleInstances IgnoreNew
Register-ScheduledTask -TaskName $Nombre -Action $accion -Trigger $cuando -Principal $quien -Settings $ajustes `
  -Description 'Sincronización de Hoshi entre el iPhone y el PC' -Force | Out-Null
Start-ScheduledTask -TaskName $Nombre
'Arranque automático activado: Hoshi Server se abrirá solo al iniciar sesión, sin ventana.'