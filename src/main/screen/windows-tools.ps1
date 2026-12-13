# The Windows side of "Look at my screen". Uses only what is already part of Windows.
#   list                 the open windows, front to back (names and sizes only)
#   window <id> <file>   a picture of one window, without anything lying on top of it
#   screen <file>        a picture of the screen the mouse is on
#   read <file>          the words in a picture
param([string]$Do, [string]$A, [string]$B)
$ErrorActionPreference = 'Stop'
[Console]::OutputEncoding = New-Object System.Text.UTF8Encoding($false)

if ($Do -eq 'read') {
  Add-Type -AssemblyName System.Runtime.WindowsRuntime
  $null = [Windows.Storage.StorageFile, Windows.Storage, ContentType = WindowsRuntime]
  $null = [Windows.Graphics.Imaging.BitmapDecoder, Windows.Graphics, ContentType = WindowsRuntime]
  $null = [Windows.Graphics.Imaging.SoftwareBitmap, Windows.Graphics, ContentType = WindowsRuntime]
  $null = [Windows.Media.Ocr.OcrEngine, Windows.Foundation, ContentType = WindowsRuntime]
  $asTask = [System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object {
    $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' } | Select-Object -First 1
  function Wait-For($op, [type]$type) { $t = $asTask.MakeGenericMethod($type).Invoke($null, @($op)); $t.Wait(); $t.Result }

  $file = Wait-For ([Windows.Storage.StorageFile]::GetFileFromPathAsync($A)) ([Windows.Storage.StorageFile])
  $stream = Wait-For ($file.OpenAsync([Windows.Storage.FileAccessMode]::Read)) ([Windows.Storage.Streams.IRandomAccessStream])
  try {
    $decoder = Wait-For ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder])
    # twice the size: Windows reads small text much better that way
    $big = [Math]::Min(2.0, [Windows.Media.Ocr.OcrEngine]::MaxImageDimension / [Math]::Max($decoder.PixelWidth, $decoder.PixelHeight))
    $resize = New-Object Windows.Graphics.Imaging.BitmapTransform
    $resize.ScaledWidth = [uint32][Math]::Floor($decoder.PixelWidth * $big); $resize.ScaledHeight = [uint32][Math]::Floor($decoder.PixelHeight * $big)
    $resize.InterpolationMode = [Windows.Graphics.Imaging.BitmapInterpolationMode]::Cubic
    $bitmap = Wait-For ($decoder.GetSoftwareBitmapAsync([Windows.Graphics.Imaging.BitmapPixelFormat]::Bgra8, [Windows.Graphics.Imaging.BitmapAlphaMode]::Premultiplied, $resize,
      [Windows.Graphics.Imaging.ExifOrientationMode]::IgnoreExifOrientation, [Windows.Graphics.Imaging.ColorManagementMode]::DoNotColorManage)) ([Windows.Graphics.Imaging.SoftwareBitmap])
    $engine = [Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
    if (-not $engine) { throw 'Windows has no text reader for your languages' }
    $result = Wait-For ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult])
    [Console]::Out.Write((($result.Lines | ForEach-Object { $_.Text }) -join "`n"))
  } finally { $stream.Dispose() }                # let go of the picture so it can be deleted
  exit 0
}

Add-Type -AssemblyName System.Drawing
Add-Type -ReferencedAssemblies System.Drawing -TypeDefinition @'
using System;
using System.Collections.Generic;
using System.Drawing;
using System.Runtime.InteropServices;
using System.Text;
public static class Look {
  delegate bool EnumProc(IntPtr h, IntPtr l);
  [StructLayout(LayoutKind.Sequential)] public struct RECT { public int L, T, R, B; }
  [StructLayout(LayoutKind.Sequential)] struct POINT { public int X, Y; }
  [StructLayout(LayoutKind.Sequential)] struct MONITORINFO { public int Size; public RECT Monitor, Work; public int Flags; }
  [DllImport("user32.dll")] static extern bool EnumWindows(EnumProc p, IntPtr l);
  [DllImport("user32.dll")] static extern bool IsWindowVisible(IntPtr h);
  [DllImport("user32.dll")] static extern bool IsIconic(IntPtr h);
  [DllImport("user32.dll")] static extern int GetWindowLong(IntPtr h, int i);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetWindowText(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll", CharSet = CharSet.Unicode)] static extern int GetClassName(IntPtr h, StringBuilder s, int n);
  [DllImport("user32.dll")] static extern uint GetWindowThreadProcessId(IntPtr h, out uint pid);
  [DllImport("user32.dll")] static extern bool GetWindowRect(IntPtr h, out RECT r);
  [DllImport("user32.dll")] static extern bool PrintWindow(IntPtr h, IntPtr dc, uint flags);
  [DllImport("user32.dll")] static extern bool GetCursorPos(out POINT p);
  [DllImport("user32.dll")] static extern IntPtr MonitorFromPoint(POINT p, uint flags);
  [DllImport("user32.dll")] static extern bool GetMonitorInfo(IntPtr m, ref MONITORINFO i);
  [DllImport("user32.dll")] static extern IntPtr SetThreadDpiAwarenessContext(IntPtr c);
  [DllImport("dwmapi.dll")] static extern int DwmGetWindowAttribute(IntPtr h, int a, out int v, int size);

  public class Win { public long Id; public string Title, Class; public uint Pid; public int Layer, W, H; }

  public static void RealPixels() { SetThreadDpiAwarenessContext(new IntPtr(-4)); }

  public static List<Win> Windows() {
    var all = new List<Win>();
    EnumWindows((h, l) => {
      int cloaked = 0;
      if (!IsWindowVisible(h) || IsIconic(h)) return true;
      DwmGetWindowAttribute(h, 14, out cloaked, 4);          // on another desktop, or asleep in the background
      if (cloaked != 0) return true;
      RECT r; GetWindowRect(h, out r);
      var t = new StringBuilder(1024); GetWindowText(h, t, 1024);
      var c = new StringBuilder(256); GetClassName(h, c, 256);
      uint pid; GetWindowThreadProcessId(h, out pid);
      int ex = GetWindowLong(h, -20);
      string cls = c.ToString();
      bool shell = cls == "Progman" || cls == "WorkerW" || cls == "Shell_TrayWnd" || cls == "Shell_SecondaryTrayWnd";
      bool overlay = (ex & 0x20) != 0 || (ex & 0x80) != 0 || (ex & 0x08000000) != 0;   // click-through, tool window, never active
      all.Add(new Win { Id = h.ToInt64(), Title = t.ToString(), Class = cls, Pid = pid, Layer = shell || overlay ? 1 : 0, W = r.R - r.L, H = r.B - r.T });
      return true;
    }, IntPtr.Zero);
    return all;
  }

  // a window that will not be pictured comes out as one flat colour
  static bool Blank(Bitmap b) {
    int first = b.GetPixel(b.Width / 2, b.Height / 2).ToArgb();
    for (int y = 1; y < 40; y++) for (int x = 1; x < 40; x++)
      if (b.GetPixel(b.Width * x / 40, b.Height * y / 40).ToArgb() != first) return false;
    return true;
  }

  public static bool Window(long id, string file) {
    var h = new IntPtr(id);
    RECT r;
    if (!GetWindowRect(h, out r) || r.R <= r.L || r.B <= r.T) return false;
    using (var b = new Bitmap(r.R - r.L, r.B - r.T)) {
      bool ok;
      using (var g = Graphics.FromImage(b)) { var dc = g.GetHdc(); ok = PrintWindow(h, dc, 2); g.ReleaseHdc(dc); }
      if (!ok || Blank(b)) return false;
      b.Save(file, System.Drawing.Imaging.ImageFormat.Png);
      return true;
    }
  }

  public static bool Screen(string file) {
    POINT p; GetCursorPos(out p);
    var i = new MONITORINFO(); i.Size = Marshal.SizeOf(typeof(MONITORINFO));
    if (!GetMonitorInfo(MonitorFromPoint(p, 2), ref i)) return false;
    var m = i.Monitor;
    using (var b = new Bitmap(m.R - m.L, m.B - m.T)) {
      using (var g = Graphics.FromImage(b)) g.CopyFromScreen(m.L, m.T, 0, 0, b.Size);
      if (Blank(b)) return false;
      b.Save(file, System.Drawing.Imaging.ImageFormat.Png);
      return true;
    }
  }
}
'@
[Look]::RealPixels()

if ($Do -eq 'window') { if ([Look]::Window([long]$A, $B)) { exit 0 } else { exit 2 } }
if ($Do -eq 'screen') { if ([Look]::Screen($A)) { exit 0 } else { exit 2 } }

if ($Do -eq 'list') {
  Add-Type -AssemblyName UIAutomationClient, UIAutomationTypes
  $browser = '^(chrome|msedge|firefox|brave|opera|opera_gx|vivaldi|chromium|librewolf|zen|waterfox|arc|thorium)$'
  $buttons = New-Object System.Windows.Automation.PropertyCondition ([System.Windows.Automation.AutomationElement]::ControlTypeProperty), ([System.Windows.Automation.ControlType]::Button)
  $out = foreach ($w in [Look]::Windows()) {
    if ($w.W -le 120 -or $w.H -le 80) { continue }
    $proc = ''; $owner = ''
    try { $p = Get-Process -Id $w.Pid; $proc = $p.ProcessName; $owner = $p.Description } catch { }
    if (-not $owner) { $owner = $proc }
    if ($proc -eq 'ApplicationFrameHost') { $owner = $w.Title }        # Store apps all share this one
    $badge = ''; $unsure = $false
    if ($proc -match $browser -and $w.Layer -eq 0) {
      # Chrome does not put "Incognito" in the window's title, only on its profile button
      try {
        $root = [System.Windows.Automation.AutomationElement]::FromHandle([IntPtr]$w.Id)
        $badge = (@($root.FindAll('Descendants', $buttons) | Where-Object { $_.Current.ClassName -like '*AvatarToolbarButton*' } | ForEach-Object { $_.Current.Name }) -join ' ')
      } catch { $badge = '' }
      # Edge and Firefox say it in the title. For the others, no button means we cannot tell, so she will not look
      if (-not $badge -and $proc -notmatch '^(msedge|firefox|librewolf|waterfox|zen)$') { $unsure = $true }
    }
    [pscustomobject]@{ id = $w.Id; owner = "$owner"; proc = "$proc"; name = $w.Title; badge = $badge; unsure = $unsure; layer = $w.Layer; pid = $w.Pid; w = $w.W; h = $w.H }
  }
  [Console]::Out.Write((ConvertTo-Json @($out) -Compress))
  exit 0
}
exit 1
