# Get foreground window title and process name.
# Output: APP:ProcessName then TITLE:WindowTitle (to stdout, or to -OutFile if given).
# Do not use $pid - it is read-only in PowerShell.
param([string]$OutFile = "")

$code = @'
using System;
using System.Runtime.InteropServices;
using System.Text;
public class AdhdActiveWindow {
  [DllImport("user32.dll")]
  public static extern IntPtr GetForegroundWindow();
  [DllImport("user32.dll", CharSet = CharSet.Unicode)]
  public static extern int GetWindowText(IntPtr hWnd, StringBuilder text, int count);
  [DllImport("user32.dll")]
  public static extern uint GetWindowThreadProcessId(IntPtr hWnd, out uint processId);
}
'@
try { Add-Type -TypeDefinition $code -ErrorAction Stop } catch { }

function Out-Result { param($app, $title)
  $line1 = "APP:" + $app
  $line2 = "TITLE:" + $title
  if ($OutFile) {
    Set-Content -Path $OutFile -Value $line1,$line2 -Encoding UTF8
  } else {
    Write-Output $line1
    Write-Output $line2
  }
}

try {
  $h = [AdhdActiveWindow]::GetForegroundWindow()
  if ($h -eq [IntPtr]::Zero) {
    Out-Result "" ""
    exit 0
  }
  $sb = New-Object System.Text.StringBuilder 65536
  [void][AdhdActiveWindow]::GetWindowText($h, $sb, $sb.Capacity)
  $title = ($sb.ToString() -replace "`r|`n", " ").Trim()
  $winPid = [uint]0
  [void][AdhdActiveWindow]::GetWindowThreadProcessId($h, [ref]$winPid)
  $proc = $null
  try { $proc = Get-Process -Id $winPid -ErrorAction Stop } catch {}
  $app = if ($proc -and $proc.ProcessName) { $proc.ProcessName } else { "" }
  Out-Result $app $title
} catch {
  Out-Result "" ""
}
