/* Rolagens: expressões ("2d6+1d4+3"), testes de d20 com Vantagem/Desvantagem e dano crítico. */
(function (root) {
  'use strict';

  function rand(sides) {
    const c = root.crypto;
    if (c && c.getRandomValues) {
      const a = new Uint32Array(1);
      const lim = Math.floor(0x100000000 / sides) * sides;
      do c.getRandomValues(a);
      while (a[0] >= lim);
      return (a[0] % sides) + 1;
    }
    return Math.floor(Math.random() * sides) + 1;
  }

  /** Lê "2d6 + 1d4 - 1" em termos. */
  function parse(expr) {
    const terms = [];
    const src = String(expr || '').replace(/\s+/g, '').replace(/−/g, '-');
    const re = /([+-]?)(\d*)d(\d+)|([+-]?)(\d+)/gi;
    let m;
    while ((m = re.exec(src))) {
      if (m[3]) terms.push({ sign: m[1] === '-' ? -1 : 1, count: Number(m[2] || 1), sides: Number(m[3]) });
      else terms.push({ sign: m[4] === '-' ? -1 : 1, value: Number(m[5]) });
    }
    return terms;
  }

  /**
   * Rola uma expressão. opts.crit dobra a quantidade de dados; opts.min eleva resultados baixos
   * (Combate com Armas Grandes: 1 e 2 contam como 3); opts.reroll1 joga de novo o dado que deu 1 e fica com a nova
   * jogada (Valentão de Taverna, Dano Garantido).
   */
  function roll(expr, opts) {
    const o = opts || {};
    const terms = parse(expr);
    let total = 0;
    const parts = [];
    for (const t of terms) {
      if (t.sides) {
        const n = t.count * (o.crit ? 2 : 1);
        const rolls = Array.from({ length: n }, () => rand(t.sides));
        let counted = o.reroll1 ? rolls.map((r) => (r === 1 ? rand(t.sides) : r)) : rolls;
        if (o.min) counted = counted.map((r) => Math.max(r, o.min));
        const sum = counted.reduce((a, b) => a + b, 0) * t.sign;
        total += sum;
        parts.push({ dice: `${n}d${t.sides}`, rolls, counted, sign: t.sign, sum });
      } else {
        total += t.sign * t.value;
        parts.push({ value: t.sign * t.value });
      }
    }
    return { expr: String(expr), total, parts };
  }

  /** Teste de d20: mode 'normal' | 'vantagem' | 'desvantagem'. */
  function d20(bonus, mode) {
    const a = rand(20);
    const b = mode && mode !== 'normal' ? rand(20) : null;
    let kept = a;
    if (b != null) kept = mode === 'vantagem' ? Math.max(a, b) : Math.min(a, b);
    return { faces: b != null ? [a, b] : [a], kept, bonus: Number(bonus) || 0, total: kept + (Number(bonus) || 0), nat20: kept === 20, nat1: kept === 1, mode: mode || 'normal' };
  }

  /** Combina vantagens e desvantagens (qualquer uma de cada se anula). */
  function combine(adv, dis) {
    if (adv && dis) return 'normal';
    if (adv) return 'vantagem';
    if (dis) return 'desvantagem';
    return 'normal';
  }

  /** Multiplica o primeiro termo de dados ("1d10" × 2 → "2d10"). */
  function scaleDice(expr, times) {
    return String(expr).replace(/(\d*)d(\d+)/, (_, n, s) => `${Number(n || 1) * times}d${s}`);
  }

  const api = { rand, parse, roll, d20, combine, scaleDice };
  root.DND_DICE = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
