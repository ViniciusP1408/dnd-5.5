/*
 * Ficha de personagem automatizada.
 * Layout igual à ficha do Livro do Jogador 2024 (págs. 34–35), pedido de 20/12/2026: "gostaria que a ficha do
 * personagem ficasse igual a do livro". Página 1: identificação, Nível/XP, CA, PV, Dados de Vida, Salvaguardas contra
 * Morte, atributos com perícias, Iniciativa/Deslocamento/Tamanho/Percepção Passiva, Armas e Truques de Dano,
 * Características de Classe (com os usos), Traços de Espécie, Talentos, Treinamento; Condições e Exaustão no fim.
 * Página 2: conjuração, espaços de magia, Truques e Magias Preparadas, Aparência, História e Personalidade,
 * Alinhamento, Idiomas, Equipamento (inventário completo), Moedas, Anotações.
 * Rolagens com um clique, inventário estruturado, conjuração que gasta espaços, habilidades e magias concedidas
 * fora da progressão, subir de nível e escolhas sem sair da ficha.
 */
(function () {
  'use strict';
  const { html, raw, $, $$, mountHeader, toast, qs, paragraphs, bookFigure, creatureBlock, download, slug, setHTML } = window.DND_DOM;
  const W = window;
  const CH = W.DND_CHARACTER;
  const CORE = W.DND_CORE;
  const INV = W.DND_INVENTORY;
  const AUTO = W.DND_SPELL_AUTO;
  const CHO = W.DND_CHOICES;
  const R = W.DND_ROLLS;
  const fmt = CORE.formatMod;
  const ABBR = Object.fromEntries(CORE.ABILITIES.map((a) => [a.id, a.name]));
  const FEAT_CATS = { origem: 'Talento de Origem', geral: 'Talento Geral', 'estilo-de-luta': 'Estilo de Luta', 'dadiva-epica': 'Dádiva Épica' };
  const ALIGN = Object.fromEntries(CORE.ALIGNMENTS.map((a) => [a.id, a.name]));
  const CONDITIONS = ['Amedrontado', 'Atordoado', 'Caído', 'Cego', 'Contido', 'Enfeitiçado', 'Envenenado', 'Imobilizado', 'Incapacitado', 'Inconsciente', 'Invisível', 'Paralisado', 'Petrificado', 'Surdo'];
  const KIND_LABEL = { arma: 'Arma', armadura: 'Armadura', escudo: 'Escudo', equipamento: 'Equipamento', ferramenta: 'Ferramenta', municao: 'Munição', tesouro: 'Tesouro', outro: 'Outro' };
  const RES_IN_PROGRESSION = /Truques|Magias Preparadas|Espaços de Magia|Círculo dos Espaços|Fúrias|Pontos de|Canalizar|Forma Selvagem|Recuperar Fôlego|Inimigo Favorito|Invocações|Maestria/;
  /** Estado do item no padrão do Ordo: em uso (vestido/empunhado), carregando (conta na carga) ou guardado (fora da carga). */
  const ITEM_STATES = { uso: 'Em uso', carregando: 'Carregando', guardado: 'Guardado' };
  const ITEM_STATE_HELP = {
    uso: (it) => (it.kind === 'armadura' ? 'Vestida: conta na CA' : it.kind === 'escudo' ? 'Empunhado: +2 na CA' : it.kind === 'arma' ? 'Empunhada, pronta para atacar' : 'Em uso agora') + ' · conta na carga',
    carregando: () => 'Com você, mas não em uso · conta na carga',
    guardado: () => 'Fora de você (no cavalo, na estalagem, no baú) · não conta na carga e armas saem dos ataques',
  };
  const itemState = (it) => (it.equipped ? 'uso' : it.carried === false ? 'guardado' : 'carregando');
  const useLabel = (it) => (it.kind === 'armadura' ? 'Vestida' : it.kind === 'escudo' || it.kind === 'arma' ? 'Empunhada' : 'Em uso');
  const RECHARGE = { curto: 'Descanso Curto', longo: 'Descanso Longo', '': 'sem recarga' };
  const TABS = [
    ['p1', 'Página 1'],
    ['p2', 'Página 2'],
  ];
  // abas antigas (até 20/12) → página da ficha do livro onde o conteúdo ficou
  const OLD_TABS = { ataques: 'p1', magias: 'p2', inventario: 'p2', anotacoes: 'p2' };
  const m2 = (n) => String(Math.round(n * 100) / 100).replace('.', ',');
  const uid = () => 'x' + Math.random().toString(36).slice(2, 9);

  let c = null;
  let saveTimer = null;
  let sneakArmed = false;
  let sneakUsed = false; // Ataque Furtivo: "uma vez por turno" (vale até "Novo turno")
  let dialogMode = null; // { type: 'levelup'|'choices'|'cast'|'prepare'|'feature'|'spell-add'|'catalog'|'equip', ... }
  let activeTab = 'p1';
  let invFilter = '';
  let vfxPrev = null; // estado da última pintura, para os efeitos visuais (DND_VFX)

  // ================= desfazer (30/12) =================
  // cada clique, tecla ou campo é um grupo: o que muda nele volta de uma vez
  const undo = W.DND_UNDO.criar();
  let undoGrupo = 0;
  let undoCampo = null;
  let undoNome = ''; // nome dado pela própria ação (ex.: Descanso Longo)
  const undoNovo = (e) => {
    if (e.type === 'input') {
      if (undoCampo === e.target) return; // digitar no mesmo campo é uma ação só
      undoCampo = e.target;
    } else if (e.type === 'change' && undoCampo === e.target) return;
    else undoCampo = null;
    undoGrupo++;
    undoNome = '';
  };
  const undoBotao = () => R.setUndo(undo.nome(), desfazer);
  function desfazer() {
    const r = undo.desfazer(c.state.rollLog);
    if (!r) return toast('Nada para desfazer.');
    c = CH.normalize(r.ficha);
    undo.comecar(c);
    undoCampo = null;
    vfxPrev = null; // voltar atrás não é cura nem dano: sem efeito
    if (W.DND_GC_FICHA) W.DND_GC_FICHA.esquecer();
    R.hideCard(); // os botões do cartão falavam da ficha de antes
    gravar();
    render();
    undoBotao();
    toast('Desfeito: ' + r.nome + '.', 'ok');
  }

  function persist() {
    undo.marcar(c, undoGrupo, undoNome);
    undoBotao();
    gravar();
  }
  function gravar() {
    clearTimeout(saveTimer);
    saveTimer = setTimeout(() => W.dndStore.save(c).catch(() => toast('Não foi possível salvar: o espaço do navegador acabou. Exporte e remova personagens antigos ou troque a imagem por uma menor.', 'err')), 300);
  }

  // ================= proficiências =================
  const weaponLabel = (w) => {
    if (String(w).startsWith('arma:')) {
      const x = W.DND_EQUIPMENT.weapons.find((y) => y.id === w.slice(5));
      return x ? x.name : w.slice(5);
    }
    return W.DND_CLASS_LABELS.WEAPON_LABEL[w] || w;
  };
  const skillName = (id) => (CORE.SKILLS.find((x) => x.id === id) || { name: id }).name;
  /** Lista separada por vírgula; as aprendidas na ficha ficam destacadas. */
  function profList(pairs, extras) {
    if (!pairs.length) return '';
    const parts = pairs.map(([k, label]) => (extras.includes(k) ? html`<span class="prof-extra" title="Aprendida depois (adicionada na ficha)">${label}</span>` : html`<span>${label}</span>`));
    return parts.map((x, i) => html`${i ? ', ' : ''}${x}`);
  }
  /** Proficiências que vêm da classe, espécie, antecedente e talentos (sem as aprendidas na ficha). */
  const baseProfs = () => CH.derive({ ...c, extraProfs: {} });

  // ================= imagem do personagem (padrão do retrato do Ordo) =================
  const PIC_HIDDEN = 'dnd55.portraitHidden';
  const picHidden = () => {
    try {
      return localStorage.getItem(PIC_HIDDEN) === '1';
    } catch (_) {
      return false;
    }
  };
  function setPicHidden(v) {
    try {
      if (v) localStorage.setItem(PIC_HIDDEN, '1');
      else localStorage.removeItem(PIC_HIDDEN);
    } catch (_) {}
  }
  async function setPortrait(data) {
    const prev = c.portrait;
    c.portrait = data;
    clearTimeout(saveTimer);
    try {
      await W.dndStore.save(c);
      undo.marcar(c, undoGrupo, 'imagem do personagem');
      undoBotao();
      toast(data ? 'Imagem salva.' : 'Imagem removida.', 'ok');
    } catch (_) {
      c.portrait = prev;
      toast('Sem espaço no navegador para essa imagem. Exporte e remova personagens antigos ou escolha uma imagem menor.', 'err');
    }
    if (dialogMode && dialogMode.type === 'portrait') renderDialog();
    render();
  }
  async function onPortraitFile(input) {
    const file = input.files && input.files[0];
    input.value = '';
    if (!file) return;
    try {
      const data = await W.DND_PORTRAIT.prepare(file);
      setPicHidden(false);
      await setPortrait(data);
    } catch (err) {
      toast(err.message || 'Não foi possível usar essa imagem.', 'err');
    }
  }
  const portraitInput = () => html`<input type="file" accept="image/jpeg,image/png,image/webp" data-portrait-file hidden />`;
  const tabKey = () => 'dnd55.sheetTab.' + c.id;
  function setTab(id) {
    activeTab = id;
    try {
      localStorage.setItem(tabKey(), id);
    } catch (_) {}
  }
  /** Magia como aparece nesta ficha: catálogo ou magia própria, com as edições do jogador por cima. */
  const baseSpell = (id) => (c && c.customSpells.find((s) => s.id === id)) || W.DND_SPELLS.find((s) => s.id === id) || null;
  function spellById(id) {
    const base = baseSpell(id);
    if (!base) return null;
    const ed = c && c.spellEdits[id];
    if (!ed && !base.custom) return base;
    const out = { ...base, ...(ed || {}), _edited: true, _original: base.custom ? null : base };
    // texto editado pelo jogador: as tabelas do livro não têm mais posição certa no texto e vão para o fim
    if (ed && ed.text && base.tables) out.tables = base.tables.map(({ afterParagraph, ...t }) => t);
    return out;
  }
  const spellByName = (n) => {
    const s = W.DND_SPELLS.find((x) => x.name.toLowerCase() === String(n).toLowerCase());
    return s ? spellById(s.id) : null;
  };
  const sortSpells = (list) => list.filter(Boolean).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
  const plusFlat = (n) => (n ? (n > 0 ? '+' : '') + n : '');

  /** Contador no padrão do Ordo: « ‹ valor / máximo › » (« » de 5 em 5 quando o máximo passa de 5). */
  function meter(key, value, max, label) {
    const big = max > 5;
    const b = (delta, txt, aria) => html`<button type="button" class="meter__btn" data-meter="${key}" data-delta="${delta}" aria-label="${aria}">${txt}</button>`;
    return html`<div class="meter" role="group" aria-label="${label}">
      ${big ? b(-5, '«', 'Menos 5') : ''}${b(-1, '‹', 'Menos 1')}
      <span class="meter__value" aria-live="polite"><strong>${value}</strong><span>/</span><span>${max}</span></span>
      ${b(1, '›', 'Mais 1')}${big ? b(5, '»', 'Mais 5') : ''}</div>`;
  }

  // ================= condições =================
  const COND_TEXT = Object.fromEntries(((W.DND_RULES && W.DND_RULES.glossary) || []).filter((g) => g.tag === 'Condição').map((g) => [g.term, g.text.slice(1).map((t) => String(t).replace(/\s*Uma campanha é uma série.*$/, ''))]));
  /** Condições que trazem outras junto (regra do livro). */
  const IMPLIES = { Atordoado: ['Incapacitado'], Paralisado: ['Incapacitado'], Petrificado: ['Incapacitado'], Inconsciente: ['Caído', 'Incapacitado'] };
  const SPEED_ZERO = ['Contido', 'Imobilizado', 'Paralisado', 'Petrificado', 'Inconsciente'];

  function condState() {
    const chosen = c.state.conditions;
    const all = new Set(chosen);
    const implied = {};
    for (const n of chosen) for (const x of IMPLIES[n] || []) if (!all.has(x)) (all.add(x), (implied[x] = n));
    return { has: (n) => all.has(n), list: CONDITIONS.filter((n) => all.has(n)), implied };
  }

  // ================= Grandark (item homebrew que desperta com o nível, scripts/content/homebrew.js) =================
  const artOf = (d, item) => (item && d.artifacts ? d.artifacts.find((a) => a.item.uid === item.uid) : null) || null;
  // item com posturas e armadura (Grandark); os outros itens que despertam (Ceifadora do Dio) não têm
  const gdArt = (d) => (d.artifacts || []).find((a) => a.stances.length || a.powers.some((p) => p.armor)) || null;
  const gdState = () => (c.state.grandark && typeof c.state.grandark === 'object' ? c.state.grandark : (c.state.grandark = { stance: '', armor: false }));
  const gdStance = (d) => { const a = gdArt(d); const s = c.state.grandark; return a && s && s.stance ? a.stances.find((x) => x.id === s.stance) || null : null; };
  const gdArmor = (d) => !!(gdArt(d) && c.state.grandark && c.state.grandark.armor);
  // Desperto: guarda a arma que despertou; vale até "Encerrar" ou um descanso
  const gdAwake = (a) => !!(a && c.state.awake === a.def.id);
  const awakeDie = (a) => (gdAwake(a) ? (a.powers.find((p) => p.awaken) || {}).awaken || '' : '');
  const awakeType = (a) => (a.powers.find((p) => p.awaken) || {}).awakeType || '';
  // Despertar Momentâneo: os poderes de nível 5 saem de graça, cada um uma vez
  const freeClimax = (a, p) => !!(a.climax && p.level === 5);
  // Espadas do Highlander (Soberano das Lâminas): { turns, held, total, hit }; 3 juntas disparam, máximo 24
  const bladesOn = (a) => (gdAwake(a) && c.state.blades) || null;
  function addBlades(n, turn) {
    const b = c.state.blades;
    if (!b) return;
    if (turn) {
      if (b.turns >= 3) { c.state.blades = null; persist(); render(); return toast('As espadas do Highlander se apagaram (3 turnos).', 'ok'); }
      b.turns += 1;
      b.hit = false;
    } else b.hit = true;
    const got = Math.min(n, 24 - b.total);
    b.total += got;
    b.held += got;
    const trios = Math.floor(b.held / 3);
    b.held -= trios * 3;
    persist();
    render();
    if (trios) R.damage({ label: 'Espadas do Highlander (' + trios * 3 + ')', expr: trios * 3 + 'd6', type: 'Radiante e Necrótico (metade de cada)', kind: 'dano', notes: ['Cada dado é uma espada, em sequência, em inimigos a até 9 metros; sem jogada de ataque'] });
    else toast('Espadas reunidas: ' + b.held + '/3.', 'ok');
  }
  const bladeButtons = (a) => {
    const b = a.art && bladesOn(a.art);
    return b && !b.hit ? [{ label: 'Acertou: +1 espada', run: () => addBlades(1) }, { label: 'Crítico: +2 espadas', run: () => addBlades(2) }] : [];
  };
  const gdDominion = (d) => gdArmor(d) && gdArt(d).powers.some((p) => p.id === 'dominio');
  const gdAc = (d) => (gdStance(d) ? gdStance(d).ac : 0) + (gdArmor(d) ? 2 : 0);
  // CD dos golpes de cada item: 8 + BP + o maior dos atributos do item (Grandark: Força ou Carisma)
  const artDc = (d, a) => 8 + (a && a.climax ? 3 : d.pb) + Math.max(...((a && a.def.dcAbilities) || ['for', 'car']).map((k) => d.mods[k]));

  /** O que as condições, a exaustão e a carga fazem com a ficha agora (para mostrar e para as rolagens). */
  function condFx(d) {
    const cs = condState();
    const on = (names) => names.filter(cs.has);
    const exh = Number(c.state.exhaustion) || 0;
    let speed = d.speed;
    const speedWhy = [];
    if (exh) {
      speed = Math.max(0, speed - 1.5 * exh);
      speedWhy.push(`Exaustão ${exh}: −${m2(1.5 * exh)} m`);
    }
    const gs = gdStance(d);
    if (gs && gs.speed) {
      speed = Math.max(0, speed + gs.speed);
      speedWhy.push(gs.name + ': −' + m2(-gs.speed) + ' m');
    }
    if (gdDominion(d)) {
      speed += 3;
      speedWhy.push('Domínio da Grandark: +3 m');
    }
    if (d.load && d.load.over && speed > 1.5) {
      speed = 1.5;
      speedWhy.push('acima da carga: no máximo 1,5 m');
    }
    const zero = on(SPEED_ZERO);
    if (zero.length) {
      speed = 0;
      speedWhy.push(zero.join(', ') + ': Deslocamento 0');
    } else if (cs.has('Caído')) speedWhy.push(`Caído: só rasteja (cada metro custa 2) ou se levanta gastando ${m2(Math.floor((speed / 2) / 1.5) * 1.5)} m`);
    const against = { adv: on(['Atordoado', 'Cego', 'Contido', 'Inconsciente', 'Paralisado', 'Petrificado']), dis: on(['Invisível']) };
    const crit = on(['Inconsciente', 'Paralisado']);
    return {
      cs,
      speed,
      speedWhy,
      attackDis: on(['Envenenado', 'Amedrontado', 'Cego', 'Caído', 'Contido']),
      attackAdv: on(['Invisível']),
      checkDis: on(['Envenenado', 'Amedrontado']),
      saveFail: on(['Paralisado', 'Atordoado', 'Inconsciente', 'Petrificado'])[0] || null,
      desSaveDis: cs.has('Contido'),
      against,
      againstProne: cs.has('Caído'),
      crit,
      incap: cs.has('Incapacitado'),
      grappled: cs.has('Imobilizado'),
      resistAll: cs.has('Petrificado'),
    };
  }

  // ================= modificadores automáticos de rolagem =================
  function situational(d, kind, ability, skill) {
    const has = condState().has;
    const adv = [];
    const dis = [];
    let autoFail = null;
    if (kind === 'attack') {
      for (const n of ['Envenenado', 'Amedrontado', 'Cego', 'Caído', 'Contido']) if (has(n)) dis.push(n);
      if (has('Invisível')) adv.push('Invisível');
    }
    if (kind === 'check') {
      for (const n of ['Envenenado', 'Amedrontado']) if (has(n)) dis.push(n);
      if (skill === 'furtividade' && d.stealthDisadvantage) dis.push('armadura');
    }
    if (kind === 'save') {
      if (has('Contido') && ability === 'des') dis.push('Contido');
      const para = ['Paralisado', 'Atordoado', 'Inconsciente', 'Petrificado'].find(has);
      if (para && (ability === 'for' || ability === 'des')) autoFail = para + ': falha automática em salvaguardas de Força e Destreza.';
    }
    if ((kind === 'check' || kind === 'save') && c.state.raging && c.classId === 'barbaro' && ability === 'for') adv.push('Fúria');
    if (kind === 'initiative') {
      if (has('Invisível')) adv.push('Invisível');
      if (has('Incapacitado')) dis.push('Incapacitado');
    }
    if (d.untrainedArmor && (ability === 'for' || ability === 'des')) dis.push('armadura sem treinamento');
    const exh = Number(c.state.exhaustion) || 0;
    return { adv, dis, autoFail, exh: exh ? -2 * exh : 0 };
  }

  function pushLog(entry) {
    c.state.rollLog.push(entry);
    if (c.state.rollLog.length > 40) c.state.rollLog.splice(0, c.state.rollLog.length - 40);
    persist();
  }

  function rollTest(d, { label, base, kind, ability, skill, event, parts, after, step }) {
    const s = situational(d, kind, ability, skill);
    return R.test({ label, bonus: base + s.exh, parts: [...(parts || []), ['Exaustão', s.exh]], adv: s.adv, dis: s.dis, autoFail: s.autoFail, event, kind, after, step: step || (kind === 'attack' ? 'Acerto' : undefined) });
  }

  // ================= vida =================
  function applyDamage(d, amt, withConcentration) {
    const st = c.state;
    let left = amt;
    const tmp = Math.min(st.tempHp || 0, left);
    st.tempHp = (st.tempHp || 0) - tmp;
    left -= tmp;
    st.hp = Math.max(0, st.hp - left);
    if (withConcentration && st.concentration && amt > 0 && st.hp > 0) {
      const dc = Math.min(30, Math.max(10, Math.floor(amt / 2)));
      const name = st.concentration;
      rollTest(d, {
        label: `Concentração (${name}) · CD ${dc}`,
        base: d.saves.find((s) => s.id === 'con').value,
        kind: 'save',
        ability: 'con',
        after: (r) =>
          r.total < dc
            ? [
                {
                  label: 'Encerrar concentração',
                  primary: true,
                  run: () => {
                    st.concentration = null;
                    persist();
                    render();
                    R.hideCard();
                  },
                },
              ]
            : [],
      });
    }
    if (st.hp === 0) {
      st.raging = false;
      st.concentration = null;
    }
  }
  function applyHeal(d, amt) {
    const st = c.state;
    st.hp = Math.min(d.hpMax, Math.max(0, st.hp) + amt);
    if (st.hp > 0) st.deathSaves = { ok: 0, fail: 0 };
  }
  function healSelf(d, amount) {
    applyHeal(d, amount);
    persist();
    render();
    toast(`+${amount} PV`, 'ok');
  }

  // ================= ataques =================
  function weaponAttack(d, w, item) {
    const finesse = w.properties.some((p) => /^Acuidade/.test(p));
    const ranged = w.range === 'distancia';
    const ov = (item && item.attack) || {};
    let ab = ranged ? 'des' : 'for';
    if (finesse && d.mods.des > d.mods.for) ab = 'des';
    const monkWeapon = c.classId === 'monge' && !ranged && (w.category === 'simples' || w.properties.some((p) => /^Leve/.test(p)));
    if (monkWeapon && d.mods.des > d.mods[ab]) ab = 'des';
    // Pacto da Lâmina: a arma vinculada tem proficiência e pode usar Carisma no ataque e no dano
    const pact = !!(item && item.pact) && hasPactBlade() && w.range === 'corpo';
    if (pact && d.mods.car >= d.mods[ab]) ab = 'car';
    if (ov.ability) ab = ov.ability;
    const mod = d.mods[ab];
    const prof = ov.prof === 'sim' ? true : ov.prof === 'nao' ? false : pact || !!(artOf(d, item) && artOf(d, item).def.proficient) || CH.weaponProficient(d.weaponTraining, w);
    // Grandark: o bônus mágico vem do estágio (nível do personagem); a Postura Ofensiva soma no dano
    const art = artOf(d, item);
    const bonus = Math.max(Number(item && item.bonus) || 0, art ? art.bonus : 0);
    const stanceDmg = art && gdStance(d) ? gdStance(d).dmg : 0;
    const styles = d.featIds || [];
    const styleAtk = styles.includes('arquearia') && ranged ? 2 : 0;
    const twoHanded = w.properties.some((p) => /^Duas Mãos/.test(p));
    const versatile = (w.properties.find((p) => /^Versátil/.test(p)) || '').match(/\((\d+d\d+)\)/);
    let die = w.damage;
    if (monkWeapon) {
      const ma = d.progression['Artes Marciais'];
      if (ma && Number(ma.split('d')[1]) > Number(die.split('d')[1] || 0)) die = ma;
      if (ma && versatile && Number(ma.split('d')[1]) > Number(versatile[1].split('d')[1])) versatile[1] = ma;
    }
    const rageDmg = c.state.raging && c.classId === 'barbaro' && ab === 'for' && !ranged ? Number(String(d.progression['Dano da Fúria'] || '+2').replace('+', '')) : 0;
    const duel = styles.includes('duelismo') && !ranged && !twoHanded ? 2 : 0;
    const gwf = styles.includes('combate-com-armas-grandes') && !ranged && (twoHanded || !!versatile);
    // Combate com Armas de Arremesso: +2 no dano do ataque à distância com arma de Arremesso
    const throwStyle = styles.includes('combate-com-armas-de-arremesso') && w.properties.some((p) => /^Arremesso/.test(p));
    const thrown = throwStyle && ranged ? 2 : 0;
    if (ov.die) die = ov.die;
    const extraAtk = Number(ov.atkBonus) || 0;
    const extraDmg = Number(ov.dmgBonus) || 0;
    return {
      key: 'w:' + (item ? item.uid : w.id),
      name: ov.name || (item && item.name) || w.name,
      type: ov.damageType || w.damageType,
      extra: ov.extraDice ? { dice: ov.extraDice, type: ov.extraType || '' } : null,
      notes: [pact ? 'Arma do pacto: dano pode ser Necrótico, Psíquico ou Radiante' : '', ov.notes, throwStyle && !ranged ? 'Arremesso: +2 no dano ao arremessar' : ''].filter(Boolean).join(' · '),
      pact,
      edited: Object.values(ov).some((v) => v !== '' && v != null && v !== 0),
      w,
      item,
      ab,
      prof,
      bonus,
      styleAtk,
      extraAtk,
      atk: mod + (prof ? d.pb : 0) + bonus + styleAtk + extraAtk,
      die,
      versatile: versatile ? versatile[1] : null,
      dmgFlat: mod + bonus + rageDmg + duel + thrown + extraDmg + stanceDmg,
      extraDmg,
      stanceDmg,
      art,
      duel,
      thrown,
      gwf,
      rageDmg,
      ammo: INV.ammoFor(c, w),
      usesAmmo: w.properties.some((p) => /^Munição/.test(p)),
      mastery: c.weaponMasteries.includes(w.id) ? w.mastery : null,
    };
  }

  const hasPactBlade = () => c.invocations.includes('pacto-da-lamina');

  /** Ataque criado pelo jogador (arma natural, item mágico, ataque improvisado...). */
  function customAttack(d, x) {
    const ab = x.ability || 'for';
    const prof = x.prof !== 'nao';
    const flat = (x.addMod === false ? 0 : d.mods[ab]) + (Number(x.dmgBonus) || 0);
    return {
      key: 'c:' + x.uid,
      custom: x,
      name: x.name || 'Ataque',
      type: x.damageType || '',
      extra: x.extraDice ? { dice: x.extraDice, type: x.extraType || '' } : null,
      notes: x.notes || '',
      w: { name: x.name, properties: x.finesse ? ['Acuidade'] : [], range: x.ranged ? 'distancia' : 'corpo', damageType: x.damageType || '' },
      item: null,
      ab,
      prof,
      bonus: 0,
      styleAtk: 0,
      extraAtk: Number(x.atkBonus) || 0,
      atk: d.mods[ab] + (prof ? d.pb : 0) + (Number(x.atkBonus) || 0),
      die: x.die || '1d4',
      versatile: null,
      dmgFlat: flat,
      extraDmg: Number(x.dmgBonus) || 0,
      duel: 0,
      gwf: false,
      rageDmg: 0,
      ammo: null,
      usesAmmo: false,
      mastery: null,
    };
  }

  /** Pacto da Lâmina: escolhe qual arma corpo a corpo do Equipamento é a arma vinculada (uma por vez). */
  function pactPicker() {
    const melee = c.items.map((it, i) => ({ it, i, w: INV.weapons(c).find((x) => x.item === it) })).filter((x) => x.w && x.w.data.range === 'corpo' && x.it.carried !== false);
    return html`<label class="toggle" title="Pacto da Lâmina: a arma vinculada tem proficiência e usa Carisma no ataque e no dano">Arma do pacto
      <select data-pact-weapon>${[html`<option value="">nenhuma</option>`, ...melee.map(({ it, i }) => html`<option value="${i}" ${raw(it.pact ? 'selected' : '')}>${it.name}</option>`)]}</select></label>`;
  }

  /** Linhas da aba Ataques: armas que o personagem tem consigo + ataques próprios. */
  function attackRows(d) {
    return [...INV.weapons(c).filter((x) => x.item.carried !== false).map(({ item, data }) => weaponAttack(d, data, item)), ...c.customAttacks.map((x) => customAttack(d, x))];
  }
  const attackByKey = (d, key) => attackRows(d).find((a) => a.key === key) || null;

  /**
   * Ataque Desarmado: dano normal (1 + Força), Artes Marciais do Monge, Combate Desarmado (1d6 + For, 1d8 sem arma nem
   * Escudo empunhados) e Valentão de Taverna (1d4 + For); fica o de maior média. Valentão também rola de novo o 1.
   */
  /** Arma que desperta vestida nas mãos (Vembrassa) ou que vale também para socos (Vajra): só quando empunhada. */
  const unarmedArts = (d) => (d.artifacts || []).filter((a) => a.def.unarmed && a.item.equipped);
  function unarmedAttack(d) {
    const gear = unarmedArts(d).filter((a) => a.def.unarmed === 'bonus');
    const magic = Math.max(0, ...gear.map((a) => a.bonus));
    const has = (id) => (d.featIds || []).includes(id);
    const monk = c.classId === 'monge';
    const ab = monk && d.mods.des > d.mods.for ? 'des' : 'for';
    const rage = c.state.raging && c.classId === 'barbaro' && ab === 'for' ? Number(String(d.progression['Dano da Fúria'] || '+2').replace('+', '')) : 0;
    const avg = (die) => { const [n, s] = die.split('d').map(Number); return (n * (s + 1)) / 2; };
    const armed = !!c.shield || INV.weapons(c).some((x) => x.item.equipped && !gear.some((a) => a.item.uid === x.item.uid));
    const opts = [];
    if (monk) opts.push({ die: d.progression['Artes Marciais'] || '1d6', mod: d.mods[ab], src: 'Artes Marciais' });
    if (has('combate-desarmado')) opts.push({ die: armed ? '1d6' : '1d8', mod: d.mods.for, src: 'Combate Desarmado' });
    if (has('valentao-de-taverna')) opts.push({ die: '1d4', mod: d.mods.for, src: 'Valentão de Taverna' });
    const best = opts.sort((x, y) => avg(y.die) + y.mod - (avg(x.die) + x.mod))[0] || null;
    const die = best ? best.die : null;
    const flat = (best ? best.mod : 1 + d.mods.for) + rage + magic;
    const notes = [];
    if (magic) notes.push(gear[0].def.name + ' +' + magic);
    const used = (src) => (best && best.src === src ? best.die + ' + For; ' : '');
    if (has('combate-desarmado')) notes.push('Combate Desarmado: ' + used('Combate Desarmado') + (armed ? '1d8 sem arma nem Escudo empunhados; ' : '') + '1d4 em quem você Imobiliza, no início do turno');
    if (has('valentao-de-taverna')) notes.push('Valentão de Taverna: ' + used('Valentão de Taverna') + 'o 1 no dado de dano rola de novo; Empurrar 1,5 m (1×/turno, na ação Atacar)');
    // Desperto com arma que vale no Ataque Desarmado (Vajra, Vembrassa): o dado extra entra aqui também
    const awk = unarmedArts(d).find(gdAwake);
    if (awk) notes.push('Desperto: +' + awakeDie(awk) + ' ' + awakeType(awk));
    return { name: 'Ataque Desarmado', ab, atk: d.mods[ab] + d.pb + magic, die, reroll1: !!die && has('valentao-de-taverna'), notes, expr: (die ? die + plusFlat(flat) : String(Math.max(0, flat))) + (awk ? '+' + awakeDie(awk) : '') };
  }

  const damageExpr = (a, twoHands) => (twoHands && a.versatile ? a.versatile : a.die) + plusFlat(a.dmgFlat) + (a.extra ? '+' + a.extra.dice : '');

  /** Dádiva do Ataque Irresistível: com 20 no d20, soma o valor do atributo aumentado pela Dádiva. */
  function devastate(d, nat20, expr, notes) {
    if (!nat20 || !d.devastating) return expr;
    notes.push('Golpe Devastador +' + d.devastating.bonus + ' (' + ABBR[d.devastating.ability] + ')');
    return expr + '+' + d.devastating.bonus;
  }

  /** Ataque Furtivo: "com uma arma com Acuidade ou uma arma à Distância". */
  const sneakWeapon = (a) => c.classId === 'ladino' && (a.w.range === 'distancia' || a.w.properties.some((p) => /^Acuidade/.test(p)));
  /** Lembretes de talentos no dano de um ataque (tipo de dano, crítico). */
  function featDamageNotes(d, type, crit, melee, unarmed) {
    const has = (id) => d.featIds.includes(id);
    const t = String(type || '');
    const out = [];
    if (has('esmagador') && /Contundente/i.test(t)) out.push('Esmagador: empurrar 1,5 m (1×/turno)' + (crit ? '; crítico: ataques contra o alvo com Vantagem até o seu próximo turno' : ''));
    if (has('perfurador') && /Perfurante/i.test(t)) out.push('Perfurador: jogar de novo um dado de dano (1×/turno)' + (crit ? '; crítico: +1 dado de dano' : ''));
    if (has('talhador') && /Cortante/i.test(t)) out.push('Talhador: −3 m de Deslocamento no alvo (1×/turno)' + (crit ? '; crítico: alvo com Desvantagem nos ataques até o seu próximo turno' : ''));
    if (has('atacante-selvagem') && !unarmed) out.push('Atacante Selvagem: jogar os dados da arma duas vezes e ficar com uma (1×/turno)');
    if (has('mestre-em-armas-grandes') && crit && melee) out.push('Mestre em Armas Grandes: ataque com a mesma arma como Ação Bônus');
    return out;
  }

  function rollWeaponDamage(d, a, crit, twoHands, opts) {
    const notes = [];
    const wantSneak = (opts && opts.sneak) || sneakArmed;
    let expr = devastate(d, crit, damageExpr(a, twoHands), notes);
    if (a.rageDmg) notes.push('Fúria +' + a.rageDmg);
    if (a.duel) notes.push('Duelismo +2');
    if (a.thrown) notes.push('Armas de Arremesso +2');
    if (a.bonus) notes.push('Arma +' + a.bonus);
    if (a.extraDmg) notes.push('Bônus editado ' + plusFlat(a.extraDmg));
    if (a.stanceDmg) notes.push((gdStance(d) ? gdStance(d).name : 'Postura') + ' +' + a.stanceDmg);
    if (a.art && gdArmor(d)) notes.push('Armadura de Grandark ativa' + (gdDominion(d) ? ': ataque extra com Grandark como Ação Bônus (Domínio)' : ''));
    const awake = a.art ? awakeDie(a.art) : '';
    if (awake) {
      expr += '+' + awake;
      notes.push('Desperto: +' + awake + ' ' + awakeType(a.art));
    }
    if (a.extra) notes.push('Dano extra ' + a.extra.dice + (a.extra.type ? ' ' + a.extra.type : ''));
    if (a.notes) notes.push(a.notes);
    let rerender = false;
    if (wantSneak && c.classId === 'ladino') {
      if (!sneakWeapon(a)) notes.push('Ataque Furtivo não entrou: precisa de arma com Acuidade ou à Distância');
      else if (sneakUsed) notes.push('Ataque Furtivo não entrou: já usado neste turno');
      else {
        expr += '+' + d.progression['Ataque Furtivo'];
        notes.push('Ataque Furtivo ' + d.progression['Ataque Furtivo']);
        sneakArmed = false;
        sneakUsed = true;
        rerender = true;
      }
    }
    notes.push(...featDamageNotes(d, a.type, crit, a.w.range === 'corpo'));
    if (a.gwf && (twoHands || !a.versatile)) notes.push('Armas Grandes: 1 e 2 contam como 3');
    R.damage({ label: 'Dano · ' + a.name, expr, crit, min: a.gwf && (twoHands || !a.versatile) ? 3 : 0, notes, type: a.type, kind: 'dano', step: twoHands ? 'Dano (duas mãos)' : undefined });
    if (rerender) render();
  }

  /** Ataque Furtivo depois do teste: confere arma, Desvantagem e "uma vez por turno". */
  function sneakButtons(d, a, r) {
    if (c.classId !== 'ladino' || sneakArmed || !sneakWeapon(a)) return [];
    const dice = d.progression['Ataque Furtivo'];
    if (sneakUsed) return [{ label: 'Ataque Furtivo já usado', run: () => R.info('Ataque Furtivo', html`<p>Uma vez por turno. Use "Novo turno" no quadro de ataques quando começar outro turno.</p>`) }];
    if (r.mode === 'desvantagem') return [{ label: 'Sem Ataque Furtivo (Desvantagem)', run: () => R.info('Ataque Furtivo', html`<p>Sem Vantagem, o Ataque Furtivo exige um aliado a até 1,5 m do alvo <strong>e</strong> que você não tenha Desvantagem na jogada de ataque.</p>`) }];
    return [{ label: `Dano + Ataque Furtivo (${dice})${r.mode === 'vantagem' ? '' : ' · com aliado a 1,5 m do alvo'}`, run: () => rollWeaponDamage(d, a, r.nat20, false, { sneak: true }) }];
  }

  /** Destruição Divina: depois de acertar com arma corpo a corpo ou Ataque Desarmado, se a magia estiver na lista. */
  function smiteButton(d, r) {
    if (!castable(d).some((x) => x.s.id === 'destruicao-divina')) return [];
    return [{ label: 'Destruição Divina', run: () => openDialog({ type: 'smite', crit: !!r.nat20, level: null, fiend: false }) }];
  }
  /** Golpe Divino, Ataque Primal, Assassino de Colossos: dano extra 1×/turno depois de acertar com arma (escolha de classe). */
  function strikeButtons(d, r) {
    return (d.classStrikes || []).map((s) => {
      const n = s.upgrade && c.level >= s.upgrade ? 2 : 1;
      const notes = ['Uma vez por turno'].concat(s.name === 'Assassino de Colossos' ? ['Só contra criatura abaixo do máximo de PV'] : []).concat(s.type ? ['Tipo à sua escolha: ' + s.type] : []);
      return { label: s.name + ' (' + n + 'd8)', run: () => R.damage({ label: s.name, expr: n + 'd8', crit: !!r.nat20, kind: 'dano', type: /,| ou /.test(s.type) ? '' : s.type, notes }) };
    });
  }
  /** Na característica que pede escolha (Golpes Abençoados, Estudioso da Guerra...): o que foi escolhido. */
  function featureChoiceNote(f) {
    const chs = CH.classChoiceList(c).filter((ch) => ch.label.split(':')[0] === f.name);
    if (!chs.length) return '';
    const show = (ch) => {
      const v = c.classChoices[ch.id];
      if (Array.isArray(v)) return v.map((x) => (ch.spells ? (spellById(x) || {}).name : (CORE.SKILLS.find((k) => k.id === x) || {}).name) || x).join(', ');
      if (!v) return '';
      if (ch.feat) return ((W.DND_FEATS || []).find((x) => x.id === v) || {}).name || v;
      return ((ch.options || []).find((o) => o.id === v) || {}).label || v;
    };
    return chs.map((ch) => (show(ch) ? html`<p class="small ok"><strong>Sua escolha${chs.length > 1 ? ' (' + ch.label.split(': ')[1] + ')' : ''}:</strong> ${show(ch)}</p>` : html`<p class="small bad">Escolha pendente: use o botão Escolhas no topo da ficha.</p>`));
  }
  const freeSmite = (d) => c.classId === 'paladino' && c.level >= 2;

  function rollWeaponAttack(d, a, event) {
    if (a.usesAmmo) {
      if (!a.ammo || a.ammo.qty <= 0) return toast('Sem munição para ' + a.name + '.', 'err');
      a.ammo.qty -= 1;
      persist();
    }
    rollTest(d, {
      label: a.name,
      base: a.atk,
      kind: 'attack',
      ability: a.ab,
      event,
      parts: [[ABBR[a.ab], d.mods[a.ab]], ['Proficiência', a.prof ? d.pb : 0], ['Arma mágica', a.bonus], ['Arquearia', a.styleAtk], ['Bônus editado', a.extraAtk]],
      after: (r) => [
        { label: r.nat20 ? 'Dano crítico' : 'Rolar dano', primary: true, run: () => rollWeaponDamage(d, a, r.nat20, false) },
        ...(a.versatile ? [{ label: 'Dano (duas mãos)', run: () => rollWeaponDamage(d, a, r.nat20, true) }] : []),
        ...sneakButtons(d, a, r),
        ...(a.w.range === 'corpo' ? smiteButton(d, r) : []),
        ...strikeButtons(d, r),
        ...(a.art ? a.art.powers.filter((p) => p.onHit).map((p) => ({ label: p.title + ' (' + p.cost + ' Energia)', run: () => gdUse(CH.derive(c), a.art.def.id + ':' + p.id) })) : []),
        ...bladeButtons(a),
        ...(a.mastery ? [{ label: 'Maestria: ' + a.mastery, run: () => R.info(a.mastery, html`<p><strong>${a.mastery}.</strong> ${masteryText(a.mastery)}</p>`) }] : []),
      ],
    });
    if (a.usesAmmo) render();
  }
  function masteryText(name) {
    const m = (W.DND_EQUIPMENT.masteries || []).find((x) => x.name === name);
    return m ? [].concat(m.text || []).join(' ') : '';
  }

  // ================= magias =================
  const extraOf = (src) => (String(src).startsWith('extra:') ? c.extraSpells.find((x) => x.uid === src.slice(6)) || null : null);
  const needsSlot = (src) => src === 'classe' || src === 'Descobertas Mágicas' || (extraOf(src) || {}).mode === 'espaco';
  /** Magia escolhida por característica (Arcana Mística, Maestria de Magias, Assinatura Mágica...) e os usos grátis dela. */
  const classSpellOf = (d, s, src) => (d.classSpells || []).find((x) => x.id === s.id && x.src === src) || null;
  const classFreeLeft = (x) => (x && (x.free === 'longo' || x.free === 'curto') ? ((c.state.classFree || {})[x.key] ? 0 : 1) : null);

  /**
   * Magias que vêm de talentos: cada Iniciado em Magia (com a lista e o atributo escolhidos) e as magias de
   * Tocado Por Fadas, Tocado Pelas Sombras, Telepático e Telecinético (atributo = o aumentado pelo talento).
   */
  function featSpellSources(d) {
    const out = [];
    const best = () => ['int', 'sab', 'car'].sort((a, b) => d.mods[b] - d.mods[a])[0];
    for (const fi of CH.featInstances(c)) {
      const ch = c.featChoices[fi.key] || {};
      if (fi.id === 'iniciado-em-magia') {
        const list = CH.initiateList(c, fi) || 'Mago';
        const others = CH.featInstances(c).filter((x) => x.id === fi.id).length > 1;
        out.push({ src: 'Iniciado em Magia' + (others ? ' (' + list + ')' : ''), ab: ch.ability || CH.INITIATE_LISTS[list] || 'int', ids: [...(ch.cantrips || []), ...(ch.spell || [])] });
      } else if (CH.FEAT_FIXED_SPELL[fi.id]) {
        const lc = fi.level ? c.levelChoices[fi.level] : null;
        const ab = lc && lc.asi && Object.keys(lc.asi)[0];
        const f = W.DND_FEATS.find((x) => x.id === fi.id);
        out.push({ src: f ? f.name : fi.id, ab: ab || best(), ids: [ch.spell, CH.FEAT_FIXED_SPELL[fi.id]].filter(Boolean) });
      }
    }
    return out;
  }

  /** Resumo das escolhas de um talento no cartão (uma linha por vez que foi adquirido). */
  function featChoiceNote(d, id) {
    const sk = (x) => (d.skills.find((s) => s.id === x) || {}).name || '?';
    const sp = (x) => (spellById(x) || {}).name || '?';
    const lines = CH.featInstances(c)
      .filter((fi) => fi.id === id)
      .map((fi) => {
        const ch = c.featChoices[fi.key] || {};
        if (id === 'especialista-em-pericia') return ch.skill || ch.expertise ? `Proficiência em ${ch.skill ? sk(ch.skill) : '—'}; Especialização em ${ch.expertise ? sk(ch.expertise) : '—'}.` : '';
        if (id === 'mente-agucada') return ch.skill ? `Conhecimento Vasto: ${sk(ch.skill)}${d.skills.find((s) => s.id === ch.skill).expertise ? ' (Especialização)' : ''}.` : '';
        if (id === 'adepto-elemental') return ch.damage ? `Domínio Elemental: ${ch.damage}; aplicado ao dano das magias desse tipo.` : '';
        if (id === 'iniciado-em-magia') return `Lista de ${CH.initiateList(c, fi) || 'Mago'}: ${[...(ch.cantrips || []), ...(ch.spell || [])].map(sp).join(', ') || 'magias a escolher'}.`;
        if (CH.FEAT_FIXED_SPELL[id]) return `Na lista de magias: ${[ch.spell, CH.FEAT_FIXED_SPELL[id]].filter(Boolean).map(sp).join(' e ')}.`;
        return '';
      })
      .filter(Boolean);
    return lines.length ? html`<p class="feat-auto"><strong>Escolhido:</strong> ${lines.join(' · ')}</p>` : '';
  }

  function castable(d) {
    const list = [];
    // magias sempre preparadas da subclasse: não contam no limite; se o jogador também preparou, aparece uma vez só
    const always = new Set(d.subclassSpells.spells.map((x) => x.id));
    for (const id of always) list.push({ s: spellById(id), src: 'subclasse' });
    for (const id of c.cantrips) if (!always.has(id)) list.push({ s: spellById(id), src: 'classe' });
    for (const id of c.spells) if (!always.has(id)) list.push({ s: spellById(id), src: 'classe' });
    for (const n of d.speciesCantrips) list.push({ s: spellByName(n), src: 'espécie' });
    for (const fs of featSpellSources(d)) for (const id of fs.ids) list.push({ s: spellById(id), src: fs.src });
    for (const x of c.extraSpells) list.push({ s: spellById(x.id), src: 'extra:' + x.uid, extra: x });
    for (const x of d.classSpells || []) list.push({ s: spellById(x.id), src: x.src, cls: x });
    const seen = new Set();
    return list
      .filter((x) => x.s && !seen.has(x.s.id + x.src) && seen.add(x.s.id + x.src))
      .sort((a, b) => a.s.level - b.s.level || a.s.name.localeCompare(b.s.name));
  }
  const srcLabel = (x) => (x.extra ? x.extra.source || 'outra fonte' : x.src === 'subclasse' ? 'sempre preparada' : x.sp && classFreeLeft(CH.classSpells(c).find((y) => y.id === x.sp.id && y.src === x.src)) === 0 ? x.src + ', usada' : x.src);

  function spellAbilityFor(d, src) {
    const ex = extraOf(src);
    if (ex) return ex.ability || 'car';
    if ((src === 'classe' || src === 'subclasse' || (d.classSpells || []).some((x) => x.src === src)) && d.spellcasting) return d.spellcasting.ability;
    const fs = featSpellSources(d).find((x) => x.src === src);
    if (fs) return fs.ab;
    return ['int', 'sab', 'car'].sort((a, b) => d.mods[b] - d.mods[a])[0];
  }

  /** Números do conjurador para a ficha de criatura das magias de invocação (DND_SUMMON.forCaster). */
  function casterFor(d, src) {
    const ab = spellAbilityFor(d, src);
    const mod = d.mods[ab];
    return { attack: d.pb + mod, dc: 8 + d.pb + mod, pb: d.pb, mod, who: ABBR[ab] };
  }

  /** Fichas de criatura de uma característica (feras do Companheiro Primal), com os números do guardião. */
  function featureCreatures(f, d, level) {
    if (!f.creatures) return '';
    const companion = { ...casterFor(d, 'classe'), mod: d.mods.sab, level };
    const S = W.DND_SUMMON;
    return f.creatures.map((x) => {
      const hp = firstInt(S ? S.forCompanion(x, companion).pv : x.pv);
      return html`${creatureBlock(x, { companion })}${hp ? html`<p class="no-print"><button class="btn btn--sm" type="button" data-comp-track="${x.name}" data-hp="${hp}" data-source="${f.name}">Acompanhar PV (${hp})</button></p>` : ''}`;
    });
  }

  function availableSlots(d) {
    const sc = d.spellcasting;
    if (!sc) return [];
    if (sc.pact) return [{ level: sc.pact.level, left: sc.pact.count - c.state.pactUsed, pact: true }];
    return sc.slots.map((n, i) => ({ level: i + 1, left: n - (c.state.slotsUsed[i + 1] || 0) }));
  }

  /**
   * Bônus fixos no dano de magia que vêm de características:
   * Conjuração Poderosa (Golpes Abençoados do Clérigo, Fúria Elemental do Druida): + mod. de Sabedoria no dano dos truques da classe;
   * Afinidade Elemental (Feitiçaria Dracônica 6): "ao conjurar uma magia que cause dano do tipo associado [...] pode adicionar seu modificador de Carisma a uma jogada de dano dessa magia".
   */
  function spellDamageBonus(d, s, src, info) {
    if (info.heal || !info.damageType) return { potent: 0, affinity: 0, bonus: 0 };
    const ab = spellAbilityFor(d, src);
    const potent = d.potentCantrips && s.level === 0 && src === 'classe' && d.mods[ab] ? d.mods[ab] : 0;
    const fold = (x) => String(x || '').normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();
    const affinity = (d.classResist || []).some((t) => fold(t) === fold(info.damageType)) && d.mods.car ? d.mods.car : 0;
    return { potent, affinity, bonus: potent + affinity };
  }
  const withBonus = (expr, b) => (b ? expr + (b > 0 ? '+' : '') + b : expr);

  function runSpellEffect(d, s, src, slotLevel, event) {
    const info = AUTO.analyze(s);
    const ab = spellAbilityFor(d, src);
    const atkBonus = d.mods[ab] + d.pb;
    const dc = 8 + d.pb + d.mods[ab];
    const { potent, affinity, bonus } = spellDamageBonus(d, s, src, info);
    const expr = AUTO.effectExpr(s, info, c.level, slotLevel || s.level, d.mods[ab]) + (bonus ? (bonus > 0 ? '+' : '') + bonus : '');
    const title = s.name + (slotLevel && slotLevel > s.level ? ` (${slotLevel}º círculo)` : '');
    // Adepto Elemental: "ignoram a Resistência a dano do tipo escolhido [...] pode tratar qualquer 1 em um dado de dano como um 2"
    const adept = !info.heal && info.damageType && CH.featInstances(c).some((fi) => fi.id === 'adepto-elemental' && String((c.featChoices[fi.key] || {}).damage || '').toLowerCase() === String(info.damageType).toLowerCase());
    const effect = (crit) => ({
      label: info.heal ? 'Rolar cura' : crit ? 'Dano crítico' : 'Rolar dano',
      primary: true,
      run: () =>
        R.damage({
          label: title,
          expr: info.heal ? expr : devastate(d, crit, expr, []),
          crit: !!crit,
          min: adept ? 2 : 0,
          kind: info.heal ? 'cura' : 'dano',
          type: info.damageType,
          notes: (adept ? ['Adepto Elemental: 1 conta como 2; ignora Resistência a dano ' + info.damageType] : []).concat(potent ? ['Conjuração Poderosa +' + potent] : []).concat(affinity ? ['Afinidade Elemental ' + (affinity > 0 ? '+' : '') + affinity + ' (Carisma)'] : []).concat(info.save ? ['Salvaguarda de ' + ABBR[info.save] + ' CD ' + dc + (/metade/.test(s.text.join(' ')) ? ' (metade em sucesso)' : '')] : []).concat(crit && !info.heal && d.devastating ? ['Golpe Devastador +' + d.devastating.bonus + ' (' + ABBR[d.devastating.ability] + ')'] : []),
          after: info.heal ? (total) => [{ label: 'Curar a mim', run: () => healSelf(CH.derive(c), total) }] : null,
        }),
    });
    if (info.attack) {
      rollTest(d, { label: title, base: atkBonus, kind: 'attack', ability: ab, event, step: 'Ataque mágico', parts: [[ABBR[ab], d.mods[ab]], ['Proficiência', d.pb]], after: (r) => (expr ? [effect(r.nat20)] : []) });
    } else if (expr) {
      effect(false).run();
    } else {
      R.info(title, html`${info.save ? html`<p><strong>Salvaguarda de ${ABBR[info.save]} · CD ${dc}</strong></p>` : ''}<p>${s.castingTime} · ${s.range} · ${s.duration}</p>`);
    }
  }

  function castSpell(d, s, src, slot, ritual, event) {
    const st = c.state;
    const ex = extraOf(src);
    if (s.level > 0 && !ritual && needsSlot(src)) {
      if (!slot) return toast('Sem espaços de magia disponíveis.', 'err');
      if (slot.pact) st.pactUsed += 1;
      else st.slotsUsed[slot.level] = (st.slotsUsed[slot.level] || 0) + 1;
    }
    const cs = classSpellOf(CH.derive(c), s, src);
    if (cs && classFreeLeft(cs) != null && !ritual) {
      if (!classFreeLeft(cs)) return toast(`${s.name} (${src}) já foi usada até o próximo ${cs.free === 'curto' ? 'Descanso Curto ou Longo' : 'Descanso Longo'}.`, 'err');
      st.classFree = { ...(st.classFree || {}), [cs.key]: 1 };
    }
    if (ex && ex.mode === 'usos' && !ritual) {
      if ((ex.used || 0) >= (ex.max || 1)) return toast(`Sem usos de ${s.name} até o próximo ${RECHARGE[ex.recharge] || 'descanso'}.`, 'err');
      ex.used = (ex.used || 0) + 1;
    }
    if (s.concentration) {
      const prev = st.concentration;
      st.concentration = s.name;
      if (prev && prev !== s.name) toast(`Concentração em ${prev} encerrada.`);
    }
    persist();
    render();
    runSpellEffect(CH.derive(c), s, src, slot ? slot.level : s.level, event);
  }

  function setItemState(it, to) {
    it.equipped = to === 'uso';
    it.carried = to !== 'guardado';
  }

  /** Escolha que muda o máximo de PV (Vigoroso, aumento de Constituição...) soma a diferença aos PV atuais (decisão de 18/12). */
  function withHpSync(fn) {
    const before = CH.derive(c).hpMax;
    const changed = fn();
    if (changed && c.state.hp != null) {
      const after = CH.derive(c).hpMax;
      const delta = after - before;
      if (delta) {
        c.state.hp = Math.max(0, Math.min(after, c.state.hp + delta));
        toast((delta > 0 ? '+' : '') + delta + ' PV máximos e atuais (agora ' + c.state.hp + '/' + after + ').', 'ok');
      }
    }
    return changed;
  }

  // ================= consumíveis =================
  function useConsumable(d, i) {
    const it = c.items[i];
    const info = INV.consumable(it);
    if (!info || it.qty <= 0) return;
    if (info.charges) {
      const left = (it.charges == null ? info.charges : it.charges) - 1;
      if (left <= 0) {
        it.qty -= 1;
        it.charges = it.qty > 0 ? info.charges : 0;
      } else it.charges = left;
    } else it.qty -= 1;
    const dc = 8 + d.mods.des + d.pb;
    const notes = [info.action ? info.action : '', info.save ? 'Salvaguarda de ' + ABBR[info.save] + ' CD ' + dc + (info.range ? ' · alcance ' + info.range : '') : '', info.note || ''].filter(Boolean);
    if (info.heal) R.damage({ label: it.name, expr: info.heal, kind: 'cura', notes, after: (total) => [{ label: 'Curar a mim', primary: true, run: () => healSelf(CH.derive(c), total) }] });
    else if (info.damage) R.damage({ label: it.name, expr: info.damage, kind: 'dano', type: info.type, notes });
    else R.info(it.name, html`<p>${notes.join(' · ') || 'Item usado.'}</p><p class="muted">Restam ${it.qty}${info.charges && it.qty ? ' (' + it.charges + ' usos no atual)' : ''}.</p>`);
    persist();
    render();
  }

  // ================= render =================
  function render() {
    const open = new Set($$('#app details[open][data-key]').map((x) => x.dataset.key));
    const focusKey = document.activeElement && document.activeElement.dataset ? document.activeElement.dataset.focusKey : null;
    const d = CH.derive(c);
    const st = c.state;
    if (st.hp == null) st.hp = d.hpMax;
    const pending = CHO.pendingSections(c);
    const roll = (attrs, inner, title) => html`<button type="button" class="roll" ${raw(attrs)} title="${title || 'Rolar'} (Shift: Vantagem · Ctrl: Desvantagem)">${inner}</button>`;
    const fx = condFx(d);
    const acFx = [
      fx.against.adv.length ? html`<span class="fx-line bad">Ataques contra você: Vantagem (${fx.against.adv.join(', ')})</span>` : '',
      fx.againstProne && !fx.against.adv.length ? html`<span class="fx-line bad">Caído: Vantagem contra você a até 1,5 m; Desvantagem de longe</span>` : '',
      fx.against.dis.length ? html`<span class="fx-line ok">Ataques contra você: Desvantagem (Invisível)</span>` : '',
      fx.crit.length ? html`<span class="fx-line bad">Acerto a até 1,5 m é crítico (${fx.crit.join(', ')})</span>` : '',
      gdStance(d) && gdStance(d).ac ? html`<span class="fx-line ${gdStance(d).ac > 0 ? 'ok' : 'bad'}">${gdStance(d).name}: CA ${plusFlat(gdStance(d).ac)}</span>` : '',
      gdArmor(d) ? html`<span class="fx-line ok">Armadura de Grandark: CA +2 <button class="btn btn--sm btn--ghost no-print" type="button" data-act="gd-armor-end">Encerrar</button></span>` : '',
      ...(d.artifacts || []).filter(gdAwake).map((a) => html`<span class="fx-line ok">Desperto: +${awakeDie(a)} ${awakeType(a)} com a ${a.def.name} (${a.climax ? 'só neste turno' : '1 minuto'}) <button class="btn btn--sm btn--ghost no-print" type="button" data-act="awake-end">Encerrar</button></span>`),
      st.parry ? html`<span class="fx-line ok">Aparar: CA +${d.pb} até o início do seu turno <button class="btn btn--sm btn--ghost no-print" type="button" data-act="parry-end">Encerrar</button></span>` : '',
    ].filter(Boolean);
    const status = st.concentration || fx.cs.list.length || st.exhaustion || acFx.length;

    setHTML($('#app'), html`
      <header class="sheet-bar no-print">
        <div class="tab-nav" role="tablist" aria-label="Páginas da ficha">
          ${TABS.map(([id, label]) => html`<button type="button" role="tab" id="tab-${id}" aria-controls="panel-${id}" aria-selected="${activeTab === id}" tabindex="${activeTab === id ? 0 : -1}" class="tab-btn ${activeTab === id ? 'is-active' : ''}" data-tab="${id}">${label}</button>`)}
        </div>
        <div class="btn-row">
          ${c.level < 20 ? html`<button class="btn btn--primary" type="button" data-act="levelup">Subir para o nível ${c.level + 1}</button>` : ''}
          <button class="btn" type="button" data-act="choices">Escolhas${pending.length ? html` <span class="badge">${pending.length}</span>` : ''}</button>
          <button class="btn" type="button" data-act="short">Descanso Curto</button>
          <button class="btn" type="button" data-act="long">Descanso Longo</button>
          <details class="menu"><summary class="btn btn--ghost">Mais</summary><div class="menu__list">
            <a class="btn btn--ghost" href="criador.html?id=${encodeURIComponent(c.id)}">Editar no criador</a>
            <button class="btn btn--ghost" type="button" data-act="portrait">${c.portrait ? 'Imagem do personagem' : 'Adicionar imagem'}</button>
            ${c.portrait ? html`<button class="btn btn--ghost" type="button" data-act="portrait-toggle">${picHidden() ? 'Mostrar imagem na ficha' : 'Ocultar imagem na ficha'}</button>` : ''}
            <button class="btn btn--ghost" type="button" data-act="export">Exportar JSON</button>
            <button class="btn btn--ghost" type="button" data-act="print">Imprimir</button>
            <button class="btn btn--ghost" type="button" data-act="bx-collapse-all">Recolher todos os quadros</button>
            <button class="btn btn--ghost" type="button" data-act="bx-expand-all">Expandir todos os quadros</button>
            ${W.DND_VFX ? html`<div class="menu__group" role="group" aria-label="Efeitos visuais"><small>Efeitos visuais</small><div class="seg">${W.DND_VFX.LEVELS.slice().reverse().map((m) => html`<button type="button" class="seg__btn ${W.DND_VFX.mode() === m ? 'is-on' : ''}" data-act="vfx" data-level="${m}" aria-pressed="${W.DND_VFX.mode() === m}">${W.DND_VFX.LABEL[m]}</button>`)}</div></div>` : ''}
            ${W.DND_SOM ? somMenu() : ''}
            ${W.DND_GC_FICHA ? W.DND_GC_FICHA.menu(c) : ''}
          </div></details>
        </div>
      </header>

      ${pending.length ? html`<div class="pending-banner no-print"><span>Há escolhas pendentes para o nível ${c.level}.</span><button class="btn btn--sm btn--primary" type="button" data-act="choices">Resolver agora</button></div>` : ''}
      ${fx.incap ? html`<div class="pending-banner pending-banner--warn"><span><strong>Incapacitado${fx.cs.implied.Incapacitado ? ' (por ' + fx.cs.implied.Incapacitado + ')' : ''}:</strong> sem ações, Ação Bônus ou Reações; não pode falar; Concentração interrompida.</span></div>` : ''}
      ${d.armorIssues.length ? html`<div class="pending-banner pending-banner--warn">${d.armorIssues.join(' ')}</div>` : ''}
      ${status
        ? html`<div class="sheet-status no-print" aria-live="polite">
            ${st.concentration ? html`<span class="status-item status-item--conc">Concentrando: <strong>${st.concentration}</strong> <button class="btn btn--sm" type="button" data-act="drop-conc">Encerrar</button></span>` : ''}
            ${fx.cs.list.length ? html`<span class="status-item">Condições: <strong>${fx.cs.list.join(', ')}</strong></span>` : ''}
            ${st.exhaustion ? html`<span class="status-item">Exaustão <strong>${st.exhaustion}</strong></span>` : ''}
            ${acFx.length ? html`<span class="status-item status-item--fx">${acFx}</span>` : ''}
          </div>`
        : ''}

      <div class="paper">
        <div role="tabpanel" id="panel-p1" aria-labelledby="tab-p1" class="sheet-page sheet-page--1" ${raw(activeTab === 'p1' ? '' : 'hidden')}>${pageOne(d, roll, fx, acFx)}</div>
        <div role="tabpanel" id="panel-p2" aria-labelledby="tab-p2" class="sheet-page sheet-page--2" ${raw(activeTab === 'p2' ? '' : 'hidden')}>${pageTwo(d, roll)}</div>
      </div>
    `);
    $$('#app details[data-key]').forEach((x) => open.has(x.dataset.key) && (x.open = true));
    if (focusKey) {
      const f = $(`#app [data-focus-key="${focusKey}"]`);
      if (f) f.focus();
    }
    applyInvFilter();
    if (W.DND_DESPERTAR) W.DND_DESPERTAR.aura(c.state.awake);
    if (W.DND_GC_FICHA) W.DND_GC_FICHA.atualizar(c, d);
    if (W.DND_ESTADOS) W.DND_ESTADOS.atualizar(c, !vfxPrev);
    if (W.DND_VFX) {
      const now = W.DND_VFX.sheetSnap(c, d);
      W.DND_VFX.sheetDiff(vfxPrev, now, $('#app'));
      vfxPrev = now;
    }
    document.title = (c.name || 'Ficha') + ' · Grimório D&D 5.5';
  }

  /** Som dos dados no menu Mais: ligado ou mudo, volume e prévia. */
  function somMenu() {
    const v = W.DND_SOM.ler();
    return html`<div class="menu__group" role="group" aria-label="Som dos dados"><small>Som dos dados</small>
      <div class="seg">${[['ligado', 'Ligado'], ['mudo', 'Mudo']].map(([id, n]) => html`<button type="button" class="seg__btn ${(id === 'mudo') === v.mudo ? 'is-on' : ''}" data-act="som" data-som="${id}" aria-pressed="${(id === 'mudo') === v.mudo}">${n}</button>`)}</div>
      <input type="range" min="0" max="1" step="0.05" value="${v.volume}" data-som-volume aria-label="Volume dos dados" ${raw(v.mudo ? 'disabled' : '')} />
      <div class="seg"><button type="button" class="seg__btn" data-som-ouvir ${raw(v.mudo ? 'disabled' : '')}>Ouvir</button></div></div>`;
  }

  /** Quadro da ficha do livro: rótulo em versalete no topo, botões à direita. */
  // ===== quadros recolhíveis (21/12): seta no título, estado salvo por ficha, resumo no título quando recolhido =====
  // "acho que as abas podiam ter colapsar para expandir e retrair para ganhar espaço de leitura" → "Pode implementar"
  const FIXED_BOXES = ['Armas e Truques de Dano']; // usado a cada rodada: sempre aberto
  const collapseKey = () => 'dnd55.collapsed.' + c.id;
  const collapsedSet = () => {
    try {
      const v = JSON.parse(localStorage.getItem(collapseKey()) || '[]');
      return new Set(Array.isArray(v) ? v : []);
    } catch (_) {
      return new Set();
    }
  };
  const saveCollapsed = (set) => {
    try {
      if (set.size) localStorage.setItem(collapseKey(), JSON.stringify([...set]));
      else localStorage.removeItem(collapseKey());
    } catch (_) {}
  };
  /**
   * Redesenha com os quadros abrindo ou recolhendo aos poucos (27/12), no mesmo ritmo das caixas de components.css.
   * A ficha é refeita no clique; por isso a animação parte da altura que o quadro antigo tinha na tela.
   */
  function trocarQuadros(set) {
    const antes = new Map($$('[data-bx]').map((el) => [el.dataset.bx, { h: el.getBoundingClientRect().height, shut: el.classList.contains('is-collapsed') }]));
    saveCollapsed(set);
    render();
    const modo = W.DND_VFX ? W.DND_VFX.mode() : 'desligado';
    if (modo === 'desligado') return;
    const mudou = $$('[data-bx]')
      .map((el) => ({ el, de: antes.get(el.dataset.bx), shut: el.classList.contains('is-collapsed'), h: el.getBoundingClientRect().height }))
      .filter((x) => x.de && x.de.shut !== x.shut && x.h);
    for (const { el, de, shut, h } of mudou) {
      const tempo = { duration: shut ? 220 : 280, easing: shut ? 'cubic-bezier(0.4, 0, 0.2, 1)' : 'cubic-bezier(0.2, 0.7, 0.2, 1)' };
      const corpo = [...el.children].filter((x) => !x.classList.contains('bx__head'));
      if (modo === 'reduzido') {
        if (!shut) corpo.forEach((x) => x.animate({ opacity: [0, 1] }, 160));
        continue;
      }
      if (shut) el.classList.add('is-fechando');
      corpo.forEach((x) => x.animate({ opacity: shut ? [1, 0] : [0, 1] }, tempo));
      const seta = $('.bx__arrow', el);
      if (seta) seta.animate({ transform: shut ? ['rotate(90deg)', 'rotate(0deg)'] : ['rotate(0deg)', 'rotate(90deg)'] }, tempo);
      const anim = el.animate({ height: [de.h + 'px', h + 'px'], overflow: ['clip', 'clip'] }, tempo);
      anim.onfinish = anim.oncancel = () => el.classList.remove('is-fechando');
    }
  }
  const box = (title, body, cls, actions, opts) => {
    const o = opts || {};
    const fixed = FIXED_BOXES.includes(title);
    const key = o.key || W.DND_DOM.slug(title);
    const shut = !fixed && collapsedSet().has(key);
    const head = fixed
      ? html`<h2>${title}</h2>`
      : html`<h2 class="bx__title"><button type="button" class="bx__toggle" data-bx-toggle="${key}" aria-expanded="${!shut}" title="${shut ? 'Expandir' : 'Recolher'}"><span class="bx__arrow" aria-hidden="true">▸</span>${title}</button>${shut && o.summary ? html`<small class="bx__sum">${o.summary}</small>` : ''}</h2>`;
    return html`<section class="bx ${cls || ''} ${shut ? 'is-collapsed' : ''}" ${raw(fixed ? '' : 'data-bx="' + key + '"')}><div class="bx__head">${head}${actions ? html`<div class="btn-row no-print">${actions}</div>` : ''}</div>${body}</section>`;
  };
  const field = (value, label, cls) => html`<div class="fld ${cls || ''}"><strong>${value}</strong><small>${label}</small></div>`;

  // ================= página 1 =================
  function pageOne(d, roll, fx, acFx) {
    const st = c.state;
    const shield = / \+ Escudo$/.test(d.ac.label);
    const advTag = (adv, dis) => (adv.length && !dis.length ? html`<span class="fx-tag fx-tag--good">Vantagem</span>` : dis.length && !adv.length ? html`<span class="fx-tag fx-tag--bad">Desvantagem</span>` : adv.length && dis.length ? html`<span class="fx-tag">Vant. e Desv. se anulam</span>` : '');
    const ability = (a) => {
      const sv = d.saves.find((s) => s.id === a.id);
      return html`<section class="bx ab-box">
        <h3>${a.name}</h3>
        <div class="ab-nums">
          ${roll(`data-roll="check" data-ab="${a.id}"`, html`<span class="ab-mod"><strong>${fmt(d.mods[a.id])}</strong><small>modificador</small></span>`, 'Teste de ' + a.name)}
          <span class="ab-val"><strong>${d.scores[a.id]}</strong><small>valor</small></span>
        </div>
        ${fx.checkDis.length ? html`<span class="fx-tag fx-tag--bad" title="${fx.checkDis.join(', ')}">Desv. em testes</span>` : ''}
        ${fx.saveFail && (a.id === 'for' || a.id === 'des') ? html`<span class="fx-tag fx-tag--bad" title="${fx.saveFail}">falha automática</span>` : fx.desSaveDis && a.id === 'des' ? html`<span class="fx-tag fx-tag--bad" title="Contido">Desvantagem</span>` : ''}
        <ul class="ab__skills">
          <li class="ab__save-row">${roll(`data-roll="save" data-ab="${a.id}"`, html`<span class="sk ${sv.prof ? 'is-prof' : ''}"><span class="dot"></span>Salvaguarda<strong>${fmt(sv.value)}</strong></span>`, 'Salvaguarda de ' + a.name)}</li>
          ${d.skills.filter((s) => s.ability === a.id).map((s) => html`<li>${roll(`data-roll="skill" data-skill="${s.id}"`, html`<span class="sk ${s.prof ? 'is-prof' : ''} ${s.expertise ? 'is-exp' : ''}"><span class="dot"></span>${s.name}<strong>${fmt(s.value)}</strong></span>`, s.name)}</li>`)}
        </ul>
      </section>`;
    };
    const hpCls = st.hp <= 0 ? 'is-down' : st.hp < d.hpMax / 2 ? 'is-low' : '';

    return html`
      <div class="p1-head">
        <section class="bx bx--id">
          ${picHidden()
            ? ''
            : c.portrait
              ? html`<button type="button" class="portrait" data-act="portrait" title="Ver ou trocar a imagem"><img src="${c.portrait}" alt="Imagem de ${c.name || 'personagem'}" /></button>`
              : html`<label class="portrait portrait--empty no-print" title="Escolher uma imagem (JPG, PNG ou WebP, até 5 MB)"><span>${W.DND_PORTRAIT.initials(c.name)}</span><small>+ Imagem</small>${portraitInput()}</label>`}
          <div class="id-grid">
            <div class="fld fld--name"><h1>${c.name || 'Sem nome'}</h1><small>Nome do personagem${c.player ? ' · Jogador: ' + c.player : ''}</small></div>
            ${field(d.background ? d.background.name : '—', 'Antecedente')}
            ${field(d.cls ? d.cls.name : '—', 'Classe')}
            ${field(d.species ? d.species.name : '—', 'Espécie')}
            ${field(d.subclass ? d.subclass.name : '—', 'Subclasse')}
          </div>
        </section>
        <div class="p1-emblems">
          <div class="lvl"><small>Nível</small><strong>${c.level}</strong>
            <label class="lvl__xp"><input type="text" inputmode="numeric" data-field="xp" value="${c.xp || ''}" placeholder="0" aria-label="Pontos de Experiência (XP)" /><small>XP</small></label></div>
          <div class="ac ${acFx.length ? 'is-fx' : ''}" title="${d.ac.label}"><small>Classe de Armadura</small><strong>${d.ac.value + (c.state.parry ? d.pb : 0) + gdAc(d)}</strong><span class="ac__label">${d.ac.label.replace(/ \+ Escudo$/, '')}</span>
            <span class="ac__shield ${shield ? 'is-on' : ''}"><strong>${shield ? '+2' : '—'}</strong><small>Escudo</small></span></div>
        </div>
        <section class="bx bx--vitals" aria-label="Pontos de Vida, Dados de Vida e Salvaguardas contra Morte">
          <div class="vit vit--hp">
            <h2>Pontos de Vida</h2>
            <div class="hp-row">
              <div class="hp-cur ${hpCls}"><small>Atual</small>${meter('hp', st.hp, d.hpMax, 'Pontos de Vida')}</div>
              <label class="hp-temp"><small>Temp</small><input type="number" min="0" data-state="tempHp" value="${st.tempHp || 0}" aria-label="PV Temporários" /></label>
              ${field(d.hpMax, 'Máx.', 'hp-max')}
            </div>
            <div class="hp__ctrl no-print">
              <input type="number" min="0" id="hp-amount" placeholder="Valor" aria-label="Valor de dano ou cura" />
              <button class="btn btn--sm btn--danger" type="button" data-act="dmg" title="Aplica dano (gasta PV temporários primeiro e pede o teste de Concentração)">Dano</button><button class="btn btn--sm" type="button" data-act="heal">Cura</button>${d.featIds.includes('mestre-em-armaduras-pesadas') && heavyArmor(d) ? html`<button class="btn btn--sm" type="button" data-act="dmg-heavy" title="Mestre em Armaduras Pesadas: dano Contundente, Cortante ou Perfurante de um ataque, reduzido em ${d.pb}">Dano físico −${d.pb}</button>` : ''}
            </div>
          </div>
          <div class="vit vit--hd">
            <h2>Dados de Vida</h2>
            <div class="hd-row">${field(st.hitDiceUsed, 'Gasto')}${field(c.level + ' d' + d.hitDie, 'Máx.')}</div>
            <button class="btn btn--sm no-print" type="button" data-act="hd-use" ${raw(st.hitDiceUsed >= c.level ? 'disabled' : '')} title="Rola 1d${d.hitDie} ${fmt(d.mods.con)} e cura">Gastar e curar</button>
          </div>
          <div class="vit vit--death">
            <h2>Salvag. contra Morte</h2>
            <span class="death"><small>Sucessos</small> ${[0, 1, 2].map((i) => html`<input type="checkbox" data-death="ok" data-i="${i}" ${raw(st.deathSaves.ok > i ? 'checked' : '')} aria-label="Sucesso ${i + 1}" />`)}</span>
            <span class="death"><small>Falhas</small> ${[0, 1, 2].map((i) => html`<input type="checkbox" data-death="fail" data-i="${i}" ${raw(st.deathSaves.fail > i ? 'checked' : '')} aria-label="Falha ${i + 1}" />`)}</span>
            ${st.hp <= 0 ? html`<button class="btn btn--sm btn--primary no-print" type="button" data-act="death-roll">Rolar</button>` : ''}
          </div>
        </section>
      </div>

      <div class="p1-body">
        <div class="p1-abil">
          <div class="abil-col">
            <div class="bx bx--mini">${field('+' + d.pb, 'Bônus de Proficiência')}</div>
            ${CORE.ABILITIES.slice(0, 3).map(ability)}
            <label class="bx bx--mini insp"><input type="checkbox" data-state="inspiration" ${raw(st.inspiration ? 'checked' : '')} /><strong>${st.inspiration ? 'Sim' : 'Não'}</strong><small>Inspiração Heroica</small></label>
          </div>
          <div class="abil-col">${CORE.ABILITIES.slice(3).map(ability)}</div>
        </div>

        <div class="p1-main">
          <div class="minis">
            <div class="bx bx--mini">${roll('data-roll="initiative"', html`<strong>${fmt(d.initiative)}</strong>`, 'Rolar Iniciativa')}<small>Iniciativa</small>${advTag(fx.cs.has('Invisível') ? ['Invisível'] : [], fx.incap ? ['Incapacitado'] : [])}</div>
            <div class="bx bx--mini ${fx.speed !== d.speed ? 'is-fx' : ''}"><strong class="${fx.speed < d.speed ? 'bad' : ''}">${m2(fx.speed)} m</strong><small>Deslocamento</small>
              ${fx.speed !== d.speed ? html`<span class="muted">normal ${m2(d.speed)} m</span>` : ''}${fx.speedWhy.map((w) => html`<span class="fx-line">${w}</span>`)}
              ${d.climbSpeed ? html`<span class="mini-note">Escalada ${m2(fx.speed)} m</span>` : ''}
              ${d.swimSpeed ? html`<span class="mini-note">Natação ${m2(fx.speed)} m</span>` : ''}
              ${d.darkvision ? html`<span class="mini-note">Visão no Escuro ${d.darkvision} m</span>` : ''}
              ${d.blindsight ? html`<span class="mini-note">Visão às Cegas ${d.blindsight} m</span>` : ''}</div>
            <div class="bx bx--mini">${field(d.size || '—', 'Tamanho')}</div>
            <div class="bx bx--mini">${field(d.passivePerception, 'Percepção Passiva')}</div>
          </div>
          ${attacksBox(d, roll)}
          ${reactionsBox(d)}
          ${grandarkBox(d)}
          ${classBox(d)}
          ${wildShapeBox(d)}
          ${companionsBox(d)}
          <div class="p1-pair">
            ${box('Traços de Espécie', d.species ? d.species.traits.filter((t) => t.title).map((t) => html`<details class="acc" data-key="tr-${t.title}"><summary>${t.title}<span class="acc__level">${d.species.name}</span></summary><div class="acc__body prose"><p>${t.text}</p></div></details>`) : html`<p class="muted small">Sem espécie.</p>`, 'bx--traits', null, { summary: d.species ? d.species.name + ' · ' + d.species.traits.filter((t) => t.title).length + ' traços' : '' })}
            ${box('Talentos', d.feats.length ? d.feats.map((f) => html`<details class="acc" data-key="feat-${f.id}"><summary>${f.name}<span class="acc__level">${FEAT_CATS[f.category] || f.category}</span></summary><div class="acc__body prose">${d.featAuto[f.id] ? html`<p class="feat-auto"><strong>Já na ficha:</strong> ${d.featAuto[f.id]}</p>` : ''}${featChoiceNote(d, f.id)}${f.benefits.map((b) => (b.title ? html`<p><span class="rule-title">${b.title}.</span> ${b.text}</p>` : html`<p>${b.text}</p>`))}</div></details>`) : html`<p class="muted small">Nenhum.</p>`, 'bx--feats', null, { summary: d.feats.map((f) => f.name).join(', ') || 'nenhum' })}
          </div>
        </div>

        ${trainingBox(d)}
      </div>

      ${defensesBox(d)}
      ${conditionsBox(d, fx)}`;
  }

  /** Treinamento e Proficiência em Equipamentos (armaduras, armas, ferramentas) + aprendidas na ficha. */
  function trainingBox(d) {
    const ARMOR_BOOK = { leve: 'Leve', media: 'Média', pesada: 'Pesada', escudo: 'Escudos' };
    return box(
      'Treinamento e Proficiência em Equipamentos',
      html`<div class="train-armor"><small>Treinamento com armadura</small>
          <div>${Object.entries(ARMOR_BOOK).map(([k, l]) => html`<span class="sk ${d.armorTraining.includes(k) ? 'is-prof' : ''} ${c.extraProfs.armor.includes(k) ? 'prof-extra' : ''}"><span class="dot"></span>${l}</span>`)}</div></div>
        <dl class="profs">
          <dt>Armas</dt><dd>${profList(d.weaponTraining.map((w) => [w, weaponLabel(w)]), c.extraProfs.weapons) || '—'}</dd>
          <dt>Ferramentas</dt><dd>${profList(d.toolProfs.map((t) => [t, t]), c.extraProfs.tools) || '—'}</dd>
          ${c.extraProfs.saves.length || c.extraProfs.skills.length || c.extraProfs.expertise.length
            ? html`<dt>Aprendidas na ficha</dt><dd>${[...c.extraProfs.saves.map((a) => 'Salvaguarda de ' + ABBR[a]), ...c.extraProfs.skills.map((k) => skillName(k)), ...c.extraProfs.expertise.map((k) => 'Especialização em ' + skillName(k))].join(', ')}</dd>`
            : ''}
        </dl>
        ${c.extraProfs.armor.length + c.extraProfs.weapons.length + c.extraProfs.tools.length + c.extraProfs.languages.length ? html`<p class="muted small"><span class="prof-extra">Destacadas</span>: aprendidas depois, adicionadas na ficha.</p>` : ''}`,
      'bx--train',
      html`<button class="btn btn--sm" type="button" data-act="profs" title="Algo que o personagem aprendeu depois: treino, um NPC, um talento, um item">Editar</button>`
    );
  }

  /**
   * Resistências e Imunidades (22/12): não existem na ficha do livro; quadro antes de Condições.
   * Mostra o que vale agora e, abaixo, cada fonte (espécie, classe, subclasse, talento), as condicionais com "Ativa"
   * (a Fúria segue o botão de Fúria) e as de escolha com seletor.
   */
  function defensesBox(d) {
    const df = d.defenses;
    const st = c.state;
    const join = (a) => a.join(', ');
    const now = [df.resist.length ? html`<p><span class="rule-title">Resistência:</span> ${join(df.resist)}</p>` : '', df.immune.length ? html`<p><span class="rule-title">Imunidade:</span> ${join(df.immune)}</p>` : ''].filter(Boolean);
    const row = (x) => {
      const types = [x.resist.length ? 'Resistência a ' + join(x.resist) : '', x.immune.length ? 'Imunidade a ' + join(x.immune) : ''].filter(Boolean).join(' · ');
      const picks = x.pick
        ? Array.from({ length: x.pick.count }, (_, i) => html`<select data-def-pick="${x.id}" data-def-i="${i}" aria-label="${x.name}: tipo ${i + 1}"><option value="">Escolha…</option>${x.pick.options.map((t) => html`<option ${raw(x.pick.chosen[i] === t ? 'selected' : '')} ${raw(x.pick.chosen.includes(t) && x.pick.chosen[i] !== t ? 'disabled' : '')}>${t}</option>`)}</select>`).join(' ')
        : '';
      const toggle = x.when && !x.rage ? html`<label class="check def-on"><input type="checkbox" data-def-on="${x.id}" ${raw((st.defenseOn || {})[x.id] ? 'checked' : '')} /> Ativa</label>` : '';
      return html`<li class="def-row ${x.active ? 'is-on' : 'is-off'}"><strong>${x.name}</strong> <small class="muted">${x.from}</small>
        ${types ? html`<span>${types}</span>` : ''}${picks ? html`<span class="def-pick">${raw(picks)}</span>` : ''}
        ${x.when ? html`<small class="muted">${x.when}${x.rage ? ' (marque "Em Fúria" no quadro da classe)' : ''}</small>` : ''}${toggle}
        ${x.pick && x.pick.note ? html`<small class="muted">${x.pick.note}</small>` : ''}${x.note ? html`<small class="muted">${x.note}</small>` : ''}</li>`;
    };
    return box(
      'Resistências e Imunidades',
      html`<div class="defs">${now.length ? now : html`<p class="muted">Nenhuma no momento.</p>`}
        ${df.list.length ? html`<ul class="def-list">${df.list.map(row)}</ul>` : html`<p class="muted small">Sua espécie, classe e talentos não dão resistências.</p>`}
        <p class="muted small">Resistência: o dano desse tipo é reduzido à metade (arredondado para baixo); várias resistências ao mesmo tipo contam como uma.</p></div>`,
      'bx--defs',
      null,
      { summary: [join(df.resist), join(df.immune)].filter(Boolean).join(' · ') || 'nenhuma' }
    );
  }

  /** Condições e Exaustão: não existem na ficha do livro; ficam num quadro no fim da página 1. */
  function conditionsBox(d, fx) {
    const st = c.state;
    return box(
      'Condições e Exaustão',
      html`<div class="conds"><small class="muted">Efeitos aplicados às rolagens.</small>
          <div class="chips">${CONDITIONS.map((n) => {
            const via = fx.cs.implied[n];
            return html`<label class="cond-chip ${st.conditions.includes(n) ? 'is-on' : via ? 'is-implied' : ''}" title="${via ? 'Vem junto com ' + via : (COND_TEXT[n] || []).join(' ')}"><input type="checkbox" data-cond="${n}" ${raw(st.conditions.includes(n) ? 'checked' : '')} />${n}${via ? html` <small>(por ${via})</small>` : ''}</label>`;
          })}</div>
          <div class="exh"><small>Exaustão</small> <select data-state="exhaustion" aria-label="Exaustão">${[0, 1, 2, 3, 4, 5, 6].map((n) => html`<option ${raw(st.exhaustion === n ? 'selected' : '')}>${n}</option>`)}</select>
            ${st.exhaustion ? html`<span class="muted">−${st.exhaustion * 2} em Testes de D20 (aplicado) · −${m2(st.exhaustion * 1.5)} m</span>` : ''}</div>
          ${fx.cs.list.length
            ? html`<div class="cond-fx">${fx.cs.list.map((n) => html`<div class="cond-fx__item"><strong>${n}${fx.cs.implied[n] ? html` <small class="muted">(por ${fx.cs.implied[n]})</small>` : ''}</strong><ul>${(COND_TEXT[n] || []).map((line) => {
                const m = String(line).match(/^([^.]{2,45})\.\s+(.*)$/);
                return m ? html`<li><span class="rule-title">${m[1]}.</span> ${m[2]}</li>` : html`<li>${line}</li>`;
              })}</ul></div>`)}</div>`
            : ''}</div>`,
      'bx--conds',
      null,
      { summary: [condState().list.join(', ') || 'nenhuma', Number(c.state.exhaustion) ? 'Exaustão ' + c.state.exhaustion : ''].filter(Boolean).join(' · ') }
    );
  }

  /** Armas e Truques de Dano: armas consigo, ataques próprios, truques que causam dano e o Ataque Desarmado. */
  function attacksBox(d, roll) {
    const st = c.state;
    const fx = condFx(d);
    const rows = attackRows(d);
    const stored = INV.weapons(c).filter((x) => x.item.carried === false);
    const ua = unarmedAttack(d);
    const cantrips = castable(d)
      .map((x, i) => ({ ...x, i, info: AUTO.analyze(x.s) }))
      .filter((x) => x.s.level === 0 && x.info.damage);
    const actions = html`
      ${c.classId === 'barbaro' ? html`<label class="toggle ${st.raging ? 'is-on' : ''}"><input type="checkbox" data-state="raging" ${raw(st.raging ? 'checked' : '')} /> Em Fúria</label>` : ''}
      ${c.classId === 'ladino' ? html`<label class="toggle ${sneakArmed ? 'is-on' : ''}"><input type="checkbox" data-sneak ${raw(sneakArmed ? 'checked' : '')} /> Ataque Furtivo (${d.progression['Ataque Furtivo']}) no próximo dano</label>${sneakUsed ? html` <button class="btn btn--sm" type="button" data-act="sneak-reset" title="O Ataque Furtivo vale uma vez por turno">Furtivo usado · Novo turno</button>` : ''}` : ''}
      ${hasPactBlade() ? pactPicker() : ''}
      <button class="btn btn--sm" type="button" data-act="attack-add" title="Arma natural, item mágico, ataque improvisado ou qualquer ataque que não venha de uma arma do inventário">Adicionar ataque</button>`;
    return box(
      'Armas e Truques de Dano',
      html`
      ${fx.attackDis.length || fx.attackAdv.length || fx.incap || fx.grappled
        ? html`<div class="cond-note">${fx.incap ? html`<p class="bad"><strong>Incapacitado:</strong> você não pode executar ações nem reações.</p>` : ''}
            ${fx.attackDis.length || fx.attackAdv.length ? html`<p>Suas jogadas de ataque: ${advTagText(fx.attackAdv, fx.attackDis)} <span class="muted">(${[...fx.attackAdv, ...fx.attackDis].join(', ')} · aplicado na rolagem)</span></p>` : ''}
            ${fx.grappled ? html`<p>Imobilizado: Desvantagem contra qualquer alvo que não seja quem o imobilizou <span class="muted">(use Ctrl ao rolar nesse caso)</span>.</p>` : ''}</div>`
        : ''}
      <div class="table-wrap"><table class="attacks"><thead><tr><th>Nome</th><th>Bôn. de Atq/CD</th><th>Dano &amp; Tipo</th><th>Observações</th><th class="no-print"><span class="sr-only">Ações</span></th></tr></thead><tbody>
        ${rows.map((a) => html`<tr class="${a.item && !a.item.equipped ? 'is-stowed' : ''}">
          <td><strong>${a.name}${a.bonus ? ' +' + a.bonus : ''}</strong>${a.custom ? html` <small class="chip">próprio</small>` : a.edited ? html` <small class="chip" title="Este ataque tem ajustes feitos na ficha">editado</small>` : ''}</td>
          <td>${roll(`data-roll="attack" data-key="${a.key}"`, html`<strong>${fmt(a.atk)}</strong>`, 'Atacar com ' + a.name)} <small class="muted">${ABBR[a.ab].slice(0, 3)}${a.prof ? '' : ' · sem prof.'}</small></td>
          <td>${roll(`data-roll="damage" data-key="${a.key}"`, html`${damageExpr(a)} ${a.type}`, 'Dano')}${a.versatile ? html`<br />${roll(`data-roll="damage2" data-key="${a.key}"`, html`<small>2 mãos: ${damageExpr(a, true)}</small>`, 'Dano com duas mãos')}` : ''}${a.extra && a.extra.type ? html`<br /><small class="muted">extra ${a.extra.dice} ${a.extra.type}</small>` : ''}</td>
          <td class="atk-notes">${a.mastery ? html`<span class="chip chip--accent" title="${masteryText(a.mastery)}">${a.mastery}</span> ` : ''}${a.item ? html`<small class="muted">${a.w.properties.join(', ')}</small>` : ''}
            ${a.item && !a.item.equipped ? html`<br /><small class="muted">(carregando, não empunhada)</small>` : ''}
            ${a.notes ? html`<br /><small>${a.notes}</small>` : ''}
            ${a.usesAmmo ? html`<br /><small class="${a.ammo && a.ammo.qty ? '' : 'bad'}">Munição: ${a.ammo ? a.ammo.qty + ' ' + a.ammo.name : 'nenhuma'}</small>` : ''}</td>
          <td class="no-print"><button type="button" class="btn btn--sm btn--ghost" data-attack-edit="${a.key}" aria-label="Editar ${a.name}" title="Editar ataque">Editar</button></td></tr>`)}
        ${cantrips.map(({ s, src, i, info }) => {
          const k = casterFor(d, src);
          return html`<tr class="is-cantrip">
            <td><strong>${s.name}</strong> <small class="muted">truque</small></td>
            <td>${info.attack ? html`<strong>${fmt(k.attack)}</strong>` : info.save ? html`<strong>CD ${k.dc}</strong> <small class="muted">${ABBR[info.save].slice(0, 3)}</small>` : '—'}</td>
            <td>${withBonus(AUTO.effectExpr(s, info, c.level, 0, 0), spellDamageBonus(d, s, src, info).bonus)} ${info.damageType || ''}</td>
            <td class="atk-notes"><small class="muted">Alcance ${s.range}${src !== 'classe' ? ' · ' + srcLabel({ src, extra: extraOf(src) }) : ''}</small></td>
            <td class="no-print"><button class="btn btn--sm btn--primary" type="button" data-cast="${i}" title="Conjura o truque e rola">Usar</button></td></tr>`;
        })}
        <tr><td><strong>${ua.name}</strong></td><td>${roll('data-roll="unarmed"', html`<strong>${fmt(ua.atk)}</strong>`, 'Ataque Desarmado')}</td><td>${roll('data-roll="unarmed-dmg"', html`${ua.expr} Contundente`, 'Dano')}</td><td class="atk-notes">${ua.notes.length ? html`<small class="muted">${ua.notes.join(' · ')}</small>` : ''}</td><td class="no-print"></td></tr>
      </tbody></table></div>
      ${!rows.length ? html`<p class="muted small">Nenhuma arma consigo — adicione no Equipamento (Página 2) ou use <strong>Adicionar ataque</strong>.</p>` : ''}
      ${stored.length ? html`<p class="muted small">Guardadas (fora dos ataques): ${stored.map((x) => x.item.name).join(', ')}. Mude para "Carregando" ou "Em uso" no Equipamento para atacar com elas.</p>` : ''}
      ${d.masteries ? html`<p class="muted small">Maestria em Arma (${d.weaponMasteries.length}/${d.masteries}): ${d.weaponMasteries.map((w) => w.name).join(', ') || 'nenhuma'} · <a href="#" data-act="choices-masteries">trocar</a></p>` : ''}`,
      'bx--attacks',
      actions
    );
  }
  function advTagText(adv, dis) {
    if (adv.length && dis.length) return 'Vantagem e Desvantagem se anulam';
    return adv.length ? html`<strong class="ok">Vantagem</strong>` : html`<strong class="bad">Desvantagem</strong>`;
  }

  /** Características de Classe: usos (recursos), números da progressão, opções de classe, características e habilidades adicionais. */
  function classBox(d) {
    const pick = (group, ids) => (group ? group.items.filter((it) => ids.includes(it.id)) : []);
    const classOpts = [
      ['Invocações Místicas', pick(d.options.invocations, c.invocations)],
      ['Metamagia', pick(d.options.metamagic, c.metamagic)],
      ['Manobras', pick(d.options.maneuvers, c.maneuvers)],
    ].filter(([, items]) => items.length);
    const usesFeats = c.customFeatures.filter((f) => Number(f.max) > 0);
    const extraProg = Object.entries(d.progression).filter(([k]) => !RES_IN_PROGRESSION.test(k));
    return box(
      'Características de Classe',
      html`
      ${d.resources.length || usesFeats.length || extraProg.length
        ? html`<div class="vitals__res">
            ${d.resources.map(
              (r) => html`<div class="res">
                <div class="res__head"><strong>${r.label}</strong><small class="muted">${r.short === 'all' ? 'Descanso Curto' : r.short ? 'Desc. Curto +' + r.short + ' · Longo' : 'Descanso Longo'}${r.die ? ' · ' + r.die : ''}${r.note ? ' · ' + r.note : ''}</small></div>
                <div class="res__row">${meter('res:' + r.id, r.max - r.used, r.max, r.label)}
                <button class="btn btn--sm btn--primary no-print" type="button" data-res-use="${r.id}" ${raw(r.used >= r.max ? 'disabled' : '')}>Usar</button></div>
              </div>`
            )}
            ${usesFeats.map(
              (f) => html`<div class="res res--custom">
                <div class="res__head"><strong>${f.name}</strong><small class="muted">${f.source || 'habilidade adicional'} · ${RECHARGE[f.recharge || '']}</small></div>
                <div class="res__row">${meter('feat:' + f.uid, f.max - (f.used || 0), Number(f.max), f.name)}</div>
              </div>`
            )}
            ${extraProg.length ? html`<div class="res-stats">${extraProg.map(([k, v]) => html`<span class="res-stat"><small>${k}</small><strong>${v}</strong></span>`)}</div>` : ''}
          </div>`
        : ''}
      ${classOpts.length
        ? html`<div class="row-between"><h3>Opções de Classe</h3><button class="btn btn--sm no-print" type="button" data-act="choices-options">Gerenciar</button></div>
          ${classOpts.map(([title, items]) => html`<h4>${title}</h4><div class="two-col">${items.map((it) => html`<details class="acc" data-key="opt-${it.id}"><summary>${it.name}${it.cost ? html`<span class="acc__level">${it.cost}</span>` : ''}</summary><div class="acc__body prose">${it.prerequisite ? html`<p class="muted">Pré-requisito: ${it.prerequisite}</p>` : ''}${paragraphs(it.text)}</div></details>`)}</div>`)}`
        : ''}
      <div class="two-col">${d.features.map((f) => html`<details class="acc ${d.subclass && f.source === d.subclass.name ? 'acc--sub' : ''}" data-key="ft-${f.source}-${f.name}"><summary>${f.name}<span class="acc__level">${f.source} · ${f.level}</span></summary><div class="acc__body prose">${featureChoiceNote(f)}${W.DND_DOM.linkCreatures(paragraphs(f.text, f.tables), { base: 'compendio.html', blank: true })}${featureCreatures(f, d, c.level)}</div></details>`)}</div>
      <div class="row-between"><h3>Habilidades adicionais</h3><button class="btn btn--sm no-print" type="button" data-act="feature-add" title="Habilidade ganha fora da progressão: bênção, item, treino, algo concedido por um NPC">Adicionar</button></div>
      ${c.customFeatures.length
        ? html`<div class="two-col">${c.customFeatures.map((f) => html`<details class="acc" data-key="cf-${f.uid}"><summary>${f.name}<span class="acc__level">${f.source || 'adicional'}${Number(f.max) > 0 ? ' · ' + (f.max - (f.used || 0)) + '/' + f.max : ''}</span></summary><div class="acc__body prose">${paragraphs(String(f.text || '').split(/\n+/))}${Number(f.max) > 0 ? html`<p class="muted">${f.max} uso(s), recupera em ${RECHARGE[f.recharge || '']}. O contador fica no alto deste quadro.</p>` : ''}<p class="no-print"><button class="btn btn--sm" type="button" data-feature-edit="${f.uid}">Editar</button></p></div></details>`)}</div>`
        : html`<p class="muted small">Nenhuma. Use para algo que o personagem descobriu ou recebeu de um NPC.</p>`}`,
      'bx--class',
      null,
      { summary: d.resources.map((r) => r.label.replace(/ \(.*\)$/, '') + ' ' + (r.max - r.used) + '/' + r.max).join(' · ') }
    );
  }

  // ================= Reações e lembretes de talentos =================
  /** Talentos de reação ou de gatilho: o botão mostra a regra e, quando dá, aplica o efeito. */
  const REACTIONS = [
    { id: 'duelista-defensivo', label: 'Aparar (Reação): +BP na CA', act: (d) => ({ label: 'Aparar: CA +' + d.pb + ' até o seu turno', primary: true, run: () => { c.state.parry = true; persist(); render(); } }) },
    { id: 'sentinela', label: 'Sentinela: Ataque de Oportunidade e parar o alvo' },
    { id: 'mestre-em-armas-de-haste', label: 'Golpe Reativo (Reação): quem entra no alcance' },
    { id: 'mestre-em-escudos', label: 'Interpor Escudo (Reação): salvaguarda de Des' },
    { id: 'conjurador-belico', label: 'Magia Reativa: magia no lugar do Ataque de Oportunidade' },
    { id: 'exterminador-de-conjuradores', label: 'Exterminador de Conjuradores (Reação)' },
    { id: 'interceptacao', label: 'Interceptação (Reação): reduz 1d10 + BP', act: (d) => ({ label: 'Rolar redução', primary: true, run: () => R.damage({ label: 'Interceptação', expr: '1d10+' + d.pb, kind: 'livre', notes: ['Dano evitado pelo aliado'] }) }) },
    { id: 'protetivo', label: 'Protetivo (Reação): Desvantagem no ataque a um aliado' },
    { id: 'mestre-em-armaduras-pesadas', label: 'Redução de Dano: −BP em dano físico de ataque' },
    { id: 'dadiva-da-resistencia-a-energia', label: 'Redirecionamento de Energia (Reação)' },
  ];
  const heavyArmor = (d) => !!d.wornArmor && d.wornArmor.category === 'pesada';
  function reactionsBox(d) {
    const list = REACTIONS.filter((r) => d.featIds.includes(r.id));
    if (!list.length) return '';
    return box('Reações e Lembretes', html`<div class="btn-row">${list.map((r) => html`<button class="btn btn--sm" type="button" data-act="reaction" data-id="${r.id}">${r.label}</button>`)}</div>`, 'bx--reactions no-print', null, { summary: list.length + (list.length > 1 ? ' lembretes' : ' lembrete') });
  }

  /** Quadro do item que desperta com o nível: estágio, posturas, armadura e golpes que gastam Energia. */
  function grandarkBox(d) {
    return (d.artifacts || []).map((a) => artifactBox(d, a));
  }
  function artifactBox(d, a) {
    const st = c.state.grandark || {};
    const withStances = a === gdArt(d);
    const res = d.resources.find((r) => r.id === a.def.energy.id);
    const left = res ? res.max - res.used : 0;
    const stance = withStances ? gdStance(d) : null;
    // golpe de 1 uso (carrega gastando Energia) e golpe que só vale depois dele: devolve o motivo do bloqueio
    const power = (p) => html`<details class="acc" data-key="gd-${p.id}"><summary>${p.title}<span class="acc__level">${p.when || 'nível ' + p.level}${freeClimax(a, p) ? ' · grátis no clímax' : p.cost ? ' · ' + p.cost + ' Energia' : ''}</span></summary>
      <div class="acc__body prose"><p>${p.text}</p>${p.roll || p.armor || p.cost
        ? html`<p class="no-print"><button class="btn btn--sm btn--primary" type="button" data-gd-use="${a.def.id}:${p.id}" ${raw((!freeClimax(a, p) && p.cost && left < p.cost) || gdBlock(d, a, p) ? 'disabled' : '')}>${freeClimax(a, p) ? 'Usar (clímax)' : p.cost ? 'Usar (' + p.cost + ' Energia)' : p.once ? 'Despertar' : 'Rolar'}</button>${gdBlock(d, a, p) ? html` <span class="small muted">${gdBlock(d, a, p)}</span>` : ''}</p>`
        : ''}</div></details>`;
    const body = html`${a.def.image ? W.DND_DOM.artImage(a.def.image, a.def.name, 'art-fig--sheet') : ''}<p class="small"><strong>Estágio ${a.stage.name}</strong> (a partir do nível ${a.stage.level}): ${a.stage.text}${a.next ? html` <span class="muted">Próximo estágio: ${a.next.name}, no nível ${a.next.level}.</span>` : ''}</p>
      <p class="small">Energia <strong>${left}/${res ? res.max : 0}</strong> · CD ${artDc(d, a)}${a.blindsight ? ' · Visão às Cegas ' + a.blindsight + ' m' : ''}${a.bonus ? ' · Arma +' + a.bonus : ''}</p>
      ${a.climax ? html`<p class="small ok">Despertar Momentâneo: vale só neste turno. <button class="btn btn--sm btn--ghost no-print" type="button" data-act="awake-end">Encerrar</button></p>`
        : c.level < 5 && a.def.powers.some((p) => p.awaken) ? html`<p class="no-print"><button class="btn btn--sm" type="button" data-act="climax" data-id="${a.def.id}">Despertar do clímax</button> <span class="small muted">Só no clímax da aventura: um turno, sem gastar Energia.</span></p>` : ''}
      ${a.stances.length ? html`<div class="gd-row no-print"><span class="small muted">${a.def.stanceLabel || 'Postura'} (Ação Bônus):</span>
        <div class="seg" role="group" aria-label="${(a.def.stanceLabel || 'Postura') + ' ' + (a.def.energy.label || '').replace(/^Energia /, '')}">${[{ id: '', name: 'Nenhuma' }, ...a.stances].map((x) => html`<button type="button" class="seg__btn ${(st.stance || '') === x.id ? 'is-on' : ''}" aria-pressed="${(st.stance || '') === x.id}" data-gd-stance="${x.id}" title="${x.text || 'Sem postura'}">${x.name.replace(/^(Postura|Fase) (d[ao] )?/, '')}</button>`)}</div></div>` : ''}
      ${stance ? html`<p class="small ok">${stance.name}: ${stance.text}</p>` : ''}
      ${withStances && gdArmor(d) ? html`<p class="small ok">Envolvido pela Armadura de Grandark: CA +2${gdDominion(d) ? ', Deslocamento +3 m e ataque extra como Ação Bônus' : ''}. <button class="btn btn--sm btn--ghost no-print" type="button" data-act="gd-armor-end">Encerrar</button></p>` : ''}
      ${bladesOn(a) ? html`<p class="small ok">Espadas do Highlander: <strong>${bladesOn(a).held}/3</strong> juntas · ${bladesOn(a).total}/24 no total · turno ${bladesOn(a).turns}/3</p>
      <p class="no-print"><button class="btn btn--sm btn--primary" type="button" data-act="blade-turn">${bladesOn(a).turns >= 3 ? 'Encerrar espadas' : 'Começo do turno (+1)'}</button> <button class="btn btn--sm" type="button" data-act="blade-hit" ${raw(bladesOn(a).hit ? 'disabled' : '')}>Acertou (+1)</button> <button class="btn btn--sm" type="button" data-act="blade-crit" ${raw(bladesOn(a).hit ? 'disabled' : '')}>Crítico (+2)</button></p>` : ''}
      ${a.powers.map(power)}
      ${a.locked.length ? html`<p class="muted small">Ainda adormecido: ${a.locked.map((p) => p.title + ' (nível ' + p.level + ')').join(' · ')}.</p>` : ''}`;
    const sum = 'Energia ' + left + '/' + (res ? res.max : 0) + (stance ? ' · ' + stance.name : '') + (withStances && gdArmor(d) ? ' · Armadura' : '');
    return box(a.def.name + ' · ' + a.stage.name, body, 'bx--artifact', html`<a class="btn btn--sm btn--ghost no-print" href="compendio.html#equipamento/homebrew/${a.def.id}" target="_blank" rel="noopener">Compêndio</a>`, { key: 'item-' + a.def.id, summary: sum });
  }

  function gdBlock(d, a, p) {
    if (freeClimax(a, p)) return c.state.climax.used[p.id] ? 'Já usado neste turno.' : '';
    const used = (id) => (d.resources.find((r) => r.id === id) || { used: 0 }).used;
    if (p.once) {
      if (used(p.once)) return 'Já usado; volta no Descanso Longo.';
      const spent = used(a.def.energy.id);
      if (spent < p.charge) return 'Carga ' + spent + '/' + p.charge + ': gaste Energia para carregar.';
    }
    if (p.awake && !gdAwake(a)) return 'Só enquanto estiver Desperto.';
    return '';
  }

  /** Usa um poder da Grandark: gasta Energia, liga a armadura e rola o dano (com a CD e a cura nas notas). */
  function gdUse(d, key) {
    const [artId, id] = String(key).split(':');
    const a = (d.artifacts || []).find((x) => x.def.id === artId);
    const p = a && a.powers.find((x) => x.id === id);
    if (!p) return;
    const res = d.resources.find((r) => r.id === a.def.energy.id);
    const free = freeClimax(a, p);
    if (p.cost && !free) {
      const left = res ? res.max - res.used : 0;
      if (left < p.cost) return toast('Energia insuficiente: ' + p.title + ' custa ' + p.cost + '.', 'err');
      c.state.resources[res.id] = (Number(c.state.resources[res.id]) || 0) + p.cost;
    }
    const blocked = gdBlock(d, a, p);
    if (blocked) return toast(p.title + ': ' + blocked, 'err');
    if (free) c.state.climax.used[p.id] = true;
    else if (p.once) c.state.resources[p.once] = 1;
    if (p.awaken) c.state.awake = a.def.id;
    if (p.blades) c.state.blades = { turns: 0, held: 0, total: 0, hit: false };
    if (p.armor) gdState().armor = true;
    persist();
    // golpe com cena própria: o brilho de gastar Energia não toca junto
    if (W.DND_GC_FICHA && W.DND_GOLPES && W.DND_GOLPES.tem(a.def.id, p.id)) W.DND_GC_FICHA.esquecer();
    render();
    // cena e fala do Despertar e dos golpes que têm cena própria
    if ((p.awaken || p.awake) && W.DND_DESPERTAR) W.DND_DESPERTAR.cena(a.def.id, { nome: c.name, titulo: p.title, imagem: c.portrait || a.def.image, golpe: p.awaken ? '' : p.id });
    if (!p.roll) return R.info(p.title, html`<p>${p.text}</p>`);
    const r = p.roll(c.level, d.pb, d);
    const notes = [];
    if (p.cost && !free) notes.push('Gastou ' + p.cost + ' ' + a.def.energy.label);
    if (r.save) notes.push('Salvaguarda de ' + r.save + ' CD ' + artDc(d, a) + (r.half ? ' · metade do dano no sucesso' : ''));
    if (p.armor) {
      notes.unshift('Armadura ativa por 1 minuto: CA +2');
      return R.info(p.title, html`<p>Armadura de Grandark ativa por 1 minuto: CA +2${gdDominion(CH.derive(c)) ? ', Deslocamento +3 m e ataque extra com Grandark como Ação Bônus' : ''}.</p><p>Espinhos: ${r.expr} de dano ${r.type} em quem o atingir com um ataque corpo a corpo a até 1,5 m.</p>`, [
        { label: 'Rolar espinhos (' + r.expr + ')', primary: true, run: () => R.damage({ label: r.label || 'Espinhos', expr: r.expr, type: r.type, kind: 'dano' }) },
      ]);
    }
    if (r.kind === 'cura') return R.damage({ label: r.label || p.title, expr: r.expr, kind: 'cura', notes: notes.concat(r.note ? [r.note] : []) });
    const heal = r.heal ? (total) => [{ label: r.heal === 'all' ? 'Curar a mim (' + total + ')' : 'Curar a mim (metade)', primary: true, run: () => healSelf(CH.derive(c), r.heal === 'all' ? total : Math.floor(total / 2)) }] : null;
    if (r.heal === 'all') notes.push('Você recupera PV iguais a esse dano');
    if (r.heal === 'half') notes.push('Você recupera PV iguais à metade do dano causado (o botão usa metade do rolado; ajuste se o alvo resistiu)');
    // golpe com cena própria da arma (30/12); sem cena, vale o efeito do tipo de dano
    const golpe = !p.awaken && (r.kind || 'dano') === 'dano' && !!W.DND_GOLPES && W.DND_GOLPES.arma(a.def.id, p.id);
    R.damage({ label: r.label || p.title, expr: r.expr, type: r.type, kind: r.kind || 'dano', notes, after: heal, golpe });
  }

  // ================= Forma Selvagem e companheiros =================
  const firstInt = (s) => { const m = String(s || '').match(/\d+/); return m ? Number(m[0]) : null; };
  /** PV de uma criatura invocada no círculo usado; variantes ("20 (apenas Ar) ou 30 (apenas Água e Terra)") viram opções. */
  const summonHp = (spell, level) => {
    const pv = String(W.DND_SUMMON ? W.DND_SUMMON.atCircle(spell.creature, level || spell.level, spell).pv : spell.creature.pv);
    const v = [...pv.matchAll(/(\d+) \(((?:apenas )?[^)]*?)\)/g)].map((x) => ({ hp: Number(x[1]), label: x[2] }));
    return v.length > 1 ? v : [{ hp: firstInt(pv), label: '' }];
  };
  const crLabel = (n) => (n === 0.25 ? '1/4' : n === 0.5 ? '1/2' : n === 0.125 ? '1/8' : String(n));
  const beastByName = (d, n) => (d.wildShape ? d.wildShape.beasts.find((b) => b.name === n) : null) || CH.bookCreatures().find((b) => b.name === n) || null;

  /** Forma Selvagem: formas conhecidas (Apêndice B), assumir a forma (gasta um uso e dá PV temporários) e a ficha da fera. */
  function wildShapeBox(d) {
    const ws = d.wildShape;
    if (!ws) return '';
    const st = c.state;
    const res = d.resources.find((r) => r.id === 'forma-selvagem');
    const left = res ? res.max - res.used : 0;
    const cur = st.wildShape ? beastByName(d, st.wildShape) : null;
    const moonAC = ws.moon && cur ? 13 + d.mods.sab : null;
    const body = cur
      ? html`<p class="ok">Em forma de <strong>${cur.name}</strong>. Você mantém seus PV, Dados de Vida, Inteligência, Sabedoria, Carisma, características de classe, idiomas, talentos e proficiências; não conjura magias, mas a Concentração continua.${moonAC && moonAC > (firstInt(cur.ca) || 0) ? html` CA ${moonAC} (13 + Sabedoria, Círculo da Lua).` : ''}</p>
        <p class="no-print"><button class="btn btn--sm" type="button" data-act="wild-end">Sair da forma</button></p>
        ${creatureBlock(cur)}`
      : html`<p class="muted small">Formas conhecidas ${ws.chosen.length}/${ws.known} · ND máximo ${crLabel(ws.maxCR)}${ws.fly ? '' : ' · sem Deslocamento de Voo'} · ao assumir: ${ws.tempHp} PV temporários. Usos: ${left}/${res ? res.max : 0}.</p>
        ${ws.chosen.length
          ? html`<div class="btn-row no-print">${ws.chosen.map((n) => html`<button class="btn btn--sm btn--primary" type="button" data-wild-go="${n}" ${raw(left > 0 ? '' : 'disabled')} title="Ação Bônus: gasta um uso de Forma Selvagem">Assumir ${n}</button>`)}</div>`
          : html`<p class="muted small">Nenhuma forma escolhida ainda.</p>`}`;
    return box('Forma Selvagem', body, 'bx--wild', html`<button class="btn btn--sm no-print" type="button" data-act="wild-pick" title="Você pode trocar uma forma ao completar um Descanso Longo">Escolher formas</button>`, { summary: cur ? 'Em forma de ' + cur.name : 'Usos ' + left + '/' + (res ? res.max : 0) });
  }

  /** Companheiros e criaturas: PV da fera do Companheiro Primal, do familiar, das invocações ou de qualquer criatura. */
  function companionsBox(d) {
    const relevant = c.companions.length || d.wildShape || d.features.some((f) => f.creatures) || castable(d).some((x) => x.s.creature);
    if (!relevant) return '';
    return box(
      'Companheiros e Criaturas',
      c.companions.length
        ? html`<div class="vitals__res">${c.companions.map((x) => html`<div class="res">
            <div class="res__head"><strong>${x.name}</strong><small class="muted">${x.source || 'criatura'}${x.hp <= 0 ? ' · 0 PV' : ''}</small></div>
            <div class="res__row">${meter('comp:' + x.uid, x.hp, x.hpMax, 'PV de ' + x.name)}
            <button class="btn btn--sm btn--ghost no-print" type="button" data-comp-del="${x.uid}" aria-label="Tirar ${x.name}">Tirar</button></div></div>`)}</div>`
        : html`<p class="muted small">Acompanhe aqui os PV da fera do Companheiro Primal, do familiar ou das criaturas invocadas (ao conjurar, ou com Adicionar).</p>`,
      'bx--companions',
      html`<button class="btn btn--sm no-print" type="button" data-act="comp-add">Adicionar</button>`,
      { summary: c.companions.map((x) => x.name + ' ' + x.hp + '/' + x.hpMax + ' PV').join(' · ') || 'nenhum' }
    );
  }
  function addCompanion(name, hpMax, source) {
    if (!name || !(hpMax > 0)) return;
    // a mesma origem (ex.: a mesma magia conjurada de novo) substitui a criatura anterior
    c.companions = c.companions.filter((x) => !(source && x.source === source && x.name === name));
    c.companions.push({ uid: CH.uid(), name, hp: hpMax, hpMax, source: source || '' });
  }

  // ================= página 2 =================
  function pageTwo(d, roll) {
    const det = (k, l, rows) => html`<label class="field"><span>${l}</span><textarea data-detail="${k}" rows="${rows || 3}">${W.DND_HOMEBREW.esconderNomes(c.details[k])}</textarea></label>`;
    const attuned = Array.isArray(c.attuned) ? c.attuned : [];
    return html`<div class="p2-grid">
      <div class="p2-left">
        ${castingBoxes(d, roll)}
        ${spellsBox(d)}
      </div>
      <div class="p2-right">
        ${box('Aparência', det('appearance', 'Aparência', 4), 'bx--plain')}
        ${box('História e Personalidade', html`${det('backstory', 'História', 4)}${det('personality', 'Traços')}${det('ideals', 'Ideais', 2)}${det('bonds', 'Vínculos', 2)}${det('flaws', 'Defeitos', 2)}
          <div class="bx bx--mini align">${field(ALIGN[c.alignment] || '—', 'Alinhamento')}</div>`, 'bx--story')}
        ${box('Idiomas', html`<p>${profList([...new Set(['Comum', ...c.languages, ...(d.classLanguages || []), ...c.extraProfs.languages])].map((l) => [l, l]), c.extraProfs.languages)}</p>`, 'bx--langs', html`<button class="btn btn--sm" type="button" data-act="profs" title="Idioma aprendido depois">Editar</button>`)}
        ${box(
          'Equipamento',
          html`${inventoryBox(d)}
            <div class="attuned"><h3>Itens Mágicos Sintonizados</h3>${[0, 1, 2].map((i) => html`<input type="text" data-attune="${i}" value="${attuned[i] || ''}" maxlength="60" aria-label="Item sintonizado ${i + 1}" />`)}</div>`,
          'bx--equip',
          html`<button class="btn btn--sm btn--primary" type="button" data-act="catalog">Catálogo de itens</button>`,
          { summary: c.items.length + ' itens' + (d.load ? ' · ' + m2(d.load.weight) + ' kg' : '') }
        )}
        ${box('Moedas', html`<div class="coins">${['pc', 'pp', 'pe', 'po', 'pl'].map((k) => html`<label><small>${k.toUpperCase()}</small><input type="number" min="0" data-coin="${k}" value="${c.coins[k] || 0}" /></label>`)}</div>`, 'bx--coins', null, { summary: ['pl', 'po', 'pe', 'pp', 'pc'].filter((k) => Number(c.coins[k])).map((k) => c.coins[k] + ' ' + k.toUpperCase()).join(' · ') || 'sem moedas' })}
        ${box('Anotações', det('notes', 'Anotações', 4), 'bx--plain')}
      </div>
    </div>`;
  }

  function castingBoxes(d, roll) {
    const st = c.state;
    const sc = d.spellcasting;
    if (!sc) return '';
    const slotCell = (lv, n) => html`<div class="slot-cell ${n ? '' : 'is-none'}"><small>${lv}º Círculo</small>
      <span class="slot-cell__row"><span class="slot-total" title="Total">${n || '—'}</span>${Array.from({ length: n }, (_, j) => html`<input type="checkbox" data-slot="${lv}" data-i="${j}" ${raw((st.slotsUsed[lv] || 0) > j ? 'checked' : '')} title="Espaço gasto" aria-label="${lv}º círculo, espaço ${j + 1} gasto" />`)}</span></div>`;
    return html`<div class="p2-top">
      <section class="bx bx--cast">
        ${field(sc.abilityName, 'Atributo de conjuração', 'cast-ab')}
        <div class="cast-grid">
          ${field(fmt(sc.attack - d.pb - (sc.itemBonus || 0)), 'Mod. de atributo de conjuração')}
          ${field(sc.saveDC, 'CD para evitar magia')}
          <div class="fld">${roll('data-roll="spell-attack"', html`<strong>${fmt(sc.attack)}</strong>`, 'Ataque mágico')}<small>Bônus de ataque mágico</small></div>
          ${field(c.spells.length + '/' + sc.prepared, 'Preparadas')}
        </div>
      </section>
      <section class="bx bx--slots"><div class="bx__head"><h2>Espaços de Magia</h2><small class="muted">total · marque o gasto</small></div>
        ${sc.pact
          ? html`<div class="slot-grid"><div class="slot-cell"><small>Pacto (${sc.pact.level}º círculo)</small><span class="slot-cell__row"><span class="slot-total">${sc.pact.count}</span>${Array.from({ length: sc.pact.count }, (_, i) => html`<input type="checkbox" data-pact="${i}" ${raw(st.pactUsed > i ? 'checked' : '')} title="Espaço gasto" aria-label="Espaço de Pacto ${i + 1} gasto" />`)}</span></div></div>`
          : html`<div class="slot-grid">${Array.from({ length: 9 }, (_, i) => slotCell(i + 1, sc.slots[i] || 0))}</div>`}
      </section>
    </div>`;
  }

  /** Truques e Magias Preparadas: uma linha por magia (como a tabela do livro), que abre a descrição. */
  /** Círculo da Terra: terreno escolhido no último Descanso Longo (troca a tabela de magias sempre preparadas). */
  function landPicker(d) {
    const land = d.subclassSpells.land;
    if (!land) return '';
    return html`<p class="no-print"><label class="toggle" title="Escolhido ao completar um Descanso Longo">Terreno do Círculo da Terra
      <select data-state-land>${[html`<option value="">escolha</option>`, ...land.options.map((o) => html`<option value="${o}" ${raw(land.chosen === o ? 'selected' : '')}>${o}</option>`)]}</select></label>
      ${land.chosen ? '' : html`<small class="muted"> escolha o terreno para ver as magias do círculo</small>`}</p>`;
  }

  function spellsBox(d) {
    const sc = d.spellcasting;
    const spells = castable(d);
    const bookOnly = sc && sc.spellbook != null ? sortSpells(c.spellbook.filter((id) => !c.spells.includes(id)).map(spellById)) : [];
    const crm = (s) => html`<span class="sp-crm"><b class="${s.concentration ? 'on' : ''}" title="Concentração">C</b><b class="${s.ritual ? 'on' : ''}" title="Ritual">R</b><b class="${/(^|,\s*)M\b/.test(s.components || '') ? 'on' : ''}" title="Material">M</b></span>`;
    const body = (s, src) => html`<div class="acc__body prose"><p class="muted">${s.school} · Alcance ${s.range} · ${s.components} · ${s.duration}</p>${W.DND_DOM.linkCreatures(paragraphs(s.text, s.tables), { base: 'compendio.html', blank: true })}${s.higherLevels ? html`<p><span class="rule-title">Círculo Superior.</span> ${s.higherLevels}</p>` : ''}${s.cantripUpgrade ? html`<p><span class="rule-title">Aprimoramento de Truque.</span> ${s.cantripUpgrade}</p>` : ''}${creatureBlock(s.creature, { spell: s, caster: casterFor(d, src) })}${s.creature ? '' : bookFigure(s.figure)}
          <p class="no-print"><button class="btn btn--sm" type="button" data-spell-edit="${s.id}" title="Muda nome, tempo de conjuração, descrição etc. só nesta ficha">Editar magia</button></p>`;
    const actions = html`
      ${sc ? html`<button class="btn btn--sm" type="button" data-act="prepare">${sc.spellbook != null ? 'Grimório e preparo' : 'Preparar magias'}</button>` : ''}
      <button class="btn btn--sm" type="button" data-act="spell-add" title="Magia aprendida por talento, item, bênção ou concedida por um NPC">Adicionar magia de outra fonte</button>`;
    return box(
      'Truques e Magias Preparadas',
      html`
      ${!sc && !spells.length
        ? html`<div class="empty-state"><p>${d.cls ? d.cls.name : 'Esta classe'} não conjura magias pela classe neste nível.</p><p class="muted">Magias aprendidas de outra forma — um talento, um item, uma bênção ou algo que um NPC concedeu — entram aqui com <strong>Adicionar magia de outra fonte</strong>, com o atributo e a quantidade de usos que o mestre definir.</p></div>`
        : ''}
      ${c.state.wildShape ? html`<p class="warn">Em Forma Selvagem (${c.state.wildShape}): sem conjuração; a Concentração continua.</p>` : ''}
      ${landPicker(d)}
      ${spells.length
        ? html`<div class="sp-head" aria-hidden="true"><span>Círculo</span><span>Nome</span><span>Tempo de Conjuração</span><span>Alcance</span><span title="Concentração, Ritual e Material Necessário">C R M</span><span>Observações</span><span></span></div>`
        : ''}
      ${spells.map(({ s, src, extra }, i) => {
        const info = AUTO.analyze(s);
        const tags = [info.attack ? 'ataque' : '', info.save ? 'salv. ' + ABBR[info.save].slice(0, 3) : '', info.damage ? withBonus(AUTO.effectExpr(s, info, c.level, s.level, 0), spellDamageBonus(d, s, src, info).bonus) + ' ' + (info.damageType || '') : '', info.heal ? 'cura ' + info.heal : ''].filter(Boolean).join(' · ');
        const usesTxt = extra && extra.mode === 'usos' ? `${(extra.max || 1) - (extra.used || 0)}/${extra.max || 1} usos` : extra && extra.mode === 'livre' ? 'à vontade' : '';
        return html`<details class="acc spell-acc sp-row" data-key="sp-${s.id}-${src}"><summary>
          <span class="sp-lv">${s.level ? s.level + 'º' : 'Truque'}</span>
          <span class="spell-name">${s.name}${src !== 'classe' ? html` <small class="muted">(${srcLabel({ src, extra, sp: s })})</small>` : ''}${s.custom ? html` <small class="chip">própria</small>` : s._edited ? html` <small class="chip" title="Alterada nesta ficha">editada</small>` : ''}</span>
          <span class="sp-time">${s.castingTime}</span>
          <span class="sp-range">${s.range}</span>
          ${crm(s)}
          <span class="sp-notes">${[tags, usesTxt].filter(Boolean).join(' · ')}</span>
          <button class="btn btn--sm btn--primary no-print" type="button" data-cast="${i}">${s.level ? 'Conjurar' : 'Usar'}</button></summary>
          ${body(s, src)}
          ${extra
            ? html`<div class="extra-box no-print"><p class="muted">Origem: ${extra.source || '—'} · Atributo: ${ABBR[extra.ability]} · CD ${8 + d.pb + d.mods[extra.ability]} · Ataque ${fmt(d.pb + d.mods[extra.ability])} · ${extra.mode === 'usos' ? (extra.max || 1) + ' uso(s), recupera em ' + RECHARGE[extra.recharge || 'longo'] : extra.mode === 'espaco' ? 'gasta espaços de magia' : 'à vontade'}</p>
              ${extra.mode === 'usos' ? meter('xsp:' + extra.uid, (extra.max || 1) - (extra.used || 0), extra.max || 1, 'Usos de ' + s.name) : ''}
              <button class="btn btn--sm btn--danger" type="button" data-xsp-del="${extra.uid}">Remover magia</button></div>`
            : ''}</div></details>`;
      })}
      ${bookOnly.length ? html`<h3>Grimório <small class="muted">(${c.spellbook.length} magias; ${bookOnly.length} não preparadas)</small></h3>${bookOnly.map((s) => html`<details class="acc spell-acc sp-row" data-key="bk-${s.id}"><summary><span class="sp-lv">${s.level}º</span><span class="spell-name">${s.name}${s._edited ? html` <small class="chip">editada</small>` : ''}</span><span class="sp-time">${s.castingTime}</span><span class="sp-range">${s.range}</span>${crm(s)}<span class="sp-notes"></span>${s.ritual ? html`<button class="btn btn--sm no-print" type="button" data-ritual="${s.id}">Ritual</button>` : html`<span></span>`}</summary>${body(s, 'classe')}</div></details>`)}` : ''}`,
      'bx--spells',
      actions,
      { summary: c.cantrips.length + ' truques · ' + castable(d).filter((x) => x.s.level > 0).length + ' magias' }
    );
  }

  /** Equipamento (o inventário completo: carga, estado de cada item, quantidade, catálogo, anotações). */
  function inventoryBox(d) {
    const load = d.load;
    return html`
      ${load
        ? html`<div class="load-summary ${load.over ? 'is-over' : ''}">
            <span><strong>${m2(load.weight)} kg</strong> de ${m2(load.capacity)} kg</span>
            <span class="load-bar" aria-hidden="true"><span style="width:${Math.min(100, Math.round((load.weight / load.capacity) * 100))}%"></span></span>
            ${load.over ? html`<p class="bad">Acima da capacidade de carga (Força × 7,5 kg): enquanto carregar esse peso, seu deslocamento não passa de 1,5 m.</p>` : ''}
          </div>`
        : ''}
      <div class="inv-tools no-print">
        <input type="search" data-inv-filter data-focus-key="inv-filter" placeholder="Filtrar itens…" value="${invFilter}" aria-label="Filtrar itens" />
        <button class="btn btn--sm btn--ghost" type="button" data-act="sort-items" title="Ordena por nome. Muda a ordem salva da lista.">Ordenar A–Z</button>
      </div>
      ${c.items.length
        ? html`<ul class="items">${c.items.map((it, i) => {
            const info = INV.lookup(it.ref);
            const equippable = ['arma', 'armadura', 'escudo'].includes(it.kind);
            const isKit = info && info.type === 'equip' && /^kit-de-/.test(info.data.id) && !INV.consumable(it);
            const cons = INV.consumable(it);
            const state = itemState(it);
            const art = artOf(d, it);
            const shownBonus = art ? Math.max(art.bonus, Number(it.bonus) || 0) : it.bonus;
            return html`<li class="item ${it.equipped ? 'is-equipped' : ''} ${state === 'guardado' ? 'is-stowed' : ''} ${it.qty ? '' : 'is-empty'}" data-item-name="${INV.fold(it.name + ' ' + (it.notes || '') + ' ' + (KIND_LABEL[it.kind] || '') + ' ' + ITEM_STATES[state])}">
              <div class="item__main"><strong>${it.name}${shownBonus ? ' +' + shownBonus : ''}</strong>
                <small class="muted">${KIND_LABEL[it.kind] || it.kind}${it.weight ? ' · ' + m2(it.weight * it.qty) + ' kg' : ''}${cons && cons.charges ? ' · ' + (it.charges == null ? cons.charges : it.charges) + ' usos' : ''}${art ? ' · Estágio ' + art.stage.name : ''}${it.notes ? ' · ' + it.notes : ''}${it.source ? ' · ' + it.source : ''}</small>
                <div class="seg no-print" role="group" aria-label="Estado de ${it.name}">${Object.entries(ITEM_STATES).map(([k, l]) => html`<button type="button" class="seg__btn ${state === k ? 'is-on' : ''}" aria-pressed="${state === k}" data-item-state="${i}" data-to="${k}" title="${ITEM_STATE_HELP[k](it)}">${k === 'uso' ? useLabel(it) : l}</button>`)}</div>
                <small class="print-only">${state === 'uso' ? useLabel(it) : ITEM_STATES[state]} · ${it.qty}×</small></div>
              ${cons ? html`<button type="button" class="btn btn--sm item__use no-print" data-item-use="${i}" ${raw(it.qty > 0 ? '' : 'disabled')}>Usar</button>` : html`<span></span>`}
              <div class="item__qty no-print"><button type="button" class="btn btn--sm" data-item-dec="${i}" aria-label="Diminuir">−</button><input type="number" min="0" data-item-qty="${i}" value="${it.qty}" aria-label="Quantidade" /><button type="button" class="btn btn--sm" data-item-inc="${i}" aria-label="Aumentar">+</button></div>
              <details class="menu item__menu no-print"><summary class="btn btn--sm btn--ghost" aria-label="Ações do item">⋯</summary><div class="menu__list">
                <button type="button" class="btn btn--sm btn--ghost" data-item-edit="${i}">Editar item (nome, peso, tipo…)</button>
                ${isKit ? html`<button type="button" class="btn btn--sm btn--ghost" data-item-unpack="${i}">Abrir kit (separar itens)</button>` : ''}
                ${art ? html`<p class="small muted">Bônus mágico pelo estágio (${art.def.name}): +${art.bonus}.</p>` : equippable ? html`<label class="field field--inline"><span>Bônus mágico</span><select data-item-bonus="${i}">${[0, 1, 2, 3].map((n) => html`<option value="${n}" ${raw(Number(it.bonus) === n ? 'selected' : '')}>+${n}</option>`)}</select></label>` : ''}
                <label class="field"><span>Anotação</span><input type="text" data-item-note="${i}" value="${it.notes || ''}" maxlength="80" /></label>
                <button type="button" class="btn btn--sm btn--danger" data-item-del="${i}">Remover</button>
              </div></details>
            </li>`;
          })}</ul><p class="muted inv-empty" hidden>Nenhum item com esse filtro. <button type="button" class="btn btn--sm btn--ghost" data-act="clear-filter">Limpar filtro</button></p>`
        : html`<p class="muted">Inventário vazio. Use o <strong>Catálogo de itens</strong> ou o campo abaixo.</p>`}
      <form class="add-item no-print" data-add-item>
        <input type="text" name="name" list="item-catalog" placeholder="Adicionar item (catálogo ou nome livre)" autocomplete="off" />
        <input type="number" name="qty" min="1" value="1" aria-label="Quantidade" />
        <input type="text" name="weight" placeholder="kg" aria-label="Peso por unidade (itens livres)" />
        <button class="btn btn--sm" type="submit">Adicionar</button>
        <datalist id="item-catalog">${INV.catalog().map((x) => html`<option value="${x.name}">${x.group} · ${x.cost}</option>`)}</datalist>
      </form>
      <label class="field"><span>Anotações do inventário</span><textarea data-field="inventory" rows="3">${c.inventory}</textarea></label>`;
  }

  function applyInvFilter() {
    const q = INV.fold(invFilter.trim());
    const rows = $$('#app .items .item');
    let shown = 0;
    for (const li of rows) {
      const ok = !q || li.dataset.itemName.includes(q);
      li.hidden = !ok;
      if (ok) shown++;
    }
    const empty = $('#app .inv-empty');
    if (empty) empty.hidden = !(q && rows.length && !shown);
  }

  // ================= diálogos =================
  function dlg() {
    let el = $('#sheet-dialog');
    if (!el) {
      el = document.createElement('dialog');
      el.id = 'sheet-dialog';
      el.className = 'dialog sheet-dialog';
      document.body.append(el);
      el.addEventListener('click', onDialogClick);
      el.addEventListener('change', onDialogChange);
      el.addEventListener('input', onDialogInput);
      el.addEventListener('submit', onDialogSubmit);
      el.addEventListener('close', () => {
        dialogMode = null;
        render();
      });
    }
    return el;
  }

  function spellResults(m) {
    const q = INV.fold(m.q || '');
    const list = W.DND_SPELLS.filter((s) => (!q || INV.fold(s.name).includes(q)) && (m.lv === '' || m.lv == null || s.level === Number(m.lv)) && (!m.cls || (s.classes || []).includes(m.cls))).sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
    return html`<p class="muted small">${list.length} magia(s)${list.length > 60 ? ' — mostrando 60, refine a busca' : ''}</p>
      <ul class="pick-list">${list.slice(0, 60).map((s) => html`<li><details><summary><span><strong>${s.name}</strong> <small class="muted">${s.level ? s.level + 'º círculo' : 'Truque'} · ${s.school} · ${(s.classes || []).join(', ')}</small></span><button type="button" class="btn btn--sm btn--primary" data-pick-spell="${s.id}">Escolher</button></summary><div class="prose"><p class="muted">${s.castingTime} · ${s.range} · ${s.components} · ${s.duration}</p>${paragraphs(s.text, s.tables)}${creatureBlock(s.creature, { spell: s, caster: s.creature ? casterFor(CH.derive(c), 'classe') : null })}${s.creature ? '' : bookFigure(s.figure)}</div></details></li>`)}</ul>`;
  }

  function itemResults(m) {
    const q = INV.fold(m.q || '');
    const list = INV.catalog().filter((x) => (!q || INV.fold(x.name).includes(q)) && (!m.group || x.group === m.group));
    return html`<p class="muted small">${list.length} item(ns)</p>
      <ul class="pick-list">${list.map((x) => {
        const det = INV.details(x.ref) || { lines: [], text: [] };
        const have = c.items.filter((i) => i.ref === x.ref).reduce((s, i) => s + i.qty, 0);
        return html`<li><details><summary><span><strong>${x.name}</strong> <small class="muted">${x.group} · ${x.cost}${x.weight ? ' · ' + m2(x.weight) + ' kg' : ''}${have ? ' · você tem ' + have : ''}</small></span><button type="button" class="btn btn--sm btn--primary" data-pick-item="${x.ref}">Adicionar</button></summary>
          <div class="prose">${det.lines.length ? html`<p>${det.lines.join(' · ')}</p>` : ''}${paragraphs(det.text, det.tables)}</div></details></li>`;
      })}</ul>`;
  }

  function renderDialog() {
    const el = dlg();
    const m = dialogMode;
    if (!m) return;
    const d = CH.derive(c);
    let body;
    if (m.type === 'levelup' && m.stage === 'hp') {
      const next = c.level + 1;
      const hd = d.hitDie;
      const avg = Math.floor(hd / 2) + 1;
      const preview = CH.features({ ...c, level: next }).filter((f) => f.level === next);
      body = html`<h2>Subir para o nível ${next}</h2>
        <h3>Pontos de Vida</h3>
        <p>A cada nível você ganha <strong>1d${hd} ${fmt(d.mods.con)}</strong> PV (mínimo 1), ou o valor fixo.</p>
        <div class="opt-row">
          <label class="opt ${m.hp === 'avg' ? 'is-selected' : ''}"><input type="radio" name="lvhp" data-lv-hp="avg" ${raw(m.hp === 'avg' ? 'checked' : '')} /> Valor fixo: +${Math.max(1, avg + d.mods.con)} PV</label>
          <label class="opt ${m.hp === 'roll' ? 'is-selected' : ''}"><input type="radio" name="lvhp" data-lv-hp="roll" ${raw(m.hp === 'roll' ? 'checked' : '')} /> ${m.rolled ? html`Rolado: <strong>${m.rolled}</strong> → +${Math.max(1, m.rolled + d.mods.con)} PV` : html`Rolar 1d${hd}`}</label>
        </div>
        <h3>Novidades no nível ${next}</h3>
        ${preview.length
          ? preview.map((f) => html`<details class="acc"><summary>${f.name}<span class="acc__level">${f.source}</span></summary><div class="acc__body prose">${paragraphs(f.text, f.tables)}${f.creatures ? featureCreatures(f, CH.derive({ ...c, level: next }), next) : ''}</div></details>`)
          : html`<p class="muted">Nenhuma característica nova de classe neste nível.</p>`}
        <p class="muted">Ao confirmar, as escolhas do novo nível (subclasse, talentos, magias, opções de classe) aparecem aqui mesmo.</p>
        <div class="btn-row dialog-actions"><button class="btn btn--primary" type="button" data-dlg="level-confirm">Confirmar nível ${next}</button><button class="btn btn--ghost" type="button" data-dlg="close">Cancelar</button></div>`;
    } else if (m.type === 'levelup' || m.type === 'choices') {
      const pend = CHO.pendingSections(c);
      if (m.type === 'levelup' && !m.sections) m.sections = pend.length ? pend : [];
      const list = m.sections || (pend.length ? pend : allSections(d));
      body = html`<h2>${m.type === 'levelup' ? 'Nível ' + c.level + ' — escolhas' : 'Escolhas do personagem'}</h2>
        ${m.type === 'levelup' ? html`<p class="ok">+${m.gained} PV máximos (agora ${d.hpMax}).${m.newFeatures ? ' Novas características: ' + m.newFeatures + '.' : ''}</p>` : ''}
        ${m.type === 'choices' && !m.sections && !pend.length ? html`<p class="ok">Nenhuma escolha pendente. Você pode revisar as escolhas abaixo.</p>` : ''}
        ${list.length ? CHO.sections(c, list) : html`<p class="ok">Nada a escolher neste nível. ✦</p>`}
        <div class="btn-row dialog-actions">
          ${pend.length ? html`<span class="bad small">Falta: ${CHO.pendingMessages(c).join(' · ')}</span>` : html`<span class="muted">Tudo resolvido ✦</span>`}
          ${m.type === 'levelup' ? html`<button class="btn btn--ghost" type="button" data-dlg="level-undo">Desfazer subida</button>` : ''}
          <button class="btn btn--primary" type="button" data-dlg="choices-done">Concluir</button>
        </div>`;
    } else if (m.type === 'prepare') {
      const sc = d.spellcasting;
      body = html`<h2>${sc && sc.spellbook != null ? 'Grimório e magias preparadas' : 'Preparar magias'}</h2>
        <p class="muted">Você pode mudar as magias preparadas ao terminar um Descanso Longo.</p>
        ${CHO.sections(c, sc && sc.spellbook != null ? ['cantrips', 'book', 'prepared'] : ['cantrips', 'prepared'])}
        <div class="btn-row dialog-actions"><button class="btn btn--primary" type="button" data-dlg="close">Concluir</button></div>`;
    } else if (m.type === 'cast') {
      const s = m.spell;
      const slots = availableSlots(d).filter((x) => x.level >= s.level);
      const usable = slots.filter((x) => x.left > 0);
      const slotted = needsSlot(m.src);
      const cs = classSpellOf(d, s, m.src);
      const canGo = m.ritual || (!slotted && !(cs && classFreeLeft(cs) === 0)) || (slotted && usable.some((x) => x.level === m.level));
      body = html`<h2>Conjurar ${s.name}</h2>
        <p class="muted">${s.level}º círculo · ${s.castingTime} · ${s.range} · ${s.duration}${s.concentration ? ' · Concentração' : ''}</p>
        ${s.higherLevels ? html`<p><span class="rule-title">Círculo Superior.</span> ${s.higherLevels}</p>` : ''}
        ${s.creature ? creatureBlock(s.creature, { spell: s, circle: m.level || s.level, caster: casterFor(d, m.src) }) : ''}
        ${slotted
          ? html`<h4>Espaço de magia</h4><div class="opt-row">${slots.map((x) => html`<label class="opt ${m.level === x.level ? 'is-selected' : ''} ${x.left ? '' : 'is-blocked'}"><input type="radio" name="castlv" data-cast-level="${x.level}" ${raw(m.level === x.level ? 'checked' : '')} ${raw(x.left ? '' : 'disabled')} /> ${x.level}º${x.pact ? ' (Pacto)' : ''} <small>· ${x.left} livre(s)</small></label>`)}</div>
            ${!usable.length ? html`<p class="bad">Sem espaços disponíveis.</p>` : ''}`
          : cs
            ? html`<p class="${classFreeLeft(cs) === 0 ? 'bad' : 'muted'}">${m.src}: ${cs.free === 'sempre' ? 'sem gastar espaço, no círculo mais baixo (para um círculo maior, conjure pela magia preparada gastando espaço).' : 'uma vez sem gastar espaço, de novo depois de um ' + (cs.free === 'curto' ? 'Descanso Curto ou Longo' : 'Descanso Longo') + '.' + (classFreeLeft(cs) === 0 ? ' Já usada.' : '')}</p>`
            : html`<p class="muted">Magia de ${m.src}: normalmente uma vez por Descanso Longo sem gastar espaço.</p>`}
        ${s.creature ? (() => {
          const vs = summonHp(s, m.level);
          return html`<label class="check"><input type="checkbox" data-cast-track ${raw(m.track !== false ? 'checked' : '')} /> Acompanhar os PV da criatura em Companheiros e Criaturas</label>
            ${vs.length > 1 ? html`<label class="field"><span>Variante</span><select data-cast-variant>${vs.map((v, i) => html`<option value="${i}" ${raw((m.variant || 0) === i ? 'selected' : '')}>${v.label} · ${v.hp} PV</option>`)}</select></label>` : ''}`;
        })() : ''}
        ${s.ritual ? html`<label class="check"><input type="checkbox" data-cast-ritual ${raw(m.ritual ? 'checked' : '')} /> Conjurar como Ritual (+10 minutos, sem gastar espaço)</label>` : ''}
        ${s.concentration && c.state.concentration ? html`<p class="warn">Isso encerra a Concentração em ${c.state.concentration}.</p>` : ''}
        <div class="btn-row dialog-actions"><button class="btn btn--primary" type="button" data-dlg="cast-go" ${raw(canGo ? '' : 'disabled')}>Conjurar</button><button class="btn btn--ghost" type="button" data-dlg="close">Cancelar</button></div>`;
    } else if (m.type === 'smite') {
      const slots = availableSlots(d).filter((x) => x.left > 0 && !x.pact);
      const free = freeSmite(d) && !c.state.freeSmiteUsed;
      if (m.level == null) m.level = free ? 'free' : slots.length ? slots[0].level : null;
      const circle = m.level === 'free' ? 1 : Number(m.level) || 1;
      const n = 2 + (circle - 1) + (m.fiend ? 1 : 0);
      body = html`<h2>Destruição Divina</h2>
        <p class="muted">Ação Bônus, logo depois de acertar com arma corpo a corpo ou Ataque Desarmado. 2d8 Radiante, +1d8 por círculo acima do 1º, +1d8 contra Ínfero ou Morto-vivo.${m.crit ? ' Acerto Crítico: os dados dobram.' : ''}</p>
        ${free || slots.length
          ? html`<div class="opt-row">${free ? html`<label class="opt ${m.level === 'free' ? 'is-selected' : ''}"><input type="radio" name="smite-lv" data-smite-level="free" ${raw(m.level === 'free' ? 'checked' : '')} /> Sem espaço (Destruição do Paladino, 1×/Descanso Longo)</label>` : ''}
            ${slots.map((x) => html`<label class="opt ${Number(m.level) === x.level ? 'is-selected' : ''}"><input type="radio" name="smite-lv" data-smite-level="${x.level}" ${raw(Number(m.level) === x.level ? 'checked' : '')} /> Espaço de ${x.level}º círculo (${x.left} livres)</label>`)}</div>
            <label class="check"><input type="checkbox" data-smite-fiend ${raw(m.fiend ? 'checked' : '')} /> Alvo Ínfero ou Morto-vivo (+1d8)</label>
            <p><strong>${m.crit ? n * 2 : n}d8 Radiante</strong></p>
            <div class="btn-row dialog-actions"><button class="btn btn--primary" type="button" data-dlg="smite-go">Destruir</button><button class="btn btn--ghost" type="button" data-dlg="close">Cancelar</button></div>`
          : html`<p class="warn">Sem espaços de magia livres${freeSmite(d) ? ' e o uso sem espaço já foi gasto até o Descanso Longo' : ''}.</p><div class="btn-row dialog-actions"><button class="btn btn--ghost" type="button" data-dlg="close">Fechar</button></div>`}`;
    } else if (m.type === 'wild-pick') {
      const ws = d.wildShape;
      body = html`<h2>Formas da Forma Selvagem</h2>
        <p class="muted">Escolha até ${ws.known} Feras do Apêndice B com ND até ${crLabel(ws.maxCR)}${ws.fly ? '' : ', sem Deslocamento de Voo'}. Você pode trocar uma forma ao completar um Descanso Longo.</p>
        <p><strong>${m.draft.length}/${ws.known}</strong> escolhidas</p>
        <div class="check-row">${ws.beasts.map((b) => html`<label class="check"><input type="checkbox" data-wild-check value="${b.name}" ${raw(m.draft.includes(b.name) ? 'checked' : '')} ${raw(!m.draft.includes(b.name) && m.draft.length >= ws.known ? 'disabled' : '')} /> ${b.name} <small class="muted">ND ${crLabel(CH.creatureCR(b))} · CA ${b.ca} · ${b.speed}</small></label>`)}</div>
        <div class="btn-row dialog-actions"><button class="btn btn--primary" type="button" data-dlg="wild-save">Salvar</button><button class="btn btn--ghost" type="button" data-dlg="close">Cancelar</button></div>`;
    } else if (m.type === 'comp-add') {
      const all = CH.bookCreatures();
      body = html`<h2>Adicionar companheiro ou criatura</h2>
        <p class="muted">Para acompanhar os PV: um familiar, uma montaria, uma fera, uma criatura invocada.</p>
        <div class="form-grid">
          <label class="field field--wide"><span>Do Apêndice B (opcional)</span><select data-comp-from><option value="">—</option>${all.map((b) => html`<option value="${b.name}" ${raw(m.name === b.name ? 'selected' : '')}>${b.name} (PV ${firstInt(b.pv)})</option>`)}</select></label>
          <label class="field"><span>Nome</span><input id="comp-name" maxlength="60" value="${m.name}" /></label>
          <label class="field"><span>PV máximos</span><input id="comp-hp" type="number" min="1" max="999" value="${m.hp}" /></label>
        </div>
        <div class="btn-row dialog-actions"><button class="btn btn--primary" type="button" data-dlg="comp-save">Adicionar</button><button class="btn btn--ghost" type="button" data-dlg="close">Cancelar</button></div>`;
    } else if (m.type === 'feature') {
      const f = m.f;
      body = html`<h2>${m.isNew ? 'Adicionar habilidade' : 'Editar habilidade'}</h2>
        <p class="muted">Para o que o personagem ganhou fora da progressão da classe: uma bênção, um treino, um item, algo que um NPC concedeu. Se tiver usos, o contador aparece no quadro Características de Classe.</p>
        <form class="form-grid" data-feature-form>
          <label class="field"><span>Nome</span><input name="name" required maxlength="80" value="${f.name || ''}" /></label>
          <label class="field"><span>Origem</span><input name="source" maxlength="80" value="${f.source || ''}" placeholder="Ex.: Bênção do Templo de Lathander" /></label>
          <label class="field field--wide"><span>O que faz</span><textarea name="text" rows="5">${f.text || ''}</textarea></label>
          <label class="field"><span>Usos (0 = sem contador)</span><input name="max" type="number" min="0" max="99" value="${Number(f.max) || 0}" /></label>
          <label class="field"><span>Recupera em</span><select name="recharge">${Object.entries(RECHARGE).map(([k, l]) => html`<option value="${k}" ${raw((f.recharge || '') === k ? 'selected' : '')}>${l}</option>`)}</select></label>
          <div class="btn-row dialog-actions">
            ${m.isNew ? '' : html`<button class="btn btn--danger" type="button" data-dlg="feature-del">Remover</button>`}
            <button class="btn btn--primary" type="submit">Salvar</button><button class="btn btn--ghost" type="button" data-dlg="close">Cancelar</button>
          </div>
        </form>`;
    } else if (m.type === 'spell-add') {
      if (!m.pick) {
        const classes = [...new Set(W.DND_SPELLS.flatMap((s) => s.classes || []))].sort();
        body = html`<h2>Adicionar magia de outra fonte</h2>
          <div class="row-between"><p class="muted">Escolha a magia no catálogo. Em seguida você define de onde ela veio, o atributo usado e quantas vezes pode conjurar.</p><button class="btn btn--sm" type="button" data-dlg="spell-custom" title="Magia que não existe no livro (criada pelo mestre)">Criar magia própria</button></div>
          <div class="inv-tools"><input type="search" data-spell-q placeholder="Buscar magia…" value="${m.q || ''}" aria-label="Buscar magia" />
            <select data-spell-lv aria-label="Círculo"><option value="">Todos os círculos</option>${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => html`<option value="${n}" ${raw(String(m.lv) === String(n) ? 'selected' : '')}>${n ? n + 'º círculo' : 'Truques'}</option>`)}</select>
            <select data-spell-cls aria-label="Lista de classe"><option value="">Todas as listas</option>${classes.map((k) => html`<option ${raw(m.cls === k ? 'selected' : '')}>${k}</option>`)}</select></div>
          <div id="spell-results">${spellResults(m)}</div>
          <div class="btn-row dialog-actions"><button class="btn btn--ghost" type="button" data-dlg="close">Fechar</button></div>`;
      } else {
        const s = spellById(m.pick);
        const best = ['int', 'sab', 'car'].sort((a, b) => d.mods[b] - d.mods[a])[0];
        body = html`<h2>${s.name}</h2>
          <p class="muted">${s.level ? s.level + 'º círculo' : 'Truque'} · ${s.school} · ${s.castingTime} · ${s.range}</p>
          <form class="form-grid" data-xsp-form>
            <label class="field"><span>Origem</span><input name="source" maxlength="80" placeholder="Ex.: concedida pela dríade" value="" /></label>
            <label class="field"><span>Atributo de conjuração</span><select name="ability">${['int', 'sab', 'car'].map((k) => html`<option value="${k}" ${raw(k === best ? 'selected' : '')}>${ABBR[k]} (${fmt(d.mods[k])})</option>`)}</select></label>
            <label class="field"><span>Como conjura</span><select name="mode">
              <option value="usos" ${raw(s.level ? 'selected' : '')}>Usos por descanso</option>
              <option value="livre" ${raw(s.level ? '' : 'selected')}>À vontade</option>
              <option value="espaco">Gasta espaços de magia</option></select></label>
            <label class="field"><span>Usos</span><input name="max" type="number" min="1" max="20" value="1" /></label>
            <label class="field"><span>Recupera em</span><select name="recharge"><option value="longo">Descanso Longo</option><option value="curto">Descanso Curto</option></select></label>
            <div class="btn-row dialog-actions"><button class="btn btn--ghost" type="button" data-dlg="spell-back">Voltar</button><button class="btn btn--primary" type="submit">Adicionar à ficha</button></div>
          </form>`;
      }
    } else if (m.type === 'catalog') {
      const groups = [...new Set(INV.catalog().map((x) => x.group))];
      body = html`<h2>Catálogo de itens</h2>
        <p class="muted">Abra um item para ver os detalhes. "Adicionar" põe uma unidade no inventário (clique de novo para mais).</p>
        <div class="inv-tools"><input type="search" data-item-q placeholder="Buscar item…" value="${m.q || ''}" aria-label="Buscar item" />
          <select data-item-group aria-label="Categoria"><option value="">Todas as categorias</option>${groups.map((g) => html`<option ${raw(m.group === g ? 'selected' : '')}>${g}</option>`)}</select></div>
        <div id="item-results">${itemResults(m)}</div>
        <div class="btn-row dialog-actions"><button class="btn btn--primary" type="button" data-dlg="close">Concluir</button></div>`;
    } else if (m.type === 'equip') {
      const it = c.items[m.i];
      const clone = CH.normalize(JSON.parse(JSON.stringify(c)));
      const ci = clone.items[m.i];
      ci.equipped = m.to;
      if (m.to) for (const o of clone.items) if (o !== ci && o.kind === ci.kind) o.equipped = false;
      const after = CH.derive(clone);
      const replaced = m.to ? c.items.find((o) => o !== it && o.kind === it.kind && o.equipped) : null;
      body = html`<h2>${m.to ? (it.kind === 'escudo' ? 'Empunhar ' : 'Vestir ') : 'Tirar '}${it.name}?</h2>
        <div class="equip-preview">
          <div class="stat"><small>CA agora</small><strong>${d.ac.value}</strong><span>${d.ac.label}</span></div>
          <span class="equip-preview__arrow" aria-hidden="true">→</span>
          <div class="stat ${after.ac.value > d.ac.value ? 'is-up' : after.ac.value < d.ac.value ? 'is-down' : ''}"><small>CA depois</small><strong>${after.ac.value}</strong><span>${after.ac.label}</span></div>
        </div>
        ${replaced ? html`<p>Isso tira ${replaced.name}.</p>` : ''}
        ${after.armorIssues.length ? html`<p class="warn">${after.armorIssues.join(' ')}</p>` : ''}
        ${after.stealthDisadvantage ? html`<p class="muted">Desvantagem em testes de Furtividade.</p>` : ''}
        ${it.kind === 'armadura' ? html`<p class="muted">Vestir ou tirar armadura leva tempo (Leve 1 min · Média 5 min · Pesada 10 min para vestir).</p>` : ''}
        <div class="btn-row dialog-actions"><button class="btn btn--primary" type="button" data-dlg="equip-go">Confirmar</button><button class="btn btn--ghost" type="button" data-dlg="close">Cancelar</button></div>`;
    } else if (m.type === 'profs') {
      const b = baseProfs();
      const x = m.draft;
      const box = (k, id, label, baseHas) => html`<label class="check ${baseHas ? 'is-base' : ''}"><input type="checkbox" data-xp-check="${k}" value="${id}" ${raw(baseHas || x[k].includes(id) ? 'checked' : '')} ${raw(baseHas ? 'disabled' : '')} /> ${label}${baseHas ? html` <small class="muted">(já tem)</small>` : ''}</label>`;
      const chips = (k, label, only) => (x[k].filter(only || (() => true)).length ? html`<div class="chips">${x[k].filter(only || (() => true)).map((v) => html`<span class="chip chip--edit">${label(v)}<button type="button" class="chip__x" data-xp-del="${k}" data-v="${v}" aria-label="Remover ${label(v)}">×</button></span>`)}</div>` : '');
      const weaponsOpts = W.DND_EQUIPMENT.weapons.filter((w) => !CH.weaponProficient(b.weaponTraining, w) && !x.weapons.includes('arma:' + w.id));
      const langs = [...CORE.LANGUAGES.common, ...CORE.LANGUAGES.rare].filter((l) => !c.languages.includes(l) && !x.languages.includes(l));
      const tools = W.DND_EQUIPMENT.tools.map((t) => t.name).filter((t) => !b.toolProfs.includes(t) && !x.tools.includes(t));
      body = html`<h2>Proficiências</h2>
        <p class="muted">Para o que o personagem aprendeu depois — um treino, algo que um NPC ensinou, um talento ou um item. O que já vem da classe, espécie e antecedente aparece marcado e não sai daqui (mude no criador).</p>
        <div class="prof-edit">
          <fieldset><legend>Armaduras</legend><div class="check-row">${Object.entries(W.DND_CLASS_LABELS.ARMOR_LABEL).map(([id, l]) => box('armor', id, l, b.armorTraining.includes(id)))}</div></fieldset>
          <fieldset><legend>Armas</legend>
            <div class="check-row">${['simples', 'marcial'].map((id) => box('weapons', id, W.DND_CLASS_LABELS.WEAPON_LABEL[id], b.weaponTraining.includes(id)))}</div>
            ${chips('weapons', weaponLabel, (v) => v.startsWith('arma:'))}
            ${weaponsOpts.length ? html`<div class="add-row"><select data-xp-pick="weapons" aria-label="Arma específica"><option value="">Arma específica…</option>${weaponsOpts.map((w) => html`<option value="arma:${w.id}">${w.name}</option>`)}</select><button class="btn btn--sm" type="button" data-dlg="xp-add" data-k="weapons">Adicionar</button></div>` : ''}
          </fieldset>
          <fieldset><legend>Ferramentas</legend>
            ${b.toolProfs.length ? html`<p class="muted small">Já tem: ${b.toolProfs.join(', ')}</p>` : ''}
            ${chips('tools', (v) => v)}
            <div class="add-row"><input type="text" data-xp-pick="tools" list="xp-tools" placeholder="Ferramenta, instrumento ou jogo" aria-label="Ferramenta" /><datalist id="xp-tools">${tools.map((t) => html`<option value="${t}"></option>`)}</datalist><button class="btn btn--sm" type="button" data-dlg="xp-add" data-k="tools">Adicionar</button></div>
          </fieldset>
          <fieldset><legend>Idiomas</legend>
            <p class="muted small">Já fala: ${['Comum', ...c.languages].join(', ')}</p>
            ${chips('languages', (v) => v)}
            <div class="add-row"><input type="text" data-xp-pick="languages" list="xp-langs" placeholder="Idioma" aria-label="Idioma" /><datalist id="xp-langs">${langs.map((l) => html`<option value="${l}"></option>`)}</datalist><button class="btn btn--sm" type="button" data-dlg="xp-add" data-k="languages">Adicionar</button></div>
          </fieldset>
          <fieldset><legend>Salvaguardas</legend><div class="check-row">${b.saves.map((sv) => box('saves', sv.id, sv.name, sv.prof))}</div></fieldset>
          <fieldset class="prof-edit__wide"><legend>Perícias</legend>
            <div class="skill-edit">${b.skills.map((sk) => {
              const base = sk.expertise ? 'exp' : sk.prof ? 'prof' : 'none';
              const cur = base === 'exp' || x.expertise.includes(sk.id) ? 'exp' : base === 'prof' || x.skills.includes(sk.id) ? 'prof' : 'none';
              const rank = { none: 0, prof: 1, exp: 2 };
              return html`<div class="skill-edit__row"><span>${sk.name} <small class="muted">${ABBR[sk.ability].slice(0, 3)}</small></span>
                <div class="seg" role="group" aria-label="${sk.name}">${[['none', 'Sem'], ['prof', 'Proficiente'], ['exp', 'Especialista']].map(([k, l]) => html`<button type="button" class="seg__btn ${cur === k ? 'is-on' : ''}" aria-pressed="${cur === k}" data-xp-skill="${sk.id}" data-to="${k}" ${raw(rank[k] < rank[base] ? 'disabled title="Já vem da classe, espécie ou antecedente"' : '')}>${l}</button>`)}</div></div>`;
            })}</div>
          </fieldset>
        </div>
        <div class="btn-row dialog-actions"><button class="btn btn--primary" type="button" data-dlg="xp-save">Salvar</button><button class="btn btn--ghost" type="button" data-dlg="close">Cancelar</button></div>`;
    } else if (m.type === 'portrait') {
      body = html`<h2>Imagem do personagem</h2>
        ${c.portrait ? html`<img class="portrait-full" src="${c.portrait}" alt="Imagem de ${c.name || 'personagem'}" />` : html`<p class="muted">Nenhuma imagem ainda.</p>`}
        <p class="muted small">JPG, PNG ou WebP até 5 MB. A imagem é reduzida para caber no navegador (até 800 px) e vai junto no Exportar JSON.</p>
        <div class="btn-row dialog-actions">
          <label class="btn btn--primary">${c.portrait ? 'Trocar imagem' : 'Escolher imagem'}${portraitInput()}</label>
          ${c.portrait ? html`<button class="btn" type="button" data-dlg="portrait-toggle">${picHidden() ? 'Mostrar na ficha' : 'Ocultar na ficha'}</button><button class="btn btn--danger" type="button" data-dlg="portrait-del">Remover imagem</button>` : ''}
          <button class="btn btn--ghost" type="button" data-dlg="close">Fechar</button>
        </div>`;
    } else if (m.type === 'item-edit') {
      const it = c.items[m.i];
      const info = INV.lookup(it.ref);
      const equippable = ['arma', 'armadura', 'escudo'].includes(it.kind);
      body = html`<h2>Editar item</h2>
        ${info ? html`<p class="muted">Do catálogo: ${info.name} (${m2(info.weight)} kg). As regras do item (dano, CA) continuam vindo do catálogo; aqui você muda o que aparece na ficha.</p>` : html`<p class="muted">Item livre (fora do catálogo).</p>`}
        <form class="form-grid" data-item-form>
          <label class="field"><span>Nome</span><input name="name" required maxlength="80" value="${it.name}" /></label>
          <label class="field"><span>Tipo</span><select name="kind" ${raw(info ? 'disabled' : '')}>${Object.entries(KIND_LABEL).map(([k, l]) => html`<option value="${k}" ${raw(it.kind === k ? 'selected' : '')}>${l}</option>`)}</select></label>
          <label class="field"><span>Quantidade</span><input name="qty" type="number" min="0" max="9999" value="${it.qty}" /></label>
          <label class="field"><span>Peso por unidade (kg)</span><input name="weight" inputmode="decimal" value="${m2(Number(it.weight) || 0)}" /></label>
          ${equippable ? html`<label class="field"><span>Bônus mágico</span><select name="bonus">${[0, 1, 2, 3].map((n) => html`<option value="${n}" ${raw(Number(it.bonus) === n ? 'selected' : '')}>+${n}</option>`)}</select></label>` : ''}
          <label class="field"><span>Estado</span><select name="state">${Object.entries(ITEM_STATES).map(([k, l]) => html`<option value="${k}" ${raw(itemState(it) === k ? 'selected' : '')}>${k === 'uso' ? useLabel(it) : l}</option>`)}</select></label>
          <label class="field field--wide"><span>Anotação</span><textarea name="notes" rows="3" maxlength="400">${it.notes || ''}</textarea></label>
          ${info && it.kind === 'arma' ? html`<p class="muted field--wide">Para mudar acerto, dano ou tipo de dano desta arma, use <strong>Editar</strong> em Armas e Truques de Dano (Página 1).</p>` : ''}
          <div class="btn-row dialog-actions">
            ${info ? html`<button class="btn btn--ghost" type="button" data-dlg="item-restore" title="Volta nome e peso aos do catálogo">Restaurar do catálogo</button>` : ''}
            <button class="btn btn--primary" type="submit">Salvar</button><button class="btn btn--ghost" type="button" data-dlg="close">Cancelar</button>
          </div>
        </form>`;
    } else if (m.type === 'attack-edit') {
      const a = m.key ? attackByKey(d, m.key) : null;
      const x = m.x; // valores do formulário
      const custom = !a || !!a.custom;
      const abOpt = (k, l) => html`<option value="${k}" ${raw((x.ability || '') === k ? 'selected' : '')}>${l}</option>`;
      body = html`<h2>${!a ? 'Adicionar ataque' : 'Editar ' + a.name}</h2>
        <p class="muted">${custom ? 'Ataque próprio: arma natural, item mágico, ataque improvisado… Acerto = atributo + proficiência + bônus.' : `Ajustes só para esta arma nesta ficha. Campos vazios usam o cálculo automático (hoje: acerto ${fmt(a.atk - a.extraAtk)}, dano ${a.w.damage} ${a.w.damageType}).`}</p>
        <form class="form-grid" data-attack-form>
          <label class="field"><span>Nome</span><input name="name" maxlength="60" value="${x.name || ''}" ${raw(custom ? 'required' : '')} placeholder="${a ? a.item && a.item.name : 'Ex.: Mordida'}" /></label>
          <label class="field"><span>Atributo</span><select name="ability">${custom ? '' : abOpt('', 'Automático')}${CORE.ABILITIES.map((ab) => abOpt(ab.id, ab.name + ' (' + fmt(d.mods[ab.id]) + ')'))}</select></label>
          <label class="field"><span>Proficiência</span><select name="prof">${custom ? '' : html`<option value="" ${raw(!x.prof ? 'selected' : '')}>Automática</option>`}<option value="sim" ${raw(x.prof === 'sim' || (custom && x.prof !== 'nao') ? 'selected' : '')}>Sim (+${d.pb})</option><option value="nao" ${raw(x.prof === 'nao' ? 'selected' : '')}>Não</option></select></label>
          <label class="field"><span>Bônus extra no acerto</span><input name="atkBonus" type="number" min="-20" max="20" value="${Number(x.atkBonus) || 0}" /></label>
          <label class="field"><span>Dado de dano</span><input name="die" maxlength="20" value="${x.die || ''}" placeholder="${custom ? '1d6' : 'da arma (' + a.w.damage + ')'}" ${raw(custom ? 'required' : '')} pattern="[0-9dD+]+" title="Ex.: 1d8, 2d6, 1d10+1d4" /></label>
          <label class="field"><span>Bônus extra no dano</span><input name="dmgBonus" type="number" min="-20" max="50" value="${Number(x.dmgBonus) || 0}" /></label>
          <label class="field"><span>Tipo de dano</span><input name="damageType" maxlength="30" value="${x.damageType || ''}" placeholder="${custom ? 'Ex.: Perfurante' : a.w.damageType}" list="dmg-types" /></label>
          <label class="field"><span>Dano extra (dados)</span><input name="extraDice" maxlength="20" value="${x.extraDice || ''}" placeholder="Ex.: 1d6" pattern="[0-9dD+]+" /></label>
          <label class="field"><span>Tipo do dano extra</span><input name="extraType" maxlength="30" value="${x.extraType || ''}" placeholder="Ex.: Ígneo" list="dmg-types" /></label>
          ${custom
            ? html`<label class="check"><input type="checkbox" name="addMod" ${raw(x.addMod === false ? '' : 'checked')} /> Somar o modificador do atributo ao dano</label>
              <label class="check"><input type="checkbox" name="ranged" ${raw(x.ranged ? 'checked' : '')} /> À distância</label>
              <label class="check"><input type="checkbox" name="finesse" ${raw(x.finesse ? 'checked' : '')} /> Acuidade (conta para Ataque Furtivo)</label>`
            : ''}
          <label class="field field--wide"><span>Anotação (aparece no ataque e na rolagem)</span><input name="notes" maxlength="120" value="${x.notes || ''}" placeholder="Ex.: alcance 3 m; alvo faz salvaguarda de Con CD 13" /></label>
          <datalist id="dmg-types">${['Ácido', 'Contundente', 'Cortante', 'Elétrico', 'Gélido', 'Ígneo', 'Necrótico', 'Perfurante', 'Psíquico', 'Radiante', 'Trovejante', 'Venenoso', 'Energético'].map((t) => html`<option value="${t}"></option>`)}</datalist>
          <div class="btn-row dialog-actions">
            ${a && a.custom ? html`<button class="btn btn--danger" type="button" data-dlg="attack-del">Remover ataque</button>` : ''}
            ${a && !a.custom ? html`<button class="btn btn--ghost" type="button" data-dlg="attack-reset">Voltar ao automático</button>` : ''}
            <button class="btn btn--primary" type="submit">Salvar</button><button class="btn btn--ghost" type="button" data-dlg="close">Cancelar</button>
          </div>
        </form>`;
    } else if (m.type === 'spell-edit') {
      const s = m.isNew ? m.s : spellById(m.id);
      const orig = m.isNew ? null : s._original;
      const lvTxt = Number(s.level) ? s.higherLevels || '' : s.cantripUpgrade || '';
      body = html`<h2>${m.isNew ? 'Criar magia própria' : 'Editar ' + s.name}</h2>
        <p class="muted">${m.isNew ? 'Magia que não está no livro. Depois de salvar você escolhe origem, atributo e usos.' : 'A mudança vale só nesta ficha; o Compêndio continua com o texto do livro. Dano, cura e salvaguarda são lidos da descrição.'}</p>
        <form class="form-grid" data-spell-form>
          <label class="field"><span>Nome</span><input name="name" required maxlength="80" value="${s.name || ''}" /></label>
          <label class="field"><span>Círculo</span><select name="level">${[0, 1, 2, 3, 4, 5, 6, 7, 8, 9].map((n) => html`<option value="${n}" ${raw(Number(s.level) === n ? 'selected' : '')}>${n ? n + 'º círculo' : 'Truque'}</option>`)}</select></label>
          <label class="field"><span>Escola</span><input name="school" maxlength="40" value="${s.school || ''}" /></label>
          <label class="field"><span>Tempo de conjuração</span><input name="castingTime" maxlength="60" value="${s.castingTime || ''}" placeholder="Ex.: Ação Bônus" /></label>
          <label class="field"><span>Alcance</span><input name="range" maxlength="60" value="${s.range || ''}" /></label>
          <label class="field"><span>Componentes</span><input name="components" maxlength="120" value="${s.components || ''}" /></label>
          <label class="field"><span>Duração</span><input name="duration" maxlength="60" value="${s.duration || ''}" /></label>
          <label class="check"><input type="checkbox" name="concentration" ${raw(s.concentration ? 'checked' : '')} /> Concentração</label>
          <label class="check"><input type="checkbox" name="ritual" ${raw(s.ritual ? 'checked' : '')} /> Ritual</label>
          <label class="field field--wide"><span>Descrição (um parágrafo por linha)</span><textarea name="text" rows="8">${(s.text || []).join('\n')}</textarea></label>
          <label class="field field--wide"><span>Usando um espaço de círculo superior / Aprimoramento de truque</span><textarea name="upcast" rows="2">${lvTxt}</textarea></label>
          <div class="btn-row dialog-actions">
            ${orig && c.spellEdits[m.id] ? html`<button class="btn btn--ghost" type="button" data-dlg="spell-reset" title="Descarta as mudanças e volta ao texto do livro">Restaurar original</button>` : ''}
            <button class="btn btn--primary" type="submit">Salvar</button><button class="btn btn--ghost" type="button" data-dlg="close">Cancelar</button>
          </div>
        </form>`;
    }
    // mesmo tipo de diálogo: mantém a rolagem (escolher uma opção não joga a lista para o topo)
    const modeKey = m.type + (m.stage || '') + (m.pick ? ':pick' : '');
    const sameDialog = el.open && el.dataset.mode === modeKey;
    const markup = html`<button type="button" class="dialog__x" data-dlg="close" aria-label="Fechar">×</button>${body}`;
    if (sameDialog) setHTML(el, markup);
    else {
      el.innerHTML = String(markup);
      el.scrollTop = 0;
    }
    el.dataset.mode = modeKey;
    if (!el.open) el.showModal();
  }

  /** Todas as seções de escolha que fazem sentido para o personagem (para revisar sem pendências). */
  function allSections(d) {
    const out = [];
    if (c.level >= 3) out.push('subclasse');
    const core = W.DND_CLASS_CORE[c.classId];
    if (core && CH.classChoiceList(c).length) out.push('classChoices');
    if (d.levelSlots.length) out.push('asi');
    for (const k of ['masteries', 'invocations', 'metamagic', 'maneuvers']) if (d.options[k]) out.push(k);
    const fis = CH.featInstances(c);
    if (fis.some((fi) => ['especialista-em-pericia', 'mente-agucada', 'adepto-elemental'].includes(fi.id) || CH.FEAT_SPELL_SCHOOLS[fi.id])) out.push('featChoices');
    out.push('pericias');
    if (fis.some((fi) => fi.id === 'iniciado-em-magia')) out.push('iniciado');
    return out;
  }

  function openDialog(mode) {
    dialogMode = mode;
    renderDialog();
  }

  function onDialogInput(e) {
    const t = e.target;
    const m = dialogMode;
    if (m && t.dataset.spellQ !== undefined) {
      m.q = t.value;
      $('#spell-results').innerHTML = String(spellResults(m));
      return;
    }
    if (m && t.dataset.itemQ !== undefined) {
      m.q = t.value;
      $('#item-results').innerHTML = String(itemResults(m));
      return;
    }
    CHO.input(t, dlg());
  }

  function onDialogSubmit(e) {
    const f = e.target;
    const m = dialogMode;
    e.preventDefault();
    if (f.dataset.itemForm !== undefined) {
      const data = Object.fromEntries(new FormData(f));
      const it = c.items[m.i];
      const name = String(data.name).trim();
      if (!name) return;
      it.name = name;
      if (data.kind && !INV.lookup(it.ref)) it.kind = data.kind;
      it.qty = Math.max(0, Math.min(9999, Number(data.qty) || 0));
      it.weight = Math.max(0, Number(String(data.weight).replace(',', '.')) || 0);
      if (data.bonus != null) it.bonus = Number(data.bonus) || 0;
      it.notes = String(data.notes || '');
      const to = data.state;
      if (to && to !== itemState(it)) {
        if ((it.kind === 'armadura' || it.kind === 'escudo') && (to === 'uso' || it.equipped)) {
          persist();
          return openDialog({ type: 'equip', i: m.i, to: to === 'uso', carried: to !== 'guardado' });
        }
        setItemState(it, to);
      }
      persist();
      toast(`${it.name} atualizado.`, 'ok');
      return dlg().close();
    }
    if (f.dataset.attackForm !== undefined) {
      const data = Object.fromEntries(new FormData(f));
      const clean = {
        name: String(data.name || '').trim(),
        ability: data.ability || '',
        prof: data.prof || '',
        atkBonus: Number(data.atkBonus) || 0,
        die: String(data.die || '').replace(/\s+/g, ''),
        dmgBonus: Number(data.dmgBonus) || 0,
        damageType: String(data.damageType || '').trim(),
        extraDice: String(data.extraDice || '').replace(/\s+/g, ''),
        extraType: String(data.extraType || '').trim(),
        notes: String(data.notes || '').trim(),
      };
      const a = m.key ? attackByKey(CH.derive(c), m.key) : null;
      if (!a || a.custom) {
        const x = { ...clean, ability: clean.ability || 'for', prof: clean.prof || 'sim', addMod: f.addMod.checked, ranged: f.ranged.checked, finesse: f.finesse.checked };
        if (a) Object.assign(a.custom, x);
        else c.customAttacks.push({ uid: uid(), ...x });
      } else {
        const ov = Object.fromEntries(Object.entries(clean).filter(([, v]) => v !== '' && v !== 0));
        if (Object.keys(ov).length) a.item.attack = ov;
        else delete a.item.attack;
      }
      persist();
      setTab('p1');
      toast(`${clean.name || (a && a.name) || 'Ataque'} salvo.`, 'ok');
      return dlg().close();
    }
    if (f.dataset.spellForm !== undefined) {
      const data = Object.fromEntries(new FormData(f));
      const level = Number(data.level) || 0;
      const fields = {
        name: String(data.name).trim(),
        level,
        school: String(data.school || '').trim(),
        castingTime: String(data.castingTime || '').trim(),
        range: String(data.range || '').trim(),
        components: String(data.components || '').trim(),
        duration: String(data.duration || '').trim(),
        concentration: !!f.concentration.checked,
        ritual: !!f.ritual.checked,
        text: String(data.text || '').split(/\n+/).map((t) => t.trim()).filter(Boolean),
        higherLevels: level ? String(data.upcast || '').trim() : '',
        cantripUpgrade: level ? '' : String(data.upcast || '').trim(),
      };
      if (!fields.name) return;
      if (m.isNew) {
        const id = 'propria-' + uid();
        c.customSpells.push({ id, custom: true, classes: [], ...fields });
        persist();
        toast(`${fields.name} criada. Agora defina origem, atributo e usos.`, 'ok');
        dialogMode = { type: 'spell-add', q: '', lv: '', cls: '', pick: id };
        return renderDialog();
      }
      const base = baseSpell(m.id);
      if (base.custom) Object.assign(base, fields);
      else {
        const diff = Object.fromEntries(Object.entries(fields).filter(([k, v]) => JSON.stringify(v) !== JSON.stringify(base[k] == null ? (typeof v === 'boolean' ? false : Array.isArray(v) ? [] : '') : base[k])));
        if (Object.keys(diff).length) c.spellEdits[m.id] = diff;
        else delete c.spellEdits[m.id];
      }
      if (c.state.concentration && c.state.concentration === m.oldName) c.state.concentration = fields.name;
      persist();
      toast(`${fields.name} atualizada nesta ficha.`, 'ok');
      return dlg().close();
    }
    if (f.dataset.featureForm !== undefined) {
      const data = Object.fromEntries(new FormData(f));
      const max = Math.max(0, Math.min(99, Number(data.max) || 0));
      const next = { ...m.f, name: String(data.name).trim(), source: String(data.source).trim(), text: String(data.text), max, recharge: data.recharge, used: Math.min(Number(m.f.used) || 0, max) };
      if (!next.name) return;
      if (m.isNew) c.customFeatures.push({ ...next, uid: uid() });
      else c.customFeatures = c.customFeatures.map((x) => (x.uid === next.uid ? next : x));
      persist();
      toast(`${next.name} ${m.isNew ? 'adicionada' : 'atualizada'}.`, 'ok');
      return dlg().close();
    }
    if (f.dataset.xspForm !== undefined) {
      const data = Object.fromEntries(new FormData(f));
      const s = spellById(m.pick);
      c.extraSpells.push({ uid: uid(), id: s.id, source: String(data.source).trim() || 'outra fonte', ability: data.ability, mode: data.mode, max: Math.max(1, Number(data.max) || 1), used: 0, recharge: data.recharge });
      persist();
      setTab('p2');
      toast(`${s.name} adicionada à ficha.`, 'ok');
      return dlg().close();
    }
  }

  function onDialogClick(e) {
    const el = dlg();
    const t = e.target.closest('button');
    if (!t) return;
    const m = dialogMode;
    if (t.dataset.xpDel) {
      m.draft[t.dataset.xpDel] = m.draft[t.dataset.xpDel].filter((v) => v !== t.dataset.v);
      return renderDialog();
    }
    if (t.dataset.xpSkill) {
      const id = t.dataset.xpSkill;
      const to = t.dataset.to;
      m.draft.skills = m.draft.skills.filter((v) => v !== id);
      m.draft.expertise = m.draft.expertise.filter((v) => v !== id);
      const b = baseProfs().skills.find((sk) => sk.id === id);
      if (to !== 'none' && !b.prof) m.draft.skills.push(id);
      if (to === 'exp' && !b.expertise) m.draft.expertise.push(id);
      return renderDialog();
    }
    if (t.dataset.pickSpell) {
      e.preventDefault();
      m.pick = t.dataset.pickSpell;
      return renderDialog();
    }
    if (t.dataset.pickItem) {
      e.preventDefault();
      const it = INV.makeItem(t.dataset.pickItem, { qty: 1 });
      c.items = INV.merge([...c.items, it]);
      persist();
      toast(`${it.name} adicionado ao inventário.`, 'ok');
      setHTML($('#item-results'), itemResults(m));
      return;
    }
    if (withHpSync(() => CHO.click(c, t))) {
      persist();
      return renderDialog();
    }
    const act = t.dataset.dlg;
    if (!act) return;
    if (act === 'close') return el.close();
    if (act === 'choices-done') {
      // Concluir com algo faltando: fecha, mas avisa o que falta (antes fechava calado e o aviso de pendência continuava)
      const left = CHO.pendingMessages(c);
      el.close();
      if (left.length) toast('Ainda falta: ' + left.join(' · ') + '. Use "Resolver agora" quando quiser terminar.', 'err');
      else toast('Escolhas concluídas.', 'ok');
      return;
    }
    if (act === 'smite-go') {
      const st = c.state;
      const free = m.level === 'free';
      const circle = free ? 1 : Number(m.level);
      if (!free && !(circle >= 1)) return;
      if (free) st.freeSmiteUsed = true;
      else st.slotsUsed[circle] = (st.slotsUsed[circle] || 0) + 1;
      const n = 2 + (circle - 1) + (m.fiend ? 1 : 0);
      const notes = ['Ação Bônus', free ? 'sem espaço (Destruição do Paladino)' : 'espaço de ' + circle + 'º círculo'].concat(m.fiend ? ['+1d8 contra Ínfero/Morto-vivo'] : []);
      persist();
      el.close();
      render();
      R.damage({ label: 'Destruição Divina', expr: n + 'd8', crit: m.crit, kind: 'dano', type: 'Radiante', notes });
      return;
    }
    if (act === 'wild-save') {
      c.wildShapes = [...m.draft];
      persist();
      el.close();
      return render();
    }
    if (act === 'comp-save') {
      const name = String(($('#comp-name') || {}).value || '').trim();
      const hp = Number(($('#comp-hp') || {}).value) || 0;
      if (!name || hp < 1) return toast('Informe o nome e os PV máximos.');
      addCompanion(name, hp, 'adicionada na ficha');
      persist();
      el.close();
      return render();
    }
    if (act === 'xp-add') {
      const k = t.dataset.k;
      const inp = el.querySelector(`[data-xp-pick="${k}"]`);
      const v = inp && String(inp.value || '').trim();
      if (!v) return;
      if (!m.draft[k].includes(v)) m.draft[k].push(v);
      return renderDialog();
    }
    if (act === 'xp-save') {
      c.extraProfs = JSON.parse(JSON.stringify(m.draft));
      persist();
      toast('Proficiências atualizadas.', 'ok');
      return el.close();
    }
    if (act === 'portrait-del') {
      if (!confirm('Remover a imagem deste personagem?')) return;
      return setPortrait('');
    }
    if (act === 'portrait-toggle') {
      setPicHidden(!picHidden());
      renderDialog();
      return render();
    }
    if (act === 'spell-custom') {
      dialogMode = { type: 'spell-edit', isNew: true, s: { name: '', level: 1, school: '', castingTime: 'Ação', range: '', components: 'V, S', duration: 'Instantânea', concentration: false, ritual: false, text: [] } };
      return renderDialog();
    }
    if (act === 'spell-reset') {
      if (!confirm('Descartar as mudanças e voltar ao texto do livro?')) return;
      delete c.spellEdits[m.id];
      persist();
      toast('Magia restaurada.', 'ok');
      return el.close();
    }
    if (act === 'attack-reset') {
      const a = attackByKey(CH.derive(c), m.key);
      if (a && a.item) delete a.item.attack;
      persist();
      toast('Ataque voltou ao cálculo automático.', 'ok');
      return el.close();
    }
    if (act === 'attack-del') {
      const a = attackByKey(CH.derive(c), m.key);
      if (!a || !confirm('Remover o ataque ' + a.name + '?')) return;
      c.customAttacks = c.customAttacks.filter((x) => x !== a.custom);
      persist();
      return el.close();
    }
    if (act === 'item-restore') {
      const it = c.items[m.i];
      const info = INV.lookup(it.ref);
      if (info) {
        it.name = info.name;
        it.weight = info.weight;
        persist();
        toast('Nome e peso do catálogo restaurados.', 'ok');
      }
      return renderDialog();
    }
    if (act === 'spell-back') {
      m.pick = null;
      return renderDialog();
    }
    if (act === 'feature-del') {
      if (!confirm(`Remover a habilidade ${m.f.name}?`)) return;
      c.customFeatures = c.customFeatures.filter((x) => x.uid !== m.f.uid);
      persist();
      return el.close();
    }
    if (act === 'equip-go') {
      const it = c.items[m.i];
      it.equipped = m.to;
      it.carried = m.to ? true : m.carried !== false;
      if (m.to) for (const o of c.items) if (o !== it && o.kind === it.kind) o.equipped = false;
      persist();
      return el.close();
    }
    if (act === 'level-confirm') {
      const d0 = CH.derive(c);
      const snapshot = JSON.parse(JSON.stringify(c));
      const next = c.level + 1;
      if (m.hp === 'roll' && m.rolled) c.hpRolls[next] = m.rolled;
      else delete c.hpRolls[next];
      c.level = next;
      const d1 = CH.derive(c);
      const gained = d1.hpMax - d0.hpMax;
      c.state.hp = Math.max(0, c.state.hp) + gained;
      const nf = CH.features(c).filter((f) => f.level === next).map((f) => f.name);
      persist();
      toast(`Nível ${next}! +${gained} PV máximos.`, 'ok');
      dialogMode = { type: 'levelup', stage: 'choices', snapshot, gained, newFeatures: nf.join(', ') };
      return renderDialog();
    }
    if (act === 'level-undo') {
      c = CH.normalize(m.snapshot);
      persist();
      toast('Subida de nível desfeita.');
      return el.close();
    }
    if (act === 'cast-go') {
      const d = CH.derive(c);
      const slot = availableSlots(d).find((x) => x.level === m.level && x.left > 0);
      const { spell, src, ritual } = m;
      el.close();
      castSpell(d, spell, src, ritual ? null : slot, ritual, e);
      if (spell.creature && m.track !== false) {
        const vs = summonHp(spell, m.level);
        const v = vs[m.variant || 0] || vs[0];
        if (v && v.hp) {
          addCompanion(spell.creature.name + (v.label ? ' (' + v.label.replace(/^apenas /, '') + ')' : ''), v.hp, spell.name);
          persist();
          render();
        }
      }
    }
  }

  function onDialogChange(e) {
    const t = e.target;
    const m = dialogMode;
    if (!m) return;
    if (t.dataset.portraitFile !== undefined) return onPortraitFile(t);
    if (t.dataset.xpCheck) {
      const k = t.dataset.xpCheck;
      m.draft[k] = m.draft[k].filter((v) => v !== t.value);
      if (t.checked) m.draft[k].push(t.value);
      return;
    }
    if (t.dataset.xpPick) return;
    if (t.dataset.lvHp) {
      m.hp = t.dataset.lvHp;
      if (m.hp === 'roll' && !m.rolled) {
        const hd = CH.derive(c).hitDie;
        m.rolled = R.damage({ label: 'PV do nível ' + (c.level + 1), expr: '1d' + hd, kind: 'livre' });
      }
      return renderDialog();
    }
    if (t.dataset.castLevel) {
      m.level = Number(t.dataset.castLevel);
      return renderDialog();
    }
    if (t.dataset.smiteLevel !== undefined) {
      m.level = t.dataset.smiteLevel === 'free' ? 'free' : Number(t.dataset.smiteLevel);
      return renderDialog();
    }
    if (t.dataset.smiteFiend !== undefined) {
      m.fiend = t.checked;
      return renderDialog();
    }
    if (t.dataset.wildCheck !== undefined) {
      m.draft = m.draft.filter((n) => n !== t.value);
      if (t.checked) m.draft.push(t.value);
      return renderDialog();
    }
    if (t.dataset.compFrom !== undefined) {
      const b = CH.bookCreatures().find((x) => x.name === t.value);
      m.name = b ? b.name : '';
      m.hp = b ? firstInt(b.pv) : '';
      return renderDialog();
    }
    if (t.dataset.castVariant !== undefined) {
      m.variant = Number(t.value) || 0;
      return;
    }
    if (t.dataset.castTrack !== undefined) {
      m.track = t.checked;
      return;
    }
    if (t.dataset.castRitual !== undefined) {
      m.ritual = t.checked;
      return renderDialog();
    }
    if (t.dataset.spellLv !== undefined || t.dataset.spellCls !== undefined) {
      if (t.dataset.spellLv !== undefined) m.lv = t.value;
      else m.cls = t.value;
      $('#spell-results').innerHTML = String(spellResults(m));
      return;
    }
    if (t.dataset.itemGroup !== undefined) {
      m.group = t.value;
      $('#item-results').innerHTML = String(itemResults(m));
      return;
    }
    if (t.closest('form[data-feature-form], form[data-xsp-form], form[data-item-form], form[data-attack-form], form[data-spell-form]')) return;
    if (withHpSync(() => CHO.change(c, t))) {
      persist();
      renderDialog();
    }
  }

  // ================= eventos da ficha =================
  function onMeter(d, key, delta) {
    const st = c.state;
    if (key === 'hp') {
      if (delta < 0) applyDamage(d, -delta, false);
      else applyHeal(d, delta);
      return;
    }
    const [kind, id] = key.split(':');
    if (kind === 'res') {
      const r = d.resources.find((x) => x.id === id);
      st.resources[id] = Math.max(0, Math.min(r.max, (Number(st.resources[id]) || 0) - delta));
    } else if (kind === 'feat') {
      const f = c.customFeatures.find((x) => x.uid === id);
      if (f) f.used = Math.max(0, Math.min(Number(f.max), (Number(f.used) || 0) - delta));
    } else if (kind === 'comp') {
      const x = c.companions.find((y) => y.uid === id);
      if (x) x.hp = Math.max(0, Math.min(x.hpMax, (Number(x.hp) || 0) + delta));
    } else if (kind === 'xsp') {
      const x = c.extraSpells.find((y) => y.uid === id);
      if (x) x.used = Math.max(0, Math.min(x.max || 1, (Number(x.used) || 0) - delta));
    }
  }

  function onClick(e) {
    const t = e.target.closest('button, a[data-act]');
    if (!t) return;
    const d = CH.derive(c);
    const st = c.state;
    const ds = t.dataset;

    if (ds.tab) {
      setTab(ds.tab);
      render();
      const b = $(`#tab-${ds.tab}`);
      if (b) b.focus();
      return;
    }
    if (ds.meter) {
      onMeter(d, ds.meter, Number(ds.delta));
      persist();
      render();
      const again = $(`#app [data-meter="${ds.meter}"][data-delta="${ds.delta}"]`);
      if (again) again.focus();
      return;
    }
    if (ds.roll) {
      e.preventDefault();
      const ab = ds.ab;
      switch (ds.roll) {
        case 'initiative':
          return rollTest(d, { label: 'Iniciativa', base: d.initiative, kind: 'initiative', ability: 'des', event: e, parts: [['Destreza', d.mods.des], ['Alerta', d.initiative - d.mods.des]] });
        case 'check':
          return rollTest(d, { label: 'Teste de ' + ABBR[ab], base: d.mods[ab], kind: 'check', ability: ab, event: e });
        case 'save': {
          const sv = d.saves.find((s) => s.id === ab);
          return rollTest(d, { label: 'Salvaguarda de ' + ABBR[ab], base: sv.value, kind: 'save', ability: ab, event: e, parts: [[ABBR[ab], d.mods[ab]], ['Proficiência', sv.prof ? d.pb : 0]] });
        }
        case 'skill': {
          const s = d.skills.find((x) => x.id === ds.skill);
          return rollTest(d, { label: s.name + ' (' + ABBR[s.ability] + ')', base: s.value, kind: 'check', ability: s.ability, skill: s.id, event: e, parts: [[ABBR[s.ability], d.mods[s.ability]], [s.expertise ? 'Especialização' : 'Proficiência', s.prof ? (s.expertise ? 2 * d.pb : d.pb) : 0], ['Pau pra Toda Obra', !s.prof && c.classId === 'bardo' && c.level >= 2 ? Math.floor(d.pb / 2) : 0]] });
        }
        case 'spell-attack':
          return rollTest(d, { label: 'Ataque mágico', base: d.spellcasting.attack, kind: 'attack', ability: d.spellcasting.ability, event: e });
        case 'attack':
        case 'damage':
        case 'damage2': {
          const a = attackByKey(d, ds.key);
          if (!a) return;
          if (ds.roll === 'attack') return rollWeaponAttack(d, a, e);
          return rollWeaponDamage(d, a, false, ds.roll === 'damage2');
        }
        case 'unarmed': {
          const ua = unarmedAttack(d);
          return rollTest(d, { label: 'Ataque Desarmado', base: ua.atk, kind: 'attack', ability: ua.ab, event: e, after: (r) => [{ label: r.nat20 ? 'Dano crítico' : 'Rolar dano', primary: true, run: () => { const notes = []; const expr = devastate(d, r.nat20, ua.expr, notes); if (ua.reroll1) notes.push('Dano Garantido: 1 rola de novo'); notes.push(...featDamageNotes(d, 'Contundente', r.nat20, true, true)); R.damage({ label: 'Ataque Desarmado', expr, crit: r.nat20 && !!ua.die, reroll1: ua.reroll1, kind: 'dano', type: 'Contundente', notes }); } }, ...unarmedArts(d).flatMap((a) => a.powers.filter((p) => p.onHit).map((p) => ({ label: p.title + ' (' + p.cost + ' Energia)', run: () => gdUse(CH.derive(c), a.def.id + ':' + p.id) }))), ...smiteButton(d, r)] });
        }
        case 'unarmed-dmg':
          return (({ expr, reroll1 }) => R.damage({ label: 'Ataque Desarmado', expr, reroll1, notes: reroll1 ? ['Dano Garantido: 1 rola de novo'] : [], kind: 'dano', type: 'Contundente' }))(unarmedAttack(d));
      }
      return;
    }
    if (ds.cast !== undefined) {
      e.preventDefault();
      const { s, src } = castable(d)[Number(ds.cast)];
      if (s.level === 0 || !needsSlot(src)) {
        if (s.level > 0 && !needsSlot(src) && !extraOf(src)) {
          // espécie / Iniciado em Magia: confirmação simples, sem espaço
          return openDialog({ type: 'cast', spell: s, src, level: s.level, ritual: false });
        }
        return castSpell(d, s, src, null, false, e);
      }
      const first = availableSlots(d).find((x) => x.level >= s.level && x.left > 0);
      return openDialog({ type: 'cast', spell: s, src, level: first ? first.level : s.level, ritual: !first && s.ritual });
    }
    if (ds.ritual) {
      e.preventDefault();
      return castSpell(d, spellById(ds.ritual), 'classe', null, true, e);
    }
    if (ds.xspDel) {
      const x = c.extraSpells.find((y) => y.uid === ds.xspDel);
      const s = x && spellById(x.id);
      if (!x || !confirm(`Remover ${s ? s.name : 'a magia'} da ficha?`)) return;
      c.extraSpells = c.extraSpells.filter((y) => y !== x);
      if (!c.extraSpells.some((y) => y.id === x.id)) c.customSpells = c.customSpells.filter((y) => y.id !== x.id);
      persist();
      return render();
    }
    if (ds.itemState !== undefined) {
      const i = Number(ds.itemState);
      const it = c.items[i];
      const to = ds.to;
      if (to === itemState(it)) return;
      if ((it.kind === 'armadura' || it.kind === 'escudo') && (to === 'uso' || it.equipped)) return openDialog({ type: 'equip', i, to: to === 'uso', carried: to !== 'guardado' });
      setItemState(it, to);
      persist();
      return render();
    }
    if (ds.itemEdit !== undefined) {
      $$('#app details.menu[open]').forEach((x) => (x.open = false));
      return openDialog({ type: 'item-edit', i: Number(ds.itemEdit) });
    }
    if (ds.attackEdit) {
      const a = attackByKey(d, ds.attackEdit);
      if (!a) return;
      return openDialog({ type: 'attack-edit', key: a.key, x: { ...(a.custom || (a.item && a.item.attack) || {}) } });
    }
    if (ds.spellEdit) {
      const s = spellById(ds.spellEdit);
      return openDialog({ type: 'spell-edit', id: ds.spellEdit, oldName: s && s.name });
    }
    if (ds.featureEdit) {
      const f = c.customFeatures.find((x) => x.uid === ds.featureEdit);
      return openDialog({ type: 'feature', isNew: false, f: { ...f } });
    }
    if (ds.resUse) {
      const r = d.resources.find((x) => x.id === ds.resUse);
      st.resources[r.id] = Math.min(r.max, (Number(st.resources[r.id]) || 0) + 1);
      useResourceEffect(d, r);
      persist();
      return render();
    }
    if (ds.itemUse) return useConsumable(d, Number(ds.itemUse));
    if (ds.itemInc || ds.itemDec) {
      const it = c.items[Number(ds.itemInc || ds.itemDec)];
      it.qty = Math.max(0, it.qty + (ds.itemInc ? 1 : -1));
      persist();
      return render();
    }
    if (ds.itemDel) {
      const it = c.items[Number(ds.itemDel)];
      if (!confirm(`Remover ${it.name} do inventário?`)) return;
      c.items.splice(Number(ds.itemDel), 1);
      persist();
      return render();
    }
    if (ds.itemUnpack) {
      const i = Number(ds.itemUnpack);
      const kit = c.items[i];
      const contents = INV.kitContents(kit);
      if (!contents.length) return toast('Não foi possível ler o conteúdo deste kit.', 'err');
      const n = kit.qty || 1;
      c.items.splice(i, 1, ...contents.map((x) => ({ ...x, qty: x.qty * n })));
      c.items = INV.merge(c.items);
      persist();
      toast(`${kit.name} aberto: ${contents.length} itens separados.`, 'ok');
      return render();
    }

    if (ds.bxToggle) {
      const set = collapsedSet();
      if (set.has(ds.bxToggle)) set.delete(ds.bxToggle);
      else set.add(ds.bxToggle);
      trocarQuadros(set);
      const b = document.querySelector('[data-bx-toggle="' + ds.bxToggle + '"]');
      if (b) b.focus();
      return;
    }
    if (ds.act === 'bx-collapse-all' || ds.act === 'bx-expand-all') {
      const set = collapsedSet();
      for (const el of document.querySelectorAll('[data-bx]')) {
        if (ds.act === 'bx-collapse-all') set.add(el.dataset.bx);
        else set.delete(el.dataset.bx);
      }
      const menu = t.closest('details');
      if (menu) menu.open = false;
      return trocarQuadros(set);
    }
    if (ds.gdStance !== undefined) {
      gdState().stance = ds.gdStance;
      persist();
      return render();
    }
    if (ds.gdUse) return gdUse(d, ds.gdUse);
    if (ds.somOuvir !== undefined) return void W.DND_SOM.rolar();

    if (ds.wildGo) {
      const ws = d.wildShape;
      const r = d.resources.find((x) => x.id === 'forma-selvagem');
      if (!ws || !r || r.used >= r.max) return toast('Sem usos de Forma Selvagem.');
      st.resources[r.id] = (Number(st.resources[r.id]) || 0) + 1;
      st.wildShape = ds.wildGo;
      st.tempHp = Math.max(Number(st.tempHp) || 0, ws.tempHp); // PV temporários não se somam: fica o maior
      persist();
      toast(`Forma Selvagem: ${ds.wildGo} (+${ws.tempHp} PV temporários).`, 'ok');
      return render();
    }
    if (ds.compDel) {
      const x = c.companions.find((y) => y.uid === ds.compDel);
      if (!x || !confirm(`Tirar ${x.name} dos companheiros?`)) return;
      c.companions = c.companions.filter((y) => y.uid !== ds.compDel);
      persist();
      return render();
    }
    if (ds.compTrack) {
      addCompanion(ds.compTrack, Number(ds.hp), ds.source);
      persist();
      toast(`${ds.compTrack} nos Companheiros e Criaturas (Página 1).`, 'ok');
      return render();
    }
    const act = ds.act;
    if (!act) return;
    if (t.tagName === 'A') e.preventDefault();
    const amt = Math.max(0, Number(($('#hp-amount') || {}).value) || 0);
    switch (act) {
      case 'wild-end':
        st.wildShape = null;
        break;
      case 'sneak-reset':
        sneakUsed = false;
        return render();
      case 'gd-armor-end':
        if (c.state.grandark) c.state.grandark.armor = false;
        persist();
        render();
        return;
      case 'blade-turn':
        return addBlades(1, true);
      case 'blade-hit':
        return addBlades(1);
      case 'blade-crit':
        return addBlades(2);
      case 'climax': {
        // recupera toda a Energia, abre os poderes de nível 5 e já usa o Despertar
        const art = (d.artifacts || []).find((x) => x.def.id === ds.id);
        if (!art) return;
        st.climax = { id: art.def.id, used: {} };
        st.resources[art.def.energy.id] = 0;
        return gdUse(CH.derive(c), art.def.id + ':despertar');
      }
      case 'awake-end':
        st.climax = null;
        st.awake = null;
        st.blades = null;
        break;
      case 'parry-end':
        st.parry = false;
        break;
      case 'dmg-heavy':
        // Mestre em Armaduras Pesadas: dano Contundente, Cortante ou Perfurante de um ataque −BP
        applyDamage(d, Math.max(0, amt - d.pb), true);
        toast(`Redução de Dano: −${d.pb} (Mestre em Armaduras Pesadas).`, 'ok');
        break;
      case 'reaction': {
        const r = REACTIONS.find((x) => x.id === ds.id);
        const f = W.DND_FEATS.find((x) => x.id === ds.id);
        if (!r || !f) return;
        const acts = r.act ? [r.act(d)] : [];
        return R.info(f.name, html`${f.benefits.filter((b) => b.title).map((b) => html`<p><strong>${b.title}.</strong> ${b.text}</p>`)}`, acts);
      }
      case 'wild-pick':
        return openDialog({ type: 'wild-pick', draft: [...(d.wildShape ? d.wildShape.chosen : [])] });
      case 'comp-add':
        return openDialog({ type: 'comp-add', name: '', hp: '' });
      case 'dmg':
        applyDamage(d, amt, true);
        break;
      case 'heal':
        applyHeal(d, amt);
        break;
      case 'hd-use': {
        st.hitDiceUsed = Math.min(c.level, st.hitDiceUsed + 1);
        const total = R.damage({ label: 'Dado de Vida', expr: `1d${d.hitDie}${plusFlat(d.mods.con)}`, kind: 'cura' });
        st.hp = Math.min(d.hpMax, st.hp + Math.max(0, total || 0));
        break;
      }
      case 'death-roll': {
        const r = W.DND_DICE.d20(0, 'normal');
        let msg;
        if (r.kept === 20) {
          st.hp = 1;
          st.deathSaves = { ok: 0, fail: 0 };
          msg = '20 natural: você recupera 1 PV!';
        } else if (r.kept === 1) {
          st.deathSaves.fail = Math.min(3, st.deathSaves.fail + 2);
          msg = '1 natural: duas falhas.';
        } else if (r.kept >= 10) {
          st.deathSaves.ok = Math.min(3, st.deathSaves.ok + 1);
          msg = 'Sucesso.';
        } else {
          st.deathSaves.fail = Math.min(3, st.deathSaves.fail + 1);
          msg = 'Falha.';
        }
        if (st.deathSaves.ok >= 3) msg += ' Você está estável.';
        if (st.deathSaves.fail >= 3) msg += ' O personagem morreu.';
        R.info('Salvaguarda contra Morte: ' + r.kept, html`<p>${msg}</p>`);
        R.som();
        pushLog({ label: 'Salvaguarda contra Morte', total: r.kept, detail: msg, nat20: r.nat20, nat1: r.nat1, at: Date.now() });
        break;
      }
      case 'drop-conc':
        st.concentration = null;
        break;
      case 'short':
        undoNome = 'Descanso Curto';
        st.pactUsed = 0;
        for (const r of d.resources) {
          if (r.short === 'all') st.resources[r.id] = 0;
          else if (r.short) st.resources[r.id] = Math.max(0, (Number(st.resources[r.id]) || 0) - r.short);
        }
        for (const f of c.customFeatures) if (f.recharge === 'curto') f.used = 0;
        for (const x of c.extraSpells) if (x.recharge === 'curto') x.used = 0;
        for (const x of d.classSpells || []) if (x.free === 'curto' && st.classFree) delete st.classFree[x.key];
        st.awake = null;
        st.blades = null;
        st.climax = null;
        st.raging = false;
        toast('Descanso Curto: Magia de Pacto e recursos de Descanso Curto restaurados. Use "Gastar e curar" nos Dados de Vida.', 'ok');
        break;
      case 'long':
        undoNome = 'Descanso Longo';
        st.hp = d.hpMax;
        st.tempHp = 0;
        st.slotsUsed = {};
        st.pactUsed = 0;
        st.hitDiceUsed = 0;
        st.resources = {};
        st.deathSaves = { ok: 0, fail: 0 };
        st.exhaustion = Math.max(0, st.exhaustion - 1);
        st.raging = false;
        st.concentration = null;
        st.wildShape = null;
        st.freeSmiteUsed = false;
        st.classFree = {};
        st.defenseOn = {};
        st.parry = false;
        st.awake = null;
        st.blades = null;
        st.climax = null;
        if (st.grandark) st.grandark = { stance: '', armor: false };
        for (const f of c.customFeatures) if (f.recharge) f.used = 0;
        for (const x of c.extraSpells) x.used = 0;
        if (W.DND_ESTADOS) W.DND_ESTADOS.descanso();
        toast('Descanso Longo: PV, Dados de Vida, espaços, recursos e usos restaurados; −1 de Exaustão.', 'ok');
        break;
      case 'levelup':
        return openDialog({ type: 'levelup', stage: 'hp', hp: 'avg' });
      case 'choices':
        return openDialog({ type: 'choices', sections: null });
      case 'choices-masteries':
        return openDialog({ type: 'choices', sections: ['masteries'] });
      case 'choices-options':
        return openDialog({ type: 'choices', sections: ['invocations', 'metamagic', 'maneuvers'] });
      case 'prepare':
        return openDialog({ type: 'prepare' });
      case 'spell-add':
        return openDialog({ type: 'spell-add', q: '', lv: '', cls: '', pick: null });
      case 'feature-add':
        return openDialog({ type: 'feature', isNew: true, f: { name: '', source: '', text: '', max: 0, recharge: 'longo', used: 0 } });
      case 'catalog':
        return openDialog({ type: 'catalog', q: '', group: '' });
      case 'portrait':
        return openDialog({ type: 'portrait' });
      case 'profs':
        return openDialog({ type: 'profs', draft: JSON.parse(JSON.stringify(c.extraProfs)) });
      case 'portrait-toggle':
        setPicHidden(!picHidden());
        return render();
      case 'attack-add':
        return openDialog({ type: 'attack-edit', key: null, x: { ability: d.mods.des > d.mods.for ? 'des' : 'for', prof: 'sim', die: '', addMod: true } });
      case 'sort-items':
        c.items.sort((a, b) => a.name.localeCompare(b.name, 'pt-BR'));
        toast('Itens em ordem alfabética (ordem salva).', 'ok');
        break;
      case 'clear-filter':
        invFilter = '';
        break;
      case 'export':
        download(`${slug(c.name || 'personagem')}.json`, W.dndStore.exportJSON(c));
        return;
      case 'vfx':
        W.DND_VFX.set(ds.level);
        toast('Efeitos visuais: ' + W.DND_VFX.LABEL[W.DND_VFX.mode()] + '.', 'ok');
        break;
      case 'som':
        W.DND_SOM.gravar({ mudo: ds.som === 'mudo' });
        toast(ds.som === 'mudo' ? 'Som dos dados: mudo.' : 'Som dos dados: ligado.', 'ok');
        return render();
      case 'print':
        $$('details').forEach((x) => (x.open = true));
        window.print();
        return;
      default:
        return;
    }
    persist();
    render();
  }

  function onKeydown(e) {
    const t = e.target;
    if (!t.dataset || !t.dataset.tab || !['ArrowLeft', 'ArrowRight', 'Home', 'End'].includes(e.key)) return;
    e.preventDefault();
    const ids = TABS.map(([id]) => id);
    let i = ids.indexOf(t.dataset.tab);
    if (e.key === 'ArrowLeft') i = (i - 1 + ids.length) % ids.length;
    if (e.key === 'ArrowRight') i = (i + 1) % ids.length;
    if (e.key === 'Home') i = 0;
    if (e.key === 'End') i = ids.length - 1;
    setTab(ids[i]);
    render();
    $(`#tab-${ids[i]}`).focus();
  }

  function useResourceEffect(d, r) {
    if (r.id === 'recuperar-folego') {
      const total = R.damage({ label: 'Recuperar Fôlego', expr: `1d10+${c.level}`, kind: 'cura' });
      c.state.hp = Math.min(d.hpMax, Math.max(0, c.state.hp) + (total || 0));
    } else if (r.id === 'furia') {
      c.state.raging = true;
      R.info('Fúria!', html`<p>Vantagem em testes e salvaguardas de Força e +${String(d.progression['Dano da Fúria']).replace('+', '')} de dano em ataques de Força (aplicados nas rolagens). Resistência a dano Contundente, Cortante e Perfurante.</p>`);
    } else if (r.die) {
      R.damage({ label: r.label, expr: '1' + r.die, kind: 'livre' });
    }
  }

  function onChange(e) {
    const t = e.target;
    const ds = t.dataset;
    if (ds.portraitFile !== undefined) return onPortraitFile(t);
    if (ds.somVolume !== undefined) {
      W.DND_SOM.gravar({ volume: Number(t.value) });
      return void W.DND_SOM.rolar();
    }
    const st = c.state;
    if (ds.state) {
      st[ds.state] = t.type === 'checkbox' ? t.checked : Math.max(0, Number(t.value) || 0);
    } else if (ds.sneak !== undefined) {
      sneakArmed = t.checked;
    } else if (ds.stateLand !== undefined) {
      st.landTerrain = t.value || null;
    } else if (ds.pactWeapon !== undefined) {
      c.items.forEach((it) => delete it.pact);
      if (t.value !== '') c.items[Number(t.value)].pact = true;
    } else if (ds.death) {
      const i = Number(ds.i);
      st.deathSaves[ds.death] = t.checked ? i + 1 : i;
    } else if (ds.slot) {
      const i = Number(ds.i);
      st.slotsUsed[ds.slot] = t.checked ? i + 1 : i;
    } else if (ds.pact !== undefined) {
      const i = Number(ds.pact);
      st.pactUsed = t.checked ? i + 1 : i;
    } else if (ds.defOn) {
      st.defenseOn = { ...(st.defenseOn || {}), [ds.defOn]: t.checked };
    } else if (ds.defPick) {
      const arr = [...((st.defensePick || {})[ds.defPick] || [])];
      arr[Number(ds.defI)] = t.value;
      st.defensePick = { ...(st.defensePick || {}), [ds.defPick]: arr };
    } else if (ds.cond) {
      const set = new Set(st.conditions);
      if (t.checked) set.add(ds.cond);
      else set.delete(ds.cond);
      st.conditions = [...set];
      if (t.checked && st.concentration && condState().has('Incapacitado')) {
        toast('Concentração em ' + st.concentration + ' interrompida (Incapacitado).');
        st.concentration = null;
      }
      if (t.checked && ds.cond === 'Inconsciente') st.raging = false;
    } else if (ds.itemEquip !== undefined) {
      const i = Number(ds.itemEquip);
      const it = c.items[i];
      if (it.kind === 'armadura' || it.kind === 'escudo') {
        const to = t.checked;
        t.checked = !to; // só muda depois de confirmar a prévia
        return openDialog({ type: 'equip', i, to });
      }
      it.equipped = t.checked;
    } else if (ds.itemQty !== undefined) {
      c.items[Number(ds.itemQty)].qty = Math.max(0, Number(t.value) || 0);
    } else if (ds.itemBonus !== undefined) {
      c.items[Number(ds.itemBonus)].bonus = Number(t.value) || 0;
    } else if (ds.itemNote !== undefined) {
      c.items[Number(ds.itemNote)].notes = t.value;
      return persist();
    } else if (ds.coin) {
      c.coins[ds.coin] = Math.max(0, Number(t.value) || 0);
      return persist();
    } else if (ds.field || ds.detail || ds.attune !== undefined || ds.invFilter !== undefined) {
      return persist();
    } else return;
    persist();
    render();
  }

  function onSubmit(e) {
    const f = e.target;
    if (f.dataset.addItem === undefined) return;
    e.preventDefault();
    const name = f.name.value.trim();
    if (!name) return;
    const qty = Math.max(1, Number(f.qty.value) || 1);
    const hit = INV.catalog().find((x) => INV.fold(x.name) === INV.fold(name));
    const it = hit ? INV.makeItem(hit.ref, { qty }) : INV.makeItem(null, { name, qty, kind: 'outro', weight: Math.max(0, Number(String(f.weight.value).replace(',', '.')) || 0) });
    c.items = INV.merge([...c.items, it]);
    persist();
    render();
    toast(`${qty}× ${it.name} adicionado.`, 'ok');
  }

  function onInput(e) {
    const t = e.target;
    if (t.dataset.invFilter !== undefined) {
      invFilter = t.value;
      return applyInvFilter();
    }
    if (t.dataset.field) c[t.dataset.field] = t.value;
    else if (t.dataset.attune !== undefined) {
      if (!Array.isArray(c.attuned)) c.attuned = ['', '', ''];
      c.attuned[Number(t.dataset.attune)] = t.value;
    }
    else if (t.dataset.detail) c.details[t.dataset.detail] = W.DND_HOMEBREW.devolverNomes(t.value);
    else return;
    persist();
  }

  /** Fichas antigas: converte o equipamento inicial em itens uma única vez. */
  function migrateItems() {
    if (c.itemsInit) return false;
    if (!c.items.length) {
      const se = INV.startingEquipment(c);
      c.items = se.items;
      if (!Object.values(c.coins).some(Number)) c.coins.po = se.coins;
      if (c.armorId) for (const it of c.items) if (it.kind === 'armadura') it.equipped = it.ref === 'armadura:' + c.armorId;
      for (const it of c.items) if (it.kind === 'escudo') it.equipped = !!c.shield;
    }
    c.itemsInit = true;
    return true;
  }

  async function init() {
    mountHeader('personagens');
    const id = qs('id');
    const found = id ? await W.dndStore.get(id) : null;
    if (!found) {
      $('#app').innerHTML = String(html`<div class="empty"><p>Personagem não encontrado neste navegador.</p><a class="btn" href="personagens.html">Ver personagens</a></div>`);
      return;
    }
    c = CH.normalize(found);
    try {
      const saved = OLD_TABS[localStorage.getItem(tabKey())] || localStorage.getItem(tabKey());
      if (TABS.some(([t]) => t === saved)) activeTab = saved;
    } catch (_) {}
    for (const it of c.items) if (!it.uid) it.uid = uid();
    if (migrateItems()) {
      persist();
      toast('Equipamento inicial convertido em itens do inventário.', 'ok');
    }
    R.mount({ getLog: () => c.state.rollLog, onLog: pushLog });
    const app = $('#app');
    app.addEventListener('click', onClick);
    app.addEventListener('change', onChange);
    app.addEventListener('input', onInput);
    app.addEventListener('submit', onSubmit);
    app.addEventListener('keydown', onKeydown);
    render();
    undo.comecar(c);
    undoBotao();
    for (const ev of ['click', 'input', 'change', 'submit']) document.addEventListener(ev, undoNovo, true);
    document.addEventListener('keydown', (e) => {
      if (!(e.ctrlKey || e.metaKey) || e.shiftKey || e.altKey || e.key.toLowerCase() !== 'z') return;
      if (e.target.closest && e.target.closest('input:not([type=checkbox]):not([type=radio]), textarea, select, [contenteditable]')) return; // no texto, Ctrl+Z é do campo
      if (document.querySelector('dialog[open]')) return;
      e.preventDefault();
      desfazer();
    });
  }

  document.addEventListener('DOMContentLoaded', init);
})();
