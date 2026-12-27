/* Utilitários de DOM, navegação e tema compartilhados por todas as páginas. */
(function (root) {
  'use strict';

  const esc = (s) =>
    String(s == null ? '' : s)
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&#39;');

  /** Template literal com escape automático; use raw() para HTML confiável. */
  function html(strings, ...values) {
    let out = '';
    strings.forEach((s, i) => {
      out += s;
      if (i < values.length) {
        const v = values[i];
        if (v && v.__raw) out += v.html;
        else if (Array.isArray(v)) out += v.map((x) => (x && x.__raw ? x.html : esc(x))).join('');
        else out += esc(v);
      }
    });
    return raw(out);
  }
  const raw = (h) => ({ __raw: true, html: String(h), toString: () => String(h) });

  const $ = (sel, el) => (el || document).querySelector(sel);
  const $$ = (sel, el) => Array.from((el || document).querySelectorAll(sel));

  function slug(s) {
    return String(s)
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-|-$/g, '');
  }
  const fold = (s) => String(s || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

  /*
   * Caixas laterais do livro (o índice do livro marca "(caixa lateral)"). Nos catálogos o texto delas veio colado
   * num parágrafo; aqui ele ganha o quadro do livro. O texto não muda: só o desenho.
   */
  const SIDEBARS = ['Arredondar para Baixo', 'Identificando uma Magia em Andamento', 'O Que o Seu Personagem Faria?', 'Sessão Zero', 'Talentos Adicionais no Nível 20', 'Armas Improvisadas', 'O Repertório do Bardo', 'Expandindo e Substituindo um Livro de Magias', 'Antecedentes e Espécies de Livros Antigos', 'Atacantes e Alvos Invisíveis', 'Criaturas sem Alinhamento', 'Exceções Sobrepõem Regras Gerais', 'Interpretando Jogadas de Dados na História', 'Jogando com um Grid', 'Nocauteando uma Criatura', 'Ordem de Marcha', 'Perícias com Atributos Diferentes', 'Quebrando seu Juramento', 'Um Grupo Equilibrado', 'Variante: Tamanhos de Equipamento', 'Vendendo Equipamento'];
  const SIDEBAR_RE = new RegExp('(^|[.!?…»”] )(' + SIDEBARS.map((t) => t.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ') (?=[A-ZÀ-Ú“"])', 'i');
  const SIDEBAR_SET = new Set(SIDEBARS.map((t) => fold(t)));
  /** Título de seção que é caixa lateral do livro. */
  const isSidebar = (title) => SIDEBAR_SET.has(fold(title));
  /** { before, title, text } quando o parágrafo tem uma caixa lateral; senão null. */
  function sidebarSplit(p) {
    const m = String(p).match(SIDEBAR_RE);
    if (!m) return null;
    const at = m.index + m[1].length;
    return { before: String(p).slice(0, at).trim(), title: m[2], text: String(p).slice(at + m[2].length + 1) };
  }

  /**
   * Parágrafos do livro; "Título. Texto" vira título em destaque e linhas "• x" viram lista. `tables` (opcional): tabelas do livro { title, page, head, rows, note, afterParagraph },
   * cada uma desenhada logo depois do parágrafo de índice afterParagraph (sem índice, no fim).
   */
  function paragraphs(arr, tables) {
    const out = [];
    let list = null;
    const tbs = tables || [];
    const flush = () => {
      if (list) out.push(html`<ul>${list.map((li) => html`<li>${li}</li>`)}</ul>`);
      list = null;
    };
    const tablesAt = (i) => {
      const here = tbs.filter((t) => t.afterParagraph === i);
      if (!here.length) return;
      flush();
      here.forEach((t) => out.push(bookTable(t)));
    };
    (arr || []).forEach((p, i) => {
      paragraph(p);
      tablesAt(i);
    });
    flush();
    tbs.filter((t) => t.afterParagraph == null || t.afterParagraph >= (arr || []).length).forEach((t) => out.push(bookTable(t)));
    return out;
    function paragraph(p) {
      if (/^[•●▪]\s?/.test(p)) {
        if (!list) list = [];
        list.push(p.replace(/^[•●▪]\s?/, ''));
        return;
      }
      flush();
      const side = sidebarSplit(p);
      if (side) {
        if (side.before) paragraph(side.before);
        out.push(html`<aside class="book-side"><p class="book-side__title">${side.title}</p><p>${side.text}</p></aside>`);
        return;
      }
      const m = String(p).match(/^([A-ZÀ-Ú0-9][^.!?:]{1,60}?)\. (.+)$/s);
      const words = m ? m[1].split(/\s+/) : [];
      const titleish = m && words.length <= 8 && words.filter((w) => /^[A-ZÀ-Ú0-9(]/.test(w)).length >= Math.ceil(words.length / 2);
      if (titleish) out.push(html`<p><span class="rule-title">${m[1]}.</span> ${m[2]}</p>`);
      else out.push(html`<p>${p}</p>`);
    }
  }
  /**
   * Links para o Apêndice B: num texto que cita "apêndice B", a expressão e os nomes das criaturas de lá viram links
   * para o bloco de estatísticas no Compêndio (Regras › Apêndice B). Textos que não citam o apêndice ficam iguais, para
   * não ligar nomes que só coincidem (o Lobo da Fúria dos Selvagens, por exemplo). opts: { base: 'compendio.html', blank }.
   */
  let creatureIndex = null;
  function linkCreatures(markup, opts) {
    const s = Array.isArray(markup) ? markup.map(String).join('') : String(markup == null ? '' : markup);
    if (!/ap[êe]ndice B/i.test(s)) return raw(s);
    if (!creatureIndex) {
      const rules = root.DND_RULES;
      const chs = Array.isArray(rules) ? rules : (rules && rules.chapters) || [];
      const ch = chs.find((c) => c.id === 'estatisticas-de-criaturas');
      const list = ch ? ch.sections.filter((x) => x.creature).map((x) => [x.creature.name, x.id]) : [];
      const names = list.map((x) => x[0]).sort((a, b) => b.length - a.length);
      creatureIndex = { ids: Object.fromEntries(list), re: names.length ? new RegExp('(?<![\\p{L}])(' + names.map((n) => n.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|') + ')(?![\\p{L}])', 'gu') : null };
    }
    const o = opts || {};
    const attrs = o.blank ? ' target="_blank" rel="noopener"' : '';
    const href = (id) => esc((o.base || '') + '#regras/estatisticas-de-criaturas' + (id ? '/' + id : ''));
    // primeiro separa "apêndice B"; os nomes só são trocados no texto que sobra (nada é trocado duas vezes)
    const names = (text) => (creatureIndex.re ? text.replace(creatureIndex.re, (n) => '<a class="creature-link" href="' + href(creatureIndex.ids[n]) + '"' + attrs + ' title="Bloco de estatísticas no Apêndice B">' + n + '</a>') : text);
    const link = (text) =>
      text
        .split(/(ap[êe]ndice B)/gi)
        .map((p, i) => (i % 2 ? '<a class="creature-link" href="' + href() + '"' + attrs + '>' + p + '</a>' : names(p)))
        .join('');
    return raw(s.replace(/(<a\b[^>]*>[\s\S]*?<\/a>)|(<[^>]+>)|([^<]+)/g, (m, a, tag, text) => a || tag || link(text)));
  }

  /** Tabela do livro (ex.: Ações, Bugigangas, Presságios). Células curtas não quebram linha. */
  function bookTable(t) {
    const cell = (x, i) => {
      const cls = String(x).length <= (i ? 12 : 16) ? 'is-short' : '';
      return i ? html`<td class="${cls}">${x}</td>` : html`<td class="${cls}"><strong>${x}</strong></td>`;
    };
    return html`<div class="table-wrap rule-table"><table>${t.title ? html`<caption>${t.title}${t.page ? html`<span class="rule-table__page">pág. ${t.page}</span>` : ''}</caption>` : ''}<thead><tr>${t.head.map((h) => html`<th>${h}</th>`)}</tr></thead>
      <tbody>${t.rows.map((r) => html`<tr>${r.map(cell)}</tr>`)}</tbody></table>${t.note ? html`<p class="rule-table__note">${t.note}</p>` : ''}</div>`;
  }

  /*
   * Ficha de criatura (transcrita do livro): spell.creature nas magias de invocação e as criaturas do Apêndice B.
   * Com opts.spell, a ficha vem calculada pelo círculo (DND_SUMMON) e mostra a escolha do círculo; "Fórmula" mostra o
   * texto do livro. opts.circle fixa o círculo (diálogo de conjurar, que já escolheu o espaço).
   */
  /** Ilustração do livro (arte + recorte em tons de cinza usado como máscara de luminância); clique abre a arte. */
  function bookFigure(f, cls) {
    if (!f) return '';
    const img = (i) => html`<a class="book-fig__art" href="${i.src}" target="_blank" rel="noopener" title="Abrir a imagem em tamanho real"><img src="${i.src}" width="${i.width}" height="${i.height}" alt="${f.caption || f.alt || ''}" loading="lazy" decoding="async" style="${raw("-webkit-mask-image: url('" + i.mask + "'); mask-image: url('" + i.mask + "')")}" /></a>`;
    return html`<figure class="book-fig ${cls || ''}"><div class="book-fig__imgs">${f.images.map(img)}</div><figcaption>${f.caption || ''}${f.page ? html`<span class="rule-table__page">pág. ${f.page}</span>` : ''}</figcaption></figure>`;
  }
  const creatureCircle = new Map(); // id da magia → círculo escolhido (sobrevive ao redesenho da tela)
  function creatureBlock(c, opts) {
    if (!c) return '';
    const o = opts || {};
    const sp = o.spell;
    const S = root.DND_SUMMON;
    const fixed = o.circle != null;
    const n = sp && S ? (fixed ? Number(o.circle) : creatureCircle.has(sp.id) ? creatureCircle.get(sp.id) : sp.level) : 'livro';
    const fig = c.figure || (sp && sp.figure); // cena larga vai na largura toda; figura vertical fica ao lado
    const k = o.caster || null; // { attack, dc, pb, mod, who } do personagem (só na ficha)
    const pal = (S && o.companion) || null; // { attack, dc, pb, mod, level } do guardião (Companheiro Primal, só na ficha)
    const shown = pal ? S.forCompanion(c, pal) : n === 'livro' ? c : S.forCaster(S.atCircle(c, n, sp), k);
    const abil = (a) => html`<div class="creature__abil"><span class="creature__abil-name">${a[0]}</span><strong>${a[1]}</strong><small>MOD ${a[2]} · SG ${a[3]}</small></div>`;
    const entry = (e) => html`<p class="${e.sub ? 'creature__sub' : ''}"><strong><em>${e.name}.</em></strong> ${e.text}</p>`;
    const picker = sp && S && !fixed
      ? html`<div class="creature__circle no-print" role="group" aria-label="Círculo usado"><span class="muted">Círculo usado:</span>${S.circles(sp).map((i) => html`<button type="button" class="creature__pick ${n === i ? 'is-active' : ''}" data-creature-circle="${i}" aria-pressed="${n === i}">${i}º</button>`)}<button type="button" class="creature__pick ${n === 'livro' ? 'is-active' : ''}" data-creature-circle="livro" aria-pressed="${n === 'livro'}" title="Mostrar as fórmulas como no livro">Fórmula</button></div>`
      : '';
    const signed = (x) => (x < 0 ? '–' + -x : '+' + x);
    const note = pal
      ? html`<p class="creature__calc muted">Calculada para o nível ${pal.level} de Guardião, com Sabedoria ${signed(pal.mod)}, ataque ${signed(pal.attack)} e CD ${pal.dc}.</p>`
      : sp && S && n !== 'livro' ? html`<p class="creature__calc muted">Calculada para o ${n}º círculo${k ? html`, com ataque ${k.attack < 0 ? '–' + -k.attack : '+' + k.attack} e CD ${k.dc}${k.who ? ' (' + k.who + ')' : ''}` : ''}.</p>` : '';
    return html`<section class="creature" aria-label="Ficha: ${c.name}" ${raw(sp ? 'data-creature-spell="' + esc(sp.id) + '"' + (k ? " data-creature-caster='" + esc(JSON.stringify(k)) + "'" : '') : '')}>
      ${bookFigure(fig, fig && fig.images.some((i) => i.width > 1.5 * i.height) ? '' : 'book-fig--side')}
      <header class="creature__head"><h4>${c.name}${c.page ? html`<span class="rule-table__page">pág. ${c.page}</span>` : ''}</h4><p><em>${c.type}</em></p></header>
      ${picker}${note}
      <p><strong>CA</strong> ${shown.ca}${c.initiative ? html` <span class="creature__gap"></span><strong>Iniciativa</strong> ${c.initiative}` : ''}</p><p><strong>PV</strong> ${shown.pv}</p><p><strong>Deslocamento</strong> ${shown.speed}</p>
      <div class="creature__abils">${c.abilities.map(abil)}</div>
      ${shown.lines.map((l) => html`<p><strong>${l[0]}</strong> ${l[1]}</p>`)}
      ${shown.sections.map((s) => html`<h5>${s.title}</h5>${s.entries.map(entry)}`)}
    </section>`;
  }
  // troca de círculo: redesenha só a ficha (a magia vem do catálogo; a ficha é a do livro mesmo em magia editada)
  if (typeof document !== 'undefined')
    document.addEventListener('click', (ev) => {
      const btn = ev.target.closest && ev.target.closest('[data-creature-circle]');
      if (!btn) return;
      const box = btn.closest('[data-creature-spell]');
      const sp = box && (root.DND_SPELLS || []).find((s) => s.id === box.dataset.creatureSpell);
      if (!sp || !sp.creature) return;
      ev.preventDefault();
      const v = btn.dataset.creatureCircle;
      creatureCircle.set(sp.id, v === 'livro' ? 'livro' : Number(v));
      const tpl = document.createElement('template');
      const caster = box.dataset.creatureCaster ? JSON.parse(box.dataset.creatureCaster) : null;
      tpl.innerHTML = String(creatureBlock(sp.creature, { spell: sp, caster })).trim();
      box.replaceWith(tpl.content.firstElementChild);
    });

  function download(filename, text, type) {
    const blob = new Blob([text], { type: type || 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = filename;
    document.body.appendChild(a);
    a.click();
    setTimeout(() => {
      URL.revokeObjectURL(url);
      a.remove();
    }, 0);
  }

  function pickFile(accept) {
    return new Promise((resolve) => {
      const input = document.createElement('input');
      input.type = 'file';
      input.accept = accept || '.json,application/json';
      input.onchange = () => {
        const f = input.files && input.files[0];
        if (!f) return resolve(null);
        const r = new FileReader();
        r.onload = () => resolve(String(r.result));
        r.readAsText(f);
      };
      input.click();
    });
  }

  function toast(msg, kind) {
    let box = $('#toasts');
    if (!box) {
      box = document.createElement('div');
      box.id = 'toasts';
      box.setAttribute('role', 'status');
      box.setAttribute('aria-live', 'polite');
      document.body.appendChild(box);
    }
    const t = document.createElement('div');
    t.className = 'toast' + (kind ? ' toast--' + kind : '');
    t.textContent = msg;
    box.appendChild(t);
    setTimeout(() => t.classList.add('is-out'), 2600);
    setTimeout(() => t.remove(), 3100);
  }

  // ---------- Tema ----------
  const THEME_KEY = 'dnd55.theme';
  function applyTheme(t) {
    document.documentElement.dataset.theme = t;
  }
  function initTheme() {
    let t = null;
    try {
      t = localStorage.getItem(THEME_KEY);
    } catch (_) {}
    if (!t) t = root.matchMedia && root.matchMedia('(prefers-color-scheme: light)').matches ? 'claro' : 'escuro';
    applyTheme(t);
  }
  function toggleTheme() {
    const t = document.documentElement.dataset.theme === 'escuro' ? 'claro' : 'escuro';
    applyTheme(t);
    try {
      localStorage.setItem(THEME_KEY, t);
    } catch (_) {}
  }

  // ---------- Ícones (SVG geométricos, cor do texto; padrão de ícones do Ordo) ----------
  const ICON_PATHS = {
    inicio: '<path d="M4 20V10l8-6 8 6v10"/><path d="M10 20v-5h4v5"/><path d="M3 20h18"/>',
    compendio: '<path d="M4 5.5C6.5 4 9.5 4 12 5.5 14.5 4 17.5 4 20 5.5V19c-2.5-1.5-5.5-1.5-8 0-2.5-1.5-5.5-1.5-8 0z"/><path d="M12 5.5V19"/>',
    personagens: '<path d="M6 4h12v6a6 6 0 0 1-12 0z"/><path d="M6 9h12"/><path d="M12 4v16"/><path d="M9 20h6"/>',
    criador: '<path d="M19 4c-6 1-10 5-12 12l-2 4 4-2c7-2 11-6 12-12z"/><path d="M7 16l5-5"/>',
    // Grandark, a espada do Zero (27/12, escolha do usuário): silhueta de images/armas/grandark.webp
    grandchase: '<g transform="translate(12 12) scale(.94) translate(-13.8 -10.2) rotate(45 12 12)"><g fill="currentColor" stroke="none"><path fill-rule="evenodd" d="M14.1 8.4L14.2 10.8L16.9 9.4L15.5 13.4L14.3 14.8L16.9 13.6L15.5 17.6L14.3 19L16.9 17.8L15 22.4L12 27.2L9 22.4L7.1 17.8L9.7 19L8.5 17.6L7.1 13.6L9.7 14.8L8.5 13.4L7.1 9.4L9.8 10.8L9.9 8.4zM11.3 10.5h1.4V22l-.7 1.4-.7-1.4z"/><path d="M9 2.6L2.8 1l2.6 5.6 3.8-.4zM15 2.6L21.2 1l-2.6 5.6-3.8-.4z"/></g><circle cx="12" cy="4.6" r="3.1"/><path d="M12 3.9v1.4M12 1.2v-3l-1.9 1.3"/></g>',
    voltar: '<path d="M10 5l-7 7 7 7"/><path d="M3 12h18"/>',
    regras: '<path d="M7 4h11v14a2 2 0 0 1-2 2H6"/><path d="M7 4a2 2 0 0 0-2 2v12a2 2 0 0 0 2 2"/><path d="M10 9h5M10 13h5"/>',
    classes: '<path d="M14 4l6 0 0 6-9 9-6-6z"/><path d="M4 20l3-3"/><path d="M8 12l4 4"/>',
    especies: '<circle cx="12" cy="9" r="4"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/><path d="M8 6l-2-3M16 6l2-3"/>',
    antecedentes: '<circle cx="12" cy="12" r="8"/><path d="M15 9l-2 4-4 2 2-4z"/>',
    talentos: '<path d="M12 3l2.6 5.6 6 .7-4.5 4.1 1.2 6L12 16.4 6.7 19.4l1.2-6L3.4 9.3l6-.7z"/>',
    magias: '<path d="M12 3v4M12 17v4M3 12h4M17 12h4"/><path d="M12 8l1.2 2.8L16 12l-2.8 1.2L12 16l-1.2-2.8L8 12l2.8-1.2z"/>',
    equipamento: '<path d="M12 3l7 3v5c0 5-3 8-7 10-4-2-7-5-7-10V6z"/><path d="M12 8v8M9 11h6"/>',
    condicoes: '<path d="M3 12h4l2-5 4 10 2-5h6"/>',
    mudancas: '<path d="M4 8h13l-3-3"/><path d="M20 16H7l3 3"/>',
    d20: '<path d="M12 2.5l8.5 5v9L12 21.5l-8.5-5v-9z"/><path d="M12 2.5L7 14h10z"/><path d="M3.5 7.5L7 14l-3.5 2.5M20.5 7.5L17 14l3.5 2.5M7 14l5 7.5 5-7.5"/>',
  };
  /** Ícone em linha; herda a cor do texto. Decorativo (aria-hidden). */
  function icon(name, cls) {
    const p = ICON_PATHS[name];
    if (!p) return raw('');
    return raw('<svg class="ico ' + (cls || '') + '" viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true" focusable="false">' + p + '</svg>');
  }

  // ---------- Cabeçalho comum ----------
  const NAV = [
    { href: 'index.html', id: 'inicio', label: 'Início' },
    { href: 'compendio.html', id: 'compendio', label: 'Compêndio' },
    { href: 'personagens.html', id: 'personagens', label: 'Personagens' },
    { href: 'criador.html', id: 'criador', label: 'Criar Personagem' },
    { href: 'grandchase.html', id: 'grandchase', label: 'Grand Chase' },
  ];
  /*
   * Mantém a posição das barras de rolagem internas quando um trecho é redesenhado
   * (listas laterais, listas de escolha, catálogos). Cada área rolável é reconhecida pela
   * classe (ou data-keep-scroll) e pela ordem em que aparece.
   */
  const SCROLLERS = '.split__list, .option-pick, .pick-list, .roll-log__list, .table-wrap, [data-keep-scroll]';
  function scrollKey(el, all) {
    const k = el.dataset.keepScroll || String(el.className).split(/\s+/)[0];
    return k + ':' + all.filter((x) => (x.dataset.keepScroll || String(x.className).split(/\s+/)[0]) === k).indexOf(el);
  }
  function scrollSnapshot(rootEl) {
    if (!rootEl) return () => {};
    const all = [...rootEl.querySelectorAll(SCROLLERS)];
    const saved = new Map(all.filter((el) => el.scrollTop || el.scrollLeft).map((el) => [scrollKey(el, all), [el.scrollTop, el.scrollLeft]]));
    const self = [rootEl.scrollTop, rootEl.scrollLeft];
    return function restore() {
      rootEl.scrollTop = self[0];
      rootEl.scrollLeft = self[1];
      if (!saved.size) return;
      const now = [...rootEl.querySelectorAll(SCROLLERS)];
      for (const el of now) {
        const v = saved.get(scrollKey(el, now));
        if (v) {
          el.scrollTop = v[0];
          el.scrollLeft = v[1];
        }
      }
    };
  }
  /** Troca o conteúdo de um elemento sem perder a rolagem das áreas internas nem a dele. */
  function setHTML(el, markup) {
    const restore = scrollSnapshot(el);
    el.innerHTML = String(markup);
    restore();
  }

  function mountHeader(active) {
    const header = $('#site-header');
    if (!header) return;
    header.innerHTML = String(html`
      <button class="nav-back" type="button" hidden>${icon('voltar')}<span>Voltar</span></button>
      <a class="brand" href="index.html" aria-label="Início">
        <span class="brand__sigil" aria-hidden="true">${icon('d20', 'brand__d20')}</span>
        <span class="brand__name">Grimório<span class="brand__sub">D&amp;D 5.5</span></span>
      </a>
      <button class="nav-toggle" type="button" aria-expanded="false" aria-controls="site-nav">Menu</button>
      <nav id="site-nav" class="site-nav" aria-label="Principal">
        ${NAV.map((n) => html`<a href="${n.href}" class="${n.id === active ? 'is-active' : ''}" ${raw(n.id === active ? 'aria-current="page"' : '')}>${icon(n.id)}<span>${n.label}</span></a>`)}
      </nav>
      <button class="theme-toggle" type="button" title="Alternar tema claro/escuro" aria-label="Alternar tema">
        <span class="theme-toggle__icon" aria-hidden="true">☾</span>
      </button>
    `);
    if (root.DND_NAV) root.DND_NAV.montar($('.nav-back', header));
    $('.theme-toggle', header).addEventListener('click', toggleTheme);
    const btn = $('.nav-toggle', header);
    btn.addEventListener('click', () => {
      const open = header.classList.toggle('is-open');
      btn.setAttribute('aria-expanded', String(open));
    });
  }

  function qs(name) {
    return new URLSearchParams(root.location ? root.location.search : '').get(name);
  }

  /**
   * Imagem que pode não existir (arte das armas homebrew em images/armas/): tenta .webp, .png e .jpg nessa ordem;
   * o quadro só aparece depois que uma delas abre (sem caixa vazia piscando); se nenhuma abrir, continua escondido.
   */
  const ART_EXTS = ['webp', 'png', 'jpg'];
  function artImage(base, alt, cls) {
    return html`<figure class="art-fig ${cls || ''}"><img src="${base}.${ART_EXTS[0]}" data-art="${base}" data-art-i="0" alt="${alt}" /></figure>`;
  }
  if (typeof document !== 'undefined')
    document.addEventListener(
      'load',
      (e) => {
        const img = e.target;
        if (img && img.tagName === 'IMG' && img.dataset && img.dataset.art) img.closest('.art-fig').classList.add('is-loaded');
      },
      true
    );
  if (typeof document !== 'undefined')
    document.addEventListener(
      'error',
      (e) => {
        const img = e.target;
        if (!img || img.tagName !== 'IMG' || !img.dataset || !img.dataset.art) return;
        const i = Number(img.dataset.artI) + 1;
        if (i < ART_EXTS.length) {
          img.dataset.artI = String(i);
          img.src = img.dataset.art + '.' + ART_EXTS[i];
        } else {
          const f = img.closest('.art-fig');
          if (f) f.hidden = true;
        }
      },
      true
    );

  // Caixas que abrem (details): a suavização vale só para o clique (ou teclado) da pessoa; estilo em components.css
  if (typeof document !== 'undefined')
    document.addEventListener(
      'click',
      (e) => {
        const s = e.target.closest && e.target.closest('summary');
        const d = s && s.parentElement;
        if (!d || d.classList.contains('menu') || (root.DND_VFX && !root.DND_VFX.on())) return;
        d.classList.add('is-suave');
        clearTimeout(d.suaveFim);
        d.suaveFim = setTimeout(() => d.classList.remove('is-suave'), 400);
      },
      true
    );

  initTheme();

  root.DND_DOM = { artImage, esc, html, raw, $, $$, slug, fold, paragraphs, linkCreatures, sidebarSplit, isSidebar, icon, bookTable, bookFigure, creatureBlock, download, pickFile, toast, initTheme, toggleTheme, mountHeader, qs, scrollSnapshot, setHTML };
})(typeof window !== 'undefined' ? window : globalThis);
