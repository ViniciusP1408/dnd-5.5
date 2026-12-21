/* Compêndio: regras, classes, espécies, antecedentes, talentos, magias, equipamento e condições.
   Rotas por hash: #aba[/item[/subitem]] */
(function () {
  'use strict';
  const { html, raw, $, $$, fold, paragraphs, bookFigure, creatureBlock, mountHeader, esc, scrollSnapshot } = window.DND_DOM;
  const W = window;

  const TABS = [
    { id: 'regras', label: 'Regras' },
    { id: 'classes', label: 'Classes' },
    { id: 'especies', label: 'Espécies' },
    { id: 'antecedentes', label: 'Antecedentes' },
    { id: 'talentos', label: 'Talentos' },
    { id: 'magias', label: 'Magias' },
    { id: 'equipamento', label: 'Equipamento' },
    { id: 'condicoes', label: 'Condições' },
    { id: 'mudancas', label: 'Mudanças 5.0 → 5.5' },
  ];
  const SCHOOLS = ['Abjuração', 'Adivinhação', 'Conjuração', 'Encantamento', 'Evocação', 'Ilusão', 'Necromancia', 'Transmutação'];
  const SPELL_CLASSES = ['Bardo', 'Bruxo', 'Clérigo', 'Druida', 'Feiticeiro', 'Guardião', 'Mago', 'Paladino'];
  const FEAT_CATS = { origem: 'Origem', geral: 'Geral', 'estilo-de-luta': 'Estilo de Luta', 'dadiva-epica': 'Dádiva Épica' };
  const ABBR = { for: 'Força', des: 'Destreza', con: 'Constituição', int: 'Inteligência', sab: 'Sabedoria', car: 'Carisma' };

  const spellLevel = (l) => (l === 0 ? 'Truque' : l + 'º círculo');
  const ordinal = (n) => n + 'º';
  const state = { spellFilter: { q: '', cls: '', level: '', school: '', ritual: false, conc: false } };

  // ---------- roteamento ----------
  function parseHash() {
    const [tab, item, sub] = decodeURIComponent(location.hash.replace(/^#/, '')).split('/');
    return { tab: TABS.some((t) => t.id === tab) ? tab : 'regras', item: item || '', sub: sub || '' };
  }
  const go = (tab, item, sub) => {
    location.hash = [tab, item, sub].filter(Boolean).join('/');
  };

  function shell() {
    $('#app').innerHTML = String(html`
      <div class="page-title">
        <div><h1>Compêndio</h1><p>Livro do Jogador — regras de 2024 (D&amp;D 5.5)</p></div>
        <div class="global-search no-print">
          <label class="sr-only" for="gsearch">Buscar no compêndio</label>
          <input id="gsearch" type="search" placeholder="Buscar magia, talento, regra, condição…" autocomplete="off" />
          <div id="gresults" class="global-search__results" hidden></div>
        </div>
      </div>
      <nav class="tabs no-print" aria-label="Seções do compêndio">
        ${TABS.map((t) => html`<a href="#${t.id}" data-tab="${t.id}">${window.DND_DOM.icon(t.id)}<span>${t.label}</span></a>`)}
      </nav>
      <div id="view"></div>
    `);
    setupGlobalSearch();
  }

  // ---------- busca global ----------
  let INDEX = null;
  function buildIndex() {
    const idx = [];
    const add = (name, kind, tab, item, sub, extra) => idx.push({ name, kind, tab, item, sub, key: fold(name + ' ' + (extra || '')) });
    W.DND_CLASSES.forEach((c) => {
      add(c.name, 'Classe', 'classes', c.id);
      c.subclasses.forEach((s) => add(s.name, 'Subclasse · ' + c.name, 'classes', c.id, s.id));
      c.subclasses.forEach((s) => s.features.forEach((f) => (f.creatures || []).forEach((x) => add(x.name, 'Criatura · ' + s.name, 'classes', c.id, s.id + '-f-' + f.level + '-' + W.DND_DOM.slug(f.name)))));
      (c.options || []).forEach((g) => g.items.forEach((it) => add(it.name, g.group + ' · ' + c.name, 'classes', c.id, 'opt-' + it.id)));
      c.subclasses.forEach((s) => (s.options || []).forEach((g) => g.items.forEach((it) => add(it.name, g.group + ' · ' + s.name, 'classes', c.id, 'opt-' + it.id))));
      c.features.forEach((f) => add(f.name, 'Característica · ' + c.name + ' ' + f.level, 'classes', c.id, 'f-' + f.level + '-' + W.DND_DOM.slug(f.name)));
    });
    W.DND_SPECIES.forEach((s) => add(s.name, 'Espécie', 'especies', s.id));
    W.DND_BACKGROUNDS.forEach((b) => add(b.name, 'Antecedente', 'antecedentes', b.id));
    W.DND_FEATS.forEach((f) => add(f.name, 'Talento · ' + FEAT_CATS[f.category], 'talentos', f.id));
    W.DND_SPELLS.forEach((s) => add(s.name, 'Magia · ' + spellLevel(s.level), 'magias', s.id));
    const E = W.DND_EQUIPMENT;
    E.weapons.forEach((w) => add(w.name, 'Arma', 'equipamento', 'armas', w.id));
    E.armor.forEach((a) => add(a.name, 'Armadura', 'equipamento', 'armaduras', a.id));
    E.tools.forEach((t) => add(t.name, 'Ferramenta', 'equipamento', 'ferramentas', t.id));
    E.gear.forEach((g) => add(g.name, 'Equipamento de Aventura', 'equipamento', 'aventura', g.id));
    E.masteries.forEach((m) => add(m.name, 'Propriedade de Maestria', 'equipamento', 'propriedades', m.id));
    Object.values((W.DND_HOMEBREW && W.DND_HOMEBREW.items) || {}).forEach((it) => add(it.name, 'Item homebrew', 'equipamento', 'homebrew', it.id));
    E.properties.forEach((m) => add(m.name, 'Propriedade de Arma', 'equipamento', 'propriedades', m.id));
    W.DND_RULES.glossary.forEach((g) => add(g.term, g.tag ? 'Glossário · ' + g.tag : 'Glossário', g.tag === 'Condição' ? 'condicoes' : 'regras', g.tag === 'Condição' ? g.id : 'glossario', g.tag === 'Condição' ? '' : g.id));
    W.DND_RULES.chapters.forEach((c) => c.sections.forEach((s) => s.title && add(s.title, 'Regra · ' + c.title + (s.context ? ' · em ' + s.context : ''), 'regras', c.id, s.id)));
    return idx;
  }
  function setupGlobalSearch() {
    const input = $('#gsearch');
    const box = $('#gresults');
    const run = () => {
      const q = fold(input.value.trim());
      if (q.length < 2) {
        box.hidden = true;
        return;
      }
      INDEX = INDEX || buildIndex();
      const starts = [];
      const contains = [];
      for (const e of INDEX) {
        const n = fold(e.name);
        if (n.startsWith(q)) starts.push(e);
        else if (e.key.includes(q)) contains.push(e);
      }
      const res = starts.concat(contains).slice(0, 30);
      box.innerHTML = res.length
        ? String(html`${res.map((r) => html`<a href="#${[r.tab, r.item, r.sub].filter(Boolean).join('/')}"><strong>${r.name}</strong><small>${r.kind}</small></a>`)}`)
        : '<p class="muted">Nada encontrado.</p>';
      box.hidden = false;
    };
    input.addEventListener('input', run);
    input.addEventListener('focus', run);
    input.addEventListener('keydown', (e) => {
      if (e.key === 'Escape') box.hidden = true;
      if (e.key === 'Enter') {
        const first = $('a', box);
        if (first) first.click();
      }
    });
    box.addEventListener('click', (e) => {
      if (e.target.closest('a')) {
        box.hidden = true;
        input.value = '';
      }
    });
    document.addEventListener('click', (e) => {
      if (!e.target.closest('.global-search')) box.hidden = true;
    });
  }

  // ---------- layout lista + detalhe ----------
  function split(listHtml, detailHtml, opts) {
    return html`<div class="split ${opts && opts.wide ? 'split--wide' : ''}">
      <aside class="split__list no-print">${listHtml}</aside>
      <article class="split__detail panel">${detailHtml}</article>
    </div>`;
  }
  function listNav(items, tab, active, group) {
    return html`<nav class="list-nav">${items.map((i) =>
      i.header
        ? html`<div class="list-nav__header">${i.header}</div>`
        : html`<a href="#${[tab, group, i.id].filter(Boolean).join('/')}" class="${i.id === active ? 'is-active' : ''}">${i.name}${i.meta ? html`<small>${i.meta}</small>` : ''}</a>`
    )}</nav>`;
  }

  // ---------- REGRAS ----------
  function viewRegras(item, sub) {
    const R = W.DND_RULES;
    const chapters = [...R.chapters, { id: 'glossario', title: 'Apêndice C — Glossário de Regras' }];
    const ch = chapters.find((c) => c.id === item) || chapters[0];
    let toc;
    let body;
    if (ch.id === 'glossario') {
      toc = html`<div class="list-filter"><input type="search" id="gl-filter" placeholder="Filtrar termos…" /></div>
        ${listNav(R.glossary.map((g) => ({ id: g.id, name: g.term, meta: g.tag })), 'regras', sub, 'glossario')}`;
      body = html`<h2>Glossário de Regras</h2>${R.glossary.map((g) => html`<section class="gl-entry" id="r-${g.id}"><h3>${g.term}${g.tag ? html` <span class="chip">${g.tag}</span>` : ''}</h3>${paragraphs(g.text)}</section>`)}`;
    } else {
      // subtítulos repetidos pelo livro mostram o tópico a que pertencem (ex.: Modificador de Atributo · em Salvaguardas)
      const figItem = ch.figure ? [{ id: 'mapa', name: 'Mapa dos planos', meta: 'ilustração' }] : [];
      toc = listNav([...figItem, ...ch.sections.filter((s) => s.title).map((s) => ({ id: s.id, name: s.title, meta: s.context ? 'em ' + s.context : '' }))], 'regras', sub, ch.id);
      body = html`<h2>${ch.title}</h2>${ch.figure ? figure(ch.figure) : ''}${ch.sections.map((s) => html`<section id="r-${s.id}" class="${s.title && W.DND_DOM.isSidebar(s.title) ? 'book-side book-side--section' : ''}">${s.title && !s.creature ? html`<h3>${s.title}</h3>` : ''}${paragraphs(s.paragraphs, s.tables)}${creatureBlock(s.creature)}</section>`)}`;
    }
    const chapterTabs = html`<div class="subtabs">${chapters.map((c) => html`<a href="#regras/${c.id}" class="${c.id === ch.id ? 'is-active' : ''}">${c.title}</a>`)}</div>`;
    $('#view').innerHTML = String(html`${chapterTabs}${split(toc, html`<div class="prose">${body}</div>`)}`);
    const f = $('#gl-filter');
    if (f) f.addEventListener('input', () => filterNav(f.value));
    if (sub) scrollToId('r-' + sub);
  }
  /** Ilustração do livro com os nomes na posição original (percentual da imagem). */
  function figure(f) {
    return html`<figure class="plane-map" id="r-mapa">
      <a class="plane-map__art" href="${f.src}" target="_blank" rel="noopener" title="Abrir a imagem em tamanho real" style="aspect-ratio: ${f.width} / ${f.height}; -webkit-mask-image: url('${f.mask}'); mask-image: url('${f.mask}')">
        <img src="${f.src}" alt="${f.caption}: Planos Internos no alto, Plano Astral e Plano Etéreo no meio, Planos Externos em anel embaixo" width="${f.width}" height="${f.height}" loading="lazy" />
        ${f.labels.map((l) => html`<span class="plane-map__label plane-map__label--${l.size >= 18 ? 'big' : l.size <= 7 ? 'tiny' : 'mid'}" style="left: ${l.left}%; top: ${l.top}%" aria-hidden="true">${l.text}</span>`)}
      </a>
      <figcaption>${f.caption}. Clique para ampliar.</figcaption>
    </figure>`;
  }
  function filterNav(q) {
    const k = fold(q);
    $$('.list-nav a').forEach((a) => (a.hidden = k && !fold(a.textContent).includes(k)));
  }
  function scrollToId(id) {
    requestAnimationFrame(() => {
      const el = document.getElementById(id);
      if (el) {
        el.scrollIntoView({ block: 'start' });
        el.classList.add('flash');
        setTimeout(() => el.classList.remove('flash'), 1600);
      }
    });
  }

  // ---------- CLASSES ----------
  function progressionTable(cls) {
    const cc = W.DND_CLASS_CORE[cls.id];
    const core = W.DND_CORE;
    const cols = Object.keys(cc.progression).filter((k) => !/Magias Preparadas|Truques/.test(k) || true);
    const sc = cc.spellcasting;
    const slotCols = sc && sc.type === 'full' ? 9 : sc && sc.type === 'half' ? 5 : 0;
    const rows = [];
    for (let lv = 1; lv <= 20; lv++) {
      const feats = cls.features.filter((f) => f.level === lv).map((f) => f.name);
      const slots = sc ? (sc.type === 'full' ? core.FULL_SLOTS[lv - 1] : sc.type === 'half' ? core.HALF_SLOTS[lv - 1] : []) : [];
      rows.push(html`<tr>
        <td>${lv}</td><td>+${core.proficiencyBonus(lv)}</td><td class="col-feats">${feats.join(', ') || '—'}</td>
        ${cols.map((k) => html`<td>${cc.progression[k][lv - 1] == null ? '—' : cc.progression[k][lv - 1]}</td>`)}
        ${Array.from({ length: slotCols }, (_, i) => html`<td>${slots[i] || '—'}</td>`)}
      </tr>`);
    }
    return html`<div class="table-wrap"><table class="prog">
      <thead><tr><th>Nível</th><th>BP</th><th>Características</th>${cols.map((k) => html`<th>${k}</th>`)}${Array.from({ length: slotCols }, (_, i) => html`<th>${ordinal(i + 1)}</th>`)}</tr></thead>
      <tbody>${rows}</tbody></table></div>`;
  }
  function classTraits(cls) {
    const cc = W.DND_CLASS_CORE[cls.id];
    const L = W.DND_CLASS_LABELS;
    const skills = cc.skills.from === 'any' ? 'quaisquer' : cc.skills.from.map((id) => W.DND_CORE.SKILLS.find((s) => s.id === id).name).join(', ');
    const rows = [
      ['Atributo Primário', cc.primary.map((a) => ABBR[a]).join(cc.primaryOr ? ' ou ' : ' e ')],
      ['Dado de Pontos de Vida', 'd' + cc.hitDie + ' por nível'],
      ['Salvaguardas', cc.saves.map((a) => ABBR[a]).join(' e ')],
      ['Perícias', `Escolha ${cc.skills.choose}: ${skills}`],
      ['Armas', cc.weapons.map((w) => L.WEAPON_LABEL[w]).join(', ')],
      ['Ferramentas', cc.tools.join(', ') || '—'],
      ['Armaduras', cc.armor.length ? cc.armor.map((a) => L.ARMOR_LABEL[a]).join(', ') : 'Nenhuma'],
      ['Equipamento Inicial', cls.equipment || '—'],
    ];
    if (cc.spellcasting) rows.splice(3, 0, ['Conjuração', `${{ full: 'Conjurador pleno', half: 'Meio-conjurador', pact: 'Magia de Pacto' }[cc.spellcasting.type]} · ${ABBR[cc.spellcasting.ability]}`]);
    return html`<table class="traits"><tbody>${rows.map(([k, v]) => html`<tr><th scope="row">${k}</th><td>${v}</td></tr>`)}</tbody></table>`;
  }
  function featureAcc(f, idPrefix, open) {
    const id = idPrefix + 'f-' + f.level + '-' + W.DND_DOM.slug(f.name);
    return html`<details class="acc" id="${id}" ${raw(open ? 'open' : '')}><summary>${f.name}<span class="acc__level">Nível ${f.level}</span></summary><div class="acc__body prose">${W.DND_DOM.linkCreatures(paragraphs(f.text, f.tables))}${(f.creatures || []).map((x) => creatureBlock(x))}</div></details>`;
  }
  function optionGroups(groups) {
    return html`${(groups || []).map((g) => html`<h3>Opções de ${g.group} <small class="muted">(${g.items.length})</small></h3>
      ${g.items.map((it) => html`<details class="acc" id="opt-${it.id}"><summary>${it.name}${it.prerequisite ? html`<span class="acc__level">Pré-requisito: ${it.prerequisite}</span>` : it.cost ? html`<span class="acc__level">Custo: ${it.cost}</span>` : ''}</summary><div class="acc__body prose">${paragraphs(it.text)}</div></details>`)}`)}`;
  }
  function viewClasses(item, sub) {
    const C = W.DND_CLASSES;
    const cls = C.find((c) => c.id === item);
    const list = listNav(C.map((c) => ({ id: c.id, name: c.name, meta: 'd' + W.DND_CLASS_CORE[c.id].hitDie })), 'classes', item);
    if (!cls) {
      $('#view').innerHTML = String(html`<div class="grid grid--cards">${C.map((c) => {
        const cc = W.DND_CLASS_CORE[c.id];
        return html`<a class="card" href="#classes/${c.id}"><span class="card__title">${c.name}</span>
          <span class="card__meta">d${cc.hitDie} · ${cc.primary.map((a) => ABBR[a]).join('/')}${cc.spellcasting ? ' · conjurador' : ''}</span>
          <span class="chips">${c.subclasses.map((s) => html`<span class="chip">${s.name}</span>`)}</span></a>`;
      })}</div>${bookFigure(W.DND_CLASSES_FIGURE, 'book-fig--hero')}`);
      return;
    }
    const sc = W.DND_CLASS_CORE[cls.id].spellcasting;
    const spellList = sc ? W.DND_SPELLS.filter((s) => s.classes.includes(sc.list)) : [];
    const byLevel = {};
    spellList.forEach((s) => (byLevel[s.level] = byLevel[s.level] || []).push(s));
    const scenes = (place) => { const l = (cls.scenes || []).filter((f) => f.place === place); return l.length ? html`<div class="scenes">${l.map((f) => bookFigure(f))}</div>` : ''; };
    const detail = html`
      <h2>${cls.name}</h2>
      ${bookFigure(cls.figure, 'book-fig--portrait')}
      ${paragraphs(cls.intro.slice(0, 3))}
      <p class="chips">${cls.subclasses.map((s) => html`<a class="chip chip--accent" href="#classes/${cls.id}/${s.id}">${s.name}</a>`)}</p>
      <h3>Traços Básicos</h3>${classTraits(cls)}
      <h3>Progressão</h3>${progressionTable(cls)}
      <h3>Características de Classe</h3>
      ${scenes('features')}
      ${cls.features.map((f) => featureAcc(f, '', false))}
      ${scenes('options')}${optionGroups(cls.options)}
      <h3>Subclasses</h3>
      ${cls.subclasses.map((s) => html`<details class="acc acc--sub" id="${s.id}" ${raw(sub === s.id ? 'open' : '')}>
        <summary>${s.name}</summary>
        <div class="acc__body acc__body--fig">${bookFigure(s.figure, 'book-fig--portrait')}${s.intro && s.intro.length ? html`<div class="prose">${paragraphs(s.intro)}</div>` : ''}${s.features.map((f) => featureAcc(f, s.id + '-', false))}${optionGroups(s.options)}${(s.scenes || []).map((f) => bookFigure(f))}</div>
      </details>`)}
      ${sc
        ? html`<h3>Lista de Magias de ${sc.list}</h3>${scenes('spells')}
          ${Object.keys(byLevel).sort((a, b) => a - b).map((lv) => html`<h4>${lv === '0' ? 'Truques' : ordinal(lv) + ' Círculo'}</h4>
            <p class="spell-inline">${byLevel[lv].map((s, i) => html`${i ? ', ' : ''}<a href="#magias/${s.id}">${s.name}</a>`)}</p>`)}`
        : ''}
    `;
    $('#view').innerHTML = String(split(list, detail, { wide: true }));
    if (sub) {
      const el = document.getElementById(sub);
      // abre também a subclasse em volta (link para uma característica ou opção dentro dela)
      for (let x = el; x && x.id !== 'view'; x = x.parentElement) if (x.tagName === 'DETAILS') x.open = true;
      scrollToId(sub);
    }
  }

  // ---------- ESPÉCIES ----------
  function choiceTable(ch) {
    if (ch.table)
      return html`<div class="table-wrap"><table class="mini"><thead><tr>${ch.table.map((h) => html`<th>${h}</th>`)}</tr></thead><tbody>${ch.options.map((o) => html`<tr><td><strong>${o.label}</strong></td>${(o.cols || []).map((c) => html`<td>${c}</td>`)}</tr>`)}</tbody></table></div>`;
    return '';
  }
  function viewEspecies(item) {
    const S = W.DND_SPECIES;
    const sp = S.find((s) => s.id === item) || S[0];
    const core = W.DND_SPECIES_CORE[sp.id] || {};
    const detail = html`<h2>${sp.name}</h2>
      ${sp.homebrew ? html`<p class="chips"><span class="chip chip--accent">Homebrew</span><span class="chip">${sp.source}</span></p>` : ''}
      ${bookFigure(sp.figure)}
      <div class="prose">${paragraphs(sp.lore)}</div>
      <table class="traits"><tbody>
        <tr><th scope="row">Tipo de Criatura</th><td>${sp.creatureType}</td></tr>
        <tr><th scope="row">Tamanho</th><td>${sp.size}</td></tr>
        <tr><th scope="row">Deslocamento</th><td>${sp.speed}</td></tr>
      </tbody></table>
      <h3>Traços de ${sp.name}</h3>
      <div class="prose">${sp.traits.map((t) => (t.title ? html`<p><span class="rule-title">${t.title}.</span> ${t.text}</p>` : html`<p>${t.text}</p>`))}</div>
      ${(core.choices || []).filter((c) => c.table).map((c) => html`<h4>${c.label}</h4>${choiceTable(c)}`)}
      ${sp.scenes && sp.scenes.length ? html`<div class="scenes">${sp.scenes.map((f) => bookFigure(f))}</div>` : ''}`;
    $('#view').innerHTML = String(split(listNav(S.map((s) => ({ id: s.id, name: s.homebrew ? s.name + ' (homebrew)' : s.name })), 'especies', sp.id), detail));
  }

  // ---------- ANTECEDENTES ----------
  function viewAntecedentes(item) {
    const B = W.DND_BACKGROUNDS;
    const b = B.find((x) => x.id === item) || B[0];
    const featId = W.DND_CHARACTER.featIdFromName(b.feat);
    const detail = html`<h2>${b.name}</h2>
      <table class="traits"><tbody>
        <tr><th scope="row">Valores de Atributo</th><td>${b.abilities.map((a) => ABBR[a]).join(', ')}</td></tr>
        <tr><th scope="row">Talento</th><td>${featId ? html`<a href="#talentos/${featId}">${b.feat}</a>` : b.feat}</td></tr>
        <tr><th scope="row">Perícias</th><td>${b.skills.join(', ')}</td></tr>
        <tr><th scope="row">Ferramenta</th><td>${b.tool}</td></tr>
        <tr><th scope="row">Equipamento</th><td>${b.equipment}</td></tr>
      </tbody></table>
      <div class="prose"><p>${b.description}</p></div>
      <p class="muted"><em>Valores de Atributo:</em> aumente um deles em 2 e outro em 1, ou os três em 1 (nenhum acima de 20).</p>`;
    $('#view').innerHTML = String(split(listNav(B.map((x) => ({ id: x.id, name: x.name })), 'antecedentes', b.id), detail));
  }

  // ---------- TALENTOS ----------
  function featBody(f) {
    return html`<h2>${f.name}</h2>
      <p class="chips"><span class="chip chip--accent">Talento ${FEAT_CATS[f.category]}</span>${f.prerequisite ? html`<span class="chip">Pré-requisito: ${f.prerequisite}</span>` : ''}${f.repeatable ? html`<span class="chip">Repetível</span>` : ''}</p>
      <div class="prose">${f.benefits.map((b) => (b.title ? html`<p><span class="rule-title">${b.title}.</span> ${b.text}</p>` : html`<p>${b.text}</p>`))}</div>`;
  }
  function viewTalentos(item) {
    const F = W.DND_FEATS;
    const f = F.find((x) => x.id === item) || F[0];
    const items = [];
    for (const [cat, label] of Object.entries(FEAT_CATS)) {
      items.push({ header: label });
      F.filter((x) => x.category === cat).forEach((x) => items.push({ id: x.id, name: x.name }));
    }
    $('#view').innerHTML = String(split(html`<div class="list-filter"><input type="search" id="nav-filter" placeholder="Filtrar talentos…" /></div>${listNav(items, 'talentos', f.id)}`, featBody(f)));
    $('#nav-filter').addEventListener('input', (e) => filterNav(e.target.value));
  }

  // ---------- MAGIAS ----------
  function spellDetail(s) {
    return html`<h2>${s.name}</h2>
      <p class="spell-sub"><em>${s.level === 0 ? 'Truque de ' + s.school : ordinal(s.level) + ' Círculo, ' + s.school}</em> <span class="muted">(${s.classes.join(', ')})</span></p>
      <dl class="stat-block">
        <dt>Tempo de Conjuração:</dt> <dd>${s.castingTime}${s.ritual && !/Ritual/.test(s.castingTime) ? ' ou Ritual' : ''}</dd>
        <dt>Alcance:</dt> <dd>${s.range}</dd>
        <dt>Componentes:</dt> <dd>${s.components}</dd>
        <dt>Duração:</dt> <dd>${s.duration}</dd>
      </dl>
      <div class="prose">${W.DND_DOM.linkCreatures(paragraphs(s.text, s.tables))}
        ${s.higherLevels ? html`<p><span class="rule-title">Usando um Espaço de Magia de Círculo Superior.</span> ${s.higherLevels}</p>` : ''}
        ${s.cantripUpgrade ? html`<p><span class="rule-title">Aprimoramento de Truque.</span> ${s.cantripUpgrade}</p>` : ''}
        ${creatureBlock(s.creature, { spell: s })}${s.creature ? '' : bookFigure(s.figure)}
      </div>`;
  }
  function filteredSpells() {
    const f = state.spellFilter;
    const q = fold(f.q);
    return W.DND_SPELLS.filter(
      (s) =>
        (!q || fold(s.name).includes(q) || (q.length > 3 && fold(s.text.join(' ')).includes(q))) &&
        (!f.cls || s.classes.includes(f.cls)) &&
        (f.level === '' || s.level === Number(f.level)) &&
        (!f.school || s.school === f.school) &&
        (!f.ritual || s.ritual) &&
        (!f.conc || s.concentration)
    ).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name, 'pt-BR'));
  }
  function viewMagias(item) {
    const f = state.spellFilter;
    const sel = W.DND_SPELLS.find((s) => s.id === item);
    $('#view').innerHTML = String(html`
      <form class="filters no-print" id="spell-filters" onsubmit="return false">
        <input type="search" name="q" placeholder="Nome ou texto…" value="${f.q}" />
        <select name="cls"><option value="">Todas as classes</option>${SPELL_CLASSES.map((c) => html`<option ${raw(f.cls === c ? 'selected' : '')}>${c}</option>`)}</select>
        <select name="level"><option value="">Todos os círculos</option>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((l) => html`<option value="${l}" ${raw(String(f.level) === String(l) ? 'selected' : '')}>${spellLevel(l)}</option>`)}</select>
        <select name="school"><option value="">Todas as escolas</option>${SCHOOLS.map((s) => html`<option ${raw(f.school === s ? 'selected' : '')}>${s}</option>`)}</select>
        <label class="check"><input type="checkbox" name="ritual" ${raw(f.ritual ? 'checked' : '')} /> Ritual</label>
        <label class="check"><input type="checkbox" name="conc" ${raw(f.conc ? 'checked' : '')} /> Concentração</label>
        <span class="muted" id="spell-count"></span>
      </form>
      <div class="split split--wide">
        <aside class="split__list no-print"><div id="spell-list" class="spell-list"></div></aside>
        <article class="split__detail panel" id="spell-detail">${sel ? spellDetail(sel) : html`<div class="empty">Escolha uma magia na lista.</div>`}</article>
      </div>`);
    const form = $('#spell-filters');
    const renderList = () => {
      const list = filteredSpells();
      $('#spell-count').textContent = list.length + ' magias';
      let lastLevel = null;
      $('#spell-list').innerHTML = String(html`${list.map((s) => {
        const head = s.level !== lastLevel ? html`<div class="list-nav__header">${s.level === 0 ? 'Truques' : ordinal(s.level) + ' Círculo'}</div>` : '';
        lastLevel = s.level;
        return html`${head}<a href="#magias/${s.id}" class="spell-row ${s.id === item ? 'is-active' : ''}"><span>${s.name}</span><small>${s.school}${s.ritual ? ' · R' : ''}${s.concentration ? ' · C' : ''}</small></a>`;
      })}`);
    };
    form.addEventListener('input', () => {
      const fd = new FormData(form);
      Object.assign(f, { q: fd.get('q') || '', cls: fd.get('cls') || '', level: fd.get('level') || '', school: fd.get('school') || '', ritual: !!fd.get('ritual'), conc: !!fd.get('conc') });
      renderList();
    });
    renderList();
    const active = $('.spell-row.is-active');
    const box = $('.split__list');
    if (active && box) box.scrollTop = active.offsetTop - box.clientHeight / 2;
  }

  // ---------- EQUIPAMENTO ----------
  function viewEquipamento(item, sub) {
    const E = W.DND_EQUIPMENT;
    const groups = [
      { id: 'armas', label: 'Armas' },
      { id: 'armaduras', label: 'Armaduras' },
      { id: 'propriedades', label: 'Propriedades e Maestrias' },
      { id: 'ferramentas', label: 'Ferramentas' },
      { id: 'aventura', label: 'Equipamento de Aventura' },
    ];
    const HB = (W.DND_HOMEBREW && W.DND_HOMEBREW.items) || {};
    if (Object.keys(HB).length) groups.push({ id: 'homebrew', label: 'Itens Homebrew' });
    const g = groups.find((x) => x.id === item) || groups[0];
    const tabs = html`<div class="subtabs">${groups.map((x) => html`<a href="#equipamento/${x.id}" class="${x.id === g.id ? 'is-active' : ''}">${x.label}</a>`)}</div>`;
    let body;
    const CAT = { simples: 'Simples', marcial: 'Marcial', corpo: 'Corpo a Corpo', distancia: 'à Distância' };
    if (g.id === 'armas') {
      const sections = [['simples', 'corpo'], ['simples', 'distancia'], ['marcial', 'corpo'], ['marcial', 'distancia']];
      body = html`${sections.map(([cat, rng]) => html`<h3>Armas ${CAT[cat]}s ${CAT[rng]}</h3>
        <div class="table-wrap"><table><thead><tr><th>Nome</th><th>Dano</th><th>Propriedades</th><th>Maestria</th><th>Peso</th><th>Custo</th></tr></thead>
        <tbody>${E.weapons.filter((w) => w.category === cat && w.range === rng).map((w) => html`<tr id="${w.id}"><td><strong>${w.name}</strong></td><td>${w.damage} ${w.damageType}</td><td>${w.properties.join(', ') || '—'}</td><td><a href="#equipamento/propriedades/${W.DND_DOM.slug(w.mastery)}">${w.mastery}</a></td><td>${w.weight}</td><td>${w.cost}</td></tr>`)}</tbody></table></div>`)}`;
    } else if (g.id === 'armaduras') {
      const CATS = { leve: 'Armaduras Leves (1 minuto para vestir, 1 para despir)', media: 'Armaduras Médias (5 minutos para vestir, 1 para despir)', pesada: 'Armaduras Pesadas (10 minutos para vestir, 5 para despir)', escudo: 'Escudo (uma ação para empunhar ou guardar)' };
      body = html`${Object.entries(CATS).map(([cat, label]) => html`<h3>${label}</h3>
        <div class="table-wrap"><table><thead><tr><th>Armadura</th><th>CA</th><th>Força</th><th>Furtividade</th><th>Peso</th><th>Custo</th></tr></thead>
        <tbody>${E.armor.filter((a) => a.category === cat).map((a) => html`<tr id="${a.id}"><td><strong>${a.name}</strong></td><td>${cat === 'escudo' ? '+2' : a.ac + (a.addDex ? (a.maxDex ? ' + mod. Des (máx. 2)' : ' + mod. Des') : '')}</td><td>${a.strength ? 'For ' + a.strength : '—'}</td><td>${a.stealthDisadvantage ? 'Desvantagem' : '—'}</td><td>${a.weight}</td><td>${a.cost}</td></tr>`)}</tbody></table></div>`)}
        <div class="prose">${E.armorRules.map((r) => html`<h4>${r.name}</h4><p>${r.text}</p>`)}</div>`;
    } else if (g.id === 'propriedades') {
      body = html`<div class="grid grid--2"><div><h3>Propriedades das Armas</h3>${E.properties.map((p) => html`<div class="def" id="${p.id}"><h4>${p.name}</h4><p>${p.text}</p></div>`)}</div>
        <div><h3>Propriedades de Maestria</h3>${E.masteries.map((p) => html`<div class="def" id="${p.id}"><h4>${p.name}</h4><p>${p.text}</p></div>`)}</div></div>`;
    } else if (g.id === 'ferramentas') {
      body = html`<div class="grid grid--2">${E.tools.map((t) => html`<div class="def panel" id="${t.id}"><h4>${t.name} <small class="muted">(${t.cost})</small></h4>
        <dl class="stat-block">${Object.entries(t.fields).map(([k, v]) => html`<dt>${k}:</dt> <dd>${v}</dd>`)}</dl>${paragraphs(t.text)}</div>`)}</div>`;
    } else if (g.id === 'homebrew') {
      // itens da casa que despertam com o nível (scripts/content/homebrew.js)
      body = html`${Object.values(HB).map((it) => html`<article class="hb-item" id="${it.id}">
        ${it.image ? W.DND_DOM.artImage(it.image, it.name, 'art-fig--item') : ''}
        <h3>${it.name}</h3>
        <p class="chips"><span class="chip chip--accent">Homebrew</span><span class="chip">${it.source}</span></p>
        <p><em>${it.type}</em></p>
        <div class="prose">${it.lore.map((t) => html`<p>${t}</p>`)}</div>
        <h4>Estágios</h4>
        <div class="table-wrap"><table><thead><tr><th>Nível</th><th>Estágio</th><th>Bônus</th><th>O que desperta</th></tr></thead>
        <tbody>${it.stages.map((st, i) => { const until = it.stages[i + 1] ? it.stages[i + 1].level : 21; const inRange = (x) => x.level >= st.level && x.level < until; const got = [...it.powers.filter(inRange), ...it.stances.filter((x) => i > 0 && inRange(x)).map((x) => ({ title: x.name, level: x.level }))]; return html`<tr><td>${st.level}+</td><td><strong>${st.name}</strong></td><td>+${st.bonus}</td><td>${got.map((p) => p.title + (p.level !== st.level ? ' (nível ' + p.level + ')' : '')).join(', ') || '—'}</td></tr>`; })}</tbody></table></div>
        <div class="prose">${it.powers.map((p) => html`<p><span class="rule-title">${p.title}</span> <small class="muted">(nível ${p.level}${p.when ? ' · ' + p.when : ''}${p.cost ? ' · ' + p.cost + ' Energia' : ''})</small>. ${p.text}</p>`)}</div>
      </article>`)}`;
    } else {
      body = html`<div class="list-filter"><input type="search" id="gear-filter" placeholder="Filtrar itens…" /></div>
        <div class="gear-list">${E.gear.map((t) => html`<div class="def" id="${t.id}" data-name="${t.name}"><h4>${t.name} <small class="muted">(${t.cost})</small></h4>${paragraphs(t.text, t.tables)}</div>`)}</div>`;
    }
    $('#view').innerHTML = String(html`${tabs}<div class="panel">${body}</div>`);
    const gf = $('#gear-filter');
    if (gf) gf.addEventListener('input', () => $$('.gear-list .def').forEach((d) => (d.hidden = !fold(d.dataset.name).includes(fold(gf.value)))));
    if (sub) scrollToId(sub);
  }

  // ---------- CONDIÇÕES ----------
  function viewCondicoes(item) {
    const conds = W.DND_RULES.glossary.filter((g) => g.tag === 'Condição');
    $('#view').innerHTML = String(html`<div class="grid grid--2">${conds.map((c) => html`<section class="panel cond" id="${c.id}"><h3>${c.term}</h3><div class="prose">${paragraphs(c.text)}</div></section>`)}</div>`);
    if (item) scrollToId(item);
  }

  // ---------- MUDANÇAS 5.0 → 5.5 (pedido de 20/12/2026; lista em scripts/content/diferencas.js) ----------
  const diffCard = (x, href) => html`<a class="card diff" href="${href}">
      <span class="card__title">${x.title}</span>
      ${x.before ? html`<span class="diff__row diff__row--old"><b>5.0</b><span>${x.before}</span></span>` : ''}
      <span class="diff__row"><b>5.5</b><span>${x.now}</span></span>
      ${x.link ? html`<span class="diff__link">${x.link} →</span>` : ''}
    </a>`;
  function viewMudancas(item) {
    const G = W.DND_DIFFERENCES;
    const K = W.DND_DIFFERENCES_CLASSES;
    const cls = (id) => W.DND_CLASSES.find((c) => c.id === id);
    const nav = [{ header: 'Regras gerais' }, ...G.map((g) => ({ id: g.id, name: g.group, meta: g.items.length + ' mudanças' })), { header: 'Classes' }, ...K.map((k) => ({ id: k.id, name: cls(k.id).name })), { header: 'Origem' }, { id: 'especies', name: 'Raças → Espécies' }, { id: 'antecedentes', name: 'Antecedentes' }, { header: 'Talentos, magias e mais' }, { id: 'talentos', name: 'Talentos' }, { id: 'magias', name: 'Magias' }, { id: 'equipamentos', name: 'Equipamento' }, { id: 'condicoes', name: 'Condições' }];
    const g = G.find((x) => x.id === item);
    const k = !g && (K.find((x) => x.id === item) || null);
    let detail;
    if (item === 'condicoes') {
      const C = W.DND_DIFFERENCES_CONDITIONS;
      detail = html`<h2>Condições</h2>
        <p class="muted">Os dois livros têm 15 condições. Duas mudaram de nome (Agarrado virou Imobilizado e Impedido virou Contido) e algumas mudaram de regra; a maior mudança é a Exaustão. As condições agora estão no Glossário de Regras e todas começam com "Enquanto tem a condição…".</p>
        <div class="diffs__grid">${C.list.map((x) => diffCard({ ...x, title: x.from === W.DND_RULES.glossary.find((g) => g.id === x.to).term ? x.from : x.from + ' → ' + W.DND_RULES.glossary.find((g) => g.id === x.to).term }, '#condicoes/' + x.to))}</div>
        <h3>Iguais na regra</h3>
        <p>${C.same.map((n, i) => html`${i ? ', ' : ''}<a href="#condicoes/${W.DND_DOM.slug(n)}">${n}</a>`)}: só mudou a redação.</p>`;
    } else if (item === 'equipamentos') {
      const Q = W.DND_DIFFERENCES_EQUIPMENT;
      const wl = (name) => { const w = W.DND_EQUIPMENT.weapons.find((x) => x.name === name); return html`<a href="#equipamento/armas/${w.id}">${w.name}</a>`; };
      const al = (name) => { const a = W.DND_EQUIPMENT.armor.find((x) => x.name === name); return html`<a href="#equipamento/armaduras/${a.id}">${a.name}</a>`; };
      detail = html`<h2>Equipamento</h2>
        <p class="muted">Armas e armaduras quase não mudaram de números: ${Q.sameWeapons} armas seguem com o mesmo nome e dano, e as armaduras têm a mesma CA, Força e Furtividade (muitas só trocaram de nome na tradução). O que mais mudou foi a maestria das armas e as ferramentas.</p>
        <div class="diffs__grid">${Q.rules.map((x) => diffCard(x, '#' + x.href))}</div>
        <h3>Armas que mudaram</h3>
        <div class="table-wrap"><table class="diff-subs"><thead><tr><th>5.0</th><th>5.5</th></tr></thead><tbody>
          ${Q.weapons.map((x) => html`<tr><td>${x.from}</td><td>${x.to ? wl(x.to) : ''}${x.note ? html`${x.to ? html`<br />` : ''}<small class="muted">${x.note}</small>` : ''}</td></tr>`)}
          ${Q.newWeapons.map((n) => html`<tr><td class="muted">—</td><td>${wl(n)} <span class="diff__tag">nova</span></td></tr>`)}
        </tbody></table></div>
        <h3>Armaduras</h3>
        <div class="table-wrap"><table class="diff-subs"><thead><tr><th>5.0</th><th>5.5</th></tr></thead><tbody>
          ${Q.armor.map((x) => html`<tr><td>${x.from}</td><td>${al(x.to)}</td></tr>`)}
        </tbody></table></div>`;
    } else if (item === 'talentos') {
      const F = W.DND_DIFFERENCES_FEATS;
      const ft = (name) => W.DND_FEATS.find((x) => x.name === name);
      const flink = (f) => html`<a href="#talentos/${f.id}">${f.name}</a> <span class="diff__tag">${FEAT_CATS[f.category]}</span>`;
      const targets = new Set(F.list.map((x) => x.to).filter(Boolean));
      const added = W.DND_FEATS.filter((f) => !targets.has(f.name));
      detail = html`<h2>Talentos</h2>
        <p class="muted">O livro de 2014 tem ${F.list.length} talentos; ${F.list.filter((x) => x.to).length} continuam no de 2024 (muitos com nome novo, e quase todos reescritos) e ${F.list.filter((x) => !x.to).length} saíram. O de 2024 tem ${W.DND_FEATS.length}, ${added.length} deles novos.</p>
        <div class="diffs__grid">${F.rules.map((x) => diffCard(x, '#talentos'))}</div>
        <h3>Talento por talento</h3>
        <div class="table-wrap"><table class="diff-subs"><thead><tr><th>5.0</th><th>5.5</th></tr></thead><tbody>
          ${F.list.map((x) => html`<tr><td>${x.from}</td><td>${x.to ? flink(ft(x.to)) : ''}${x.note ? html`${x.to ? html`<br />` : ''}<small class="muted">${x.note}</small>` : ''}</td></tr>`)}
        </tbody></table></div>
        <h3>Novos no livro de 2024 (${added.length})</h3>
        ${Object.entries(FEAT_CATS).map(([cat, label]) => { const xs = added.filter((f) => f.category === cat); return xs.length ? html`<p><strong>${label}:</strong> ${xs.map((f, i) => html`${i ? ', ' : ''}<a href="#talentos/${f.id}">${f.name}</a>`)}</p>` : ''; })}`;
    } else if (item === 'magias') {
      const D = W.DND_DIFFERENCES_SPELLS;
      const sp = (name) => W.DND_SPELLS.find((x) => x.name === name);
      const lvl = (s) => (s.level ? s.level + 'º' : 'Truque');
      const link = (name) => { const s = sp(name); return html`<a href="#magias/${s.id}">${s.name}</a>`; };
      detail = html`<h2>Magias</h2>
        <p class="muted">O livro de 2014 tem ${D.total5} magias: ${D.same} seguem com o mesmo nome, ${D.renamed.length} mudaram de nome (muitas só pela tradução nova) e ${D.removed.length} saiu. O livro de 2024 traz ${D.added.length} que não estavam no de 2014. Mesmo com o nome igual, o texto de muitas foi reescrito: use sempre o texto do Compêndio. As regras de conjuração que mudaram estão em <a href="#mudancas/magia-e-descanso">Magia e descanso</a>.</p>
        <div class="diffs__grid">${[
          { title: 'Nível virou círculo', before: 'Magia de 3º nível.', now: 'Magia de 3º círculo; truque é o círculo 0.' },
          { title: 'Conjuração virou Invocação', before: 'Escola de Conjuração.', now: 'A mesma escola, com o nome Invocação na tradução nova.' },
          { title: 'Destruições de Paladino', before: 'Marca da Punição, Destruição Lancinante e outras: Ação Bônus antes de atacar; o efeito vinha no próximo acerto.', now: 'Destruição Radiante, Cauterizante e outras: Ação Bônus logo depois de acertar.' },
        ].map((x) => diffCard(x, '#mudancas/magias'))}</div>
        <h3>Novas no Livro do Jogador (${D.added.length})</h3>
        <p class="muted small">Algumas já existiam em outros livros do 5.0.</p>
        <div class="table-wrap"><table class="diff-subs"><thead><tr><th>Círculo</th><th>Magia</th></tr></thead><tbody>${D.added.map((n) => html`<tr><td>${lvl(sp(n))}</td><td>${link(n)}</td></tr>`)}</tbody></table></div>
        <h3>Mudaram de nome (${D.renamed.length})</h3>
        <div class="table-wrap"><table class="diff-subs"><thead><tr><th>Círculo</th><th>5.0</th><th>5.5</th></tr></thead><tbody>${D.renamed.map(([a, b]) => html`<tr><td>${lvl(sp(b))}</td><td>${a}</td><td>${link(b)}</td></tr>`)}</tbody></table></div>
        <h3>Saíram do livro (${D.removed.length})</h3>
        <ul>${D.removed.map((x) => html`<li>${x.name} <span class="muted">— ${x.note}</span></li>`)}</ul>`;
    } else if (item === 'antecedentes') {
      const B = W.DND_DIFFERENCES_BACKGROUNDS;
      const bg = (id) => W.DND_BACKGROUNDS.find((x) => x.id === id);
      detail = html`<h2>Antecedentes</h2>
        <p class="muted">Todo antecedente de 2024 tem a mesma estrutura: três atributos, um Talento de Origem, duas perícias, uma ferramenta e o equipamento.</p>
        <div class="diffs__grid">${B.rules.map((x) => diffCard(x, '#antecedentes'))}</div>
        <h3>Antecedente por antecedente</h3>
        <div class="table-wrap"><table class="diff-subs"><thead><tr><th>5.0</th><th>5.5</th><th>Perícias</th><th>Talento de Origem</th></tr></thead><tbody>
          ${B.list.map((x) => { const b = bg(x.to); return html`<tr><td>${x.from || html`<span class="muted">—</span>`}</td><td><a href="#antecedentes/${b.id}">${b.name}</a>${x.from ? (x.like ? html`<br /><small class="muted">o mais parecido (sem um com o mesmo nome)</small>` : '') : html` <span class="diff__tag">novo</span>`}</td><td>${x.skills && x.skills.join() !== b.skills.join() ? html`<span class="muted">${x.skills.join(', ')}</span> → ` : ''}${b.skills.join(', ')}</td><td>${b.feat}</td></tr>`; })}
        </tbody></table></div>
        <p class="muted small">Antecedente antigo sem equivalente: o livro de 2024 deixa usá-lo com +2/+1 ou +1/+1/+1 à escolha e um Talento de Origem (<a href="#regras/criacao-de-personagens/antecedentes-e-especies-de-livros-antigos">Antecedentes e Espécies de Livros Antigos</a>).</p>`;
    } else if (item === 'especies') {
      const sp = (id) => W.DND_SPECIES.find((x) => x.id === id);
      detail = html`<h2>Raças → Espécies</h2>
        <p class="muted">Em todas: as espécies não dão mais aumento de atributo nem idiomas (os atributos vêm do antecedente; os idiomas, da criação do personagem), e as sub-raças viraram linhagens ou legados.</p>
        ${W.DND_DIFFERENCES_SPECIES.map((x) => html`<div class="row-between"><h3>${x.from || 'Nova'} → ${x.to ? sp(x.to).name : 'fora do livro'}</h3>${x.to ? html`<a href="#especies/${x.to}">Ver a espécie →</a>` : ''}</div>
          ${x.note ? html`<p class="muted">${x.note}</p>` : ''}
          ${x.changes ? html`<div class="diffs__grid">${x.changes.map((ch) => diffCard({ ...ch, title: ch.name }, '#especies/' + x.to))}</div>` : ''}`)}`;
    } else if (k) {
      const c = cls(k.id);
      const subId = (name) => (c.subclasses.find((s) => s.name === name) || {}).id;
      detail = html`<div class="row-between"><h2>${c.name}</h2><a href="#classes/${c.id}">Ver a classe →</a></div>
        <p class="muted">Principais mudanças da classe. Em todas: subclasse no nível 3, Aumento no Valor de Atributo como talento e Dádiva Épica no nível 19.</p>
        <h3>Características</h3>
        <div class="diffs__grid">${[...k.changes].sort((p, q) => p.level - q.level).map((x) => diffCard({ ...x, title: 'Nível ' + x.level + ': ' + x.name, link: 'Ler no livro' }, '#classes/' + c.id + '/f-' + x.level + '-' + W.DND_DOM.slug(x.name)))}</div>
        <h3>Subclasses</h3>
        <div class="table-wrap"><table class="diff-subs"><thead><tr><th>5.0</th><th>5.5</th></tr></thead><tbody>
          ${k.subclasses.map((s) => html`<tr><td>${s.from || html`<span class="muted">—</span>`}</td><td>${s.to ? html`<a href="#classes/${c.id}/${subId(s.to)}">${s.to}</a>${s.from ? '' : html` <span class="diff__tag">nova</span>`}` : html`<span class="muted">${s.note || 'Fora do livro de 2024.'}</span>`}${s.to && s.note ? html`<br /><small class="muted">${s.note}</small>` : ''}</td></tr>`)}
        </tbody></table></div>`;
    } else {
      const grp = g || G[0];
      detail = html`<h2>${grp.group}</h2>
        <p class="muted">Livro do Jogador de 2014 (5.0) e de 2024 (5.5). Clique em um cartão para ler a regra atual.</p>
        <div class="diffs__grid">${grp.items.map((x) => diffCard(x, '#' + x.to))}</div>`;
    }
    $('#view').innerHTML = String(split(listNav(nav, 'mudancas', g ? g.id : k ? k.id : ['especies', 'antecedentes', 'talentos', 'magias', 'equipamentos', 'condicoes'].includes(item) ? item : G[0].id), detail, { wide: true }));
  }

  const VIEWS = { regras: viewRegras, classes: viewClasses, especies: viewEspecies, antecedentes: viewAntecedentes, talentos: viewTalentos, magias: viewMagias, equipamento: viewEquipamento, condicoes: viewCondicoes, mudancas: viewMudancas };

  /*
   * Navegação (decisão de 18/12): clicar num item da lista lateral troca só o conteúdo.
   * A lista fica onde estava e a página não volta ao topo; só rola até o início do texto
   * se ele estiver fora da tela. Trocar de aba (ou de capítulo das Regras) começa do topo.
   */
  let prevRoute = null;
  function revealDetail() {
    const d = $('.split__detail');
    if (!d) return;
    const top = d.getBoundingClientRect().top;
    const head = 84; // cabeçalho fixo do site
    if (top < head || top > window.innerHeight * 0.6) window.scrollBy(0, top - head);
  }
  function route() {
    const { tab, item, sub } = parseHash();
    const sameList = !!prevRoute && prevRoute.tab === tab && (tab !== 'regras' || prevRoute.item === item);
    const restore = sameList ? scrollSnapshot($('#view')) : null;
    $$('.tabs a').forEach((a) => {
      const was = a.classList.contains('is-active');
      a.classList.toggle('is-active', a.dataset.tab === tab);
      // selo: o ícone da aba que acabou de abrir brilha uma vez (não na primeira carga)
      if (!was && a.dataset.tab === tab && prevRoute && window.DND_VFX) window.DND_VFX.seal(a.querySelector('.ico'));
    });
    VIEWS[tab](item, sub);
    if (restore) restore();
    document.title = TABS.find((t) => t.id === tab).label + ' · Compêndio · Grimório D&D 5.5';
    if (!sub && !(tab === 'magias' && item)) {
      if (sameList) revealDetail();
      else window.scrollTo(0, 0);
    } else if (tab === 'magias' && item && sameList) revealDetail();
    prevRoute = { tab, item };
  }

  document.addEventListener('DOMContentLoaded', () => {
    mountHeader('compendio');
    shell();
    route();
    window.addEventListener('hashchange', route);
  });
  void esc;
  void go;
})();
