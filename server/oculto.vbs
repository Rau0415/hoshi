' Lanza Hoshi Server sin ventana y lo vuelve a abrir si se cierra por un fallo.
' Lo usa la tarea programada que crea arranque.ps1. Argumento: archivo .env (opcional)
Dim consola, env, codigo
Set consola = CreateObject("WScript.Shell")
consola.CurrentDirectory = CreateObject("Scripting.FileSystemObject").GetParentFolderName(WScript.ScriptFullName)
env = ".env"
If WScript.Arguments.Count > 0 Then env = WScript.Arguments(0)
Do
  ' 0 = sin ventana, True = esperar a que termine
  codigo = consola.Run("node --disable-warning=ExperimentalWarning ""--env-file-if-exists=" & env & """ index.js", 0, True)
  If codigo = 0 Then Exit Do
  WScript.Sleep 15000
Loop