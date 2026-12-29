# Draws the icon and builds OutPace.exe with the C# compiler that comes with Windows
Add-Type -AssemblyName System.Drawing
$here = $PSScriptRoot; $ico = Join-Path $here 'OutPace.ico'; $out = Join-Path (Split-Path $here) 'OutPace.exe'
# 16 x 16 pixel art: the runner mid-leap over a blue slide. One letter per pixel
$art = @(
  'pppppppppppppppp', 'pppppppkkkpppppp', 'ppppppkkkkkppppp', 'ppppppkkkwkppppp', 'pppppppkkkpppppp', 'yyppprrrrppppppp', 'pppprpkkpprppppp', 'ppprppkkpppppppp',
  'oooooookkkoooooo', 'ooooookoookooooo', 'ooooorooookroooo', 'bboooooooooroooo', 'bbbboooooooooooo', 'cbbbbbooooooocbb', 'cccbbbbbbbbbbbbb', 'cccccbbbbbbbbbcc')
$ink = @{ p = '7a4fd8'; o = 'ff9ad0'; k = '1c2240'; w = 'ffffff'; r = 'ff6f57'; y = 'ffd23f'; b = '1f62f5'; c = '3df0ff' }
$pngs = foreach ($size in 16, 32, 48, 256) {
  $bmp = New-Object Drawing.Bitmap $size, $size
  for ($y = 0; $y -lt $size; $y++) { for ($x = 0; $x -lt $size; $x++) { $bmp.SetPixel($x, $y, [Drawing.ColorTranslator]::FromHtml('#' + $ink[[string]$art[[Math]::Floor($y * 16 / $size)][[Math]::Floor($x * 16 / $size)]])) } }
  $m = New-Object IO.MemoryStream; $bmp.Save($m, [Drawing.Imaging.ImageFormat]::Png); $bmp.Dispose(); , @($size, $m.ToArray())
}
$s = New-Object IO.MemoryStream; $w = New-Object IO.BinaryWriter $s; $w.Write([uint16]0); $w.Write([uint16]1); $w.Write([uint16]$pngs.Count); $at = 6 + 16 * $pngs.Count
foreach ($p in $pngs) { $d = [byte]($p[0] % 256); $w.Write($d); $w.Write($d); $w.Write([uint16]0); $w.Write([uint16]1); $w.Write([uint16]32); $w.Write([uint32]$p[1].Length); $w.Write([uint32]$at); $at += $p[1].Length }
foreach ($p in $pngs) { $w.Write([byte[]]$p[1]) }
[IO.File]::WriteAllBytes($ico, $s.ToArray())
& "$env:WINDIR\Microsoft.NET\Framework64\v4.0.30319\csc.exe" /nologo /target:winexe /optimize "/win32icon:$ico" "/win32manifest:$(Join-Path $here 'OutPace.manifest')" /r:System.Windows.Forms.dll /r:System.Drawing.dll "/out:$out" (Join-Path $here 'OutPace.cs')
