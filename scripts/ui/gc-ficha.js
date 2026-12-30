/*
 * Visual Grand Chase na ficha (27/12): pedido do usuário, "tire inspirações pra colocar elementos na ficha de jogador
 * envolvendo a classe, o personagem, a espécie e sub-classe e fazer vfx complexos, bonitos e agradáveis de ver".
 * Uma faixa no topo (arte do herói, barras como no jogo, evolução de classe, selos) e efeitos quando a ficha muda.
 * Só enfeite: não muda regra nem dado do personagem. Fica ligado sozinho nas fichas de Grand Chase; dá para trocar
 * de herói ou desligar em Mais. A escolha é deste navegador, como a de ocultar a imagem.
 */
(function (root) {
  'use strict';
  const GC = root.DND_GC;
  const FX = root.DND_GCVFX;
  if (!GC || !FX) return;
  const { html, raw, $ } = root.DND_DOM;
  const raiz = document.documentElement;
  const chave = (c) => 'dnd55.gcVisual.' + c.id;

  function escolha(c) {
    try {
      return localStorage.getItem(chave(c)) || '';
    } catch (_) {
      return '';
    }
  }
  /** Herói que dá o visual desta ficha, ou null para a ficha comum. */
  function heroiDe(c) {
    const v = escolha(c);
    if (v === 'desligado') return null;
    return GC.heroi(v) || GC.heroiDaFicha(c);
  }

  /** Grupo do menu "Mais" da ficha. */
  function menu(c) {
    const auto = GC.heroiDaFicha(c);
    const v = escolha(c);
    return html`<label class="menu__group"><small>Visual Grand Chase</small>
      <select data-gc-visual aria-label="Visual Grand Chase">
        <option value="" ${raw(v ? '' : 'selected')}>${auto ? 'Automático (' + auto.nome + ')' : 'Automático (ficha comum)'}</option>
        ${GC.HEROIS.filter((h) => GC.disponivel(h) || v === h.id).map((h) => html`<option value="${h.id}" ${raw(v === h.id ? 'selected' : '')}>${h.nome}</option>`)}
        <option value="desligado" ${raw(v === 'desligado' ? 'selected' : '')}>Desligado</option>
      </select></label>`;
  }

  // ---------- faixa do topo ----------
  let faixa = null; // { el, cena, fundo, heroi, chave }
  let atual = null; // { c, d }
  let foto = null; // estado anterior, para saber o que mudou

  function desmontar() {
    if (!faixa) return;
    faixa.cena.parar();
    faixa.fundo.parar();
    faixa.fundoEl.remove();
    faixa.el.remove();
    faixa = null;
  }
  function montar(h) {
    const el = document.createElement('section');
    el.className = 'gc-topo no-print';
    el.setAttribute('aria-label', 'Grand Chase');
    el.innerHTML = '<div class="gc-topo__fundo" aria-hidden="true"></div><canvas class="gc-topo__tela" aria-hidden="true"></canvas><div class="gc-topo__miolo"><img class="gc-topo__arte" alt="" /><div class="gc-topo__info"></div></div>';
    const main = $('#app');
    main.parentNode.insertBefore(el, main);
    const fundoEl = document.createElement('canvas');
    fundoEl.className = 'gc-fundo no-print';
    fundoEl.setAttribute('aria-hidden', 'true');
    document.body.prepend(fundoEl);
    el.addEventListener('click', aoClicar);
    faixa = {
      el,
      fundoEl,
      cena: FX.ambiente($('.gc-topo__tela', el), { heroi: h.id, n: 34, tam: 44, foco: [0.76, 0.54], circulo: 0.6 }),
      fundo: FX.ambiente(fundoEl, { heroi: h.id, n: 20, tam: 34, circulo: 0, aurora: 0.55, forca: 0.6, foco: [0.5, 0.5], ponteiro: false }),
      heroi: null,
      chave: '',
    };
  }

  const energiaDe = (d) => {
    const a = (d.artifacts || [])[0];
    return a ? d.resources.find((r) => r.id === a.def.energy.id) || null : null;
  };
  /** Selo da espécie: o povo do herói na ficha dele (Mari é celestial, Zero é reanimado); senão, a espécie da ficha. */
  const seloEspecie = (c, h) => (c.id === h.ficha && h.seloPovo != null ? GC.ESPECIES[h.seloPovo] : c.speciesId);

  function selo(tipo, id, nome, rotulo) {
    const css = GC.seloCss(tipo, id);
    if (!css || !nome) return '';
    return html`<button type="button" class="gc-selo" data-gc-selo="${tipo}" data-id="${id}" title="${rotulo}: ${nome}"><i class="gc-medalha" style="${raw(css)}"></i><span><small>${rotulo}</small>${nome}</span></button>`;
  }

  function info(c, d, h) {
    const arma = root.DND_HOMEBREW && root.DND_HOMEBREW.artifact(h.arma, c.level);
    const estagios = arma ? arma.def.stages : [];
    const agora = arma ? arma.stage : null;
    return html`
      <p class="gc-topo__povo">${h.povo} · ${h.lugar}</p>
      <h2 class="gc-topo__nome"><small>${c.name || h.nome}</small>${agora ? agora.name : h.nome}</h2>
      <p class="gc-topo__lema">${h.lema}</p>
      <div class="gc-barras">
        <div class="gc-barra gc-barra--pv" role="img"><b></b><span class="gc-barra__rotulo">PV</span><span class="gc-barra__num" data-gc="pv"></span></div>
        <div class="gc-barra gc-barra--sp" role="img" hidden><div class="gc-barra__gomos"></div><span class="gc-barra__rotulo">Energia</span><span class="gc-barra__num" data-gc="sp"></span></div>
      </div>
      ${estagios.length
        ? html`<ol class="gc-trilha" aria-label="Evolução de classe">${estagios.map((s, i) => html`<li class="${c.level >= s.level ? 'is-on' : ''} ${agora === s ? 'is-atual' : ''}"><i>${i + 1}</i><span>${s.name}<small>nível ${s.level}</small></span></li>`)}</ol>`
        : ''}
      <div class="gc-selos">
        ${selo('classe', c.classId, d.cls && d.cls.name, 'Classe')}
        ${selo('subclasse', c.subclassId, d.subclass && d.subclass.name, 'Subclasse')}
        ${selo('especie', seloEspecie(c, h), d.species && d.species.name, 'Espécie')}
      </div>`;
  }
  /** Sem valor gravado, a ficha está com os PV cheios. */
  const pvDe = (c, d) => (c.state.hp == null ? d.hpMax : Math.max(0, Number(c.state.hp) || 0));
  function barras(c, d) {
    const el = faixa.el;
    const pv = pvDe(c, d);
    const parte = d.hpMax ? Math.min(1, pv / d.hpMax) : 0;
    const b = $('.gc-barra--pv', el);
    b.style.setProperty('--v', parte);
    b.classList.toggle('is-baixo', parte < 0.35);
    b.setAttribute('aria-label', 'Pontos de Vida: ' + pv + ' de ' + d.hpMax);
    $('[data-gc="pv"]', el).textContent = pv + ' / ' + d.hpMax + (Number(c.state.tempHp) ? '  +' + c.state.tempHp : '');
    const e = energiaDe(d);
    const s = $('.gc-barra--sp', el);
    s.hidden = !e;
    if (e) {
      const resta = e.max - e.used;
      const g = $('.gc-barra__gomos', el);
      if (g.children.length !== e.max) g.innerHTML = '<i></i>'.repeat(e.max);
      [...g.children].forEach((x, i) => x.classList.toggle('is-on', i < resta));
      s.setAttribute('aria-label', e.label + ': ' + resta + ' de ' + e.max);
      $('[data-gc="sp"]', el).textContent = resta + ' / ' + e.max;
    }
  }

  function rolarAte(sel) {
    const alvo = $(sel);
    if (alvo) alvo.scrollIntoView({ behavior: FX.modo() === 'completo' ? 'smooth' : 'auto', block: 'start' });
  }
  function aoClicar(e) {
    const b = e.target.closest('[data-gc-selo]');
    if (!b) return;
    const tipo = b.dataset.gcSelo;
    const { c, h } = atual;
    faixa.cena.pulso();
    FX.estouro({ heroi: fxDe(tipo, c, h), em: $('.gc-medalha', b), tam: 300, tipo: 'recurso', selo: [tipo, b.dataset.id] });
    const aba = $('#tab-p1');
    const ir = () => rolarAte(tipo === 'especie' ? '.bx--traits' : tipo === 'subclasse' && $('.acc--sub') ? '.acc--sub' : '.bx--class');
    if (aba && aba.getAttribute('aria-selected') !== 'true') aba.click();
    setTimeout(ir, FX.modo() === 'completo' ? 520 : 0);
  }
  /** Explosão e motivo que a classe, a subclasse ou a espécie usa. */
  function fxDe(tipo, c, h) {
    if (tipo === 'especie') return GC.FX_ESPECIE[seloEspecie(c, h)] || h.id;
    if (tipo === 'classe' || tipo === 'subclasse') return GC.FX_CLASSE[c.classId] || h.id;
    return h.id;
  }

  // ---------- o que mudou na ficha vira efeito ----------
  const tirarFoto = (c, d) => ({
    id: c.id,
    nivel: c.level,
    pv: pvDe(c, d),
    desperto: c.state.awake || '',
    rec: Object.fromEntries(d.resources.map((r) => [r.id, r.used])),
    circulos: Object.values(c.state.slotsUsed || {}).reduce((a, b) => a + (Number(b) || 0), 0) + (Number(c.state.pactUsed) || 0),
  });
  function origem(c, d, id) {
    if ((d.artifacts || []).some((a) => a.def.energy.id === id || a.powers.some((p) => p.once === id))) return 'arma';
    if (id.startsWith(c.speciesId)) return 'especie';
    return id === 'superioridade' ? 'subclasse' : 'classe';
  }
  function reagir(a, b, c, d, h) {
    if (!a || a.id !== b.id) return;
    if (b.nivel > a.nivel) {
      const def = root.DND_HOMEBREW && root.DND_HOMEBREW.items[h.arma];
      const novo = def && def.stages.find((s) => s.level > a.nivel && s.level <= b.nivel);
      return novo ? evoluir(h, c, novo) : FX.estouro({ heroi: h.id, tam: Math.min(720, innerWidth * 0.8), tipo: 'apice', selo: c.classId ? ['classe', c.classId] : null });
    }
    // descanso ou desfazer: os usos voltam todos de uma vez
    const gastou = Object.keys(b.rec).filter((id) => (b.rec[id] || 0) > (a.rec[id] || 0));
    const voltou = Object.keys(b.rec).filter((id) => (b.rec[id] || 0) < (a.rec[id] || 0));
    if (gastou.length) {
      const id = gastou[0];
      const tipo = origem(c, d, id);
      const linha = $('[data-res-use="' + CSS.escape(id) + '"]');
      const quadro = linha && linha.closest('.res');
      const idSelo = tipo === 'especie' ? seloEspecie(c, h) : tipo === 'subclasse' ? c.subclassId : c.classId;
      const visto = quadro && quadro.offsetParent && emVista(quadro);
      FX.estouro({ heroi: fxDe(tipo, c, h), em: visto ? quadro : null, tam: tipo === 'arma' ? 460 : 340, tipo: tipo === 'arma' ? 'golpe' : 'recurso', selo: tipo === 'arma' ? null : [tipo, idSelo] });
      faixa.cena.pulso();
    } else if (b.circulos > a.circulos) {
      FX.estouro({ heroi: h.id, em: cartaoOuCentro(), tam: 420, tipo: 'recurso', selo: ['classe', c.classId] });
      faixa.cena.pulso();
    } else if (b.pv > a.pv || voltou.length > 1) {
      const alvo = $('.hp-cur');
      FX.estouro({ heroi: h.id, em: alvo && emVista(alvo) ? alvo : null, tam: 300, tipo: 'cura' });
      faixa.cena.pulso();
    } else if (b.pv < a.pv) {
      const barra = $('.gc-barra--pv', faixa.el);
      barra.classList.remove('is-golpe');
      void barra.offsetWidth;
      barra.classList.add('is-golpe');
    }
  }
  const emVista = (el) => {
    const r = el.getBoundingClientRect();
    return r.bottom > 0 && r.top < innerHeight;
  };
  const cartaoOuCentro = () => {
    const card = $('.roll-card');
    return card && !card.hidden ? card : null;
  };

  /** Nova classe, como na evolução do jogo: o nome do estágio entra com o círculo do herói. */
  function evoluir(h, c, estagio) {
    if (FX.modo() === 'desligado') return;
    document.querySelectorAll('.gc-evolui').forEach((x) => x.remove());
    const el = document.createElement('div');
    el.className = 'gc-evolui no-print';
    el.setAttribute('role', 'status');
    el.innerHTML = String(html`<p>Nova classe</p><strong>${estagio.name}</strong><span>${c.name || h.nome} · nível ${estagio.level}</span>`);
    document.body.appendChild(el);
    FX.estouro({ heroi: h.id, tam: Math.min(900, innerWidth * 0.95), tipo: 'apice' });
    setTimeout(() => FX.estouro({ heroi: h.id, em: { x: innerWidth * 0.22, y: innerHeight * 0.36 }, tam: 420 }), 420);
    setTimeout(() => FX.estouro({ heroi: h.id, em: { x: innerWidth * 0.79, y: innerHeight * 0.62 }, tam: 460 }), 640);
    setTimeout(() => el.classList.add('is-fim'), 2600);
    setTimeout(() => el.remove(), 3050);
  }

  // rolagens: a explosão nasce atrás do cartão, para nunca cobrir o resultado
  const R = root.DND_ROLLS;
  if (R) {
    const teste = R.test;
    const dano = R.damage;
    R.test = (o) => {
      const r = teste(o);
      if (faixa && r && (r.nat20 || o.kind === 'attack')) {
        FX.estouro({ heroi: faixa.heroi.id, em: cartaoOuCentro(), tam: r.nat20 ? 820 : 430, tipo: r.nat20 ? 'apice' : 'golpe' });
        if (r.nat20) faixa.cena.pulso();
      }
      return r;
    };
    R.damage = (o) => {
      const t = dano(o);
      // dano com tipo conhecido já tem o efeito do tipo (golpes.js)
      const doTipo = o.kind === 'dano' && root.DND_GOLPES && (o.golpe || root.DND_GOLPES.tipos(o.type).length);
      if (faixa && !doTipo && t != null && (o.kind === 'dano' || o.kind === 'cura')) FX.estouro({ heroi: faixa.heroi.id, em: cartaoOuCentro(), tam: o.crit ? 900 : 620, tipo: o.kind === 'cura' ? 'cura' : o.crit ? 'apice' : 'golpe' });
      return t;
    };
  }

  /** Chamado pela ficha depois de cada desenho. */
  function atualizar(c, d) {
    const h = heroiDe(c);
    atual = { c, d, h };
    if (!h) {
      desmontar();
      delete raiz.dataset.gc;
      foto = null;
      return;
    }
    raiz.dataset.gc = h.id;
    const st = raiz.style;
    st.setProperty('--gc-cor', h.cor);
    st.setProperty('--gc-cor2', h.cor2);
    st.setProperty('--gc-luz', h.luz);
    st.setProperty('--gc-circulo', 'url("' + new URL(h.circulo, document.baseURI).href + '")');
    for (const [nome, tipo, id] of [['classe', 'classe', c.classId], ['subclasse', 'subclasse', c.subclassId], ['especie', 'especie', seloEspecie(c, h)]]) {
      const s = GC.selo(tipo, id);
      st.setProperty('--gc-selo-' + nome, s ? 'url("' + new URL(s.src, document.baseURI).href + '")' : 'none');
      st.setProperty('--gc-selo-' + nome + '-pos', s ? ((s.col / 3) * 100).toFixed(3) + '% ' + s.lin * 50 + '%' : '0 0');
    }
    if (!faixa) montar(h);
    const k = [h.id, c.name, c.level, c.classId, c.subclassId, c.speciesId].join('|');
    if (faixa.chave !== k) {
      const primeira = !faixa.chave;
      faixa.chave = k;
      $('.gc-topo__info', faixa.el).innerHTML = String(info(c, d, h));
      if (faixa.heroi !== h) {
        const arte = $('.gc-topo__arte', faixa.el);
        arte.src = h.arteSrc;
        if (!primeira) {
          faixa.cena.trocar(h.id);
          faixa.fundo.trocar(h.id);
        }
        faixa.heroi = h;
      }
    }
    barras(c, d);
    faixa.el.classList.toggle('is-desperto', !!c.state.awake);
    const nova = tirarFoto(c, d);
    reagir(foto, nova, c, d, h);
    foto = nova;
  }

  document.addEventListener('change', (e) => {
    const s = e.target.closest && e.target.closest('[data-gc-visual]');
    if (!s || !atual) return;
    try {
      if (s.value) localStorage.setItem(chave(atual.c), s.value);
      else localStorage.removeItem(chave(atual.c));
    } catch (_) {}
    foto = null;
    atualizar(atual.c, atual.d);
  });

  /** A ficha voltou atrás (Desfazer): o próximo desenho não conta como cura, dano ou gasto. */
  const esquecer = () => (foto = null);

  root.DND_GC_FICHA = { esquecer, menu, atualizar, heroiDe, evoluir, faixa: () => faixa };
})(typeof window !== 'undefined' ? window : globalThis);
