/*
 * Ficha de criatura das magias de invocação calculada pelo círculo do espaço usado (pedido de 18/12/2026: "faça os
 * números da ficha calcularem pelo círculo usado"). O livro escreve as fórmulas ("11 + o círculo da magia",
 * "40 + 10 para cada círculo de magia acima de 4", "metade do círculo da magia (arredondado para baixo)") e manda usar
 * o círculo do espaço de magia; aqui cada fórmula vira o número. O texto original continua em spell.creature.
 */
(function (root) {
  'use strict';

  const plus = (n) => (n < 0 ? '– ' + -n : '+ ' + n);
  // número solto fora de parênteses ("50 (apenas Demônio) ou 40 (apenas Diabo)" → os dois valores)
  const eachBase = (s, f) => s.replace(/\b\d+\b(?![^(]*\))/g, (x) => String(f(Number(x))));

  /** Texto do livro com as fórmulas do círculo `n` resolvidas. */
  function text(s, n) {
    let t = String(s);
    // PV: "A + B para cada círculo de magia acima de L" (A pode ter variantes "A1 (apenas X) ou A2 (apenas Y)")
    t = t.replace(/^(.*?) \+ (\d+) para cada círculo de magia acima d[eo] (\d+)/, (m, a, b, l) => eachBase(a, (x) => x + Number(b) * (n - Number(l))));
    // Montaria: "A + B por círculo de magia"
    t = t.replace(/^(\d+) \+ (\d+) por círculo de magia/, (m, a, b) => String(Number(a) + Number(b) * n));
    // CA: "A + o círculo da magia" (e o "+ 2 (apenas Defensor)" do Espírito Celestial vira o segundo valor)
    t = t.replace(/^(\d+) \+ o círculo da magia \+ (\d+) \((apenas [^)]+)\)/, (m, a, b, who) => `${Number(a) + n} ou ${Number(a) + n + Number(b)} (${who})`);
    t = t.replace(/^(\d+) \+ o círculo da magia/, (m, a) => String(Number(a) + n));
    // dano e cura: "1d10 + 3 mais o círculo da magia em pontos", "2d6 + 2 + o círculo da magia pontos", "2d8 + o círculo da magia"
    t = t.replace(/(\d+d\d+)(?: \+ (\d+))? (?:\+|mais) o círculo da magia(?: (?:em|de)(?= pontos))?/g, (m, dice, b) => `${dice} ${plus(Number(b || 0) + n)}`);
    // ataques: "igual à metade do círculo da magia (arredondado para baixo)"
    t = t.replace(/igual à metade do círculo da magia \(arredondado para baixo\)/g, () => `igual a ${Math.floor(n / 2)}`);
    // Dados de Vida da montaria: "igual ao círculo da magia"
    t = t.replace(/igual ao círculo da magia/g, () => `igual a ${n}`);
    return t;
  }

  /*
   * Animar Objetos não usa "o círculo da magia" na ficha: o "Usando um Espaço de Magia de Círculo Superior" diz
   * "O dano de Pancada da criatura aumenta em 1d4 (Médio ou menor), 1d6 (Grande) ou 1d12 (Enorme) para cada círculo
   * de espaço de magia acima de 5". O livro soma 1d6 ao 2d6 do Grande e 1d12 ao 2d12 do Enorme.
   */
  function animatedObjects(t, extra) {
    if (extra <= 0) return t;
    return t
      .replace(/\b1d4 \+ 3 \(Médio ou menor\)/, `${1 + extra}d4 + 3 (Médio ou menor)`)
      .replace(/\b2d6 \+ 3 \+ seu modificador de atributo de conjuração \(Grande\)/, `${2 + extra}d6 + 3 + seu modificador de atributo de conjuração (Grande)`)
      .replace(/\b2d12 \+ 3 \+ seu modificador de atributo de conjuração \(Enorme\)/, `${2 + extra}d12 + 3 + seu modificador de atributo de conjuração (Enorme)`);
  }

  /** Cópia da ficha com os números do círculo `n` (n ≥ círculo da magia). */
  function atCircle(c, n, spell) {
    const lv = (spell && spell.level) || 0;
    const fix = (s) => (c.name === 'Objetos Animados' ? animatedObjects(String(s), n - (lv || 5)) : text(s, n));
    return {
      ...c,
      ca: fix(c.ca),
      pv: fix(c.pv),
      speed: c.speed,
      lines: c.lines.map(([k, v]) => [k, v]),
      sections: c.sections.map((s) => ({ ...s, entries: s.entries.map((e) => ({ ...e, text: fix(e.text) })) })),
    };
  }

  /*
   * Números do conjurador (pedido de 18/12/2026: "sim, calcular", sobre o bônus de ataque e a CD das criaturas):
   * k = { attack, dc, pb, mod } da ficha do personagem, pelo atributo de conjuração da fonte da magia.
   */
  const sign = (n) => (n < 0 ? '–' + -n : '+' + n);
  function casterText(t, k) {
    return String(t)
      .replace(/Bônus (?:é )?igual ao seu modificador de ataque mágico/g, () => `${sign(k.attack)} para acertar`)
      .replace(/CD é igual a CD para evitar sua magia|Sua CD para evitar magia/g, () => `CD ${k.dc}`)
      .replace(/BP é igual ao seu Bônus de Proficiência/g, () => `BP ${sign(k.pb)}`)
      .replace(/(\d+d\d+) \+ (\d+) \+ seu modificador de atributo de conjuração/g, (m, dice, b) => `${dice} ${plus(Number(b) + k.mod)}`);
  }
  function forCaster(c, k) {
    if (!k) return c;
    return {
      ...c,
      lines: c.lines.map(([a, v]) => [a, casterText(v, k)]),
      sections: c.sections.map((s) => ({ ...s, entries: s.entries.map((e) => ({ ...e, text: casterText(e.text, k) })) })),
    };
  }

  /*
   * Fera do Companheiro Primal (Guardião, Senhor das Feras; pedido de 20/12/2026): k = { attack, dc, pb, mod, level },
   * com mod = modificador de Sabedoria e level = nível de Guardião. O Vínculo Primal só lembra o valor do bônus, porque
   * a ficha do livro mostra os MOD e SG sem ele.
   */
  function forCompanion(c, k) {
    if (!k) return c;
    const fix = (s) => casterText(
      String(s)
        .replace(/^(\d+) mais seu modificador de Sabedoria$/, (m, a) => String(Number(a) + k.mod))
        .replace(/^(\d+) mais cinco vezes o seu nível de Guardião \(a fera tem um número de Dados de Vida \[(d\d+)s\] igual ao seu nível de Guardião\)/, (m, a, die) => `${Number(a) + 5 * k.level} (Dados de Vida: ${k.level}${die})`)
        .replace(/(\d+d\d+) \+ (\d+) mais seu modificador de Sabedoria de pontos de dano/g, (m, dice, b) => `${dice} ${plus(Number(b) + k.mod)} pontos de dano`)
        .replace(/CD para escapar é igual à CD para evitar sua magia/g, () => `CD ${k.dc} para escapar`)
        .replace(/Adicione seu Bônus de Proficiência a/g, () => `Adicione seu Bônus de Proficiência (${sign(k.pb)}) a`),
      k
    );
    return {
      ...c,
      ca: fix(c.ca),
      pv: fix(c.pv),
      lines: c.lines.map(([a, v]) => [a, fix(v)]),
      sections: c.sections.map((s) => ({ ...s, entries: s.entries.map((e) => ({ ...e, text: fix(e.text) })) })),
    };
  }

  /** Círculos possíveis para conjurar a magia (do próprio círculo até o 9º). */
  const circles = (spell) => {
    const out = [];
    for (let i = Math.max(1, spell.level); i <= 9; i++) out.push(i);
    return out;
  };

  root.DND_SUMMON = { atCircle, circles, text, forCaster, forCompanion };
})(typeof window !== 'undefined' ? window : globalThis);
