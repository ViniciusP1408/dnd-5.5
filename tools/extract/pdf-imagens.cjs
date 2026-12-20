// Extrai as imagens de uma página do PDF do livro (JPEG direto; demais como bytes) e o conteúdo da página.
// Uso: node tools/extract/pdf-imagens.cjs "<pdf>" <página do PDF, 1 = primeira> <pasta de saída>
// A página impressa do Livro do Jogador 5.5 é a página do PDF menos 6 (pág. 345 = PDF 351).
const fs = require('fs');
const zlib = require('zlib');
const path = require('path');
const [, , file, pageArg, outDir] = process.argv;
const buf = fs.readFileSync(file);
const s = buf.toString('latin1');
const objs = new Map(); // num -> { dict: string, streamStart, streamLen } or { text }

// 1) objetos soltos
const re = /(\d+)\s+(\d+)\s+obj\b/g;
let m;
while ((m = re.exec(s))) {
  const num = Number(m[1]);
  const start = m.index + m[0].length;
  const end = s.indexOf('endobj', start);
  if (end < 0) continue;
  const body = s.slice(start, end);
  const si = body.indexOf('stream');
  if (si >= 0 && /^\s*<</.test(body)) {
    let ds = start + si + 6;
    if (s[ds] === '\r') ds++;
    if (s[ds] === '\n') ds++;
    const dict = body.slice(0, si);
    objs.set(num, { dict, streamStart: ds, raw: true });
  } else objs.set(num, { text: body });
  re.lastIndex = end;
}
function get(num) {
  return objs.get(num);
}
function resolveLen(dict) {
  const r = dict.match(/\/Length\s+(\d+)\s+0\s+R/);
  if (r) return Number((get(Number(r[1])).text || '').trim());
  const d = dict.match(/\/Length\s+(\d+)/);
  return d ? Number(d[1]) : 0;
}
function streamBytes(o) {
  const len = resolveLen(o.dict);
  return buf.subarray(o.streamStart, o.streamStart + len);
}
function decoded(o) {
  const b = streamBytes(o);
  return /FlateDecode/.test(o.dict) && !/DCTDecode/.test(o.dict) ? zlib.inflateSync(b) : b;
}
// 2) object streams
for (const [, o] of [...objs]) {
  if (!o.dict || !/\/Type\s*\/ObjStm/.test(o.dict)) continue;
  const n = Number(o.dict.match(/\/N\s+(\d+)/)[1]);
  const first = Number(o.dict.match(/\/First\s+(\d+)/)[1]);
  const data = decoded(o).toString('latin1');
  const head = data.slice(0, first).trim().split(/\s+/).map(Number);
  for (let i = 0; i < n; i++) {
    const num = head[2 * i];
    const off = first + head[2 * i + 1];
    const next = i + 1 < n ? first + head[2 * i + 3] : data.length;
    if (!objs.has(num)) objs.set(num, { text: data.slice(off, next) });
  }
}
const textOf = (num) => {
  const o = get(num);
  return o ? o.text || o.dict : '';
};
const ref = (str, key) => {
  const r = str.match(new RegExp('/' + key + '\\s+(\\d+)\\s+0\\s+R'));
  return r ? Number(r[1]) : null;
};
// 3) páginas
const rootNum = (() => {
  const t = s.match(/\/Root\s+(\d+)\s+0\s+R/g);
  return Number(t[t.length - 1].match(/(\d+)/)[1]);
})();
const pages = [];
function walk(num) {
  const t = textOf(num);
  if (/\/Type\s*\/Pages/.test(t)) {
    const kids = t.match(/\/Kids\s*\[([^\]]*)\]/)[1].match(/(\d+)\s+0\s+R/g).map((x) => Number(x.split(/\s+/)[0]));
    kids.forEach(walk);
  } else pages.push(num);
}
walk(ref(textOf(rootNum), 'Pages'));
console.log('páginas:', pages.length);
const pageNum = pages[Number(pageArg) - 1];
const pageTxt = textOf(pageNum);
console.log('MediaBox:', (pageTxt.match(/\/MediaBox\s*\[[^\]]*\]/) || [''])[0]);
function dictOf(str, key) {
  // /Resources pode ser ref ou inline
  const r = ref(str, key);
  if (r != null) return textOf(r);
  const i = str.indexOf('/' + key);
  if (i < 0) return '';
  let j = str.indexOf('<<', i), depth = 0, k = j;
  for (; k < str.length; k++) {
    if (str.startsWith('<<', k)) { depth++; k++; } else if (str.startsWith('>>', k)) { depth--; k++; if (!depth) break; }
  }
  return str.slice(j, k + 1);
}
fs.mkdirSync(outDir, { recursive: true });
const seen = new Set();
function scanResources(res, label) {
  const xo = dictOf(res, 'XObject');
  for (const mm of xo.matchAll(/\/([^\s/<>]+)\s+(\d+)\s+0\s+R/g)) {
    const num = Number(mm[2]);
    if (seen.has(num)) continue;
    seen.add(num);
    const o = get(num);
    if (!o || !o.dict) continue;
    if (/\/Subtype\s*\/Image/.test(o.dict)) {
      const w = (o.dict.match(/\/Width\s+(\d+)/) || [])[1], h = (o.dict.match(/\/Height\s+(\d+)/) || [])[1];
      const filt = (o.dict.match(/\/Filter\s*(\[[^\]]*\]|\/\w+)/) || [])[1];
      const smask = ref(o.dict, 'SMask');
      console.log(label, mm[1], 'obj', num, w + 'x' + h, filt, 'cs', (o.dict.match(/\/ColorSpace\s*(\/\w+|\d+ 0 R|\[[^\]]*\])/) || [])[1], smask ? 'smask ' + smask : '');
      if (/DCTDecode/.test(filt || '')) fs.writeFileSync(path.join(outDir, 'img-' + num + '.jpg'), streamBytes(o));
      else if (/JPXDecode/.test(filt || '')) fs.writeFileSync(path.join(outDir, 'img-' + num + '.jp2'), streamBytes(o));
      else fs.writeFileSync(path.join(outDir, 'img-' + num + '.raw'), decoded(o));
    } else if (/\/Subtype\s*\/Form/.test(o.dict)) {
      scanResources(dictOf(o.dict, 'Resources'), label + ' > form ' + num);
    }
  }
}
scanResources(dictOf(pageTxt, 'Resources'), 'página');

// conteúdo da página (para posições de texto e da imagem)
const cRefs = (() => {
  const a = pageTxt.match(/\/Contents\s*\[([^\]]*)\]/);
  if (a) return a[1].match(/(\d+)\s+0\s+R/g).map((x) => Number(x.split(/\s+/)[0]));
  return [ref(pageTxt, 'Contents')];
})();
const content = cRefs.map((n) => decoded(get(n)).toString('latin1')).join('\n');
fs.writeFileSync(path.join(outDir, 'content.txt'), content);
console.log('conteúdo:', content.length, 'bytes');
