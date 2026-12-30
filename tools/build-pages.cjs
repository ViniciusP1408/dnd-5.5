'use strict';
// Gera os .html da raiz a partir de templates/site-shell.html (mesmo padrão do Arquivo Oculto).
// Uso: node tools/build-pages.cjs
const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const shell = fs.readFileSync(path.join(ROOT, 'templates', 'site-shell.html'), 'utf8');

const CORE = ['scripts/core/dom.js', 'scripts/core/nav.js', 'scripts/ui/vfx.js'];
// fichas de exemplo (Grand Chase): só nas telas que listam ou abrem personagens
const EXAMPLES = 'scripts/content/exemplos.js';
const RULES = ['scripts/rules/core.js', 'scripts/rules/class-core.js', 'scripts/rules/species-core.js', 'scripts/content/homebrew.js', 'scripts/rules/inventory.js', 'scripts/rules/dice.js', 'scripts/rules/spell-auto.js', 'scripts/rules/summon.js', 'scripts/rules/character.js', 'scripts/core/store.js'];
// seção Grand Chase (27/12): dados e efeitos; a ficha também usa
const GC = ['scripts/content/grandchase.js', 'scripts/ui/gc-vfx.js'];
const CAT = (names) => names.map((n) => `scripts/catalogs/${n}.js`);
const ALL_CATS = CAT(['classes', 'species', 'backgrounds', 'feats', 'spells', 'equipment']);

const PAGES = [
  { file: 'index.html', id: 'inicio', title: 'Início', desc: 'Grimório D&D 5.5 — criação de personagens e compêndio de regras.', scripts: [...CORE, ...CAT(['classes', 'species', 'backgrounds', 'feats', 'equipment']), ...RULES, EXAMPLES] },
  { file: 'compendio.html', id: 'compendio', title: 'Compêndio', desc: 'Regras, classes, subclasses, espécies, antecedentes, talentos, magias e equipamento do D&D 5.5.', scripts: [...CORE, ...ALL_CATS, ...CAT(['rules']), ...RULES, 'scripts/content/diferencas.js'] },
  { file: 'personagens.html', id: 'personagens', title: 'Personagens', desc: 'Seus personagens salvos.', scripts: [...CORE, ...CAT(['classes', 'species', 'backgrounds', 'feats', 'equipment']), ...RULES, EXAMPLES, 'scripts/ui/portrait.js'] },
  { file: 'criador.html', id: 'criador', title: 'Criar Personagem', desc: 'Assistente de criação de personagem D&D 5.5.', scripts: [...CORE, ...ALL_CATS, ...RULES, 'scripts/ui/choices.js'] },
  { file: 'ficha.html', id: 'ficha', title: 'Ficha', desc: 'Ficha de personagem D&D 5.5.', scripts: [...CORE, ...ALL_CATS, 'scripts/catalogs/rules.js', ...RULES, EXAMPLES, 'scripts/rules/undo.js', 'scripts/ui/choices.js', 'scripts/ui/som.js', 'scripts/ui/rolls.js', 'scripts/ui/portrait.js', 'scripts/ui/despertar-canvas.js', ...GC, 'scripts/ui/despertar.js', 'scripts/ui/golpes.js', 'scripts/ui/golpes-armas.js', 'scripts/ui/estados.js', 'scripts/ui/gc-ficha.js'], styles: ['styles/despertar.css', 'styles/grandchase.css', 'styles/estados.css'] },
  { file: 'grandchase.html', id: 'grandchase', title: 'Grand Chase', desc: 'Heróis, armas, classes, povos e lugares de Grand Chase para jogar D&D 5.5.', scripts: [...CORE, ...CAT(['classes', 'species', 'backgrounds', 'feats', 'equipment']), ...RULES, EXAMPLES, 'scripts/ui/despertar-canvas.js', ...GC, 'scripts/ui/despertar.js'], styles: ['styles/despertar.css', 'styles/grandchase.css'] },
];

function build() {
  for (const p of PAGES) {
    const dir = `pages/${p.id}`;
    const scripts = [...p.scripts];
    for (const f of ['view.js', 'controller.js']) if (fs.existsSync(path.join(ROOT, dir, f))) scripts.push(`${dir}/${f}`);
    const css = [...(fs.existsSync(path.join(ROOT, dir, 'styles.css')) ? [`${dir}/styles.css`] : []), ...(p.styles || [])];
    const styles = css.map((s) => `<link rel="stylesheet" href="${s}" />`).join('\n    ');
    const out = shell
      .replace(/{{TITLE}}/g, p.title)
      .replace(/{{DESC}}/g, p.desc)
      .replace(/{{PAGE}}/g, p.id)
      .replace('{{PAGE_STYLES}}', styles)
      .replace('{{SCRIPTS}}', scripts.map((s) => `<script defer src="${s}"></script>`).join('\n    '));
    fs.writeFileSync(path.join(ROOT, p.file), out);
  }
  console.log('Páginas geradas:', PAGES.map((p) => p.file).join(', '));
}

if (require.main === module) build();
module.exports = { build, PAGES };
