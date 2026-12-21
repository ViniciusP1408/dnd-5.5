'use strict';
/*
 * Tira do PDF as ilustrações de criaturas listadas em ilustracoes.json (pedido de 18/12/2026: "trazer a imagem das
 * criaturas que tem no livro") para images/criaturas/: <id>-<n>.jpg (a arte) e <id>-<n>-mascara.jpg (o recorte em tons
 * de cinza que o PDF usa como transparência; a tela usa como máscara de luminância). Precisa do PDF; roda uma vez só:
 *   node tools/extract/ilustracoes-imagens.cjs "<caminho do PDF>" [pasta]
 * Com [pasta] (criaturas, classes ou especies), tira só as ilustrações dessa pasta.
 * Usa pdf-imagens.cjs para extrair cada página e confere o tamanho de cada imagem com o JSON.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const os = require('os');
const path = require('path');
const zlib = require('zlib');

const pdf = process.argv[2];
if (!pdf) throw new Error('uso: node tools/extract/ilustracoes-imagens.cjs "<PDF do Livro do Jogador>"');
const read = (f, pasta) => JSON.parse(fs.readFileSync(path.join(__dirname, f), 'utf8')).map((x) => ({ ...x, pasta }));
// criaturas (Entrega 17) em images/criaturas/ e classes (Entrega 18) em images/classes/
// espécies (Entrega 46) em images/especies/
const only = process.argv[3];
const list = [...read('ilustracoes.json', 'criaturas'), ...read('ilustracoes-classes.json', 'classes'), ...read('ilustracoes-especies.json', 'especies')].filter((f) => !only || f.pasta === only);
const images = path.join(__dirname, '..', '..', 'images');
const tmp = fs.mkdtempSync(path.join(os.tmpdir(), 'ilustracoes-'));
const done = new Map();
/*
 * Máscara guardada sem JPEG (FlateDecode com preditor PNG): cada linha já vem com o byte de filtro do PNG, então os
 * bytes viram o IDAT de um PNG em tons de cinza sem mexer em nenhum pixel.
 */
function grayPNG(rows, w, h) {
  if (rows.length !== h * (w + 1)) throw new Error('máscara crua com tamanho inesperado: ' + rows.length + ' para ' + w + 'x' + h);
  const crcT = Array.from({ length: 256 }, (_, n) => { let c = n; for (let k = 0; k < 8; k++) c = c & 1 ? 0xedb88320 ^ (c >>> 1) : c >>> 1; return c >>> 0; });
  const crc = (b) => { let c = 0xffffffff; for (const x of b) c = crcT[(c ^ x) & 255] ^ (c >>> 8); return (c ^ 0xffffffff) >>> 0; };
  const chunk = (type, data) => {
    const len = Buffer.alloc(4); len.writeUInt32BE(data.length);
    const td = Buffer.concat([Buffer.from(type, 'latin1'), data]);
    const c = Buffer.alloc(4); c.writeUInt32BE(crc(td));
    return Buffer.concat([len, td, c]);
  };
  const ihdr = Buffer.alloc(13); ihdr.writeUInt32BE(w, 0); ihdr.writeUInt32BE(h, 4); ihdr[8] = 8; ihdr[9] = 0;
  return Buffer.concat([Buffer.from([137, 80, 78, 71, 13, 10, 26, 10]), chunk('IHDR', ihdr), chunk('IDAT', zlib.deflateSync(rows)), chunk('IEND', Buffer.alloc(0))]);
}
for (const f of list) {
  const dir = path.join(tmp, String(f.pdf));
  if (!done.has(f.pdf)) done.set(f.pdf, execFileSync('node', [path.join(__dirname, 'pdf-imagens.cjs'), pdf, String(f.pdf), dir], { encoding: 'utf8' }));
  const listing = done.get(f.pdf);
  const out = path.join(images, f.pasta);
  fs.mkdirSync(out, { recursive: true });
  f.images.forEach(([img, mask, w, h], i) => {
    const line = listing.split('\n').find((l) => new RegExp(`obj ${img} `).test(l));
    if (!line || !line.includes(`${w}x${h}`) || !line.includes('smask ' + mask)) throw new Error(f.id + ': objeto ' + img + ' não confere: ' + line);
    fs.copyFileSync(path.join(dir, 'img-' + img + '.jpg'), path.join(out, `${f.id}-${i + 1}.jpg`));
    const jpg = path.join(dir, 'img-' + mask + '.jpg');
    if (fs.existsSync(jpg)) fs.copyFileSync(jpg, path.join(out, `${f.id}-${i + 1}-mascara.jpg`));
    else fs.writeFileSync(path.join(out, `${f.id}-${i + 1}-mascara.png`), grayPNG(fs.readFileSync(path.join(dir, 'img-' + mask + '.raw')), w, h));
  });
}
fs.rmSync(tmp, { recursive: true, force: true });
console.log(list.length + ' ilustrações → ' + images);
