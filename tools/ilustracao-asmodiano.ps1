# Ilustração da espécie homebrew Asmodiano (pedido de 20/12: "coloque também uma imagem para os asmodianos").
# Junta as artes do Dio e do Zero (Grand Chase, postas pelo usuário em images/exemplos/) lado a lado e grava
# images/especies/asmodiano-1.jpg (a arte) e asmodiano-1-mascara.png (recorte em tons de cinza tirado da transparência,
# usado como máscara de luminância, como as ilustrações do livro). O logo e a nota de copyright saem da arte; o crédito
# (Grand Chase, KOG) fica na legenda, em scripts/content/homebrew.js.
#   powershell -File tools/ilustracao-asmodiano.ps1
param([int]$Altura = 560)
Add-Type -AssemblyName PresentationCore, WindowsBase, System.Drawing
$raiz = Split-Path $PSScriptRoot -Parent
$fontes = @('Dio13.webp', 'Zero8.webp') | ForEach-Object { Join-Path $raiz "images\exemplos\$_" }

function Abrir-Arte([string]$p) {
  $s = [IO.File]::OpenRead($p)
  $d = [Windows.Media.Imaging.BitmapDecoder]::Create($s, 'PreservePixelFormat', 'OnLoad')
  $f = New-Object Windows.Media.Imaging.FormatConvertedBitmap($d.Frames[0], [Windows.Media.PixelFormats]::Bgra32, $null, 0)
  $w = $f.PixelWidth; $h = $f.PixelHeight
  $px = New-Object byte[] ($w * $h * 4); $f.CopyPixels($px, $w * 4, 0); $s.Close()
  # tira o logo (canto de cima à direita) e a nota de copyright (faixa de baixo); o crédito vai na legenda
  for ($y = 0; $y -lt $h; $y++) { for ($x = 0; $x -lt $w; $x++) { if (($y -lt $h * 0.09 -and $x -gt $w * 0.72) -or $y -gt $h * 0.955) { $px[($y * $w + $x) * 4 + 3] = 0 } } }
  # caixa do personagem: pixels com alfa
  $x0 = $w; $y0 = $h; $x1 = 0; $y1 = 0
  for ($y = 0; $y -lt $h; $y++) { for ($x = 0; $x -lt $w; $x++) { if ($px[($y * $w + $x) * 4 + 3] -gt 16) { if ($x -lt $x0) { $x0 = $x }; if ($x -gt $x1) { $x1 = $x }; if ($y -lt $y0) { $y0 = $y }; if ($y -gt $y1) { $y1 = $y } } } }
  $bmp = New-Object System.Drawing.Bitmap $w, $h, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
  $r = New-Object System.Drawing.Rectangle 0, 0, $w, $h
  $bd = $bmp.LockBits($r, 'WriteOnly', $bmp.PixelFormat)
  [Runtime.InteropServices.Marshal]::Copy($px, 0, $bd.Scan0, $px.Length); $bmp.UnlockBits($bd)
  [pscustomobject]@{ Bmp = $bmp; Caixa = (New-Object System.Drawing.Rectangle $x0, $y0, ($x1 - $x0 + 1), ($y1 - $y0 + 1)) }
}

$artes = $fontes | ForEach-Object { Abrir-Arte $_ }
$gap = 8
$larguras = $artes | ForEach-Object { [int][Math]::Round($_.Caixa.Width * $Altura / $_.Caixa.Height) }
$W = [int](($larguras | Measure-Object -Sum).Sum + $gap * ($artes.Count - 1))
$tela = New-Object System.Drawing.Bitmap $W, $Altura, ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb)
$g = [System.Drawing.Graphics]::FromImage($tela); $g.InterpolationMode = 'HighQualityBicubic'; $g.Clear([System.Drawing.Color]::Transparent)
$x = 0
for ($i = 0; $i -lt $artes.Count; $i++) {
  $g.DrawImage($artes[$i].Bmp, (New-Object System.Drawing.Rectangle $x, 0, $larguras[$i], $Altura), $artes[$i].Caixa, 'Pixel')
  $x += $larguras[$i] + $gap
}
$g.Dispose()

# arte (fundo escuro, some atrás da máscara) e máscara (alfa → cinza)
$arte = New-Object System.Drawing.Bitmap $W, $Altura
$mask = New-Object System.Drawing.Bitmap $W, $Altura
$ga = [System.Drawing.Graphics]::FromImage($arte); $ga.Clear([System.Drawing.Color]::FromArgb(30, 33, 40)); $ga.DrawImage($tela, 0, 0); $ga.Dispose()
$r = New-Object System.Drawing.Rectangle 0, 0, $W, $Altura
$bt = $tela.LockBits($r, 'ReadOnly', ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb))
$px = New-Object byte[] ($W * $Altura * 4); [Runtime.InteropServices.Marshal]::Copy($bt.Scan0, $px, 0, $px.Length); $tela.UnlockBits($bt)
for ($k = 0; $k -lt $px.Length; $k += 4) { $a = $px[$k + 3]; $px[$k] = $a; $px[$k + 1] = $a; $px[$k + 2] = $a; $px[$k + 3] = 255 }
$bm = $mask.LockBits($r, 'WriteOnly', ([System.Drawing.Imaging.PixelFormat]::Format32bppArgb))
[Runtime.InteropServices.Marshal]::Copy($px, 0, $bm.Scan0, $px.Length); $mask.UnlockBits($bm)

$saida = Join-Path $raiz 'images\especies'
$enc = [System.Drawing.Imaging.ImageCodecInfo]::GetImageEncoders() | Where-Object { $_.MimeType -eq 'image/jpeg' }
$par = New-Object System.Drawing.Imaging.EncoderParameters 1
$par.Param[0] = New-Object System.Drawing.Imaging.EncoderParameter ([System.Drawing.Imaging.Encoder]::Quality), 86L
$arte.Save((Join-Path $saida 'asmodiano-1.jpg'), $enc, $par)
$mask.Save((Join-Path $saida 'asmodiano-1-mascara.png'), [System.Drawing.Imaging.ImageFormat]::Png)
"asmodiano-1: ${W}x$Altura"
