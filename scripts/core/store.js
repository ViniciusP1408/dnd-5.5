/* Camada de dados dos personagens.
   Hoje: localStorage. A interface (list/get/save/remove/importJSON/exportJSON) é assíncrona
   para que um adaptador Supabase possa substituir este sem mudar as páginas. */
(function (root) {
  'use strict';

  const KEY = 'dnd55.characters.v1';

  function memoryStorage() {
    const m = new Map();
    return { getItem: (k) => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: (k) => m.delete(k) };
  }

  function createLocalAdapter(storage) {
    const st = storage || (typeof localStorage !== 'undefined' ? localStorage : memoryStorage());
    const readAll = () => {
      try {
        const parsed = JSON.parse(st.getItem(KEY) || '[]');
        return Array.isArray(parsed) ? parsed : [];
      } catch (_) {
        return [];
      }
    };
    const writeAll = (list) => st.setItem(KEY, JSON.stringify(list));
    return {
      kind: 'local',
      async list() {
        return readAll().sort((a, b) => String(b.updatedAt).localeCompare(String(a.updatedAt)));
      },
      async get(id) {
        return readAll().find((c) => c.id === id) || null;
      },
      async save(character) {
        const list = readAll();
        const c = { ...character, updatedAt: new Date().toISOString() };
        const i = list.findIndex((x) => x.id === c.id);
        if (i >= 0) list[i] = c;
        else list.push(c);
        writeAll(list);
        return c;
      },
      async remove(id) {
        writeAll(readAll().filter((c) => c.id !== id));
      },
    };
  }

  function createStore(adapter) {
    const CH = () => root.DND_CHARACTER;
    const a = adapter || createLocalAdapter();
    // personagem indisponível (homebrew.js) fica guardado, mas não aparece nem abre
    const visivel = (c) => !!c && (!root.DND_HOMEBREW || root.DND_HOMEBREW.disponivel(c.id));
    return {
      adapter: a,
      list: () => a.list().then((l) => l.filter(visivel).map((c) => CH().normalize(c))),
      get: (id) => a.get(id).then((c) => (visivel(c) ? CH().normalize(c) : null)),
      save: (c) => a.save(CH().normalize(c)),
      remove: (id) => a.remove(id),
      /** Exporta um ou vários personagens como texto JSON. */
      exportJSON(chars) {
        return JSON.stringify({ format: 'dnd55-characters', version: 1, exportedAt: new Date().toISOString(), characters: [].concat(chars) }, null, 2);
      },
      /** Importa JSON exportado (ou um personagem solto). IDs repetidos ganham novo id. */
      async importJSON(text) {
        const data = JSON.parse(text);
        const list = Array.isArray(data) ? data : data && Array.isArray(data.characters) ? data.characters : data && data.id ? [data] : null;
        if (!list) throw new Error('Arquivo não reconhecido: esperado um export de personagens.');
        const existing = new Set((await a.list()).map((c) => c.id));
        const saved = [];
        for (const raw of list) {
          const c = CH().normalize(raw);
          if (existing.has(c.id)) c.id = CH().uid();
          saved.push(await a.save(c));
        }
        return saved;
      },
    };
  }

  /*
   * Fichas de exemplo (scripts/content/exemplos.js): entram uma vez em cada navegador.
   * SEED_KEY guarda os ids já colocados, para que uma ficha de exemplo excluída não volte sozinha.
   * restore = true devolve todas ao original (substitui as cópias editadas).
   * exampleRev (21/12): quando o site traz uma versão nova de uma ficha de exemplo (revisão diferente da salva),
   * a cópia salva é trocada sozinha pela nova, sem precisar de "Restaurar"; o que foi mexido nela se perde.
   * Ficha de exemplo excluída continua excluída.
   * PIC_KEY: ficha de exemplo já salva e sem imagem recebe a imagem nova uma vez (o resto do que a pessoa mudou fica);
   * se depois a pessoa tirar a imagem, ela não volta sozinha.
   */
  const SEED_KEY = 'dnd55.examples.v1';
  const PIC_KEY = 'dnd55.examples.pics.v1';
  function seedExamples(examples, opts) {
    const st = (opts && opts.storage) || (typeof localStorage !== 'undefined' ? localStorage : null);
    if (!st || !Array.isArray(examples) || !examples.length) return 0;
    const restore = !!(opts && opts.restore);
    let seeded = [];
    let list = [];
    let pics = [];
    try {
      seeded = JSON.parse(st.getItem(SEED_KEY) || '[]');
      list = JSON.parse(st.getItem(KEY) || '[]');
      pics = JSON.parse(st.getItem(PIC_KEY) || '[]');
    } catch (_) {
      return 0;
    }
    if (!Array.isArray(seeded)) seeded = [];
    if (!Array.isArray(list)) list = [];
    if (!Array.isArray(pics)) pics = [];
    let added = 0;
    for (const ex of examples) {
      if (!ex.portrait || pics.includes(ex.id)) continue;
      const cur = list.find((c) => c.id === ex.id);
      if (cur && !cur.portrait) cur.portrait = ex.portrait;
    }
    for (const ex of examples) {
      if (restore || !ex.exampleRev) continue;
      const i = list.findIndex((c) => c.id === ex.id);
      if (i >= 0 && list[i].exampleRev !== ex.exampleRev) {
        list[i] = JSON.parse(JSON.stringify(ex));
        added++;
      }
    }
    for (const ex of examples) {
      if (!restore && seeded.includes(ex.id)) continue;
      const copy = JSON.parse(JSON.stringify(ex));
      const i = list.findIndex((c) => c.id === ex.id);
      if (i >= 0 && !restore) continue;
      if (i >= 0) list[i] = copy;
      else list.push(copy);
      added++;
    }
    st.setItem(KEY, JSON.stringify(list));
    st.setItem(SEED_KEY, JSON.stringify([...new Set([...seeded, ...examples.map((e) => e.id)])]));
    st.setItem(PIC_KEY, JSON.stringify([...new Set([...pics, ...examples.filter((e) => e.portrait).map((e) => e.id)])]));
    return added;
  }
  const isExample = (c) => !!c && typeof c.id === 'string' && Array.isArray(root.DND_EXAMPLES) && root.DND_EXAMPLES.some((e) => e.id === c.id);

  const api = { KEY, SEED_KEY, PIC_KEY, createLocalAdapter, createStore, memoryStorage, seedExamples, isExample };
  root.DND_STORE = api;
  root.dndStore = createStore();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
