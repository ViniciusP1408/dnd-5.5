/*
 * Efeitos visuais (pedido de 20/12: "use VFX e aprendizados de UX que tivemos olhando o cofre da ordem-paranormal").
 * Regras herdadas do Ordo: efeito é só enfeite (não bloqueia clique, pointer-events: none), no máximo 6 ao mesmo
 * tempo, limpa o que criou, um número flutuante por vez em cada barra, e três modos: Completo, Reduzido (sem
 * movimento, só cor) e Desligado. Sem escolha salva, segue "reduzir movimento" do sistema.
 */
(function (root) {
  'use strict';
  const KEY = 'dnd55.vfx';
  const LEVELS = ['desligado', 'reduzido', 'completo'];
  const LABEL = { completo: 'Completo', reduzido: 'Reduzido', desligado: 'Desligado' };
  const MAX = 6;
  let active = 0;

  function saved() {
    try {
      const v = localStorage.getItem(KEY);
      return LEVELS.includes(v) ? v : null;
    } catch (_) {
      return null;
    }
  }
  const systemReduced = () => !!(root.matchMedia && root.matchMedia('(prefers-reduced-motion: reduce)').matches);
  /** 'completo' | 'reduzido' | 'desligado' */
  function mode() {
    return saved() || (systemReduced() ? 'reduzido' : 'completo');
  }
  function apply() {
    if (typeof document !== 'undefined') document.documentElement.dataset.vfx = mode();
  }
  function set(m) {
    try {
      if (LEVELS.includes(m)) localStorage.setItem(KEY, m);
    } catch (_) {}
    apply();
  }
  const on = () => mode() !== 'desligado';

  /** Põe uma classe de efeito por `ms` e tira depois (reinicia se já estiver rodando). */
  function play(el, cls, ms) {
    if (!el || !on() || active >= MAX) return;
    el.classList.remove(cls);
    void el.offsetWidth;
    el.classList.add(cls);
    active++;
    setTimeout(() => {
      el.classList.remove(cls);
      active = Math.max(0, active - 1);
    }, ms || 700);
  }

  /** Número flutuante (+5 verde, −7 vermelho) sobre `host`; um por vez em cada host. */
  function float(host, value, kind) {
    if (!host || !on() || !value || active >= MAX) return;
    host.querySelectorAll(':scope > .vfx-float').forEach((x) => x.remove());
    if (getComputedStyle(host).position === 'static') host.style.position = 'relative';
    const f = document.createElement('span');
    f.className = 'vfx-float vfx-float--' + kind;
    f.setAttribute('aria-hidden', 'true');
    f.textContent = (value > 0 ? '+' : '−') + Math.abs(value);
    host.appendChild(f);
    active++;
    setTimeout(() => {
      f.remove();
      active = Math.max(0, active - 1);
    }, 950);
  }

  /** Estado da ficha que gera efeito. */
  function sheetSnap(c, d) {
    const st = c.state || {};
    return {
      id: c.id,
      hp: st.hp,
      level: c.level,
      slots: Object.assign({}, st.slotsUsed || {}),
      pact: st.pactUsed || 0,
      res: Object.fromEntries((d.resources || []).map((r) => [r.id, r.used])),
      conds: [...(st.conditions || [])],
    };
  }

  /** Compara o estado antes/depois do redesenho da ficha e toca os efeitos no DOM novo. */
  function sheetDiff(a, b, rootEl) {
    if (!a || !b || a.id !== b.id || !on() || !rootEl) return;
    const $ = (s) => rootEl.querySelector(s);
    if (a.hp != null && b.hp != null && a.hp !== b.hp) {
      const host = $('.hp-cur');
      float(host, b.hp - a.hp, b.hp > a.hp ? 'heal' : 'dmg');
      play(host, b.hp > a.hp ? 'vfx-heal' : 'vfx-hit', 600);
    }
    Object.keys(b.slots).forEach((lv) => {
      const was = a.slots[lv] || 0;
      const now = b.slots[lv] || 0;
      for (let j = was; j < now; j++) play(rootEl.querySelector(`input[data-slot="${lv}"][data-i="${j}"]`), 'vfx-spent', 700);
    });
    for (let j = a.pact; j < b.pact; j++) play(rootEl.querySelector(`input[data-pact="${j}"]`), 'vfx-spent', 700);
    Object.keys(b.res).forEach((id) => {
      if ((b.res[id] || 0) > (a.res[id] || 0)) {
        const btn = rootEl.querySelector(`[data-res-use="${CSS.escape(id)}"]`);
        play(btn && btn.closest('.res'), 'vfx-pulse', 700);
      }
    });
    if (b.level > a.level) play($('.lvl'), 'vfx-levelup', 1400);
    b.conds.filter((n) => !a.conds.includes(n)).forEach((n) => {
      const i = rootEl.querySelector(`input[data-cond="${CSS.escape(n)}"]`);
      play(i && i.closest('label'), 'vfx-pulse', 700);
    });
  }

  /** Efeito do d20 no cartão de rolagem: o número já aparece; o dado gira 0,4 s (só no Completo). */
  function rollCard(card, r) {
    if (!card || !on()) return;
    const kept = card.querySelectorAll('.roll-block:last-of-type .die.is-kept');
    kept.forEach((d) => play(d, 'vfx-spin', 450));
    if (r && r.nat20) play(card, 'vfx-crit', 900);
    else if (r && r.nat1) play(card, 'vfx-fumble', 700);
  }

  /** Realce breve do ícone da aba que acabou de abrir (selo do Ordo). */
  function seal(el) {
    play(el, 'vfx-seal', 650);
  }

  apply();
  if (root.matchMedia) {
    const mq = root.matchMedia('(prefers-reduced-motion: reduce)');
    if (mq.addEventListener) mq.addEventListener('change', apply);
  }
  root.DND_VFX = { mode, set, on, play, float, sheetSnap, sheetDiff, rollCard, seal, LEVELS, LABEL };
})(typeof window !== 'undefined' ? window : globalThis);
