'use strict';
const { loadLines, cleanSlice, findLine, writeCatalog, slug, reflow, splitTitle } = require('./source.cjs');
const { applySpeciesFigures } = require('./ilustracoes.cjs');

const BACKGROUNDS = ['Acólito', 'Andarilho', 'Artesão', 'Artista', 'Charlatão', 'Criminoso', 'Eremita', 'Escriba', 'Fazendeiro', 'Guarda', 'Guia', 'Marinheiro', 'Mercador', 'Nobre', 'Sábio', 'Soldado'];
const SPECIES = ['Aasimar', 'Anão', 'Draconato', 'Elfo', 'Gnomo', 'Golias', 'Humano', 'Orc', 'Pequenino', 'Tiferino'];
const ABBR = { Força: 'for', Destreza: 'des', Constituição: 'con', Inteligência: 'int', Sabedoria: 'sab', Carisma: 'car' };

function run() {
  const lines = loadLines();
  const start = findLine(lines, /^Dezesseis antecedentes são apresentados/, 13000);
  const end = findLine(lines, /^Glossário de Regras$|^CAPÍTULO 5$/, start);
  const body = cleanSlice(lines, start + 1, end);

  // ---- Antecedentes
  const bgStarts = [];
  body.forEach((l, i) => /^Valores de Atributo:/.test(l) && bgStarts.push(i));
  const speciesStart = body.findIndex((l) => /^Tipo de Criatura:/.test(l));
  const backgrounds = bgStarts.slice(0, 16).map((s, k) => {
    const e = k + 1 < 16 ? bgStarts[k + 1] : speciesStart;
    const block = body.slice(s, e).filter((l) => l.length > 2 && l !== 'A' && !/^[A-ZÀ-Ú]$/.test(l));
    const joined = block.join(' ').replace(/\s+/g, ' ');
    const m = joined.match(
      /Valores de Atributo: (.+?) Talento: (.+?) \(veja o capítulo 5\) Proficiências? em Perícias?: (.+?) Proficiência com Ferramentas: (.+?) Equipamento: (.+?\(B\) 50 PO)\s*(.*)$/
    );
    if (!m) {
      console.warn('Antecedente não reconhecido', BACKGROUNDS[k], joined.slice(0, 200));
      return null;
    }
    return {
      id: slug(BACKGROUNDS[k]),
      name: BACKGROUNDS[k],
      abilities: m[1].split(/,\s*/).map((a) => ABBR[a.trim()]),
      feat: m[2].trim(),
      skills: m[3].split(/,\s*/).map((x) => x.trim()),
      tool: m[4].trim().replace(/\s*\(veja o capítulo 6\)/, ''),
      equipment: m[5].trim(),
      description: m[6].trim().replace(new RegExp('\\s+(' + BACKGROUNDS.join('|') + '|Traços de Aasimar)$'), ''),
    };
  });

  // ---- Espécies (âncoras: primeira frase da descrição de cada espécie)
  const LORE = [/^Aasimar \(pronuncia-se/, /^Anões foram criados/, /^Os ancestrais dos draconatos/, /^Criados por Corellon/, /^Gnomos são seres/, /^Os golias, que se destacam/, /^Presentes em todo o multiverso/, /^Os orcs atribuem/, /^Guiados por deuses/, /^Os tiferinos nascem/];
  const loreAt = LORE.map((re) => findLine(lines, re, 13000));
  const tipoAt = loreAt.map((l) => findLine(lines, /^Tipo de Criatura:/, l));
  const chEnd = findLine(lines, /^Talentos$/, tipoAt[9]);
  const species = SPECIES.map((name, k) => {
    const lore = reflow(cleanSlice(lines, loreAt[k], tipoAt[k]).filter((l) => l.length > 40));
    const traitLines = cleanSlice(lines, tipoAt[k], k + 1 < 10 ? loreAt[k + 1] : chEnd).filter((l) => l.length > 3);
    const head = traitLines.join(' ').replace(/\s+/g, ' ');
    const hm = head.match(/^Tipo de Criatura: (\S+) Tamanho: (.+?) Deslocamento: ([\d,]+ metros)\s*(.*)$/);
    const tailRe = new RegExp('\\s+(' + SPECIES.join('|') + ')$');
    const traits = reflow([hm ? hm[4] : head]).map(splitTitle).map((t) => ({ ...t, text: t.text.replace(/\s*Tiferino Infernal Tiferino Ctônico Tiferino Abissal Tiferino$/, '').replace(/\s*CAPÍTULO 5$/, '').replace(tailRe, '') }));
    // remove tabelas embaralhadas (os dados delas ficam em scripts/rules/species-core.js)
    for (const t of traits) {
      t.text = t.text
        .replace(/\s*Linhagem Élfica Linhagem Nível 1[\s\S]*$/, '')
        .replace(/\s*Legados Ínferos Legado Nível 1[\s\S]*$/, '')
        .replace(/\s*Herança Dracônica Dragão Tipo de Dano[\s\S]*?Venenoso Ígneo (?=Ataque de Sopro\.)/, ' ');
    }
    for (let i = 0; i < traits.length; i++) {
      const m = traits[i].title === 'Herança Dracônica' && traits[i].text.match(/^(.*?) (Ataque de Sopro)\. (.*)$/);
      if (m) {
        traits[i].text = m[1];
        traits.splice(i + 1, 0, { title: m[2], text: m[3] });
      }
    }
    return { id: slug(name), name, creatureType: hm ? hm[1] : 'Humanoide', size: hm ? hm[2].trim() : '', speed: hm ? hm[3] : '9 metros', lore, traits };
  });
  writeCatalog('backgrounds.js', 'DND_BACKGROUNDS', backgrounds.filter(Boolean));
  applySpeciesFigures(species);
  writeCatalog('species.js', 'DND_SPECIES', species);
  console.log(`Antecedentes: ${backgrounds.filter(Boolean).length}; Espécies: ${species.length}`);
}

if (require.main === module) run();
module.exports = { run };
