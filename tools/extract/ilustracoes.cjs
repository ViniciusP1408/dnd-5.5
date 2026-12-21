'use strict';
/*
 * Ilustrações de criaturas do livro (ver ilustracoes.json e ilustracoes-imagens.cjs). Magias recebem spell.figure e
 * a legenda sai do texto da magia, onde o PDF a tinha deixado (às vezes na magia vizinha: a legenda do Convocar
 * Feérico estava no texto de Convocar Familiar); criaturas do Apêndice B recebem creature.figure, com a legenda
 * conferida contra as legendas que a leitura do apêndice encontrou.
 */
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..', '..');
const list = (f) => JSON.parse(fs.readFileSync(path.join(__dirname, f || 'ilustracoes.json'), 'utf8'));

function figure(f, pasta) {
  return {
    caption: f.caption,
    ...(f.alt ? { alt: f.alt } : {}), // descrição nossa, só para leitor de tela, quando o livro não traz legenda
    page: f.page,
    images: f.images.map(([, , width, height], i) => {
      const base = `images/${pasta || 'criaturas'}/${f.id}-${i + 1}`;
      const mask = ['-mascara.jpg', '-mascara.png'].map((x) => base + x).find((x) => fs.existsSync(path.join(ROOT, x)));
      if (!fs.existsSync(path.join(ROOT, base + '.jpg')) || !mask) throw new Error('ilustração sem arquivo: ' + base + ' (rode ilustracoes-imagens.cjs)');
      return { src: base + '.jpg', mask, width, height };
    }),
  };
}

function applySpellFigures(spells) {
  for (const f of list().filter((x) => x.spell)) {
    const owner = spells.find((s) => s.name === f.spell);
    if (!owner) throw new Error('magia da ilustração não existe: ' + f.spell);
    const moved = [];
    for (const r of f.fromText || []) {
      const sp = spells.find((s) => s.name === r.spell);
      const hits = sp ? sp.text.filter((p) => p === r.text).length : 0;
      if (hits !== 1) throw new Error('legenda "' + r.text + '" em ' + hits + ' lugares de ' + r.spell);
      sp.text.splice(sp.text.indexOf(r.text), 1);
      moved.push(r.text);
    }
    // a legenda que sai do texto é exatamente a que fica embaixo da imagem
    if (moved.length && moved.join(' ') !== f.caption) throw new Error('legenda de ' + f.id + ' não confere com o texto: ' + moved.join(' '));
    owner.figure = figure(f);
  }
}

function applyCreatureFigures(creatures, captions) {
  for (const f of list().filter((x) => x.creature)) {
    const c = creatures.find((x) => x.name === f.creature);
    if (!c) throw new Error('criatura da ilustração não existe: ' + f.creature);
    if (!captions.includes(f.caption)) throw new Error('legenda "' + f.caption + '" não está no Apêndice B');
    c.figure = figure(f);
  }
}

/** Aplica fn em todo texto de um objeto (no lugar). */
function mapText(o, fn) {
  for (const k of Object.keys(o)) {
    if (typeof o[k] === 'string') o[k] = fn(o[k]);
    else if (o[k] && typeof o[k] === 'object') mapText(o[k], fn);
  }
}

/*
 * Ilustrações do capítulo 3 (ilustracoes-classes.json): cls.figure (abertura), subclasse.figure e cls.scenes / subclasse.scenes.
 * Os textos impressos junto das artes tinham vazado para o meio das regras e saem de lá, porque agora ficam embaixo da imagem:
 * a legenda das cenas, o rótulo "Subclasse <nome> <página>" e o nome da próxima classe no fim da última característica.
 */
function applyClassFigures(classes) {
  const all = list('ilustracoes-classes.json');
  const subs = classes.flatMap((c) => c.subclasses.map((s) => s.name));
  const labels = subs.concat('Juramento da Vingança'); // o rótulo do livro difere do nome no texto ("de Vingança")
  const label = new RegExp('(^| )Subclasse (?:' + labels.join('|') + ')(?: \\d{1,3}(?= |$))?(?= |$)', 'g');
  const tidy = (t) => t.replace(/ {2,}/g, ' ').trim();
  mapText(classes, (t) => (t.includes('Subclasse ') ? tidy(t.replace(label, '')) : t));
  classes.forEach((c, i) => {
    const next = classes[i + 1];
    if (next) mapText(c, (t) => (t.endsWith('. ' + next.name) ? t.slice(0, -next.name.length - 1) : t.replace(new RegExp('\\. \\d{1,3} ' + next.name + '$'), '.')));
  });
  for (const f of all.filter((x) => x.inText)) {
    let hits = 0;
    mapText(classes, (t) => {
      if (!t.includes(f.caption)) return t;
      hits += t.split(f.caption).length - 1;
      const [a, b] = t.split(f.caption);
      // a legenda podia cair no meio de uma palavra hifenizada ("com- … ponente")
      return /[a-zà-ú]- $/.test(a) && /^ [a-zà-ú]/.test(b) ? a.slice(0, -2) + b.slice(1) : tidy(a + b);
    });
    if (hits !== 1) throw new Error('legenda "' + f.caption + '" em ' + hits + ' lugares');
  }
  for (const f of all.filter((x) => x.target !== 'capitulo')) {
    const c = classes.find((x) => x.id === f.target);
    const sub = c && c.subclasses.find((s) => s.id === (f.sub || f.place));
    if (!c || (f.sub && !sub)) throw new Error('classe da ilustração não existe: ' + f.id);
    if (f.sub) sub.figure = figure(f, 'classes');
    else if (!f.place) c.figure = figure(f, 'classes');
    else if (sub) (sub.scenes = sub.scenes || []).push(figure(f, 'classes'));
    else if (['features', 'options', 'spells'].includes(f.place)) (c.scenes = c.scenes || []).push({ place: f.place, ...figure(f, 'classes') });
    else throw new Error('lugar desconhecido: ' + f.place);
  }
  return figure(all.find((x) => x.target === 'capitulo'), 'classes');
}

/*
 * Ilustrações das espécies (capítulo 4, ilustracoes-especies.json; pedido de 20/12: "vamos colocar imagens das especies
 * como fizemos com as classes"): especie.figure (a arte da página da espécie) e especie.scenes (as outras artes).
 * A legenda impressa junto de uma arte (inText) tinha vazado para o texto da espécie e sai de lá.
 */
function applySpeciesFigures(species) {
  const all = list('ilustracoes-especies.json');
  for (const f of all.filter((x) => x.inText)) {
    let hits = 0;
    for (const sp of species) {
      const fix = (t) => {
        if (!t.includes(f.caption)) return t;
        hits += t.split(f.caption).length - 1;
        return t.split(f.caption).join(' ').replace(/ {2,}/g, ' ').trim();
      };
      sp.lore = sp.lore.map(fix);
      for (const t of sp.traits) t.text = fix(t.text);
    }
    if (hits !== 1) throw new Error('legenda "' + f.caption + '" em ' + hits + ' lugares');
  }
  for (const f of all) {
    const sp = species.find((x) => x.id === f.target);
    if (!sp) throw new Error('espécie da ilustração não existe: ' + f.id);
    if (!f.place) sp.figure = figure(f, 'especies');
    else if (f.place === 'scene') (sp.scenes = sp.scenes || []).push(figure(f, 'especies'));
    else throw new Error('lugar desconhecido: ' + f.place);
  }
}

module.exports = { applySpellFigures, applyCreatureFigures, applyClassFigures, applySpeciesFigures };
