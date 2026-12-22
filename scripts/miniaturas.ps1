# Cria miniaturas (400 px de altura) das fotos em public/fotos, usadas na faixa "Momentos".
# Uso, na pasta do projeto: powershell -File scripts/miniaturas.ps1
# Rode de novo sempre que colocar uma foto nova. Sem miniatura, o site usa a foto original.
Add-Type -AssemblyName System.Drawing
$pasta = Join-Path $PSScriptRoot "..\public\fotos"
$mini = Join-Path $pasta "mini"
New-Item -ItemType Directory -Force $mini | Out-Null
$jpg = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq "image/jpeg" }
$par = New-Object System.Drawing.Imaging.EncoderParameters 1
$par.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), ([long]75)
Get-ChildItem $pasta -File | Where-Object { $_.Extension -match "^\.(jpe?g)$" } | ForEach-Object {
  $img = [System.Drawing.Image]::FromFile($_.FullName)
  # Aplica a rotação gravada pela câmera (EXIF 274).
  if ($img.PropertyIdList -contains 274) {
    switch ($img.GetPropertyItem(274).Value[0]) {
      3 { $img.RotateFlip("Rotate180FlipNone") }
      6 { $img.RotateFlip("Rotate90FlipNone") }
      8 { $img.RotateFlip("Rotate270FlipNone") }
    }
  }
  $alt = [Math]::Min(400, $img.Height)
  $larg = [int][Math]::Round($img.Width * $alt / $img.Height)
  $bmp = New-Object System.Drawing.Bitmap $larg, $alt
  $g = [System.Drawing.Graphics]::FromImage($bmp)
  $g.InterpolationMode = "HighQualityBicubic"
  $g.DrawImage($img, 0, 0, $larg, $alt)
  $destino = Join-Path $mini $_.Name
  $bmp.Save($destino, $jpg, $par)
  $g.Dispose(); $bmp.Dispose(); $img.Dispose()
  "{0}: {1} KB -> {2} KB" -f $_.Name, [int]($_.Length / 1KB), [int]((Get-Item $destino).Length / 1KB)
}
