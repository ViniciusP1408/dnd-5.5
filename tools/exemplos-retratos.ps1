# Retratos das fichas de exemplo (Grand Chase): recorta a parte de cima da arte de corpo inteiro
# (cabeça e tronco), reduz e grava como JPEG em images/exemplos/<id>.jpg.
# Depois rode: node tools/exemplos-grand-chase.cjs (embute os retratos nas fichas).
# Uso: powershell -ExecutionPolicy Bypass -File tools/exemplos-retratos.ps1 -Origem "<pasta com gc-elesis.png, gc-jin.png, ...>"
param([Parameter(Mandatory = $true)][string]$Origem)
Add-Type -AssemblyName System.Drawing
Add-Type -AssemblyName PresentationCore
# abre com o decodificador de imagens do Windows (lê PNG, JPEG e WebP, que a wiki às vezes entrega com nome .png)
function Open-Retrato([string]$arquivo) {
  $fs = [IO.File]::OpenRead($arquivo)
  try {
    $dec = [System.Windows.Media.Imaging.BitmapDecoder]::Create($fs, 'None', 'OnLoad')
    $enc = New-Object System.Windows.Media.Imaging.PngBitmapEncoder
    $enc.Frames.Add($dec.Frames[0])
    $ms = New-Object IO.MemoryStream
    $enc.Save($ms)
    $ms.Position = 0
    return [System.Drawing.Image]::FromStream($ms)
  } finally { $fs.Close() }
}
$destino = Join-Path $PSScriptRoot '..\images\exemplos'
New-Item -ItemType Directory -Force $destino | Out-Null
$jpeg = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$par = New-Object System.Drawing.Imaging.EncoderParameters 1
$par.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality, [long]82)
$fundo = [System.Drawing.Color]::FromArgb(30, 33, 40) # #1e2128, o mesmo fundo do retrato enviado pela ficha
Get-ChildItem $Origem -File | Where-Object { $_.Name -match '^gc-[a-z]+\.(png|jpg|jpeg|webp)$' } | ForEach-Object {
  $img = Open-Retrato $_.FullName
  try {
    # acha o personagem: pixels que não são fundo (transparente ou branco), só na faixa central
    # (fora do logotipo do jogo no canto de cima e do aviso de direitos no canto de baixo)
    $src = New-Object System.Drawing.Bitmap $img
    $x0 = [int]($img.Width * 0.18); $x1 = [int]($img.Width * 0.80); $y1 = [int]($img.Height * 0.88)
    $minX = $img.Width; $maxX = 0; $minY = $img.Height
    for ($yy = 0; $yy -lt $y1; $yy += 4) { for ($xx = $x0; $xx -lt $x1; $xx += 4) {
      $px = $src.GetPixel($xx, $yy)
      if ($px.A -gt 40 -and ($px.R + $px.G + $px.B) -lt 720) { if ($xx -lt $minX) { $minX = $xx }; if ($xx -gt $maxX) { $maxX = $xx }; if ($yy -lt $minY) { $minY = $yy } }
    } }
    $src.Dispose()
    # arte estreita (já recortada no personagem, como a da wiki): usa a largura toda, a partir do topo
    if ($maxX -le $minX -or $img.Width -lt $img.Height * 0.6) { $minX = 0; $maxX = $img.Width - 1; $minY = 0 }
    # recorte 4:5 a partir do alto da cabeça, centrado no personagem (cabeça e tronco)
    $w = [Math]::Min($img.Width, [int](($maxX - $minX + 1) * $(if ($minX -eq 0) { 1 } else { 0.95 })))
    $w = [Math]::Min($w, [int](($img.Height - $minY) * 0.8))
    $h = [Math]::Min($img.Height, [int]($w * 1.25))
    $x = [Math]::Max(0, [Math]::Min($img.Width - $w, [int](($minX + $maxX) / 2 - $w / 2)))
    $top = [Math]::Max(0, [Math]::Min($img.Height - $h, $minY - $(if ($minY -eq 0) { 0 } else { [int]($h * 0.04) })))
    $k = [Math]::Min(1.0, 360.0 / $h)
    $ow = [Math]::Max(1, [int]($w * $k)); $oh = [Math]::Max(1, [int]($h * $k))
    $bmp = New-Object System.Drawing.Bitmap $ow, $oh
    $g = [System.Drawing.Graphics]::FromImage($bmp)
    $g.Clear($fundo)
    $g.InterpolationMode = [System.Drawing.Drawing2D.InterpolationMode]::HighQualityBicubic
    $g.DrawImage($img, (New-Object System.Drawing.Rectangle 0, 0, $ow, $oh), (New-Object System.Drawing.Rectangle $x, $top, $w, $h), [System.Drawing.GraphicsUnit]::Pixel)
    $g.Dispose()
    $out = Join-Path $destino ($_.BaseName + '.jpg')
    $bmp.Save($out, $jpeg, $par)
    $bmp.Dispose()
    Write-Output ("{0}: {1}x{2} -> {3}x{4}, {5} KB" -f $_.BaseName, $img.Width, $img.Height, $ow, $oh, [int]((Get-Item $out).Length / 1024))
  } finally { $img.Dispose() }
}
