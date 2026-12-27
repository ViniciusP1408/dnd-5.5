/*
 * Seção Grand Chase (27/12): escolha de herói como no jogo, armas que despertam, classes, povos e lugares.
 * Rotas por hash: #herois/<id>, #armas/<id>, #classes, #povos, #mundo. Sem segredos da aventura da mesa.
 */
(function () {
  'use strict';
  const W = window;
  const GC = W.DND_GC;
  const FX = W.DND_GCVFX;
  const HB = W.DND_HOMEBREW;
  const { html, raw, $, $$, mountHeader } = W.DND_DOM;
  const ABAS = [['herois', 'Heróis'], ['armas', 'Armas'], ['classes', 'Classes'], ['povos', 'Povos'], ['mundo', 'Mundo']];
  const HEROIS = GC.HEROIS.filter(GC.disponivel);
  let fichas = []; // personagens salvos neste navegador
  let cena = null;
  let ambiente = null;
  let heroi = HEROIS.find((h) => h.id === 'elesis');

  const rota = () => {
    const [aba, item] = decodeURIComponent(location.hash.replace(/^#/, '')).split('/');
    return { aba: ABAS.some(([id]) => id === aba) ? aba : 'herois', item: item || '' };
  };
  const cores = (h) => `--gc-cor:${h.cor};--gc-cor2:${h.cor2};--gc-luz:${h.luz}`;
  const medalha = (tipo, id) => html`<i class="gc-medalha" style="${raw(GC.seloCss(tipo, id))}"></i>`;
  const classe = (id) => W.DND_CLASSES.find((c) => c.id === id);
  const especie = (id) => W.DND_SPECIES.find((s) => s.id === id);
  const exemplo = (h) => (W.DND_EXAMPLES || []).find((e) => e.id === h.ficha);

  // ---------- heróis ----------
  function painelHeroi(h) {
    const ex = exemplo(h);
    const cls = ex && classe(ex.classId);
    const sub = cls && cls.subclasses.find((s) => s.id === ex.subclassId);
    const esp = ex && especie(ex.speciesId);
    const seloEsp = h.seloPovo != null ? GC.ESPECIES[h.seloPovo] : ex && ex.speciesId;
    const arma = HB.items[h.arma];
    const salva = fichas.find((c) => c.id === h.ficha);
    return html`
      <p class="gc-topo__povo">${h.povo} · ${h.lugar} · ${h.papel}</p>
      <h1 class="gc-heroi__nome">${h.nome}</h1>
      <p class="gc-topo__lema">${h.lema}</p>
      <p class="gc-heroi__resumo">${h.resumo}</p>
      <ol class="gc-trilha" aria-label="Evolução de classe">${arma.stages.map((s, i) => html`<li class="is-on"><i>${i + 1}</i><span>${s.name}<small>nível ${s.level}</small></span></li>`)}</ol>
      <div class="gc-selos">
        ${cls ? html`<a class="gc-selo" href="compendio.html#classes/${cls.id}" data-selo="classe" data-id="${cls.id}">${medalha('classe', cls.id)}<span><small>Classe</small>${cls.name}</span></a>` : ''}
        ${sub ? html`<a class="gc-selo" href="compendio.html#classes/${cls.id}/${sub.id}">${medalha('subclasse', sub.id)}<span><small>Subclasse</small>${sub.name}</span></a>` : ''}
        ${esp ? html`<a class="gc-selo" href="compendio.html#especies/${esp.id}">${medalha('especie', seloEsp)}<span><small>Espécie</small>${esp.name}</span></a>` : ''}
      </div>
      <div class="btn-row gc-heroi__acoes">
        ${salva ? html`<a class="btn btn--primary" href="ficha.html?id=${h.ficha}">Abrir ficha</a>` : html`<a class="btn btn--primary" href="personagens.html">Ver personagens</a>`}
        <button class="btn" type="button" data-despertar="${h.id}">Ver o Despertar</button>
        <a class="btn" href="#armas/${h.arma}">${arma.name}</a>
      </div>`;
  }
  function telaHerois() {
    return html`
      <section class="gc-palco" aria-label="Heróis">
        <canvas class="gc-palco__tela" aria-hidden="true"></canvas>
        <div class="gc-palco__miolo">
          <div class="gc-heroi" id="gc-heroi" aria-live="polite"></div>
          <button type="button" class="gc-palco__arte" data-golpe title="Ver o golpe"><img id="gc-arte" alt="" /></button>
        </div>
        <div class="gc-elenco" role="listbox" aria-label="Escolha um herói">
          ${GC.HEROIS.map((h) => !GC.disponivel(h) ? html`<div class="gc-elenco__um gc-elenco__um--trancado" role="option" aria-disabled="true" aria-selected="false" aria-label="Herói indisponível" title="Indisponível por enquanto"><i aria-hidden="true">?</i><span aria-hidden="true">???</span></div>` : html`<button type="button" role="option" class="gc-elenco__um" data-heroi="${h.id}" aria-selected="false" style="${raw(cores(h))}"><img src="${h.rosto}" alt="" loading="lazy" /><span>${h.nome}</span></button>`)}
        </div>
      </section>`;
  }
  function escolher(h, golpe) {
    heroi = h;
    document.documentElement.style.cssText += ';' + cores(h);
    const info = $('#gc-heroi');
    if (!info) return;
    info.innerHTML = String(painelHeroi(h));
    const arte = $('#gc-arte');
    arte.classList.remove('is-entra');
    arte.src = h.arteSrc;
    arte.alt = 'Arte de despertar de ' + h.nome;
    void arte.offsetWidth;
    arte.classList.add('is-entra');
    $$('[data-heroi]').forEach((b) => {
      const sim = b.dataset.heroi === h.id;
      b.setAttribute('aria-selected', String(sim));
      b.tabIndex = sim ? 0 : -1;
      if (sim && golpe) b.scrollIntoView({ block: 'nearest', inline: 'center' });
    });
    if (cena) cena.trocar(h.id);
    if (golpe) baterNaArte(520, 'golpe');
  }
  const baterNaArte = (tam, tipo) => FX.estouro({ heroi: heroi.id, em: $('.gc-palco__arte'), tam: Math.min(tam, innerWidth * 0.9), tipo });

  // ---------- armas ----------
  function telaArmas(item) {
    const h = HEROIS.find((x) => x.arma === item) || heroi;
    const a = HB.items[h.arma];
    return html`
      <section class="gc-secao" style="${raw(cores(h))}">
        <header class="gc-secao__topo"><h1>Armas que despertam</h1><p>Cada arma cresce com o nível do personagem e muda de classe com ele, em quatro estágios.</p></header>
        <div class="gc-armas">
          <nav class="gc-armas__lista" aria-label="Armas">${HEROIS.map((x) => html`<a href="#armas/${x.arma}" style="${raw(cores(x))}" ${raw(x === h ? 'aria-current="true"' : '')}><img src="${HB.items[x.arma].image}.webp" alt="" loading="lazy" /><span>${HB.items[x.arma].name}<small>${x.nome}</small></span></a>`)}</nav>
          <article class="gc-arma">
            <div class="gc-arma__vitrine"><canvas class="gc-arma__tela" aria-hidden="true"></canvas><img src="${a.image}.webp" alt="${a.name}" /></div>
            <div class="gc-arma__txt">
              <h2>${a.name}</h2><p class="gc-arma__tipo">${a.type}</p>
              ${a.lore.map((p) => html`<p>${p}</p>`)}
              <ol class="gc-trilha">${a.stages.map((s, i) => html`<li class="is-on"><i>${i + 1}</i><span>${s.name}<small>nível ${s.level}${s.bonus ? ' · +' + s.bonus : ''}</small></span></li>`)}</ol>
            </div>
            <div class="gc-golpes"><h3>Golpes</h3>${a.powers.map((p) => html`<details><summary><span>${p.title}</span><small>nível ${p.level || 1}${p.cost ? ' · ' + p.cost + ' de Energia' : ''}</small></summary><p>${p.when ? html`<strong>${p.when}.</strong> ` : ''}${p.text}</p></details>`)}</div>
          </article>
        </div>
      </section>`;
  }

  /** Reparte os golpes em colunas independentes, na ordem de leitura (esquerda para a direita), todos com a mesma altura. */
  let golpes = []; // na ordem original
  function repartirGolpes() {
    const cx = $('.gc-golpes');
    if (!cx) return;
    const n = Math.max(1, Math.min(3, Math.floor((cx.clientWidth + 14) / 294)));
    if (!$('.gc-golpes__col', cx)) golpes = $$('details', cx);
    if ($$('.gc-golpes__col', cx).length !== n) {
      $$('.gc-golpes__col', cx).forEach((c) => c.remove());
      const cols = Array.from({ length: n }, () => Object.assign(document.createElement('div'), { className: 'gc-golpes__col' }));
      golpes.forEach((g, i) => cols[i % n].append(g));
      cx.append(...cols);
    }
    // nome que quebra em duas linhas: as outras acompanham
    cx.style.removeProperty('--golpe-h');
    cx.style.setProperty('--golpe-h', Math.max(...golpes.map((g) => $('summary', g).offsetHeight)) + 'px');
  }

  // ---------- classes, povos e mundo ----------
  function telaClasses() {
    return html`<section class="gc-secao">
      <header class="gc-secao__topo"><h1>Classes</h1><p>As doze classes do D&amp;D com os selos da Grand Chase. Toque numa medalha para ver o efeito; o nome abre as regras no Compêndio.</p></header>
      <div class="gc-classes">${GC.CLASSES.map((id) => {
        const c = classe(id);
        const quem = HEROIS.filter((h) => (exemplo(h) || {}).classId === id);
        const fx = GC.heroi(GC.FX_CLASSE[id]);
        return html`<article class="gc-classe" style="${raw(cores(fx))}">
          <button type="button" class="gc-classe__selo" data-fx="${fx.id}" data-tipo="classe" data-id="${id}" aria-label="Efeito de ${c.name}">${medalha('classe', id)}</button>
          <div><h2><a href="compendio.html#classes/${id}">${c.name}</a></h2>
          ${quem.length ? html`<p>${quem.map((h, i) => html`${i ? ', ' : ''}<a href="#herois/${h.id}">${h.nome}</a>`)}</p>` : html`<p>Livre para um herói novo</p>`}</div>
          <ul>${c.subclasses.map((s) => html`<li><button type="button" data-fx="${fx.id}" data-tipo="subclasse" data-id="${s.id}" aria-label="Efeito de ${s.name}">${medalha('subclasse', s.id)}</button><a href="compendio.html#classes/${id}/${s.id}">${s.name}</a></li>`)}</ul>
        </article>`;
      })}</div></section>`;
  }
  const POVOS = [
    { selo: 'humano', nome: 'Humanos', texto: 'Fundaram Canaban e Serdin, os reinos da espada e da magia.', regra: 'humano' },
    { selo: 'elfo', nome: 'Elfos', texto: 'Vivem em Eryuell e em Archimedia. Os de Eryuell largaram a neutralidade para entrar na guerra.', regra: 'elfo' },
    { selo: 'aasimar', nome: 'Celestiais', texto: 'Filhos de deuses e humanos, do reino perdido de Calnat. Mari é uma das últimas.', regra: 'aasimar' },
    { selo: 'asmodiano', nome: 'Asmodianos', texto: 'Habitantes de Elyos. Os olhos ficam vermelhos quando se enfurecem, e nem todos concordam com o que devem destruir.', regra: 'asmodiano' },
    { selo: 'tiferino', nome: 'Haros', texto: 'Guardiões do Submundo. Os mestiços jovens têm marcas parecidas com escamas no rosto, que somem quando o poder desperta. Lass é um deles.', regra: 'tiferino' },
    { selo: 'anao', nome: 'Anões', texto: 'Povo de Thunder Hammer, em Archimedia, em guerra com os elfos vizinhos.', regra: 'anao' },
    { selo: 'reanimado', nome: 'Seres reanimados', texto: 'Corpos refeitos por magia, como Zero, criado para empunhar a Grandark. Na ficha, usam as regras do Asmodiano.', regra: 'asmodiano' },
  ];
  function telaPovos() {
    return html`<section class="gc-secao">
      <header class="gc-secao__topo"><h1>Povos</h1><p>Quem vive em Ernas e além dela, e qual espécie do D&amp;D usar na ficha.</p></header>
      <div class="gc-povos">${POVOS.map((p) => {
        const fx = GC.heroi(GC.FX_ESPECIE[p.selo]);
        const e = especie(p.regra);
        return html`<article class="gc-povo" style="${raw(cores(fx))}"><button type="button" class="gc-classe__selo" data-fx="${fx.id}" data-tipo="especie" data-id="${p.selo}" aria-label="Efeito de ${p.nome}">${medalha('especie', p.selo)}</button><div><h2>${p.nome}</h2><p>${p.texto}</p><a href="compendio.html#especies/${e.id}">Regras: ${e.name}</a></div></article>`;
      })}</div></section>`;
  }
  function telaMundo() {
    return html`<section class="gc-secao">
      <header class="gc-secao__topo"><h1>Mundo</h1><p>Os reinos, as ilhas e as dimensões de onde vêm os heróis.</p></header>
      <div class="gc-mundo">${GC.LUGARES.map((l) => html`<article class="gc-lugar"><img src="${l.img}" alt="" loading="lazy" /><div><p class="gc-lugar__tipo">${l.tipo}</p><h2>${l.nome}</h2><p>${l.texto}</p>
        ${l.herois.some((id) => GC.disponivel(GC.heroi(id))) ? html`<p class="gc-lugar__gente">${l.herois.filter((id) => GC.disponivel(GC.heroi(id))).map((id) => { const h = GC.heroi(id); return html`<a href="#herois/${id}"><img src="${h.rosto}" alt="" loading="lazy" />${h.nome}</a>`; })}</p>` : ''}</div></article>`)}</div>
      <p class="gc-credito">Imagens de lugares e artes dos heróis: Grand Chase (KOG), via Grand Chase Wiki. Selos, círculos e efeitos feitos para este site.</p></section>`;
  }

  function desenhar() {
    const { aba, item } = rota();
    if (cena) cena.parar();
    cena = null;
    if (ambiente) ambiente.parar();
    ambiente = null;
    if (aba === 'herois' && GC.disponivel(GC.heroi(item))) heroi = GC.heroi(item);
    if (aba === 'armas') heroi = HEROIS.find((x) => x.arma === item) || heroi;
    document.documentElement.style.cssText += ';' + cores(heroi);
    const corpo = aba === 'armas' ? telaArmas(item) : aba === 'classes' ? telaClasses() : aba === 'povos' ? telaPovos() : aba === 'mundo' ? telaMundo() : telaHerois();
    $('#app').innerHTML = String(html`
      <canvas class="gc-fundo" aria-hidden="true"></canvas>
      <nav class="gc-abas" aria-label="Seções de Grand Chase">${ABAS.map(([id, nome]) => html`<a href="#${id}" ${raw(id === aba ? 'aria-current="page"' : '')}>${nome}</a>`)}</nav>
      ${corpo}`);
    document.body.dataset.aba = aba;
    if (aba === 'herois') {
      cena = FX.ambiente($('.gc-palco__tela'), { heroi: heroi.id, n: 52, tam: 58, foco: innerWidth < 900 ? [0.5, 0.3] : [0.7, 0.44], circulo: innerWidth < 900 ? 0.24 : 0.44 });
      escolher(heroi, false);
    } else {
      ambiente = FX.ambiente($('.gc-fundo'), { heroi: heroi.id, n: 26, tam: 36, circulo: 0, aurora: 0.5, forca: 0.55, foco: [0.5, 0.4] });
      const lista = $('.gc-armas__lista');
      const marcada = lista && $('[aria-current]', lista);
      if (marcada) lista.scrollLeft = marcada.offsetLeft - lista.offsetLeft - 20; // no celular a lista rola de lado
      repartirGolpes();
      const vit = $('.gc-arma__tela');
      if (vit) cena = FX.ambiente(vit, { heroi: heroi.id, n: 16, tam: 40, foco: [0.5, 0.5], circulo: 0.47 });
    }
  }

  function aoClicar(e) {
    const h = e.target.closest('[data-heroi]');
    if (h) {
      W.DND_NAV.trocar('#herois/' + h.dataset.heroi);
      return escolher(GC.heroi(h.dataset.heroi), true);
    }
    if (e.target.closest('[data-golpe]')) {
      if (cena) cena.pulso();
      return baterNaArte(760, 'apice');
    }
    const d = e.target.closest('[data-despertar]');
    if (d) {
      const q = GC.heroi(d.dataset.despertar);
      const p = HB.items[q.arma].powers.find((x) => x.awaken);
      return W.DND_DESPERTAR.cena(q.arma, { nome: q.nome, titulo: p ? p.title : 'Despertar', imagem: q.rosto });
    }
    const f = e.target.closest('[data-fx]');
    if (f) FX.estouro({ heroi: f.dataset.fx, em: f, tam: f.dataset.tipo === 'subclasse' ? 320 : 460, tipo: 'recurso', selo: [f.dataset.tipo, f.dataset.id] });
  }
  // setas trocam de herói, como na seleção do jogo
  function aoTeclar(e) {
    if (!['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key) || !e.target.closest('.gc-elenco')) return;
    e.preventDefault();
    const i = HEROIS.indexOf(heroi);
    const n = HEROIS.length;
    const novo = HEROIS[e.key === 'Home' ? 0 : e.key === 'End' ? n - 1 : (i + (e.key === 'ArrowRight' ? 1 : n - 1)) % n];
    W.DND_NAV.trocar('#herois/' + novo.id);
    escolher(novo, true);
    $('[data-heroi="' + novo.id + '"]').focus();
  }

  document.addEventListener('DOMContentLoaded', async () => {
    mountHeader('grandchase');
    fichas = await W.dndStore.list();
    const app = $('#app');
    app.addEventListener('click', aoClicar);
    app.addEventListener('keydown', aoTeclar);
    window.addEventListener('hashchange', () => {
      desenhar();
      scrollTo(0, 0);
    });
    window.addEventListener('resize', repartirGolpes);
    if (document.fonts) document.fonts.ready.then(repartirGolpes);
    desenhar();
  });
})();
