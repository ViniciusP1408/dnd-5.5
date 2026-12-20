/* Inventário estruturado: transforma o equipamento inicial (texto do livro) em itens, pesos e carga. */
(function (root) {
  'use strict';

  const eq = () => root.DND_EQUIPMENT || { weapons: [], armor: [], gear: [], tools: [] };
  const fold = (s) =>
    String(s || '')
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
      .toLowerCase()
      .trim();

  // Pesos (kg por unidade) do Livro do Jogador 2024 — a tabela de equipamento do PDF não sai legível na extração.
  const GEAR_WEIGHT = {
    acido: 0.5, 'agua-benta': 0.5, algibeira: 0.5, aljava: 0.5, antitoxina: 0, 'apito-sinalizador': 0, 'ariete-portavel': 17.5,
    'armadilha-de-caca': 12.5, arpeu: 2, balde: 1, baliza: 0, barril: 35, bau: 12.5, 'bolsa-de-componentes': 1, cadeado: 0.5,
    'caixa-para-fogo': 0.5, 'caneta-tinteiro': 0, cantil: 2.5, cesta: 1, cobertor: 1.5, corda: 2.5, 'esferas-de-metal': 1, espelho: 0.25,
    'estacas-de-ferro': 2.5, 'estojo-mapa-ou-pergaminho': 0.5, 'estojo-virote-de-besta': 0.5, cordao: 0, corrente: 5, estrepes: 1,
    fantasia: 2, escada: 12.5, 'foco-arcano': 1, 'foco-druidico': 1, 'fogo-alquimico': 0.5, frasco: 0.5, 'garrafa-de-vidro': 1,
    grilhoes: 3, jarro: 2, 'kit-de-artista': 19, 'kit-de-assaltante': 21, 'kit-de-aventureiro': 27.5, 'kit-de-curandeiro': 1.5,
    'kit-de-diplomata': 19.5, 'kit-de-erudito': 11, 'kit-de-escalada': 6, 'kit-de-explorador-de-masmorras': 27.5, 'kit-de-sacerdote': 14.5,
    lampada: 0.5, 'lanterna-coberta': 1, 'lanterna-foca-facho': 1, livro: 2.5, luneta: 0.5, lupa: 0, mapa: 0, mochila: 2.5, municao: 0,
    oleo: 0.5, pa: 2.5, papel: 0, 'pe-de-cabra': 2.5, perfume: 0, pergaminho: 0, 'pocao-de-cura': 0.25, pote: 0.5, 'pote-de-ferro': 5,
    racoes: 1, saca: 0.25, 'saco-de-dormir': 3.5, 'simbolo-sagrado': 0.5, rede: 1.5, 'roldana-e-polias': 2.5, 'roupas-finas': 3,
    'roupas-viagem': 2, sino: 0, tenda: 10, tinta: 0, tocha: 0.5, tunica: 2, vela: 0, 'veneno-basico': 0,
  };
  const AMMO = {
    flecha: { name: 'Flechas', weight: 0.025, word: 'Flecha' },
    virote: { name: 'Virotes', weight: 0.0375, word: 'Virote' },
    agulha: { name: 'Agulhas', weight: 0.01, word: 'Agulha' },
    'bala de funda': { name: 'Balas de Funda', weight: 0.0375, word: 'Bala' },
    'bala de fogo': { name: 'Balas de Arma de Fogo', weight: 0.02, word: 'Bala' },
  };
  // Nomes do equipamento inicial que diferem do catálogo
  const ALIASES = {
    'kit de explorador': 'equip:kit-de-aventureiro',
    'balde de ferro': 'equip:balde',
    'roupas de viagem': 'equip:roupas-viagem',
    'roupas finas': 'equip:roupas-finas',
    'kit de jogo': 'ferr:kit-de-jogos',
    'kit de jogos': 'ferr:kit-de-jogos',
    'pote de oleo': 'equip:oleo',
    potes: 'equip:pote',
  };

  const kg = (s) => {
    if (typeof s === 'number') return s;
    const m = String(s || '').match(/([\d.,]+)\s*kg/);
    return m ? Number(m[1].replace('.', '').replace(',', '.')) || 0 : 0;
  };

  function index() {
    const E = eq();
    const out = new Map();
    const put = (name, ref) => out.set(fold(name), ref);
    for (const w of E.weapons) put(w.name, 'arma:' + w.id);
    for (const a of E.armor) put(a.name, 'armadura:' + a.id);
    for (const g of E.gear || []) put(g.name, 'equip:' + g.id);
    for (const t of E.tools || []) put(t.name, 'ferr:' + t.id);
    for (const [k, v] of Object.entries(ALIASES)) out.set(k, v);
    return out;
  }

  /** Dados do catálogo para uma referência 'arma:adaga'. */
  function lookup(ref) {
    if (!ref) return null;
    const [type, id] = ref.split(':');
    const E = eq();
    if (type === 'arma') {
      const w = E.weapons.find((x) => x.id === id);
      return w && { type, data: w, name: w.name, kind: 'arma', weight: kg(w.weight) };
    }
    if (type === 'armadura') {
      const a = E.armor.find((x) => x.id === id);
      return a && { type, data: a, name: a.name, kind: a.category === 'escudo' ? 'escudo' : 'armadura', weight: kg(a.weight) };
    }
    if (type === 'equip') {
      const g = (E.gear || []).find((x) => x.id === id);
      return g && { type, data: g, name: g.name.replace(/^Roupas, Viagem$/, 'Roupas de Viagem').replace(/^Roupas, Finas$/, 'Roupas Finas'), kind: 'equipamento', weight: GEAR_WEIGHT[id] != null ? GEAR_WEIGHT[id] : 0 };
    }
    if (type === 'ferr') {
      const t = (E.tools || []).find((x) => x.id === id);
      return t && { type, data: t, name: t.name, kind: 'ferramenta', weight: kg((t.fields || {}).Peso) };
    }
    return null;
  }

  let seq = 0;
  const itemUid = () => 'it-' + Date.now().toString(36) + '-' + (seq++).toString(36) + Math.random().toString(36).slice(2, 5);

  function makeItem(ref, over) {
    const info = lookup(ref);
    return Object.assign(
      { uid: itemUid(), ref: info ? ref : null, name: info ? info.name : '', kind: info ? info.kind : 'outro', qty: 1, weight: info ? info.weight : 0, equipped: false, bonus: 0, notes: '' },
      over || {}
    );
  }

  /** Singulares possíveis de um nome no plural ("Machadinhas" → "Machadinha", "Grilhões" → "Grilhão"). */
  function singulars(n) {
    const out = [n];
    if (/oes$/.test(n)) out.push(n.replace(/oes$/, 'ao'));
    if (/es$/.test(n)) out.push(n.slice(0, -2));
    if (/s$/.test(n)) out.push(n.slice(0, -1));
    // plural em palavras compostas: "potes de oleo"
    const parts = n.split(' ');
    if (parts.length > 1 && /s$/.test(parts[0])) out.push([parts[0].replace(/s$/, ''), ...parts.slice(1)].join(' '));
    return out;
  }

  /** Converte um trecho como "2 Adagas", "Óleo (3 frascos)", "Livro (orações)" em item. */
  function parsePart(raw, idx) {
    let txt = raw.trim().replace(/^e\s+/i, '').replace(/\.$/, '');
    if (!txt) return null;
    let qty = 1;
    const q = txt.match(/^(\d+)\s+(.*)$/);
    if (q) {
      qty = Number(q[1]);
      txt = q[2];
    }
    let note = '';
    const p = txt.match(/^(.*?)\s*\(([^)]*)\)\s*(.*)$/);
    if (p) {
      txt = (p[1] + ' ' + p[3]).trim();
      note = p[2];
      const n = note.match(/^(\d+)\s+(frascos|folhas|potes)$/);
      if (n) {
        qty *= Number(n[1]);
        note = '';
      }
    }
    txt = txt.replace(/\s+à sua escolha$/i, '');
    // "Ferramentas de Artesão ou Instrumento Musical escolhido para a proficiência com ferramenta acima"
    if (/\bescolhid[oa]s? para\b|\bmesm[oa] (escolhid|de) /i.test(txt)) {
      txt = txt.replace(/\s+(escolhid[oa]s?|o mesmo|a mesma)\b.*$/i, '').replace(/^Ferramentas\b/, 'Ferramenta');
      note = note || 'a mesma da proficiência escolhida';
    }
    const key = fold(txt);
    for (const [w, a] of Object.entries(AMMO)) {
      if (key === fold(a.name) || key === fold(a.word) || key.startsWith(w)) return makeItem(null, { name: a.name, kind: 'municao', qty, weight: a.weight });
    }
    for (const cand of singulars(key)) {
      const ref = idx.get(cand);
      if (ref) return makeItem(ref, { qty, notes: note });
    }
    // prefixo: "Ferramentas de Artesão (a mesma...)" etc. não existem no catálogo → item genérico
    if (key === 'livro de magias') return makeItem(null, { name: 'Livro de Magias', kind: 'equipamento', weight: 1.5, qty });
    return makeItem(null, { name: txt.charAt(0).toUpperCase() + txt.slice(1), kind: /ferramenta|instrumento|kit/i.test(txt) ? 'ferramenta' : 'equipamento', qty, notes: note });
  }

  /** Lê "Escolha A ou B: (A) ..., 15 PO; ou (B) 75 PO" → { items, coins } para a opção pedida. */
  function parseOption(text, option) {
    const out = { items: [], coins: 0 };
    if (!text) return out;
    let seg = '';
    const m = text.match(new RegExp('\\(' + option + '\\)([^;]*)'));
    if (m) seg = m[1];
    else if (option === 'A') seg = text.replace(/^Escolha[^:]*:\s*/, '').split(/;\s*ou\s*\(B\)/)[0];
    seg = seg.replace(/^\s*ou\s*/, '').trim();
    const idx = index();
    for (const part of seg.split(/,\s*|\s+e\s+(?=\d+\s*PO|[A-ZÀ-Ú0-9])/)) {
      const coin = part.trim().match(/^(\d+)\s*PO\.?$/i);
      if (coin) {
        out.coins += Number(coin[1]);
        continue;
      }
      const it = parsePart(part, idx);
      if (it) out.items.push(it);
    }
    return out;
  }

  /** Itens + moedas do equipamento inicial (classe e antecedente) conforme as opções escolhidas. */
  function startingEquipment(c) {
    const cls = (root.DND_CLASSES || []).find((x) => x.id === c.classId);
    const bg = (root.DND_BACKGROUNDS || []).find((x) => x.id === c.backgroundId);
    const choice = c.equipmentChoice || {};
    const a = cls ? parseOption(cls.equipment, choice.class || 'A') : { items: [], coins: 0 };
    const b = bg ? parseOption(bg.equipment, choice.background || 'A') : { items: [], coins: 0 };
    const items = merge([...a.items.map((i) => ({ ...i, source: cls.name })), ...b.items.map((i) => ({ ...i, source: bg.name }))]);
    // veste a melhor armadura e o escudo; armas ficam equipadas
    const armors = items.filter((i) => i.kind === 'armadura');
    if (armors.length) armors.sort((x, y) => (lookup(y.ref).data.ac || 0) - (lookup(x.ref).data.ac || 0))[0].equipped = true;
    for (const i of items) if (i.kind === 'escudo' || i.kind === 'arma') i.equipped = true;
    return { items, coins: a.coins + b.coins };
  }

  /** Junta itens iguais (mesma referência/nome e anotação). */
  function merge(items) {
    const out = [];
    for (const it of items) {
      const same = out.find((o) => (o.ref ? o.ref === it.ref : !o.ref && o.name === it.name) && o.notes === it.notes);
      if (same) same.qty += it.qty;
      else out.push({ ...it });
    }
    return out;
  }

  /** Conteúdo de um kit ("Um Kit de Aventureiro contém os seguintes itens: ...") como itens. */
  function kitContents(item) {
    const info = lookup(item.ref);
    if (!info || !/^kit-de-/.test(info.data.id) || info.type !== 'equip') return [];
    const t = (info.data.text || []).join(' ');
    const m = t.match(/cont[eé]m os seguintes itens:\s*([^]*?)\.?$/i) || t.match(/cont[eé]m\s*:?\s*([^]*?)\.?$/i);
    if (!m) return [];
    const idx = index();
    return merge(
      m[1]
        .split(/,\s*|\s+e\s+(?=\d|[A-ZÀ-Ú])/)
        .map((p) => p.replace(/^(\d+)\s+(?:dias de|potes de|folhas de|frascos de)?\s*/i, (all, n) => n + ' '))
        .map((p) => parsePart(p, idx))
        .filter(Boolean)
    ).map((i) => ({ ...i, source: item.name, equipped: false }));
  }

  /** Peso total carregado (kg) e capacidade (Força × 7,5 kg; Minúsculo metade, Grande dobro). */
  function load(c, strScore, size) {
    // itens Guardados (carried === false) ficam fora da carga
    const total = (c.items || []).filter((i) => i.carried !== false).reduce((s, i) => s + (Number(i.weight) || 0) * (Number(i.qty) || 0), 0);
    const coins = Object.values(c.coins || {}).reduce((s, n) => s + (Number(n) || 0), 0) / 50; // 50 moedas ≈ 0,5 kg
    const cap = strScore * 7.5 * (size === 'Minúsculo' ? 0.5 : size === 'Grande' ? 2 : 1);
    const weight = Math.round((total + coins * 0.5) * 100) / 100;
    return { weight, capacity: cap, over: weight > cap };
  }

  /** Armadura e escudo equipados (do inventário). */
  function equipped(c) {
    const items = c.items || [];
    const armor = items.find((i) => i.equipped && i.kind === 'armadura' && i.ref && (Number(i.qty) || 0) > 0);
    const shield = items.find((i) => i.equipped && i.kind === 'escudo' && (Number(i.qty) || 0) > 0);
    return { armorItem: armor || null, armorId: armor ? armor.ref.split(':')[1] : null, shieldItem: shield || null, shield: !!shield };
  }

  /** Armas do inventário (com dados do catálogo, ou genéricas com dano informado nas notas). */
  function weapons(c) {
    return (c.items || [])
      .filter((i) => i.kind === 'arma' && (Number(i.qty) || 0) > 0)
      .map((i) => ({ item: i, data: (lookup(i.ref) || {}).data || null }))
      .filter((x) => x.data);
  }

  /** Munição usada por uma arma ("Munição (Alcance 24/96; Flecha)"). */
  function ammoFor(c, weapon) {
    const p = (weapon.properties || []).find((x) => /^Munição/.test(x));
    if (!p) return null;
    const m = p.match(/;\s*([^)]+)\)/);
    const word = m ? fold(m[1]) : '';
    return (c.items || []).find((i) => i.kind === 'municao' && fold(i.name).startsWith(word.slice(0, 4))) || null;
  }


  /** Itens de uso único: o que acontece ao usar (cura, dano com salvaguarda, só gastar). */
  const CONSUMABLES = {
    'pocao-de-cura': { action: 'Ação Bônus', heal: '2d4+2' },
    acido: { action: 'substitui um ataque', damage: '2d6', type: 'Ácido', save: 'des', range: '6 m' },
    'fogo-alquimico': { action: 'substitui um ataque', damage: '1d4', type: 'Ígneo', save: 'des', range: '6 m', note: 'o alvo fica Em Chamas' },
    'agua-benta': { action: 'substitui um ataque', damage: '2d8', type: 'Radiante', save: 'des', range: '6 m', note: 'só afeta Ínferos e Mortos-Vivos' },
    antitoxina: { action: 'Ação Bônus', note: 'Vantagem em salvaguardas para evitar ou encerrar Envenenado por 1 hora' },
    'kit-de-curandeiro': { action: 'Usar Objeto', charges: 10, note: 'estabiliza uma criatura com 0 PV sem teste de Medicina' },
    racoes: { note: '1 dia de comida' },
    tocha: { note: 'Luz Plena 6 m e Meia-luz mais 6 m por 1 hora' },
    vela: { note: 'Luz Plena 1,5 m e Meia-luz mais 1,5 m por 1 hora' },
    oleo: { note: 'combustível para lampião por 6 horas, ou cobre uma área' },
    'pergaminho': null,
  };
  function consumable(item) {
    if (!item || !item.ref) return null;
    const id = item.ref.split(':')[1];
    return CONSUMABLES[id] || null;
  }
  /** Detalhes de um item do catálogo para o painel do catálogo. */
  function details(ref) {
    const hit = lookup(ref);
    if (!hit) return null;
    const d = hit.data;
    if (hit.type === 'arma') return { lines: [d.damage + ' ' + d.damageType, d.properties.join(', '), d.mastery ? 'Maestria: ' + d.mastery : ''].filter(Boolean), text: [] };
    if (hit.type === 'armadura') return { lines: ['CA ' + d.ac + (d.addDex ? (d.maxDex != null ? ' + Des (máx. ' + d.maxDex + ')' : ' + Des') : ''), d.strength ? 'Força ' + d.strength : '', d.stealthDisadvantage ? 'Desvantagem em Furtividade' : ''].filter(Boolean), text: [] };
    return { lines: [], text: [].concat(d.text || []), tables: d.tables };
  }

  /** Todos os itens do catálogo, para o seletor "Adicionar item". */
  function catalog() {
    const E = eq();
    return [
      ...E.weapons.map((w) => ({ ref: 'arma:' + w.id, name: w.name, group: 'Armas', cost: w.cost, weight: kg(w.weight) })),
      ...E.armor.map((a) => ({ ref: 'armadura:' + a.id, name: a.name, group: a.category === 'escudo' ? 'Escudos' : 'Armaduras', cost: a.cost, weight: kg(a.weight) })),
      ...(E.gear || []).map((g) => ({ ref: 'equip:' + g.id, name: g.name, group: CONSUMABLES[g.id] ? 'Consumíveis' : 'Equipamento de Aventura', cost: g.cost, weight: GEAR_WEIGHT[g.id] || 0 })),
      ...(E.tools || []).map((t) => ({ ref: 'ferr:' + t.id, name: t.name, group: 'Ferramentas', cost: t.cost, weight: kg((t.fields || {}).Peso) })),
    ];
  }

  const api = { fold, kg, lookup, makeItem, parseOption, startingEquipment, kitContents, merge, load, equipped, weapons, ammoFor, catalog, consumable, details, CONSUMABLES, GEAR_WEIGHT, AMMO };
  root.DND_INVENTORY = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
