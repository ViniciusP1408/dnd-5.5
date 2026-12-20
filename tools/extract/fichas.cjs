'use strict';
/*
 * Fichas de criatura das magias de invocação (pedido de 18/12/2026: "Pode montar", depois de oferecer montar a ficha de
 * criatura que o texto do PDF desmonta). As fichas foram transcritas da página do livro em fichas-magias.json; aqui
 * cada uma vai para a magia dona (spell.creature) e os parágrafos soltos que sobraram dela saem do texto — também os
 * que o PDF jogou dentro de outra magia (ex.: metade do Espírito Aberrante estava em Invocar Animais). Um trecho só
 * sai se cada palavra dele estiver na ficha; qualquer coisa fora do lugar faz a extração parar.
 */
// hífen de fim de linha some na extração ("Pseudo-" + "observador"), então a comparação ignora o hífen
const fold = (x) => String(x).normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().replace(/-/g, '');
const words = (x) => fold(x).split(/[\s.,…()"“”;:[\]]+/).filter(Boolean);
// rótulos que o livro imprime na ficha e que o JSON guarda como estrutura
const LABELS = 'MOD SG CA PV Deslocamento For Des Con Int Sab Car';

function vocabulary(f) {
  const parts = [LABELS, f.name, f.type, f.ca, f.pv, f.speed, ...f.abilities.flat(), ...f.lines.flat()];
  for (const s of f.sections) parts.push(s.title, ...s.entries.flatMap((e) => [e.name, e.text]));
  return new Set(words(parts.join(' ')));
}

/** Devolve as magias cujo texto mudou (para juntar de novo as palavras partidas que ficaram vizinhas). */
function applyCreatures(spells, fichas) {
  const touched = new Set();
  for (const f of fichas) {
    const owner = spells.find((s) => s.name === f.spell);
    if (!owner) throw new Error('magia da ficha não existe: ' + f.spell);
    if (owner.creature) throw new Error('magia com duas fichas: ' + f.spell);
    const vocab = vocabulary(f);
    for (const r of f.fromText) {
      const sp = spells.find((s) => s.name === r.spell);
      if (!sp) throw new Error('magia do trecho não existe: ' + r.spell);
      const t = sp.text;
      const starts = t.map((p, i) => (p === r.first ? i : -1)).filter((i) => i >= 0);
      if (starts.length !== 1) throw new Error('trecho "' + r.first + '" em ' + starts.length + ' lugares de ' + r.spell);
      const a = starts[0];
      const b = t.findIndex((p, i) => i >= a && p.startsWith(r.last));
      if (b < 0) throw new Error('fim do trecho "' + r.last + '" não achado em ' + r.spell);
      const missing = words(t.slice(a, b + 1).join(' ')).filter((w) => !vocab.has(w));
      if (missing.length) throw new Error('trecho de ' + r.spell + ' tem texto fora da ficha ' + f.name + ': ' + missing.join(' '));
      t.splice(a, b - a + 1);
      touched.add(sp);
    }
    for (const s of f.sections) for (const e of s.entries) if (!e.name || !e.text) throw new Error('entrada vazia em ' + f.name);
    if (f.abilities.length !== 6 || f.abilities.some((x) => x.length !== 4)) throw new Error('atributos incompletos em ' + f.name);
    const { spell, fromText, ...creature } = f;
    owner.creature = creature;
  }
  return [...touched];
}

/*
 * Fichas das criaturas das características de classe (fichas-classes.json, pedido de 20/12/2026): vão para feature.creatures.
 * O trecho solto começa em from.start e vai até from.until (a ficha seguinte) ou até o fim da característica. Sai só se for
 * a mesma sequência de palavras da ficha, na ordem do livro.
 */
function applyClassCreatures(classes, fichas) {
  const featureOf = (f, name) => {
    const cls = classes.find((c) => c.id === f.class);
    const sub = cls && cls.subclasses.find((s) => s.id === f.subclass);
    const x = sub && sub.features.find((y) => y.name === name);
    if (!x) throw new Error('característica da ficha não existe: ' + name);
    return x;
  };
  for (const f of fichas) {
    const src = featureOf(f, f.from.feature);
    const all = src.text.join('\n');
    const a = all.indexOf(f.from.start);
    const b = f.from.until ? all.indexOf(f.from.until, a) : all.length;
    if (a < 0 || b < 0 || all.indexOf(f.from.start, a + 1) >= 0) throw new Error('trecho da ficha não achado: ' + f.name);
    // MOD/SG são só cabeçalho; as linhas Sentidos/Idiomas/ND e os atributos trocam de lugar entre as fichas do livro
    const book = words(all.slice(a, b)).filter((w) => !['mod', 'sg'].includes(w)).sort();
    const ours = words([f.name, f.type, 'CA', f.ca, 'Iniciativa', f.initiative, 'PV', f.pv, 'Deslocamento', f.speed, ...f.abilities.flat(), ...f.lines.flat(), ...f.sections.flatMap((s) => [s.title, ...s.entries.flatMap((e) => [e.name, e.text])])].join(' ')).sort();
    if (book.join(' ') !== ours.join(' ')) throw new Error('ficha ' + f.name + ' não tem as mesmas palavras do livro');
    src.text = (all.slice(0, a) + all.slice(b)).split('\n').map((p) => p.trim()).filter(Boolean);
    const { class: c, subclass, feature, from, ...creature } = f;
    const owner = featureOf(f, feature);
    (owner.creatures = owner.creatures || []).push(creature);
  }
}

module.exports = { applyCreatures, applyClassCreatures };
