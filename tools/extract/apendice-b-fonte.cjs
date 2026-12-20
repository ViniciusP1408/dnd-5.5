'use strict';
/*
 * Gera fontes/phb55-apendice-b.txt: o Apêndice B (págs. 346–359 do livro = 352–365 do PDF) lido coluna por coluna.
 * No texto corrido (phb55-raw.txt) as duas colunas se misturam no meio dos blocos de estatísticas (ex.: o Elefante
 * aparecia dentro da Esfinge Maravilhosa). Precisa do pdftotext (xpdf) e do PDF do livro; roda uma vez só:
 *   node tools/extract/apendice-b-fonte.cjs "<caminho do PDF>"
 * A divisória das colunas muda entre página par e ímpar do PDF (margem interna). Para cada página, as duas colunas
 * juntas têm de ter exatamente as mesmas letras da página inteira (nada cortado, nada repetido); senão a geração para.
 */
const { execFileSync } = require('child_process');
const fs = require('fs');
const path = require('path');

const pdf = process.argv[2];
if (!pdf) throw new Error('uso: node tools/extract/apendice-b-fonte.cjs "<PDF do Livro do Jogador>"');
const run = (p, opt) => execFileSync('pdftotext', ['-enc', 'UTF-8', '-f', String(p), '-l', String(p), ...opt, pdf, '-'], { encoding: 'utf8' }).replace(/\f/g, '');
const letters = (s) => [...s.replace(/\s/g, '')].sort().join('');
const out = [];
for (let p = 352; p <= 365; p++) {
  // margens em pontos a partir da borda: página par do PDF corta a esquerda a 325 da borda direita, ímpar a 290
  const [r, l] = p % 2 ? [290, 325] : [325, 290];
  const left = run(p, ['-marginr', String(r)]);
  const right = run(p, ['-marginl', String(l)]);
  if (letters(left + right) !== letters(run(p, []))) throw new Error('página ' + p + ' do PDF: as colunas não somam a página');
  out.push(`@@ página ${p - 6} · coluna da esquerda`, left.trimEnd(), `@@ página ${p - 6} · coluna da direita`, right.trimEnd());
}
const file = path.join(__dirname, '..', '..', 'fontes', 'phb55-apendice-b.txt');
fs.writeFileSync(file, out.join('\n') + '\n');
console.log('Apêndice B → ' + file);
