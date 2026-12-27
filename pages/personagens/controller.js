/* Lista de personagens salvos no navegador, com importação/exportação JSON. */
(function () {
  'use strict';
  const { html, $, mountHeader, download, pickFile, toast, slug } = window.DND_DOM;
  const store = window.dndStore;
  const CH = window.DND_CHARACTER;
  const EXAMPLES = (window.DND_EXAMPLES || []).filter((e) => window.DND_HOMEBREW.disponivel(e.id));
  const isExample = (c) => window.DND_STORE.isExample(c);

  async function render() {
    const chars = await store.list();
    $('#app').innerHTML = String(html`
      <div class="page-title">
        <div><h1>Personagens</h1><p>Salvos neste navegador. Exporte um arquivo para guardar ou levar para outro computador.</p></div>
        <div class="btn-row">
          <a class="btn btn--primary" href="criador.html">✦ Novo personagem</a>
          <button class="btn" type="button" data-act="import">Importar JSON</button>
          <button class="btn" type="button" data-act="export-all" ${chars.length ? '' : 'disabled'}>Exportar todos</button>
          ${EXAMPLES.length ? html`<button class="btn" type="button" data-act="restore-examples" title="Devolve as fichas de exemplo (Grand Chase) ao original e traz de volta as que foram excluídas">Restaurar fichas de exemplo</button>` : ''}
        </div>
      </div>
      ${chars.some(isExample) ? html`<p class="muted examples-note">As fichas marcadas como <span class="chip chip--accent">Exemplo</span> são personagens de Grand Chase (os 12 Escolhidos da profecia, mais Dio, Zero, Lire e Ryan), prontos no nível 3 para você ver como a ficha funciona. Pode mexer à vontade: "Restaurar fichas de exemplo" volta tudo ao original.</p>` : ''}
      ${chars.length
        ? html`<div class="grid grid--cards">${chars.map((c) => {
            const d = CH.derive(c);
            return html`<article class="card char-card" data-id="${c.id}">
              <span class="char-card__pic" aria-hidden="true">${c.portrait ? html`<img src="${c.portrait}" alt="" />` : window.DND_PORTRAIT.initials(c.name)}</span>
              <a class="card__title" href="ficha.html?id=${encodeURIComponent(c.id)}">${c.name || 'Sem nome'}</a>
              ${isExample(c) ? html`<span class="chip chip--accent char-card__tag">Exemplo</span>` : ''}
              <span class="card__meta">${[d.species && d.species.name, d.cls && d.cls.name + (d.subclass ? ' (' + d.subclass.name + ')' : ''), 'Nível ' + c.level].filter(Boolean).join(' · ')}</span>
              <span class="card__meta">${d.background ? 'Antecedente: ' + d.background.name : ''}</span>
              <div class="char-card__stats"><span>PV ${d.hpMax}</span><span>CA ${d.ac.value}</span><span>BP +${d.pb}</span></div>
              <div class="btn-row">
                <a class="btn btn--sm btn--primary" href="ficha.html?id=${encodeURIComponent(c.id)}">Ficha</a>
                <a class="btn btn--sm" href="criador.html?id=${encodeURIComponent(c.id)}">Editar</a>
                <button class="btn btn--sm" type="button" data-act="dup">Duplicar</button>
                <button class="btn btn--sm" type="button" data-act="export">Exportar</button>
                <button class="btn btn--sm btn--danger" type="button" data-act="del">Excluir</button>
              </div>
            </article>`;
          })}</div>`
        : html`<div class="empty"><p>Nenhum personagem salvo ainda.</p><a class="btn btn--primary" href="criador.html">Criar o primeiro</a></div>`}
    `);
  }

  async function onClick(e) {
    const btn = e.target.closest('[data-act]');
    if (!btn) return;
    const act = btn.dataset.act;
    const card = btn.closest('[data-id]');
    const id = card && card.dataset.id;
    try {
      if (act === 'import') {
        const text = await pickFile();
        if (!text) return;
        const saved = await store.importJSON(text);
        toast(`${saved.length} personagem(ns) importado(s).`, 'ok');
      } else if (act === 'export-all') {
        const all = await store.list();
        download('personagens-dnd55.json', store.exportJSON(all));
      } else if (act === 'export') {
        const c = await store.get(id);
        download(`${slug(c.name || 'personagem')}.json`, store.exportJSON(c));
      } else if (act === 'dup') {
        const c = await store.get(id);
        const copy = { ...c, id: CH.uid(), name: (c.name || 'Personagem') + ' (cópia)', createdAt: new Date().toISOString() };
        await store.save(copy);
        toast('Personagem duplicado.', 'ok');
      } else if (act === 'restore-examples') {
        if (!confirm(`Restaurar as ${EXAMPLES.length} fichas de exemplo? As que foram excluídas voltam e as mudanças feitas nelas são desfeitas. Seus outros personagens não mudam.`)) return;
        window.DND_STORE.seedExamples(EXAMPLES, { restore: true });
        toast('Fichas de exemplo restauradas.', 'ok');
      } else if (act === 'del') {
        const c = await store.get(id);
        if (!confirm(`Excluir "${c.name || 'Sem nome'}" deste navegador? Esta ação não pode ser desfeita (exporte antes se quiser guardar).`)) return;
        await store.remove(id);
        toast('Personagem excluído.');
      }
      await render();
    } catch (err) {
      toast(err.message || String(err), 'err');
    }
  }

  document.addEventListener('DOMContentLoaded', () => {
    mountHeader('personagens');
    $('#app').addEventListener('click', onClick);
    render();
  });
})();
