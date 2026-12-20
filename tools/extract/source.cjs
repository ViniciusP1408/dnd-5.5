'use strict';
// Carrega e limpa o texto extraído do Livro do Jogador 5.5E (pdftotext sem -layout).
const fs = require('fs');
const path = require('path');

const RAW = path.join(__dirname, '..', '..', 'fontes', 'phb55-raw.txt');

function loadLines() {
  return fs
    .readFileSync(RAW, 'utf8')
    .replace(/\r/g, '')
    .replace(/\f/g, '\n')
    // versaletes do PDF ficam na área de uso privado (U+F761 = a, U+F7E0 = à)
    .replace(/[\uF761-\uF77A]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xf761 + 97))
    .replace(/[\uF7E0-\uF7FE]/g, (c) => String.fromCharCode(c.charCodeAt(0) - 0xf7e0 + 0xe0))
    .split('\n');
}

const FOOTER = /^(CAPÍTULO \d+|APÊNDICE [A-C]) \| /;
const PAGE = /^\d{1,3}$/;
// Créditos de ilustradores: linhas só com maiúsculas, ex.: "RICHARD WHITTERS", "ZUZANNA WUZYK, WAYNE ENGLAND"
const CREDIT = /^[A-ZÀ-ÖØ-Þ][A-ZÀ-ÖØ-Þ'’.\- ]+(, [A-ZÀ-ÖØ-Þ][A-ZÀ-ÖØ-Þ'’.\- ]+)*$/;

function isNoise(line) {
  const t = line.trim();
  if (!t) return false;
  if (FOOTER.test(t)) return true;
  if (PAGE.test(t)) return true;
  if (/^.{3,60} Subclasse \d{1,3}$/.test(t)) return true;
  // legendas embaralhadas pelo PDF (texto sobreposto): palavras com várias trocas de caixa
  if (/[a-zà-ú][A-ZÀ-Ú][a-zà-ú]+[A-ZÀ-Ú][a-zà-ú]/.test(t)) return true;
  if (CREDIT.test(t) && t.includes(' ') && t.length < 60 && !/^(CA|PV|ND|XP|BP|MOD|SG)\b/.test(t)) return true;
  return false;
}

/** Retorna linhas limpas entre [start, end) (1-based, inclusive start). */
function cleanSlice(lines, start, end) {
  const out = [];
  for (let i = start - 1; i < end - 1 && i < lines.length; i++) {
    const l = lines[i];
    if (isNoise(l)) continue;
    out.push(l.trim());
  }
  // junta hifenização de quebra de linha: "con-" + "jurador"
  const joined = [];
  for (let i = 0; i < out.length; i++) {
    const cur = out[i];
    if (/[a-zà-ú]-$/.test(cur) && i + 1 < out.length && /^[a-zà-ú]/.test(out[i + 1])) {
      out[i + 1] = cur.slice(0, -1) + out[i + 1];
      continue;
    }
    joined.push(cur);
  }
  return joined;
}

function findLine(lines, re, from = 1) {
  for (let i = from - 1; i < lines.length; i++) if (re.test(lines[i])) return i + 1;
  return -1;
}

/** Junta linhas em parágrafos: linhas vazias separam parágrafos. */
function paragraphs(lines) {
  const paras = [];
  let cur = [];
  for (const l of lines) {
    if (!l) {
      if (cur.length) paras.push(cur.join(' '));
      cur = [];
    } else cur.push(l);
  }
  if (cur.length) paras.push(cur.join(' '));
  return paras.map((p) => p.replace(/\s+/g, ' ').replace(/(\w)- (\w)/g, '$1$2').trim()).filter(Boolean);
}

const STOP_START = /^(Você|Se|Ao|Quando|Uma|Um|O|A|Os|As|Em|Esse|Essa|Este|Esta|Isso|Para|Por|Com|Caso|Após|Cada|Enquanto|Depois|Sempre|Até|No|Na|Nos|Nas|Seu|Sua|Seus|Suas|Uma|E|Mas|Por|Além|Assim|Escolha|Role|Jogue)(?=\s|$)/;

function isTitle(t) {
  if (t.length > 48 || STOP_START.test(t)) return false;
  const words = t.split(/\s+/);
  if (words.length > 7) return false;
  const big = words.filter((w) => w.length > 3);
  if (!big.length) return /^[A-ZÀ-Ú]/.test(t);
  const caps = big.filter((w) => /^[A-ZÀ-Ú(]/.test(w)).length;
  return /^[A-ZÀ-Ú]/.test(t) && caps / big.length >= 0.6;
}

/**
 * Junta linhas de um bloco e redivide em parágrafos nos pontos "Título. Texto",
 * já que o pdftotext mistura quebras de coluna com quebras de parágrafo.
 */
function reflow(lines) {
  const text = lines.filter(Boolean).join(' ').replace(/\s+/g, ' ').replace(/- -/g, '-').replace(/([a-zà-ú])- ([a-zà-ú])/g, '$1$2').trim();
  if (!text) return [];
  const out = [];
  // candidatos: após fim de frase, "Título." seguido de espaço
  const re = /(?<=[.!?:)”"]) (?=([A-ZÀ-Ú][^.!?:]{1,47})\. )/g;
  let last = 0;
  let m;
  while ((m = re.exec(text))) {
    if (!isTitle(m[1])) continue;
    out.push(text.slice(last, m.index).trim());
    last = m.index + 1;
  }
  out.push(text.slice(last).trim());
  return out.filter(Boolean).map((p) => p.replace(/^([A-ZÀ-Ú]) (?!(?:a|o|e|é|os|as|um|uma)\s)([a-zà-ú]+)/, "$1$2"));
}

/** Separa "Título. resto" de um parágrafo, se houver título. */
function splitTitle(p) {
  const m = p.match(/^([A-ZÀ-Ú][^.!?:]{1,47})\. (.*)$/);
  if (m && isTitle(m[1])) return { title: m[1], text: m[2] };
  return { title: null, text: p };
}

function writeCatalog(file, globalName, data) {
  const out = path.join(__dirname, '..', '..', 'scripts', 'catalogs', file);
  fs.mkdirSync(path.dirname(out), { recursive: true });
  const body =
    '// Gerado por tools/extract — não editar à mão.\n' +
    `// Fonte: Livro do Jogador D&D 5.5E (2024), tradução Heróis Anônimos.\n` +
    `window.${globalName} = ${JSON.stringify(data, null, 1)};\n`;
  fs.writeFileSync(out, body, 'utf8');
  return out;
}

function slug(s) {
  return s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '');
}

module.exports = { loadLines, cleanSlice, findLine, paragraphs, writeCatalog, slug, isNoise, reflow, splitTitle, isTitle };
