# Tiny static server for local play: http://localhost:8123 (this machine only)
$types = @{ '.html' = 'text/html; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8' }
$l = New-Object Net.HttpListener; $l.Prefixes.Add('http://localhost:8123/'); $l.Start(); 'Serving http://localhost:8123'
while ($l.IsListening) {
  $c = $l.GetContext(); $name = [IO.Path]::GetFileName($c.Request.Url.LocalPath); if (-not $name) { $name = 'index.html' }
  $file = Join-Path $PSScriptRoot $name; $ext = [IO.Path]::GetExtension($name)
  if ($types[$ext] -and (Test-Path -LiteralPath $file)) {
    $b = [IO.File]::ReadAllBytes($file); $c.Response.ContentType = $types[$ext]; $c.Response.Headers.Add('Cache-Control', 'no-store'); $c.Response.OutputStream.Write($b, 0, $b.Length)
  } else { $c.Response.StatusCode = 404 }
  $c.Response.Close()
}
