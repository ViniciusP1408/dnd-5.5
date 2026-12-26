/* Modelo de personagem e cálculo dos valores derivados da ficha. */
(function (root) {
  'use strict';

  const SCHEMA_VERSION = 1;

  function deps() {
    const g = root;
    return {
      core: g.DND_CORE,
      classCore: g.DND_CLASS_CORE,
      speciesCore: g.DND_SPECIES_CORE,
      classes: g.DND_CLASSES || [],
      species: g.DND_SPECIES || [],
      backgrounds: g.DND_BACKGROUNDS || [],
      feats: g.DND_FEATS || [],
      spells: g.DND_SPELLS || [],
      equipment: g.DND_EQUIPMENT || { armor: [], weapons: [] },
    };
  }

  function uid() {
    return 'pj-' + Date.now().toString(36) + '-' + Math.random().toString(36).slice(2, 8);
  }

  /** Personagem vazio com todos os campos esperados. */
  function blank() {
    const now = new Date().toISOString();
    return {
      id: uid(),
      schema: SCHEMA_VERSION,
      createdAt: now,
      updatedAt: now,
      name: '',
      player: '',
      level: 1,
      classId: null,
      subclassId: null,
      classChoices: {}, // { 'ordem-divina': 'protetor', 'estilo-de-luta': 'arquearia' }
      backgroundId: null,
      speciesId: null,
      speciesChoices: {}, // { tamanho, linhagem, sentidos, heranca, legado, ancestralidade }
      abilityMethod: 'padrao', // padrao | compra | manual
      baseScores: { for: 8, des: 8, con: 8, int: 8, sab: 8, car: 8 },
      backgroundBonus: {}, // { car: 2, sab: 1 }
      asi: {}, // legado: aumentos digitados manualmente { for: 2 }
      levelChoices: {}, // { '4': { featId: 'aumento-no-valor-de-atributo', asi: { for: 2 } } }
      weaponMasteries: [], // ids de armas
      invocations: [],
      metamagic: [],
      maneuvers: [],
      spellbook: [], // grimório do Mago
      items: [], // inventário estruturado (DND_INVENTORY)
      itemsInit: false, // equipamento inicial já convertido em itens
      hpRolls: {}, // { '2': 7 } — PV rolados ao subir de nível (ausente = média)
      customFeatures: [], // habilidades concedidas fora da progressão { uid, name, source, text, max, used, recharge: 'curto'|'longo'|'' }
      extraSpells: [], // magias de outras fontes { uid, id, source, ability, mode: 'usos'|'espaco'|'livre', max, used, recharge }
      classSkills: [],
      extraSkills: [], // Humano (Hábil), Habilidoso etc.
      expertise: [],
      languages: [],
      originFeats: [], // talento do antecedente + extra (Humano)
      featChoices: {}, // { 'iniciado-em-magia': { list: 'Mago' } }
      cantrips: [],
      spells: [],
      equipmentChoice: { class: 'A', background: 'A' },
      armorId: null,
      shield: false,
      alignment: 'N',
      details: { appearance: '', personality: '', ideals: '', bonds: '', flaws: '', backstory: '', notes: '', age: '', height: '', weight: '', eyes: '', hair: '', skin: '' },
      inventory: '',
      coins: { pc: 0, pp: 0, pe: 0, po: 0, pl: 0 },
      state: { hp: null, tempHp: 0, hitDiceUsed: 0, slotsUsed: {}, pactUsed: 0, deathSaves: { ok: 0, fail: 0 }, inspiration: false, exhaustion: 0, conditions: [], resources: {}, concentration: null, raging: false, rollLog: [] },
    };
  }

  const EXTRA_PROF_KEYS = ['armor', 'weapons', 'tools', 'languages', 'skills', 'expertise', 'saves'];

  /** Garante campos ausentes (migração de arquivos antigos/importados). */
  function normalize(raw) {
    const base = blank();
    const c = Object.assign(base, raw || {});
    for (const k of ['baseScores', 'details', 'coins', 'state', 'equipmentChoice']) c[k] = Object.assign(blank()[k], (raw || {})[k] || {});
    c.state.deathSaves = Object.assign({ ok: 0, fail: 0 }, c.state.deathSaves || {});
    if (!c.levelChoices || typeof c.levelChoices !== 'object') c.levelChoices = {};
    if (!c.hpRolls || typeof c.hpRolls !== 'object') c.hpRolls = {};
    if (!c.state.resources || typeof c.state.resources !== 'object') c.state.resources = {};
    if (!Array.isArray(c.state.rollLog)) c.state.rollLog = [];
    if (!Array.isArray(c.state.conditions)) c.state.conditions = [];
    for (const k of ['classSkills', 'extraSkills', 'expertise', 'languages', 'originFeats', 'cantrips', 'spells', 'weaponMasteries', 'invocations', 'metamagic', 'maneuvers', 'spellbook', 'items', 'customFeatures', 'extraSpells', 'customAttacks', 'customSpells', 'wildShapes', 'companions']) if (!Array.isArray(c[k])) c[k] = [];
    if (!c.spellEdits || typeof c.spellEdits !== 'object' || Array.isArray(c.spellEdits)) c.spellEdits = {};
    // proficiências aprendidas depois (treino, NPC, item): somam-se às da classe, espécie e antecedente
    const xp = c.extraProfs && typeof c.extraProfs === 'object' && !Array.isArray(c.extraProfs) ? c.extraProfs : {};
    c.extraProfs = {};
    for (const k of EXTRA_PROF_KEYS) c.extraProfs[k] = Array.isArray(xp[k]) ? [...new Set(xp[k].filter((v) => typeof v === 'string' && v.trim()).map((v) => v.trim()))] : [];
    // imagem do personagem: só data URL de imagem (nunca outro esquema de link)
    if (typeof c.portrait !== 'string' || !/^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/.test(c.portrait)) c.portrait = '';
    c.level = Math.max(1, Math.min(20, Number(c.level) || 1));
    c.schema = SCHEMA_VERSION;
    return c;
  }

  const byId = (list, id) => list.find((x) => x.id === id) || null;

  /** Níveis em que a classe concede Aumento no Valor de Atributo (ou talento) e a Dádiva Épica (19). */
  function levelSlots(c) {
    const { classCore } = deps();
    const cc = classCore[c.classId];
    if (!cc) return [];
    const lv = [...new Set([...(cc.asi || []), 19])].sort((a, b) => a - b);
    return lv.filter((l) => l <= c.level).map((l) => ({ level: l, epic: l === 19 }));
  }

  const ABILITY_BY_NAME = { Força: 'for', Destreza: 'des', Constituição: 'con', Inteligência: 'int', Sabedoria: 'sab', Carisma: 'car' };

  /** Como o talento aumenta atributos: { kind: 'asi' } (+2 ou +1/+1) ou { kind: 'one', abilities, max }. */
  function featAsiOptions(feat) {
    if (!feat) return null;
    if (feat.id === 'aumento-no-valor-de-atributo') return { kind: 'asi', abilities: Object.values(ABILITY_BY_NAME), max: 20 };
    const all = feat.benefits.map((b) => b.text).join(' ');
    const max = /máximo de 30|máximo 30/.test(all) ? 30 : 20;
    if (feat.id === 'resiliente') return { kind: 'one', abilities: Object.values(ABILITY_BY_NAME), max, nonSaveProf: true };
    if (/Aumente um valor de atributo à sua escolha em 1/.test(all)) return { kind: 'one', abilities: Object.values(ABILITY_BY_NAME), max };
    const m = all.match(/Aumente seu valor de ([^.]+?) em 1/);
    if (!m) return null;
    const abilities = m[1].split(/,\s*|\s+ou\s+/).map((n) => ABILITY_BY_NAME[n.trim()]).filter(Boolean);
    return abilities.length ? { kind: 'one', abilities, max } : null;
  }

  /** Valores sem os aumentos por nível (base + antecedente + manual legado). */
  function baseWithOrigin(c) {
    const { core } = deps();
    const out = {};
    for (const a of core.ABILITIES) out[a.id] = Math.min(20, (Number(c.baseScores[a.id]) || 0) + (Number(c.backgroundBonus[a.id]) || 0)) + (Number(c.asi[a.id]) || 0);
    return out;
  }

  /*
   * Características de nível 20 que aumentam atributos (Livro do Jogador 2024):
   * Bárbaro, Campeão Primitivo: "Seus valores de Força e Constituição aumentam em 4, até um máximo de 25."
   * Monge, Corpo e Mente: "Seus valores de Destreza e Sabedoria aumentam em 4, até no máximo 25."
   */
  const CAPSTONES = {
    barbaro: { feature: 'Campeão Primitivo', abilities: ['for', 'con'], amount: 4, max: 25 },
    monge: { feature: 'Corpo e Mente', abilities: ['des', 'sab'], amount: 4, max: 25 },
  };
  function capstone(c) {
    return c.level >= 20 ? CAPSTONES[c.classId] || null : null;
  }

  function finalScores(c) {
    const { feats } = deps();
    const out = baseWithOrigin(c);
    for (const slot of levelSlots(c)) {
      const ch = c.levelChoices[slot.level];
      if (!ch || !ch.asi) continue;
      const opt = featAsiOptions(byId(feats, ch.featId));
      const max = opt ? opt.max : 20;
      for (const [k, v] of Object.entries(ch.asi)) if (k in out) out[k] = Math.max(out[k], Math.min(max, out[k] + (Number(v) || 0)));
    }
    // nível 20 vem depois das escolhas dos níveis 4 a 19 (inclusive a Dádiva Épica)
    const cap = capstone(c);
    if (cap) for (const k of cap.abilities) out[k] = Math.max(out[k], Math.min(cap.max, out[k] + cap.amount));
    return out;
  }

  /** Verifica pré-requisitos de um talento para este personagem (nível do espaço de escolha). */
  function featPrereq(feat, c, atLevel) {
    const { classCore } = deps();
    const pre = feat.prerequisite || '';
    const reasons = [];
    const lv = pre.match(/Nível (\d+)/);
    if (lv && (atLevel || c.level) < Number(lv[1])) reasons.push('nível ' + lv[1]);
    const ab = pre.match(/((?:Força|Destreza|Constituição|Inteligência|Sabedoria|Carisma)(?:(?:,\s*| ou )(?:Força|Destreza|Constituição|Inteligência|Sabedoria|Carisma))*) 13 ou superior/);
    if (ab) {
      const sc = baseWithOrigin(c);
      const ids = ab[1].split(/,\s*| ou /).map((n) => ABILITY_BY_NAME[n.trim()]);
      if (!ids.some((id) => sc[id] >= 13)) reasons.push(ab[1] + ' 13');
    }
    const cc = classCore[c.classId];
    if (/Conjuração|Magia de Pacto/.test(pre) && !(cc && (cc.spellcasting || (cc.subclassSpellcasting && cc.subclassSpellcasting[c.subclassId])))) reasons.push('conjuração');
    const armorNeed = { 'Armadura Leve': 'leve', 'Armadura Média': 'media', 'Armadura Pesada': 'pesada', Escudo: 'escudo' };
    for (const [label, id] of Object.entries(armorNeed)) {
      if (new RegExp('Treinamento com ' + label).test(pre) && !(cc && (cc.armor.includes(id) || chosenOptions(c).armor.includes(id)))) reasons.push('treino com ' + label.toLowerCase());
    }
    if (/Estilo de Luta/.test(pre) && !(cc && cc.choices && cc.choices.some((x) => x.feat === 'estilo-de-luta'))) reasons.push('Estilo de Luta');
    return { ok: !reasons.length, reasons };
  }

  /**
   * Escolhas de classe e da subclasse atual até o nível do personagem (Ordem Divina, Estilo de Luta, Estilo de Luta
   * Adicional do Campeão, Presa do Caçador...). Definidas em class-core.js (choices e subclassChoices).
   */
  function classChoiceList(c) {
    const { classCore } = deps();
    const cc = classCore[c.classId];
    if (!cc) return [];
    const sub = (cc.subclassChoices && cc.subclassChoices[c.subclassId]) || [];
    return [...(cc.choices || []), ...sub].filter((ch) => ch.level <= c.level);
  }
  /** Valores escolhidos de um tipo (skills, expertise, languages): listas guardadas em c.classChoices[id]. */
  function classPicks(c, kind) {
    return classChoiceList(c)
      .filter((ch) => ch[kind])
      .flatMap((ch) => (Array.isArray(c.classChoices[ch.id]) ? c.classChoices[ch.id] : []));
  }
  /** Talentos vindos de escolhas de classe (Estilo de Luta, Estilo de Luta Adicional). */
  function classFeats(c) {
    return classChoiceList(c)
      .filter((ch) => ch.feat && c.classChoices[ch.id])
      .map((ch) => ({ id: c.classChoices[ch.id], from: ch.label }));
  }
  /**
   * Magias escolhidas por características (Arcana Mística, Descobertas Mágicas, Maestria de Magias, Assinatura Mágica):
   * { id, src (nome da característica), free ('longo' | 'curto' | 'sempre' | null = gasta espaço), key (contador de usos) }.
   */
  function classSpells(c) {
    return classChoiceList(c)
      .filter((ch) => ch.spells && Array.isArray(c.classChoices[ch.id]))
      .flatMap((ch) => c.classChoices[ch.id].map((id) => ({ id, src: ch.spells.src, free: ch.spells.free || null, key: ch.id + ':' + id })));
  }
  /**
   * Resistências e Imunidades (quadro da ficha, 22/12: "faça também um quadro de resistências na ficha").
   * Fontes conferidas no Livro do Jogador; homebrew: Asmodiano. Cada entrada:
   * { id, from, name, level, resist: [tipos], immune: [condições], when (texto) | 'raging', pick: { count, options, note } }.
   * Ativas: sem "when" e sem escolha pendente; "raging" segue a Fúria da ficha; as outras são ligadas no quadro (state.defenseOn).
   */
  const DAMAGE_TYPES = ['Ácido', 'Contundente', 'Cortante', 'Elétrico', 'Energético', 'Gélido', 'Ígneo', 'Necrótico', 'Perfurante', 'Psíquico', 'Radiante', 'Trovejante', 'Venenoso'];
  const BCP = ['Contundente', 'Cortante', 'Perfurante'];
  const allBut = (...ex) => DAMAGE_TYPES.filter((t) => !ex.includes(t));
  const DEFENSES = {
    species: {
      aasimar: [{ name: 'Resistência Celestial', resist: ['Necrótico', 'Radiante'] }],
      anao: [{ name: 'Resistência a Toxinas', resist: ['Venenoso'] }],
      asmodiano: [{ name: 'Resistência de Elyos', resist: ['Necrótico'] }],
      draconato: [{ name: 'Resistência a Dano', resist: (c) => [(speciesOption(c, 'heranca') || { cols: [] }).cols[0]].filter(Boolean) }],
      tiferino: [{ name: 'Legado Ínfero', resist: (c) => [{ abissal: 'Venenoso', ctonico: 'Necrótico', infernal: 'Ígneo' }[c.speciesChoices.legado]].filter(Boolean) }],
    },
    class: {
      barbaro: [{ id: 'furia', level: 1, name: 'Fúria', resist: BCP, when: 'raging' }],
      monge: [{ id: 'defesa-superior', level: 18, name: 'Defesa Superior', resist: allBut('Energético'), when: 'Gastando 3 Pontos de Foco, por 1 minuto' }],
      paladino: [{ id: 'aura-de-coragem', level: 10, name: 'Aura de Coragem', immune: ['Amedrontado'], note: 'Você e aliados na sua Aura de Proteção.' }],
    },
    sub: {
      'trilha-do-berserker': [{ id: 'furia-irracional', level: 6, name: 'Fúria Irracional', immune: ['Amedrontado', 'Enfeitiçado'], when: 'raging' }],
      'trilha-do-coracao-selvagem': [{ id: 'furia-urso', level: 3, name: 'Fúria dos Selvagens: Urso', resist: allBut('Energético', 'Necrótico', 'Psíquico', 'Radiante'), when: 'Em Fúria, escolhendo o Urso' }],
      'trilha-do-fanatico': [{ id: 'furia-dos-deuses', level: 14, name: 'Fúria dos Deuses', resist: ['Necrótico', 'Psíquico', 'Radiante'], when: 'Na forma divina, por 1 minuto' }],
      'patrono-arquifada': [{ id: 'defesas-sedutoras', level: 10, name: 'Defesas Sedutoras', immune: ['Enfeitiçado'] }],
      'patrono-celestial': [{ id: 'alma-radiante', level: 6, name: 'Alma Radiante', resist: ['Radiante'] }],
      'patrono-grande-antigo': [{ id: 'escudo-mental', level: 10, name: 'Escudo Mental', resist: ['Psíquico'] }],
      'patrono-infero': [{ id: 'resistencia-infera', level: 10, name: 'Resistência Ínfera', pick: { count: 1, options: allBut('Energético'), note: 'Troca ao terminar um Descanso Curto ou Longo.' } }],
      'dominio-da-guerra': [{ id: 'avatar-da-guerra', level: 17, name: 'Avatar da Guerra', resist: BCP }],
      'circulo-da-terra': [{ id: 'protecao-natural', level: 10, name: 'Proteção Natural', immune: ['Envenenado'], resist: (c) => [{ Árido: 'Ígneo', Polar: 'Gélido', Temperado: 'Elétrico', Tropical: 'Venenoso' }[(c.state || {}).landTerrain]].filter(Boolean), note: 'O tipo segue o terreno escolhido em Magias de Círculo.' }],
      'circulo-das-estrelas': [{ id: 'repleto-de-estrelas', level: 14, name: 'Repleto de Estrelas', resist: BCP, when: 'Em Forma Estrelada' }],
      'circulo-do-mar': [{ id: 'filho-da-tempestade', level: 10, name: 'Filho da Tempestade', resist: ['Elétrico', 'Gélido', 'Trovejante'], when: 'Com a Ira do Mar ativa' }],
      'feiticaria-aberrante': [{ id: 'defesas-psiquicas', level: 6, name: 'Defesas Psíquicas', resist: ['Psíquico'] }],
      'feiticaria-draconica': [{ id: 'afinidade-elemental', level: 6, name: 'Afinidade Elemental', resist: (c) => effectsResist(c) }],
      cacador: [{ id: 'defesa-do-cacador-superior', level: 15, name: 'Defesa do Caçador Superior', resist: ['o tipo do dano sofrido'], when: 'Reação ao sofrer dano, até o fim do turno' }],
      'combatente-psiquico': [{ id: 'resguardo-mental', level: 10, name: 'Resguardo Mental', resist: ['Psíquico'] }],
      abjurador: [{ id: 'resistencia-a-magia', level: 14, name: 'Resistência à Magia', resist: ['dano de magias'] }],
      'combatente-dos-elementos': [{ id: 'apice-elemental', level: 17, name: 'Ápice Elemental', when: 'Com a Sintonia Elemental ativa', pick: { count: 1, options: ['Ácido', 'Elétrico', 'Gélido', 'Ígneo', 'Trovejante'], note: 'Pode trocar no início de cada turno.' } }],
      'juramento-da-devocao': [{ id: 'aura-de-devocao', level: 7, name: 'Aura de Devoção', immune: ['Enfeitiçado'], note: 'Você e aliados na sua Aura de Proteção.' }],
      'juramento-dos-ancioes': [{ id: 'aura-de-resistencia', level: 7, name: 'Aura de Resistência', resist: ['Necrótico', 'Psíquico', 'Radiante'], note: 'Você e aliados na sua Aura de Proteção.' }],
    },
    feat: {
      'dadiva-da-resistencia-a-energia': { id: 'dadiva-da-resistencia-a-energia', name: 'Dádiva da Resistência à Energia', pick: { count: 2, options: ['Ácido', 'Elétrico', 'Gélido', 'Ígneo', 'Necrótico', 'Psíquico', 'Radiante', 'Trovejante', 'Venenoso'], note: 'Troca ao terminar um Descanso Longo.' } },
      'dadiva-do-espirito-da-noite': { id: 'dadiva-do-espirito-da-noite', name: 'Dádiva do Espírito da Noite', resist: allBut('Psíquico', 'Radiante'), when: 'Em Meia-luz ou Escuridão' },
    },
  };
  function effectsResist(c) {
    return classChoiceList(c).flatMap((ch) => {
      const o = ch.options && ch.options.find((x) => x.id === c.classChoices[ch.id]);
      return o && o.effects && o.effects.resist ? [o.effects.resist] : [];
    });
  }
  /** Lista do quadro de Resistências: cada fonte com os tipos, se está ativa agora e a escolha (quando há). */
  function defenses(c) {
    const st = c.state || {};
    const out = [];
    const add = (e, from) => {
      const id = e.id || 'esp-' + c.speciesId;
      const val = (x) => (typeof x === 'function' ? x(c) : x || []);
      const picked = e.pick ? ((st.defensePick || {})[id] || []).filter((t) => e.pick.options.includes(t)).slice(0, e.pick.count) : [];
      const resist = [...val(e.resist), ...picked];
      const cond = e.when === 'raging' ? !!st.raging && c.classId === 'barbaro' : !!e.when;
      const on = e.when === 'raging' ? !!st.raging : e.when ? !!(st.defenseOn || {})[id] : true;
      out.push({ id, from, name: e.name, resist, immune: e.immune || [], when: e.when === 'raging' ? 'Em Fúria' : e.when || null, rage: e.when === 'raging', active: on && (resist.length || (e.immune || []).length) > 0, pick: e.pick ? { ...e.pick, chosen: picked } : null, note: e.note || null, conditional: cond || !!e.when });
    };
    const sp = (byId(deps().species, c.speciesId) || {}).name;
    for (const e of DEFENSES.species[c.speciesId] || []) add(e, sp || 'Espécie');
    const cls = byId(deps().classes, c.classId);
    for (const e of DEFENSES.class[c.classId] || []) if (e.level <= c.level) add(e, cls ? cls.name : 'Classe');
    const sub = cls && cls.subclasses.find((s) => s.id === c.subclassId);
    if (sub) for (const e of DEFENSES.sub[sub.id] || []) if (e.level <= c.level) add(e, sub.name);
    for (const id of new Set(allFeatIds(c))) if (DEFENSES.feat[id]) add(DEFENSES.feat[id], 'Talento');
    const summary = (key) => [...new Set(out.filter((x) => x.active).flatMap((x) => x[key]))];
    return { list: out, resist: summary('resist'), immune: summary('immune') };
  }
  /** Idiomas de classe: os escolhidos e os fixos (Gíria de Ladrão). */
  function classLanguages(c) {
    const fixed = classChoiceList(c).map((ch) => ch.fixedLanguage).filter(Boolean);
    return [...new Set([...fixed, ...classPicks(c, 'languages')])];
  }

  function chosenOptions(c) {
    // efeitos das escolhas de classe e subclasse (Ordem Divina, Ordem Primal, Aspecto dos Selvagens...)
    const effects = { armor: [], weapons: [], cantrips: 0, darkvision: 0, climb: false, swim: false, resist: [], tools: [], strikes: [], potentCantrips: false };
    for (const ch of classChoiceList(c)) {
      if (!ch.options) continue;
      const opt = ch.options.find((o) => o.id === c.classChoices[ch.id]);
      const e = opt && opt.effects;
      if (!e) continue;
      effects.armor.push(...(e.armor || []));
      effects.weapons.push(...(e.weapons || []));
      effects.cantrips += e.cantrips || 0;
      effects.darkvision += e.darkvision || 0;
      if (e.climb) effects.climb = true;
      if (e.swim) effects.swim = true;
      if (e.resist) effects.resist.push(e.resist);
      if (e.tool) effects.tools.push(e.tool);
      if (e.strike) effects.strikes.push(e.strike);
      if (e.potentCantrips) effects.potentCantrips = true;
    }
    return effects;
  }

  function speciesOption(c, choiceId) {
    const { speciesCore } = deps();
    const sc = speciesCore[c.speciesId];
    if (!sc || !sc.choices) return null;
    const ch = sc.choices.find((x) => x.id === choiceId);
    return ch ? ch.options.find((o) => o.id === c.speciesChoices[choiceId]) || null : null;
  }

  /**
   * Magias sempre preparadas da subclasse (Domínios, Juramentos, Patronos, Círculos, Feitiçarias, Guardião), lidas das
   * tabelas do livro ("Magias de Domínio da Luz" etc.). Não contam no limite de magias preparadas. Círculo da Terra: a
   * tabela do terreno escolhido no último Descanso Longo (c.state.landTerrain). O livro chama de "Mãos Ardentes" na
   * tabela do Domínio da Luz a magia Mãos Flamejantes.
   */
  const SPELL_ALIAS = { 'maos ardentes': 'maos flamejantes' };
  const LAND = ['Árido', 'Polar', 'Temperado', 'Tropical'];
  /** Magias que a própria classe deixa sempre preparadas ("Você sempre tem a magia X preparada"): [nível, id, característica]. */
  const CLASS_ALWAYS = {
    druida: [[1, 'falar-com-animais', 'Idioma Druídico']],
    guardiao: [[1, 'marca-do-predador', 'Inimigo Favorito']],
    paladino: [[2, 'destruicao-divina', 'Destruição do Paladino'], [5, 'convocar-montaria', 'Montaria Fiel']],
  };
  function subclassSpells(c) {
    const r = subclassTableSpells(c);
    const extra = (CLASS_ALWAYS[c.classId] || []).filter(([lvl, id]) => lvl <= c.level && !r.spells.some((x) => x.id === id));
    if (!extra.length) return r;
    const names = [...new Set(extra.map((x) => x[2]))];
    return { ...r, spells: [...extra.map(([lvl, id, from]) => ({ id, from: lvl, feature: from })), ...r.spells], feature: [...names, r.feature].filter(Boolean).join(', ') };
  }
  function subclassTableSpells(c) {
    const { classes, spells } = deps();
    const cls = byId(classes, c.classId);
    const sub = cls && cls.subclasses.find((s) => s.id === c.subclassId);
    if (!sub) return { spells: [], feature: null, land: null };
    const norm = (s) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase().trim();
    const byName = new Map(spells.map((s) => [norm(s.name), s]));
    const out = [];
    let feature = null;
    const land = sub.id === 'circulo-da-terra' ? (LAND.includes((c.state || {}).landTerrain) ? c.state.landTerrain : null) : undefined;
    for (const f of sub.features || []) {
      if (f.level > c.level || !/Magia/.test(f.name)) continue;
      for (const t of f.tables || []) {
        if (!/Magia/.test((t.head || [])[1] || '')) continue;
        if (land !== undefined && t.title !== 'Terreno ' + land) continue;
        feature = f.name;
        for (const [lvl, names] of t.rows) {
          if (Number(lvl) > c.level) continue;
          for (const n of names.split(', ')) {
            const s = byName.get(SPELL_ALIAS[norm(n)] || norm(n));
            if (s && !out.some((x) => x.id === s.id)) out.push({ id: s.id, from: Number(lvl) });
          }
        }
      }
    }
    return { spells: out, feature, land: land === undefined ? null : { options: LAND, chosen: land } };
  }

  /** Criaturas do Apêndice B (capítulo estatisticas-de-criaturas do catálogo de regras). */
  function bookCreatures() {
    const r = root.DND_RULES;
    const chs = Array.isArray(r) ? r : (r && r.chapters) || [];
    const ch = chs.find((x) => x.id === 'estatisticas-de-criaturas');
    return ch ? (ch.sections || []).filter((s) => s.creature).map((s) => s.creature) : [];
  }
  /** Nível de Desafio de um bloco de estatísticas ("1/4 (XP 50; BP +2)" → 0.25). */
  function creatureCR(cr) {
    const l = (cr.lines || []).find((x) => x[0] === 'ND');
    const m = l && String(l[1]).match(/^(\d+)(?:\/(\d+))?/);
    return m ? Number(m[1]) / (m[2] ? Number(m[2]) : 1) : null;
  }

  /**
   * Forma Selvagem (Druida nível 2+): tabela Formas de Feras do livro (formas conhecidas, ND máximo, voo a partir do
   * nível 8) e, no Círculo da Lua (nível 3+), ND máximo = nível ÷ 3, PV temporários = 3 × nível e CA 13 + Sabedoria.
   */
  function wildShape(c) {
    if (c.classId !== 'druida' || c.level < 2) return null;
    const L = c.level;
    const moon = c.subclassId === 'circulo-da-lua' && L >= 3;
    const known = L >= 8 ? 8 : L >= 4 ? 6 : 4;
    const baseCR = L >= 8 ? 1 : L >= 4 ? 0.5 : 0.25;
    const maxCR = moon ? Math.max(baseCR, Math.floor(L / 3)) : baseCR;
    const fly = L >= 8;
    const beasts = bookCreatures().filter((x) => /^Fera/.test(x.type) && creatureCR(x) != null && creatureCR(x) <= maxCR && (fly || !/Voo/.test(x.speed)));
    return { known, maxCR, fly, moon, tempHp: moon ? 3 * L : L, beasts, chosen: c.wildShapes.filter((n) => beasts.some((b) => b.name === n)).slice(0, known) };
  }

  /** O que cada talento já faz sozinho na ficha (mostrado no talento, na Página 1). */
  const FEAT_AUTO = {
    alerta: 'Bônus de Proficiência somado à Iniciativa.',
    vigoroso: '+2 Pontos de Vida máximos por nível.',
    'valentao-de-taverna': 'Ataque Desarmado com 1d4 + Força (quando for melhor que o normal), dado 1 rolado de novo no dano desarmado e proficiência com armas improvisadas.',
    'combate-desarmado': 'Ataque Desarmado com 1d6 + Força, ou 1d8 sem arma nem Escudo empunhados (quando for melhor que o normal).',
    arquearia: '+2 nas jogadas de ataque com armas à distância.',
    duelismo: '+2 no dano com arma corpo a corpo sem Duas Mãos.',
    'combate-com-armas-grandes': '1 e 2 contam como 3 nos dados de dano com arma de Duas Mãos ou Versátil.',
    'combate-com-armas-de-arremesso': '+2 no dano das armas de Arremesso (aviso no ataque das que são corpo a corpo).',
    defensivo: '+1 na CA vestindo armadura.',
    resiliente: 'Proficiência na salvaguarda do atributo aumentado.',
    velocista: '+3 m de Deslocamento.',
    atleta: 'Deslocamento de Escalada igual ao Deslocamento.',
    'luta-as-cegas': 'Visão às Cegas de 3 m.',
    sorrateiro: 'Visão às Cegas de 3 m.',
    'especialista-em-armaduras-medias': 'Treinamento com Armadura Média.',
    'especialista-em-armaduras-pesadas': 'Treinamento com Armadura Pesada.',
    'mestre-em-armaduras-medias': 'Com Destreza 16 ou mais, armadura Média soma até +3 de Destreza na CA.',
    'treinamento-com-armas-marciais': 'Proficiência com armas Marciais.',
    'dadiva-da-fortitude': '+40 Pontos de Vida máximos.',
    'dadiva-da-velocidade': '+9 m de Deslocamento.',
    'dadiva-do-ataque-irresistivel': 'Golpe Devastador somado no 20 natural.',
  };
  const featAuto = (ids) => Object.fromEntries(ids.filter((id) => FEAT_AUTO[id]).map((id) => [id, FEAT_AUTO[id]]));

  /** Cada talento adquirido, com repetição (talentos "Repetível" podem vir mais de uma vez). */
  function featPicks(c) {
    const { backgrounds } = deps();
    const bg = byId(backgrounds, c.backgroundId);
    const ids = [bg ? featIdFromName(bg.feat) : null, c.originFeats[1] || null, ...classFeats(c).map((f) => f.id)];
    for (const slot of levelSlots(c)) {
      const ch = c.levelChoices[slot.level];
      if (ch && ch.featId) ids.push(ch.featId);
    }
    return ids.filter(Boolean);
  }

  /**
   * Cada talento adquirido, com a chave das escolhas internas dele em c.featChoices: a 1ª vez usa o id
   * ('iniciado-em-magia'), as seguintes 'id#2', 'id#3' (talentos Repetíveis). O do antecedente traz a lista fixa
   * entre parênteses ("Iniciado em Magia (Clérigo)").
   */
  function featInstances(c) {
    const { backgrounds } = deps();
    const bg = byId(backgrounds, c.backgroundId);
    const raw = [];
    if (bg && featIdFromName(bg.feat)) {
      const fixed = String(bg.feat).match(/\(([^)]+)\)\s*$/);
      raw.push({ id: featIdFromName(bg.feat), from: 'Antecedente', fixed: fixed ? fixed[1] : null });
    }
    if (c.originFeats[1]) raw.push({ id: c.originFeats[1], from: 'Versátil' });
    for (const f of classFeats(c)) raw.push(f);
    for (const slot of levelSlots(c)) {
      const ch = c.levelChoices[slot.level];
      if (ch && ch.featId) raw.push({ id: ch.featId, from: 'Nível ' + slot.level, level: slot.level });
    }
    const n = {};
    return raw.map((x) => {
      n[x.id] = (n[x.id] || 0) + 1;
      return { ...x, n: n[x.id], key: n[x.id] === 1 ? x.id : x.id + '#' + n[x.id] };
    });
  }
  /** Listas do Iniciado em Magia e o atributo padrão de cada uma (o jogador pode trocar entre Int, Sab e Car). */
  const INITIATE_LISTS = { Clérigo: 'sab', Druida: 'sab', Mago: 'int' };
  const ELEMENTAL_TYPES = ['Ácido', 'Elétrico', 'Gélido', 'Ígneo', 'Trovejante'];
  const KEEN_MIND_SKILLS = ['arcanismo', 'historia', 'investigacao', 'natureza', 'religiao'];
  /** Magia fixa de cada talento (Tocado Por Fadas, Tocado Pelas Sombras, Telepático, Telecinético). */
  const FEAT_FIXED_SPELL = { 'tocado-por-fadas': 'passo-nebuloso', 'tocado-pelas-sombras': 'invisibilidade', telepatico: 'detectar-pensamentos', telecinetico: 'maos-magicas' };
  const FEAT_SPELL_SCHOOLS = { 'tocado-por-fadas': ['Adivinhação', 'Encantamento'], 'tocado-pelas-sombras': ['Ilusão', 'Necromancia'] };
  /** Lista de um Iniciado em Magia: a fixa do antecedente ou a escolhida (padrão: Mago). */
  function initiateList(c, fi) {
    if (fi.fixed && INITIATE_LISTS[fi.fixed]) return fi.fixed;
    const ch = c.featChoices[fi.key] || {};
    return INITIATE_LISTS[ch.list] ? ch.list : null;
  }
  /** Perícias que os talentos dão: proficiência e Especialização (Especialista em Perícia, Mente Aguçada). */
  function featSkills(c) {
    const base = skillProficiencies(c, true);
    const prof = [];
    const exp = [];
    for (const fi of featInstances(c)) {
      const ch = c.featChoices[fi.key] || {};
      if (fi.id === 'especialista-em-pericia') {
        if (ch.skill) prof.push(ch.skill);
        if (ch.expertise) exp.push(ch.expertise);
      }
      // "Se não tiver proficiência na perícia escolhida, você a adquire; se já for proficiente, adquire Especialização."
      if (fi.id === 'mente-agucada' && ch.skill) (base.has(ch.skill) || prof.includes(ch.skill) ? exp : prof).push(ch.skill);
    }
    return { prof, exp };
  }
  /** Escolhas de talento que faltam (mensagens da validação). */
  function featChoiceIssues(c) {
    const { feats, spells } = deps();
    const out = [];
    const lists = [];
    for (const fi of featInstances(c)) {
      const f = byId(feats, fi.id);
      const ch = c.featChoices[fi.key] || {};
      const name = 'Talento ' + (f ? f.name : fi.id) + (fi.n > 1 ? ' (' + fi.n + 'ª vez)' : '');
      if (fi.id === 'especialista-em-pericia' && (!ch.skill || !ch.expertise)) out.push({ step: 'opcoes', msg: name + ': escolha a perícia e a Especialização.' });
      if (fi.id === 'mente-agucada' && !KEEN_MIND_SKILLS.includes(ch.skill)) out.push({ step: 'opcoes', msg: name + ': escolha a perícia do Conhecimento Vasto.' });
      if (FEAT_SPELL_SCHOOLS[fi.id] && !(ch.spell && byId(spells, ch.spell))) out.push({ step: 'opcoes', msg: name + ': escolha a magia de 1º círculo.' });
      if (fi.id === 'adepto-elemental') {
        if (!ELEMENTAL_TYPES.includes(ch.damage)) out.push({ step: 'opcoes', msg: name + ': escolha o tipo de dano.' });
        else if (featInstances(c).some((o) => o.id === fi.id && o.n < fi.n && (c.featChoices[o.key] || {}).damage === ch.damage)) out.push({ step: 'opcoes', msg: name + ': escolha um tipo de dano diferente das outras vezes.' });
      }
      if (fi.id === 'iniciado-em-magia') {
        const list = initiateList(c, fi);
        if (!list) out.push({ step: 'magias', msg: name + ': escolha a lista de magias.' });
        else if (lists.includes(list)) out.push({ step: 'magias', msg: name + ': escolha uma lista diferente das outras vezes.' });
        else if ((ch.cantrips || []).length !== 2 || (ch.spell || []).length !== 1) out.push({ step: 'magias', msg: name + ' (' + list + '): escolha 2 truques e 1 magia de 1º círculo.' });
        if (list) lists.push(list);
      }
    }
    return out;
  }

  /** Talentos: o do antecedente (sempre derivado dele), o extra do Humano e o Estilo de Luta. */
  function allFeatIds(c) {
    const { backgrounds } = deps();
    const bg = byId(backgrounds, c.backgroundId);
    const ids = [bg ? featIdFromName(bg.feat) : null, c.originFeats[1] || null, ...classFeats(c).map((f) => f.id)];
    for (const slot of levelSlots(c)) {
      const ch = c.levelChoices[slot.level];
      if (ch && ch.featId) ids.push(ch.featId);
    }
    return [...new Set(ids.filter(Boolean))];
  }

  function featIdFromName(name) {
    const { feats } = deps();
    if (!name) return null;
    const base = name.replace(/\s*\(.*\)$/, '').trim().toLowerCase();
    const f = feats.find((x) => x.name.toLowerCase() === base);
    return f ? f.id : null;
  }

  function skillProficiencies(c, noFeats) {
    const { backgrounds, core } = deps();
    const bg = byId(backgrounds, c.backgroundId);
    const set = new Set();
    const nameToId = Object.fromEntries(core.SKILLS.map((s) => [s.name, s.id]));
    if (bg) bg.skills.forEach((s) => nameToId[s] && set.add(nameToId[s]));
    c.classSkills.forEach((s) => set.add(s));
    c.extraSkills.forEach((s) => set.add(s));
    classPicks(c, 'skills').forEach((s) => set.add(s));
    ((c.extraProfs && c.extraProfs.skills) || []).forEach((s) => set.add(s));
    const sense = speciesOption(c, 'sentidos');
    if (sense && sense.skill) set.add(sense.skill);
    if (!noFeats) featSkills(c).prof.forEach((s) => set.add(s));
    return set;
  }

  /** Conjuração da classe ou da subclasse (Cavaleiro Místico, Trapaceiro Arcano a partir do nível 3). */
  function spellcastingDef(c) {
    const { classCore } = deps();
    const cc = classCore[c.classId];
    if (!cc) return null;
    if (cc.spellcasting) return cc.spellcasting;
    const sub = cc.subclassSpellcasting && cc.subclassSpellcasting[c.subclassId];
    return sub && c.level >= 3 ? sub : null;
  }

  function spellSlots(c) {
    const { core } = deps();
    const sc = spellcastingDef(c);
    if (!sc) return { slots: [], pact: null };
    const i = c.level - 1;
    if (sc.type === 'full') return { slots: core.FULL_SLOTS[i].slice(), pact: null };
    if (sc.type === 'half') return { slots: core.HALF_SLOTS[i].slice(), pact: null };
    if (sc.type === 'third') return { slots: core.THIRD_SLOTS[i].slice(), pact: null };
    if (sc.type === 'pact') return { slots: [], pact: { count: core.PACT_SLOTS[i][0], level: core.PACT_SLOTS[i][1] } };
    return { slots: [], pact: null };
  }

  /** Proficiência com uma arma do catálogo, dado o treinamento derivado. */
  function weaponProficient(training, w) {
    if (training.includes(w.category)) return true;
    if (w.id && training.includes('arma:' + w.id)) return true;
    if (w.category === 'marcial' && training.includes('marcial-acuidade-leve')) return w.properties.some((p) => /^Acuidade|^Leve/.test(p));
    if (w.category === 'marcial' && training.includes('marcial-leve')) return w.properties.some((p) => /^Leve/.test(p));
    return false;
  }

  /** Quantidades e listas das opções de classe que o jogador escolhe. */
  function classOptions(c) {
    const { classCore, classes, equipment } = deps();
    const cc = classCore[c.classId];
    const cls = byId(classes, c.classId);
    const i = c.level - 1;
    const out = { invocations: null, metamagic: null, maneuvers: null, masteries: null };
    if (!cc || !cls) return out;
    const group = (list, name) => ((list || []).find((g) => g.group.startsWith(name)) || { items: [] }).items;
    if (cc.invocations) out.invocations = { count: cc.invocations[i], items: group(cls.options, 'Invocações') };
    if (cc.metamagic && cc.metamagic[i]) out.metamagic = { count: cc.metamagic[i], items: group(cls.options, 'Metamagia') };
    const man = cc.maneuvers && cc.maneuvers[c.subclassId];
    if (man && man.known[i]) {
      const sub = cls.subclasses.find((x) => x.id === c.subclassId);
      out.maneuvers = { count: man.known[i], dice: man.dice[i], die: man.die[i], items: group(sub && sub.options, 'Manobra') };
    }
    if (cc.masteries && cc.masteries[i]) {
      const training = [...new Set([...cc.weapons, ...chosenOptions(c).weapons])];
      const items = equipment.weapons.filter((w) => weaponProficient(training, w) && (!cc.masteryMeleeOnly || w.range === 'corpo'));
      out.masteries = { count: cc.masteries[i], items };
    }
    return out;
  }

  /** Lista de características de classe/subclasse até o nível atual. */
  function features(c) {
    const { classes } = deps();
    const cls = byId(classes, c.classId);
    if (!cls) return [];
    const out = cls.features.filter((f) => f.level <= c.level).map((f) => ({ ...f, source: cls.name }));
    const sub = cls.subclasses.find((s) => s.id === c.subclassId);
    if (sub && c.level >= 3) out.push(...sub.features.filter((f) => f.level <= c.level).map((f) => ({ ...f, source: sub.name })));
    return out.sort((a, b) => a.level - b.level);
  }

  function armorClass(c, scores) {
    const { classCore, equipment, core } = deps();
    const mod = (id) => core.modifier(scores[id]);
    const armor = byId(equipment.armor, c.armorId);
    const shield = c.shield ? 2 : 0;
    let ac;
    let label;
    if (armor && armor.category !== 'escudo') {
      // Mestre em Armaduras Médias (Portador Ágil): com Destreza 16 ou mais, soma até 3 em vez de 2 na armadura Média
      const maxDex = armor.category === 'media' && armor.maxDex === 2 && scores.des >= 16 && allFeatIds(c).includes('mestre-em-armaduras-medias') ? 3 : armor.maxDex;
      const dex = armor.addDex ? (maxDex != null && maxDex > 0 ? Math.min(maxDex, mod('des')) : mod('des')) : 0;
      ac = armor.ac + dex;
      label = armor.name;
    } else {
      const cc = classCore[c.classId];
      const un = cc && cc.unarmored;
      if (un && !(c.classId === 'monge' && c.shield)) {
        ac = 10 + mod(un[0]) + mod(un[1]);
        label = 'Defesa sem Armadura';
      } else {
        ac = 10 + mod('des');
        label = 'Sem armadura';
      }
    }
    if (allFeatIds(c).includes('defensivo') && armor && armor.category !== 'escudo') ac += 1;
    return { value: ac + shield, label: label + (shield ? ' + Escudo' : '') };
  }

  function armorTrainingHas(cc, effects, cat) {
    if (!cc) return false;
    return cc.armor.includes(cat) || effects.armor.includes(cat);
  }

  function expertiseCount(c) {
    if (c.classId === 'ladino') return c.level >= 6 ? 4 : 2;
    if (c.classId === 'bardo') return c.level >= 9 ? 4 : c.level >= 2 ? 2 : 0;
    if (c.classId === 'guardiao') return c.level >= 9 ? 3 : c.level >= 2 ? 1 : 0;
    return 0;
  }
  function extraSkillCount(c) {
    const { speciesCore } = deps();
    const s = speciesCore[c.speciesId];
    return (s && s.extraSkill ? s.extraSkill : 0) + featPicks(c).filter((f) => f === 'habilidoso').length * 3;
  }

  /**
   * Recursos de classe com usos: { id, label, max, short: 'all'|n|0 (recuperação em Descanso Curto), die? }.
   * Descanso Longo recupera tudo.
   */
  function resources(c, cc, mods, pb) {
    const L = c.level;
    const P = (k) => (cc && cc.progression[k] ? cc.progression[k][L - 1] : null);
    const out = [];
    const add = (id, label, max, short, extra) => max && out.push({ id, label, max: Number(max), short, ...(extra || {}) });
    switch (c.classId) {
      case 'barbaro':
        add('furia', 'Fúria', P('Fúrias'), 1, { note: 'Dano da Fúria ' + P('Dano da Fúria') });
        break;
      case 'bardo':
        add('inspiracao-bardica', 'Inspiração de Bardo', Math.max(1, mods.car), L >= 5 ? 'all' : 0, { die: P('Dado de Inspiração') });
        break;
      case 'clerigo':
      case 'paladino':
        if (L >= (c.classId === 'clerigo' ? 2 : 3)) add('canalizar', 'Canalizar Divindade', P('Canalizar Divindade'), 1);
        if (c.classId === 'paladino') {
          add('maos-consagradas', 'Mãos Consagradas (PV)', 5 * L, 0);
        }
        break;
      case 'druida':
        if (L >= 2) add('forma-selvagem', 'Forma Selvagem', P('Forma Selvagem'), 1);
        break;
      case 'feiticeiro':
        if (L >= 2) add('pontos-feiticaria', 'Pontos de Feitiçaria', P('Pontos de Feitiçaria'), 0);
        add('feiticaria-inata', 'Feitiçaria Inata', 2, 0);
        break;
      case 'guardiao':
        add('inimigo-favorito', 'Inimigo Favorito (Marca do Caçador grátis)', P('Inimigo Favorito'), 0);
        break;
      case 'guerreiro':
        add('recuperar-folego', 'Recuperar Fôlego', P('Recuperar Fôlego'), 1, { die: 'd10' });
        if (L >= 2) add('surto-de-acao', 'Surto de Ação', L >= 17 ? 2 : 1, 'all');
        if (L >= 9) add('indomavel', 'Indomável', L >= 17 ? 3 : L >= 13 ? 2 : 1, 0);
        break;
      case 'monge':
        if (L >= 2) add('foco', 'Pontos de Foco', P('Pontos de Foco'), 'all');
        break;
      case 'mago':
        add('recuperacao-arcana', 'Recuperação Arcana', 1, 0);
        break;
      case 'bruxo':
        if (L >= 2) add('astucia-magica', 'Astúcia Mágica', 1, 0);
        break;
      case 'ladino':
        if (L >= 20) add('golpe-de-sorte', 'Golpe de Sorte', 1, 'all');
        break;
    }
    // espécies com contadores próprios (hoje só o Asmodiano, homebrew em scripts/content/homebrew.js)
    const spc = deps().speciesCore[c.speciesId];
    if (spc && typeof spc.resources === 'function') for (const r of spc.resources(c, pb) || []) if (r) add(r.id, r.label, r.max, r.short, r.note ? { note: r.note } : null);
    // itens homebrew com energia própria (Grandark: Energia = Bônus de Proficiência)
    const seen = new Set();
    for (const a of artifacts(c)) if (a.def.energy && !seen.has(a.def.id)) { seen.add(a.def.id); add(a.def.energy.id, a.def.energy.label, pb, 0, { note: a.def.energy.note }); }
    for (const a of artifacts(c)) for (const p of a.powers || []) if (p.once && !seen.has(p.once)) { seen.add(p.once); add(p.once, p.title, 1, 0); }
    const man = cc && cc.maneuvers && cc.maneuvers[c.subclassId];
    if (man && man.dice[L - 1]) add('superioridade', 'Dados de Superioridade', man.dice[L - 1], 'all', { die: man.die[L - 1] });
    return out.map((r) => ({ ...r, used: Math.min(r.max, Number(c.state.resources[r.id]) || 0) }));
  }

  /** Itens homebrew que crescem com o nível (hoje só a Grandark): um por item do inventário com `artifact`. */
  function artifacts(c) {
    const hb = root.DND_HOMEBREW;
    if (!hb || !hb.artifact) return [];
    return (c.items || [])
      .filter((it) => it.artifact && (Number(it.qty) || 0) > 0)
      .map((it) => {
        // Despertar Momentâneo (clímax da aventura): por um turno a arma conta como nível 5
        const climax = !!(c.state && c.state.climax && c.state.climax.id === it.artifact);
        const a = hb.artifact(it.artifact, climax ? Math.max(5, Number(c.level) || 1) : c.level);
        return a && { ...a, item: it, climax };
      })
      .filter(Boolean);
  }

  /** Calcula tudo o que a ficha mostra. */
  function derive(raw) {
    const c = normalize(raw);
    const inv = root.DND_INVENTORY;
    if (inv && (c.items.length || (!c.itemsInit && c.classId && !c.armorId && !c.shield))) {
      const e = inv.equipped(c.items.length ? c : { items: inv.startingEquipment(c).items });
      c.armorId = e.armorId;
      c.shield = e.shield;
    }
    const d = deps();
    const { core } = d;
    const cls = byId(d.classes, c.classId);
    const cc = d.classCore[c.classId] || null;
    const bg = byId(d.backgrounds, c.backgroundId);
    const sp = byId(d.species, c.speciesId);
    const spc = d.speciesCore[c.speciesId] || {};
    const scores = finalScores(c);
    const mods = Object.fromEntries(Object.entries(scores).map(([k, v]) => [k, core.modifier(v)]));
    const pb = core.proficiencyBonus(c.level);
    const featIds = allFeatIds(c);

    const resilient = levelSlots(c)
      .map((sl) => c.levelChoices[sl.level])
      .filter((ch) => ch && ch.featId === 'resiliente' && ch.asi)
      .flatMap((ch) => Object.keys(ch.asi));
    const saves = core.ABILITIES.map((a) => {
      const prof = !!(cc && cc.saves.includes(a.id)) || resilient.includes(a.id) || c.extraProfs.saves.includes(a.id);
      return { id: a.id, name: a.name, prof, value: mods[a.id] + (prof ? pb : 0) };
    });

    const profSkills = skillProficiencies(c);
    const featExp = [...featSkills(c).exp, ...classPicks(c, 'expertise')];
    const skills = core.SKILLS.map((s) => {
      const prof = profSkills.has(s.id);
      const exp = prof && (c.expertise.includes(s.id) || c.extraProfs.expertise.includes(s.id) || featExp.includes(s.id));
      let bonus = mods[s.ability] + (exp ? pb * 2 : prof ? pb : 0);
      // Pau pra Toda Obra (Bardo nível 2): metade do BP em perícias sem proficiência
      if (!prof && c.classId === 'bardo' && c.level >= 2) bonus += Math.floor(pb / 2);
      return { ...s, prof, expertise: exp, value: bonus };
    });
    const passivePerception = 10 + skills.find((s) => s.id === 'percepcao').value;

    // Pontos de Vida: máximo no 1º nível, média fixa depois.
    const hd = cc ? cc.hitDie : 8;
    const avg = Math.floor(hd / 2) + 1;
    let hpMax = hd + mods.con;
    for (let l = 2; l <= c.level; l++) {
      const r = Number(c.hpRolls[l]);
      hpMax += Math.max(1, (r >= 1 && r <= hd ? r : avg) + mods.con);
    }
    if (spc.hpPerLevel) hpMax += spc.hpPerLevel * c.level;
    if (featIds.includes('vigoroso')) hpMax += 2 * c.level;
    if (featIds.includes('dadiva-da-fortitude')) hpMax += 40; // Saúde Fortalecida
    hpMax = Math.max(c.level, hpMax);

    const effects = chosenOptions(c);
    // talentos que dão treinamento: Especialista em Armaduras Médias/Pesadas, Treinamento com Armas Marciais, Valentão de Taverna
    const featArmor = [featIds.includes('especialista-em-armaduras-medias') && 'media', featIds.includes('especialista-em-armaduras-pesadas') && 'pesada'].filter(Boolean);
    const featWeapons = [featIds.includes('treinamento-com-armas-marciais') && 'marcial', featIds.includes('valentao-de-taverna') && 'improvisadas'].filter(Boolean);
    const armorTraining = [...new Set([...(cc ? cc.armor : []), ...effects.armor, ...featArmor, ...c.extraProfs.armor])];
    const weaponTraining = [...new Set([...(cc ? cc.weapons : []), ...effects.weapons, ...featWeapons, ...c.extraProfs.weapons])];

    let speed = spc.speed || 9;
    const lineage = speciesOption(c, 'linhagem');
    if (lineage && lineage.speed) speed = lineage.speed;
    if (c.classId === 'monge' && c.level >= 2 && !c.armorId && !c.shield) {
      const extra = [0, 3, 3, 3, 3, 4.5, 4.5, 4.5, 4.5, 6, 6, 6, 6, 7.5, 7.5, 7.5, 7.5, 9, 9, 9][c.level - 1];
      speed += extra;
    }
    if (c.classId === 'barbaro' && c.level >= 5) {
      const armor = byId(d.equipment.armor, c.armorId);
      if (!armor || armor.category !== 'pesada') speed += 3;
    }
    if (featIds.includes('velocista')) speed += 3; // Aumento de Deslocamento
    if (featIds.includes('dadiva-da-velocidade')) speed += 9; // Agilidade
    const wornArmor = byId(d.equipment.armor, c.armorId);
    const armorIssues = [];
    if (wornArmor && wornArmor.strength && scores.for < wornArmor.strength) {
      speed -= 3;
      armorIssues.push(`Força ${wornArmor.strength} exigida pela ${wornArmor.name}: −3 m de Deslocamento.`);
    }
    const untrained = (wornArmor && !armorTraining.includes(wornArmor.category)) || (c.shield && !armorTraining.includes('escudo'));
    if (untrained) armorIssues.push('Sem treinamento na armadura/escudo: Desvantagem em testes de Força/Destreza e não pode conjurar magias.');
    const stealthDisadvantage = !!(wornArmor && wornArmor.stealthDisadvantage);
    const load = inv ? inv.load(c, scores.for, c.speciesChoices.tamanho === 'pequeno' ? 'Pequeno' : 'Médio') : null;
    let darkvision = spc.darkvision || 0;
    if (lineage && lineage.darkvision) darkvision = lineage.darkvision;
    darkvision += effects.darkvision; // Aspecto dos Selvagens (Coruja): 18 m, ou +18 m

    const climbSpeed = featIds.includes('atleta') || effects.climb ? speed : 0; // Atleta, Pantera: Escalada igual ao Deslocamento
    const swimSpeed = effects.swim ? speed : 0; // Salmão: Natação igual ao Deslocamento
    const arts = artifacts(c);
    const blindsight = Math.max(featIds.some((id) => id === 'luta-as-cegas' || id === 'sorrateiro') ? 3 : 0, ...arts.map((a) => a.blindsight || 0));
    let initiative = mods.des + (featIds.includes('alerta') ? pb : 0);
    // Dádiva do Ataque Irresistível, Golpe Devastador: 20 no d20 de um ataque soma o valor do atributo aumentado por ela
    let devastating = null;
    for (const slot of levelSlots(c)) {
      const ch = c.levelChoices[slot.level];
      if (ch && ch.featId === 'dadiva-do-ataque-irresistivel') {
        const ab = Object.keys(ch.asi || {})[0];
        if (ab) devastating = { ability: ab, bonus: scores[ab] };
      }
    }

    // Conjuração
    let spellcasting = null;
    const scDef = spellcastingDef(c);
    if (scDef) {
      const s = scDef;
      const ab = s.ability;
      const { slots, pact } = spellSlots(c);
      spellcasting = {
        type: s.type,
        ability: ab,
        abilityName: core.ABILITIES.find((a) => a.id === ab).name,
        list: s.list,
        saveDC: 8 + pb + mods[ab],
        attack: pb + mods[ab],
        cantrips: s.cantrips ? s.cantrips[c.level - 1] + effects.cantrips : 0,
        prepared: s.prepared[c.level - 1],
        spellbook: s.spellbook ? s.spellbook[c.level - 1] : null,
        fixedCantrips: s.fixedCantrips || [],
        maxSpellLevel: pact ? pact.level : slots.length,
        slots,
        pact,
      };
    }

    const speciesCantrips = [...(spc.cantrips || [])];
    for (const ch of spc.choices || []) {
      const o = speciesOption(c, ch.id);
      if (o && o.cantrips) speciesCantrips.push(...o.cantrips);
    }

    const progression = cc
      ? Object.fromEntries(Object.entries(cc.progression).map(([k, arr]) => [k, arr[c.level - 1]]).filter(([, v]) => v != null))
      : {};

    const toolProfs = [...new Set([...(cc ? cc.tools : []), ...(bg ? [bg.tool] : []), ...effects.tools, ...c.extraProfs.tools])];

    // arma que desperta e serve de foco (Arme, Mari, Amy...): o bônus do estágio soma na CD e no ataque de magia
    const focusBonus = Math.max(0, ...arts.filter((a) => a.def.focus).map((a) => a.bonus));
    if (spellcasting && focusBonus) {
      spellcasting.saveDC += focusBonus;
      spellcasting.attack += focusBonus;
      spellcasting.itemBonus = focusBonus;
    }
    return {
      character: c,
      cls,
      classCore: cc,
      subclass: cls ? cls.subclasses.find((s) => s.id === c.subclassId) || null : null,
      background: bg,
      species: sp,
      speciesCore: spc,
      scores,
      mods,
      pb,
      saves,
      skills,
      passivePerception,
      hpMax,
      hitDie: hd,
      ac: armorClass(c, scores),
      initiative,
      speed,
      climbSpeed,
      swimSpeed,
      darkvision,
      classResist: effects.resist,
      classStrikes: effects.strikes,
      potentCantrips: effects.potentCantrips,
      classLanguages: classLanguages(c),
      classSpells: classSpells(c),
      defenses: defenses(c),
      blindsight,
      featIds,
      featAuto: featAuto(featIds),
      subclassSpells: subclassSpells(c),
      wildShape: wildShape(c),
      wornArmor: wornArmor || null,
      artifacts: arts,
      size: (c.speciesChoices.tamanho || (spc.sizes || ['medio'])[0]) === 'pequeno' ? 'Pequeno' : 'Médio',
      armorTraining,
      weaponTraining,
      toolProfs,
      spellcasting,
      speciesCantrips,
      features: features(c),
      feats: featIds.map((id) => byId(d.feats, id)).filter(Boolean),
      devastating,
      capstone: capstone(c),
      progression,
      masteries: cc && cc.masteries ? cc.masteries[c.level - 1] : 0,
      options: classOptions(c),
      weaponMasteries: c.weaponMasteries.map((id) => byId(d.equipment.weapons, id)).filter(Boolean),
      levelSlots: levelSlots(c),
      armorIssues,
      untrainedArmor: untrained,
      stealthDisadvantage,
      load,
      resources: resources(c, cc, mods, pb),
      expertiseCount: expertiseCount(c),
      extraSkillCount: extraSkillCount(c),
      xp: core.XP_BY_LEVEL[c.level - 1],
    };
  }

  /** Validação por etapa do criador; devolve lista de pendências. */
  function validate(raw) {
    const c = normalize(raw);
    const d = deps();
    const issues = [];
    const cc = d.classCore[c.classId];
    if (!c.classId) issues.push({ step: 'classe', msg: 'Escolha uma classe.' });
    if (c.classId && c.level >= 3 && !c.subclassId) issues.push({ step: 'classe', msg: 'Escolha uma subclasse (nível 3+).' });
    for (const ch of classChoiceList(c)) {
      const v = c.classChoices[ch.id];
      const n = (ch.skills || ch.expertise || ch.languages || ch.spells || {}).count;
      if (n ? !Array.isArray(v) || v.length < n : !v) issues.push({ step: 'classe', msg: `Escolha: ${ch.label}.` });
    }
    if (!c.backgroundId) issues.push({ step: 'origem', msg: 'Escolha um antecedente.' });
    if (!c.speciesId) issues.push({ step: 'origem', msg: 'Escolha uma espécie.' });
    const spc = d.speciesCore[c.speciesId];
    if (spc && spc.choices) for (const ch of spc.choices) if (!c.speciesChoices[ch.id]) issues.push({ step: 'origem', msg: `Escolha: ${ch.label}.` });
    if (spc && spc.extraOriginFeat && !c.originFeats[1]) issues.push({ step: 'origem', msg: 'Humano: escolha o talento de Origem extra (Versátil).' });
    if (c.languages.length < 2) issues.push({ step: 'origem', msg: 'Escolha dois idiomas além do Comum.' });
    const bonus = Object.values(c.backgroundBonus).map(Number).filter(Boolean).sort();
    const okBonus = (bonus.length === 2 && bonus[0] === 1 && bonus[1] === 2) || (bonus.length === 3 && bonus.every((b) => b === 1));
    if (!okBonus) issues.push({ step: 'atributos', msg: 'Distribua os bônus do antecedente (+2/+1 ou +1/+1/+1).' });
    if (c.abilityMethod === 'compra' && d.core.pointBuyCost(c.baseScores) > d.core.POINT_BUY.budget) issues.push({ step: 'atributos', msg: 'Compra de pontos acima de 27.' });
    if (c.abilityMethod === 'padrao') {
      const vals = Object.values(c.baseScores).map(Number).sort((a, b) => b - a);
      if (vals.join() !== d.core.STANDARD_ARRAY.join()) issues.push({ step: 'atributos', msg: 'Use cada valor do Conjunto Padrão uma vez.' });
    }
    if (cc) {
      const need = cc.skills.choose;
      if (c.classSkills.length !== need) issues.push({ step: 'pericias', msg: `Escolha ${need} perícias de classe.` });
    }
    const xs = extraSkillCount(c);
    if (xs && c.extraSkills.length < xs) issues.push({ step: 'pericias', msg: `Escolha ${xs} perícia(s) extra(s) (Hábil/Habilidoso).` });
    // Opções: aumentos/talentos por nível e opções de classe
    for (const slot of levelSlots(c)) {
      const ch = c.levelChoices[slot.level];
      const label = slot.epic ? 'Dádiva Épica (nível 19)' : 'Aumento no Valor de Atributo (nível ' + slot.level + ')';
      if (!ch || !ch.featId) {
        issues.push({ step: 'opcoes', msg: 'Escolha: ' + label + '.' });
        continue;
      }
      const opt = featAsiOptions(byId(d.feats, ch.featId));
      const total = Object.values(ch.asi || {}).reduce((a, b) => a + Number(b || 0), 0);
      if (opt && opt.kind === 'asi' && total !== 2) issues.push({ step: 'opcoes', msg: label + ': distribua +2 nos atributos.' });
      if (opt && opt.kind === 'one' && total !== 1) issues.push({ step: 'opcoes', msg: label + ': escolha o atributo que aumenta em 1.' });
    }
    const o = classOptions(c);
    const need = (key, label) => {
      const valid = o[key] ? c[key === 'masteries' ? 'weaponMasteries' : key].filter((id) => o[key].items.some((it) => it.id === id)) : [];
      if (o[key] && valid.length !== o[key].count) issues.push({ step: 'opcoes', msg: `Escolha ${o[key].count} ${label}.` });
    };
    need('masteries', 'armas para Maestria em Arma');
    need('invocations', 'Invocações Místicas');
    need('metamagic', 'opções de Metamagia');
    need('maneuvers', 'manobras');
    // Magias
    const sc = spellcastingDef(c);
    if (sc) {
      const dd = derive(c).spellcasting;
      if (dd.cantrips && c.cantrips.length !== dd.cantrips) issues.push({ step: 'magias', msg: `Escolha ${dd.cantrips} truques.` });
      if (dd.spellbook != null && c.spellbook.length !== dd.spellbook) issues.push({ step: 'magias', msg: `Grimório: escreva ${dd.spellbook} magias.` });
      if (c.spells.length !== dd.prepared) issues.push({ step: 'magias', msg: `Prepare ${dd.prepared} magias.` });
    }
    const exN = expertiseCount(c);
    if (exN && c.expertise.length < exN) issues.push({ step: 'pericias', msg: `Escolha ${exN} perícias para Especialização.` });
    issues.push(...featChoiceIssues(c));
    if (!c.name.trim()) issues.push({ step: 'detalhes', msg: 'Dê um nome ao personagem.' });
    return issues;
  }

  const api = { defenses, DAMAGE_TYPES, classSpells, classChoiceList, classPicks, classLanguages, artifacts, featInstances, initiateList, featSkills, INITIATE_LISTS, ELEMENTAL_TYPES, KEEN_MIND_SKILLS, FEAT_FIXED_SPELL, FEAT_SPELL_SCHOOLS, subclassSpells, wildShape, bookCreatures, creatureCR, CAPSTONES, SCHEMA_VERSION, expertiseCount, extraSkillCount, allFeatIds, featPicks, levelSlots, featAsiOptions, featPrereq, classOptions, spellcastingDef, weaponProficient, blank, normalize, derive, validate, finalScores, featIdFromName, spellSlots, features, uid };
  root.DND_CHARACTER = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
