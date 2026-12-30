/*
 * Rolagens na ficha: barra fixa (Desvantagem/Normal/Vantagem, rolagem livre, Histórico), cartão de resultado
 * em blocos (nome · teste · dano) e histórico em janela flutuante (arrasta pelo título, muda de tamanho pelo canto,
 * posição e tamanho lembrados neste navegador; no celular abre como painel inferior).
 * Atalhos: Shift+clique = Vantagem, Ctrl/Alt+clique = Desvantagem.
 */
(function () {
  'use strict';
  const { html, raw } = window.DND_DOM;
  const DICE = window.DND_DICE;
  const MODE_KEY = 'dnd55.rollMode';
  const BOX_KEY = 'dnd55.rollLogBox';
  const LABEL = { normal: 'Normal', vantagem: 'Vantagem', desvantagem: 'Desvantagem' };
  const sgn = (n) => (n >= 0 ? '+ ' + n : '− ' + Math.abs(n));
  const CORE = () => window.DND_CORE;
  const DICE_LABEL = (expr) => String(expr).replace(/(\d*)d(\d+)/g, (_, n, s) => `${Number(n || 1) * 2}d${s}`);
  const store = {
    get(k, d) {
      try {
        const v = localStorage.getItem(k);
        return v == null ? d : JSON.parse(v);
      } catch (_) {
        return d;
      }
    },
    set(k, v) {
      try {
        localStorage.setItem(k, JSON.stringify(v));
      } catch (_) {}
    },
  };

  let mode = 'normal';
  try {
    const raw0 = localStorage.getItem(MODE_KEY);
    mode = raw0 && raw0[0] === '"' ? JSON.parse(raw0) : raw0 || 'normal';
  } catch (_) {}
  let dock = null;
  let card = null;
  let logBox = null;
  let logGetter = () => [];
  let onLog = () => {};
  let cardTimer = null;
  let actions = [];
  let title = '';
  let blocks = [];
  let undo = null; // { nome, run } da última ação da ficha (30/12); sem isso o botão não aparece
  let appending = false; // verdadeiro enquanto roda uma ação do próprio cartão (ex.: Rolar dano depois do ataque)

  function setMode(m) {
    mode = m;
    try {
      localStorage.setItem(MODE_KEY, m);
    } catch (_) {}
    renderDock();
  }

  function renderDock() {
    if (!dock) return;
    dock.innerHTML = String(html`
      <div class="dock__modes" role="group" aria-label="Modo de rolagem">
        ${['desvantagem', 'normal', 'vantagem'].map((m) => html`<button type="button" class="dock__mode ${mode === m ? 'is-on' : ''}" data-mode="${m}" aria-pressed="${mode === m}">${LABEL[m]}</button>`)}
      </div>
      <form class="dock__free" data-free>
        <input type="text" name="expr" placeholder="2d6+3" aria-label="Rolagem livre" autocomplete="off" />
        <button class="btn btn--sm" type="submit">Rolar</button>
      </form>
      ${undo ? html`<button type="button" class="btn btn--sm btn--ghost dock__undo" data-undo ${raw(undo.nome ? '' : 'disabled')} title="${undo.nome ? 'Desfazer: ' + undo.nome + ' (Ctrl+Z)' : 'Nada para desfazer'}">Desfazer</button>` : ''}
      <button type="button" class="btn btn--sm btn--ghost" data-history aria-expanded="${logBox && !logBox.hidden ? 'true' : 'false'}">Histórico</button>`);
  }

  /** Botão Desfazer da barra: nome da ação que volta ('' = nada para desfazer). Só mexe no botão, não na barra toda. */
  function setUndo(nome, run) {
    const novo = !undo;
    undo = { nome: nome || '', run };
    if (!dock) return;
    const b = dock.querySelector('[data-undo]');
    if (novo || !b) return renderDock();
    b.disabled = !undo.nome;
    b.title = undo.nome ? 'Desfazer: ' + undo.nome + ' (Ctrl+Z)' : 'Nada para desfazer';
  }
  const som = () => window.DND_SOM && window.DND_SOM.rolar();

  function mount(opts) {
    logGetter = opts.getLog || logGetter;
    onLog = opts.onLog || onLog;
    dock = document.createElement('div');
    dock.className = 'roll-dock no-print';
    card = document.createElement('div');
    card.className = 'roll-card no-print';
    card.hidden = true;
    card.setAttribute('role', 'status');
    card.setAttribute('aria-live', 'polite');
    logBox = document.createElement('section');
    logBox.className = 'roll-log no-print';
    logBox.hidden = true;
    logBox.setAttribute('aria-label', 'Histórico de rolagens');
    document.body.append(logBox, card, dock);
    renderDock();
    dock.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.mode) setMode(b.dataset.mode);
      if (b.dataset.history !== undefined) toggleHistory();
      if (b.dataset.undo !== undefined && undo) undo.run();
    });
    dock.addEventListener('submit', (e) => {
      e.preventDefault();
      const v = e.target.expr.value.trim();
      if (!v || !/d\d+|\d/.test(v)) return;
      damage({ label: 'Rolagem livre', expr: v, kind: 'livre' });
    });
    card.addEventListener('click', (e) => {
      const b = e.target.closest('button');
      if (!b) return;
      if (b.dataset.close !== undefined) return hideCard();
      const a = actions[Number(b.dataset.action)];
      if (!a) return;
      appending = true;
      try {
        a.run(e);
      } finally {
        appending = false;
      }
    });
    logBox.addEventListener('click', (e) => {
      if (e.target.closest('[data-log-close]')) toggleHistory(false);
    });
    makeDraggable();
    new ResizeObserver(() => {
      if (!logBox.hidden && !mobile()) saveBox();
    }).observe(logBox);
  }

  // ---------- histórico flutuante ----------
  const mobile = () => window.matchMedia('(max-width: 640px)').matches;
  function saveBox() {
    const r = logBox.getBoundingClientRect();
    store.set(BOX_KEY, { x: Math.round(r.left), y: Math.round(r.top), w: Math.round(r.width), h: Math.round(r.height) });
  }
  function placeBox() {
    if (mobile()) {
      logBox.removeAttribute('style');
      return;
    }
    const b = store.get(BOX_KEY, null) || { w: 340, h: 380, x: 16, y: window.innerHeight - 460 };
    const w = Math.min(Math.max(260, b.w), window.innerWidth - 16);
    const h = Math.min(Math.max(200, b.h), window.innerHeight - 16);
    const x = Math.min(Math.max(8, b.x), window.innerWidth - w - 8);
    const y = Math.min(Math.max(8, b.y), window.innerHeight - h - 8);
    Object.assign(logBox.style, { left: x + 'px', top: y + 'px', width: w + 'px', height: h + 'px' });
  }
  function makeDraggable() {
    let start = null;
    logBox.addEventListener('pointerdown', (e) => {
      const head = e.target.closest('.roll-log__head');
      if (!head || e.target.closest('button') || mobile()) return;
      const r = logBox.getBoundingClientRect();
      start = { px: e.clientX, py: e.clientY, x: r.left, y: r.top };
      head.setPointerCapture(e.pointerId);
    });
    logBox.addEventListener('pointermove', (e) => {
      if (!start) return;
      const r = logBox.getBoundingClientRect();
      const x = Math.min(Math.max(8, start.x + e.clientX - start.px), window.innerWidth - r.width - 8);
      const y = Math.min(Math.max(8, start.y + e.clientY - start.py), window.innerHeight - r.height - 8);
      logBox.style.left = x + 'px';
      logBox.style.top = y + 'px';
    });
    const end = () => {
      if (start) saveBox();
      start = null;
    };
    logBox.addEventListener('pointerup', end);
    logBox.addEventListener('pointercancel', end);
    window.addEventListener('resize', () => !logBox.hidden && placeBox());
  }
  function renderLog() {
    const log = logGetter();
    const list = logBox.querySelector('.roll-log__list');
    const body = log.length
      ? html`<ol>${log.slice().reverse().map((r) => html`<li class="log-entry ${r.nat20 ? 'is-crit' : r.nat1 ? 'is-fumble' : ''} ${r.kind === 'cura' ? 'is-heal' : ''}">
          <div class="log-entry__head"><span>${r.label}</span><time>${new Date(r.at).toLocaleTimeString('pt-BR', { hour: '2-digit', minute: '2-digit' })}</time></div>
          <div class="log-entry__body"><small>${r.detail}</small><strong class="log-entry__total">${r.total}</strong></div></li>`)}</ol>`
      : html`<p class="muted">Nenhuma rolagem ainda.</p>`;
    if (list) list.innerHTML = String(body);
    else
      logBox.innerHTML = String(html`<header class="roll-log__head"><h4>Rolagens</h4><button type="button" class="btn btn--sm btn--ghost" data-log-close aria-label="Fechar histórico">×</button></header><div class="roll-log__list">${body}</div>`);
  }
  function toggleHistory(force) {
    logBox.hidden = force != null ? !force : !logBox.hidden;
    if (!logBox.hidden) {
      placeBox();
      renderLog();
    }
    const b = dock.querySelector('[data-history]');
    if (b) b.setAttribute('aria-expanded', String(!logBox.hidden));
  }

  // ---------- cartão ----------
  function hideCard() {
    card.hidden = true;
    clearTimeout(cardTimer);
  }

  function paint(acts) {
    actions = acts || [];
    card.innerHTML = String(html`<button type="button" class="roll-card__close" data-close aria-label="Fechar">×</button>
      <div class="roll-block roll-block--title"><p class="roll-card__label">${title}</p></div>
      ${blocks.map((b) => raw(String(b)))}
      ${actions.length ? html`<div class="btn-row">${actions.map((a, i) => html`<button type="button" class="btn btn--sm ${a.primary ? 'btn--primary' : ''}" data-action="${i}">${a.label}</button>`)}</div>` : ''}`);
    const fresh = card.hidden;
    card.hidden = false;
    if (fresh || !appending) {
      card.classList.remove('is-pop');
      void card.offsetWidth;
      card.classList.add('is-pop');
    }
    clearTimeout(cardTimer);
    cardTimer = setTimeout(hideCard, actions.length ? 30000 : 15000);
  }

  /** Começa um cartão novo, ou acrescenta um bloco ao atual quando a rolagem veio de um botão do cartão. */
  function show(label, block, acts) {
    if (appending && !card.hidden) {
      blocks.push(block);
    } else {
      title = label;
      blocks = [block];
    }
    paint(acts);
  }

  function record(entry) {
    onLog({ ...entry, at: Date.now() });
    if (logBox && !logBox.hidden) renderLog();
  }

  /** Modo efetivo: barra + atalhos do clique + vantagens/desvantagens automáticas. */
  function resolveMode(ev, adv, dis) {
    let a = adv.length > 0;
    let d = dis.length > 0;
    let m = mode;
    if (ev && ev.shiftKey) m = 'vantagem';
    if (ev && (ev.ctrlKey || ev.altKey || ev.metaKey)) m = 'desvantagem';
    if (m === 'vantagem') a = true;
    if (m === 'desvantagem') d = true;
    return DICE.combine(a, d);
  }

  /**
   * Teste de d20. o: { label, bonus, parts:[[nome,valor]], adv:[motivos], dis:[motivos], autoFail, notes:[], event, after:(r)=>acoes, kind, step }
   * step: nome do bloco (ex.: "Acerto"); padrão "Teste".
   */
  function test(o) {
    const adv = o.adv || [];
    const dis = o.dis || [];
    const notes = [...(o.notes || [])];
    if (o.autoFail) {
      show(o.label, html`<div class="roll-block"><p class="roll-block__name">${o.step || 'Teste'}</p><p class="roll-card__total is-fumble">Falha automática</p><p class="roll-card__notes">${o.autoFail}</p></div>`);
      record({ label: o.label, total: 'Falha', detail: o.autoFail, kind: o.kind });
      return { auto: true };
    }
    const m = resolveMode(o.event, adv, dis);
    const r = DICE.d20(o.bonus, m);
    r.mode = m;
    const parts = (o.parts || []).filter(([, v]) => v);
    if (adv.length && m === 'vantagem') notes.push('Vantagem: ' + adv.join(', '));
    if (dis.length && m === 'desvantagem') notes.push('Desvantagem: ' + dis.join(', '));
    if (adv.length && dis.length) notes.push('Vantagem e Desvantagem se anulam (' + [...adv, ...dis].join(', ') + ')');
    const keptAt = r.faces.indexOf(r.kept);
    const faces = r.faces.map((f, i) => html`<span class="die die--d20 ${i === keptAt ? 'is-kept' : 'is-dropped'} ${f === 20 ? 'is-crit' : f === 1 ? 'is-fumble' : ''}">${f}</span>`);
    const detail = `d20${m !== 'normal' ? ' (' + LABEL[m] + ': ' + r.faces.join(', ') + ')' : ''} ${r.kept} ${sgn(r.bonus)}`;
    const acts = o.after ? o.after(r) || [] : [];
    show(
      o.label,
      html`<div class="roll-block">
        <p class="roll-block__name">${o.step || 'Teste'}${m !== 'normal' ? html` <span class="chip">${LABEL[m]}</span>` : ''}</p>
        <div class="roll-block__row"><div class="roll-card__dice">${faces}<span class="roll-card__bonus">${sgn(r.bonus)}</span></div>
        <p class="roll-card__total ${r.nat20 ? 'is-crit' : r.nat1 ? 'is-fumble' : ''}">${r.total}</p></div>
        ${r.nat20 ? html`<p class="roll-card__flag is-crit">20 natural!</p>` : r.nat1 ? html`<p class="roll-card__flag is-fumble">1 natural</p>` : ''}
        ${parts.length ? html`<p class="roll-card__parts">${parts.map(([n, v]) => html`<span>${n} ${CORE().formatMod(v)}</span>`)}</p>` : ''}
        ${notes.length ? html`<p class="roll-card__notes">${notes.join(' · ')}</p>` : ''}</div>`,
      acts
    );
    if (window.DND_VFX) window.DND_VFX.rollCard(card, r);
    som();
    record({ label: o.label, total: r.total, detail, nat20: r.nat20, nat1: r.nat1, kind: o.kind });
    return r;
  }

  /** Dano/cura/rolagem livre. o: { label, expr, crit, min, reroll1, notes:[], kind, type, after, step } */
  function damage(o) {
    let r;
    try {
      r = DICE.roll(o.expr, { crit: o.crit, min: o.min, reroll1: o.reroll1 });
    } catch (_) {
      return null;
    }
    if (!r.parts.length) return null;
    const notes = [...(o.notes || [])];
    if (o.crit) notes.unshift('Crítico: dados dobrados');
    const total = Math.max(o.kind === 'dano' ? 0 : -Infinity, r.total);
    const acts = o.after ? o.after(total) || [] : [];
    const step = o.step || (o.kind === 'dano' ? (o.crit ? 'Dano crítico' : 'Dano') : o.kind === 'cura' ? 'Cura' : 'Resultado');
    show(
      o.label,
      html`<div class="roll-block">
        <p class="roll-block__name">${step}</p>
        <div class="roll-block__row"><div class="roll-card__dice">${r.parts.flatMap((p) => (p.rolls ? p.rolls.map((f, i) => html`<span class="die ${p.counted[i] !== f ? 'is-raised' : ''}" title="${p.dice}${o.reroll1 && f === 1 ? ': 1 rolado de novo' : ''}">${o.reroll1 && f === 1 ? '1→' + p.counted[i] : f}</span>`) : html`<span class="roll-card__bonus">${sgn(p.value)}</span>`))}</div>
        <p class="roll-card__total roll-card__total--seal ${o.kind === 'cura' ? 'is-heal' : ''}">${total}${o.type ? html`<small>${o.type}</small>` : ''}</p></div>
        <p class="roll-card__parts"><span>${o.crit ? DICE_LABEL(o.expr) : o.expr}</span></p>
        ${notes.length ? html`<p class="roll-card__notes">${notes.join(' · ')}</p>` : ''}</div>`,
      acts
    );
    if (r.parts.some((p) => p.rolls && p.rolls.length)) som();
    record({ label: o.label, total, detail: (o.crit ? 'crítico · ' : '') + o.expr + ' → ' + r.parts.map((p) => (p.rolls ? '[' + p.rolls.join(',') + ']' : p.value)).join(' '), kind: o.kind });
    return total;
  }

  /** Bloco informativo (sem rolagem), ex.: magia de salvaguarda, maestria. */
  function info(label, body, acts) {
    show(label, html`<div class="roll-block"><div class="roll-card__notes">${body}</div></div>`, acts);
  }

  window.DND_ROLLS = {
    mount,
    test,
    damage,
    info,
    hideCard,
    toggleHistory,
    get mode() {
      return mode;
    },
    setMode,
    setUndo,
    som,
  };
})();
