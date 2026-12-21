/*
 * Seletores de escolhas do personagem, compartilhados pelo criador e pela ficha (subir de nível,
 * escolhas pendentes, preparar magias). Cada view recebe o personagem `c` e devolve HTML;
 * change()/click() aplicam o evento em `c` e devolvem true se trataram.
 */
(function () {
  'use strict';
  const { html, raw } = window.DND_DOM;
  const W = window;
  const CH = W.DND_CHARACTER;
  const CORE = W.DND_CORE;
  const ABBR = Object.fromEntries(CORE.ABILITIES.map((a) => [a.id, a.name]));
  const byId = (list, id) => list.find((x) => x.id === id) || null;
  const skillName = (id) => (CORE.SKILLS.find((s) => s.id === id) || {}).name || id;
  const skillIdByName = (n) => (CORE.SKILLS.find((s) => s.name === n) || {}).id;

  function toggle(arr, v, on) {
    const i = arr.indexOf(v);
    if (on && i < 0) arr.push(v);
    if (!on && i >= 0) arr.splice(i, 1);
  }
  const featText = (f) => f.benefits.map((b) => (b.title ? html`<p><span class="rule-title">${b.title}.</span> ${b.text}</p>` : html`<p>${b.text}</p>`));

  // ---------- classe: subclasse e escolhas (Ordem Divina, Estilo de Luta…) ----------
  function subclass(c) {
    const k = byId(W.DND_CLASSES, c.classId);
    if (!k) return '';
    if (c.level < 3) return html`<p class="muted">A subclasse é escolhida no nível 3.</p>`;
    return html`<h4>Subclasse de ${k.name}</h4><div class="grid grid--cards">${k.subclasses.map(
      (s) => html`<button type="button" class="card ${s.id === c.subclassId ? 'is-selected' : ''}" data-pick-sub="${s.id}"><span class="card__title">${s.name}</span><span class="card__meta">${(s.intro && s.intro[0] ? s.intro[0] : '').slice(0, 140)}${s.intro && s.intro[0] && s.intro[0].length > 140 ? '…' : ''}</span></button>`
    )}</div>`;
  }
  /** Lista de valores de uma escolha múltipla (perícias, Especialização, idiomas) e o máximo dela. */
  const multiOf = (ch) => ch.skills || ch.expertise || ch.languages || null;
  function multiPool(c, ch) {
    const core = W.DND_CLASS_CORE[c.classId];
    const mine = Array.isArray(c.classChoices[ch.id]) ? c.classChoices[ch.id] : [];
    if (ch.languages) {
      const known = new Set(['Comum', ...c.languages, ...CH.classLanguages(c)].filter((l) => !mine.includes(l)));
      return [...CORE.LANGUAGES.common, ...CORE.LANGUAGES.rare].map((l) => ({ id: l, name: l, off: known.has(l) }));
    }
    const d = CH.derive(c);
    const prof = new Set(d.skills.filter((x) => x.prof).map((x) => x.id));
    if (ch.expertise) {
      const exp = new Set(d.skills.filter((x) => x.expertise).map((x) => x.id));
      return ch.expertise.from.map((id) => ({ id, name: skillName(id), off: !mine.includes(id) && (!prof.has(id) || exp.has(id)), why: prof.has(id) ? '' : 'sem proficiência' }));
    }
    const from = ch.skills.from === 'class' ? (core.skills.from === 'any' ? CORE.SKILLS.map((x) => x.id) : core.skills.from) : CORE.SKILLS.map((x) => x.id);
    return from.map((id) => ({ id, name: skillName(id), off: !mine.includes(id) && prof.has(id), why: prof.has(id) && !mine.includes(id) ? 'já tem' : '' }));
  }
  function classChoices(c) {
    const core = W.DND_CLASS_CORE[c.classId];
    if (!core) return '';
    const list = CH.classChoiceList(c);
    return html`${list.map((ch) => {
      const lvl = html` <small class="muted">(nível ${ch.level})</small>`;
      const hint = ch.hint ? html`<p class="muted small">${ch.hint}</p>` : '';
      if (ch.feat) {
        // um talento de Estilo de Luta não se repete: os já escolhidos em outro lugar ficam bloqueados
        const taken = new Set(CH.allFeatIds({ ...c, classChoices: { ...c.classChoices, [ch.id]: null } }));
        const feats = W.DND_FEATS.filter((f) => f.category === ch.feat);
        return html`<h4>${ch.label}${lvl}</h4>${hint}
          <div class="grid grid--cards">${feats.map((f) => {
            const off = taken.has(f.id) && c.classChoices[ch.id] !== f.id;
            return html`<button type="button" class="card ${c.classChoices[ch.id] === f.id ? 'is-selected' : ''}" data-class-choice="${ch.id}" data-value="${f.id}" ${raw(off ? 'disabled title="Você já tem este talento"' : '')}><span class="card__title">${f.name}${off ? ' (já tem)' : ''}</span><span class="card__meta">${f.benefits.map((b) => b.text).join(' ').slice(0, 150)}…</span></button>`;
          })}</div>`;
      }
      if (ch.spells) {
        // magias de característica: lista do grimório (Mago) ou das listas de classe, no círculo pedido
        const sp = ch.spells;
        const sc = CH.derive(c).spellcasting;
        const mine = Array.isArray(c.classChoices[ch.id]) ? c.classChoices[ch.id] : [];
        const maxL = sp.maxLevel === 'slots' ? (sc ? sc.maxSpellLevel : 0) : null;
        const pool = W.DND_SPELLS.filter((x) => (sp.fromBook ? c.spellbook.includes(x.id) : sp.lists.some((l) => x.classes.includes(l))))
          .filter((x) => (sp.level != null ? x.level === sp.level : x.level <= maxL))
          .filter((x) => !sp.action || /^(1 )?ação$/i.test(String(x.castingTime).trim()))
          .sort((a, b) => a.level - b.level || a.name.localeCompare(b.name));
        return html`${spellPicker(ch.label + ' (nível ' + ch.level + ')', pool, mine, sp.count, 'ccsp-' + ch.id)}${hint}${sp.fromBook && !pool.length ? html`<p class="bad small">Nenhuma magia elegível no grimório.</p>` : ''}`;
      }
      const multi = multiOf(ch);
      if (multi) {
        const mine = Array.isArray(c.classChoices[ch.id]) ? c.classChoices[ch.id] : [];
        const full = mine.length >= multi.count;
        return html`<h4>${ch.label}${lvl} <small class="muted">(${mine.length}/${multi.count})</small></h4>${hint}
          <div class="opt-row">${multiPool(c, ch).map((o) => {
            const on = mine.includes(o.id);
            const dis = !on && (o.off || full);
            return html`<label class="check opt ${on ? 'is-selected' : ''}" ${raw(o.why ? 'title="' + o.why + '"' : '')}><input type="checkbox" data-cc-multi="${ch.id}" data-value="${o.id}" ${raw(on ? 'checked' : '')} ${raw(dis ? 'disabled' : '')} /> ${o.name}</label>`;
          })}</div>`;
      }
      return html`<h4>${ch.label}${lvl}</h4>${hint}<div class="grid grid--cards">${ch.options.map((o) => html`<button type="button" class="card ${c.classChoices[ch.id] === o.id ? 'is-selected' : ''}" data-class-choice="${ch.id}" data-value="${o.id}"><span class="card__title">${o.label}</span>${o.hint ? html`<span class="card__meta">${o.hint}</span>` : ''}</button>`)}</div>`;
    })}`;
  }

  // ---------- perícias ----------
  function pericias(c) {
    const core = W.DND_CLASS_CORE[c.classId];
    const bg = byId(W.DND_BACKGROUNDS, c.backgroundId);
    const spc = W.DND_SPECIES_CORE[c.speciesId];
    const cls = byId(W.DND_CLASSES, c.classId);
    const fixed = new Set(bg ? bg.skills.map(skillIdByName).filter(Boolean) : []);
    if (spc && spc.choices && spc.choices.some((x) => x.id === 'sentidos') && c.speciesChoices.sentidos) fixed.add(c.speciesChoices.sentidos);
    const pool = core ? (core.skills.from === 'any' ? CORE.SKILLS.map((s) => s.id) : core.skills.from) : [];
    const need = core ? core.skills.choose : 0;
    const extra = CH.extraSkillCount(c);
    const prof = new Set([...fixed, ...c.classSkills, ...c.extraSkills]);
    const exN = CH.expertiseCount(c);
    return html`
      ${fixed.size ? html`<p>Do antecedente/espécie: ${[...fixed].map((id) => html`<span class="chip">${skillName(id)}</span> `)}</p>` : ''}
      ${core
        ? html`<h4>Perícias de ${cls.name} <small class="muted">(${c.classSkills.length}/${need})</small></h4>
          <div class="opt-row">${pool.map((id) => {
            const on = c.classSkills.includes(id);
            const dis = fixed.has(id) || (!on && c.classSkills.length >= need);
            return html`<label class="check opt ${on ? 'is-selected' : ''}"><input type="checkbox" data-class-skill="${id}" ${raw(on ? 'checked' : '')} ${raw(dis ? 'disabled' : '')} /> ${skillName(id)}</label>`;
          })}</div>`
        : html`<p class="muted">Escolha uma classe primeiro.</p>`}
      ${extra
        ? html`<h4>Perícias extras <small class="muted">(${c.extraSkills.length}/${extra} — Hábil/Habilidoso)</small></h4>
          <div class="opt-row">${CORE.SKILLS.map((s) => {
            const on = c.extraSkills.includes(s.id);
            const dis = !on && (fixed.has(s.id) || c.classSkills.includes(s.id) || c.extraSkills.length >= extra);
            return html`<label class="check opt ${on ? 'is-selected' : ''}"><input type="checkbox" data-extra-skill="${s.id}" ${raw(on ? 'checked' : '')} ${raw(dis ? 'disabled' : '')} /> ${s.name}</label>`;
          })}</div>`
        : ''}
      ${exN
        ? html`<h4>Especialização <small class="muted">(${c.expertise.length}/${exN})</small></h4>
          <div class="opt-row">${[...prof].map((id) => {
            const on = c.expertise.includes(id);
            return html`<label class="check opt ${on ? 'is-selected' : ''}"><input type="checkbox" data-expertise="${id}" ${raw(on ? 'checked' : '')} ${raw(!on && c.expertise.length >= exN ? 'disabled' : '')} /> ${skillName(id)}</label>`;
          })}</div>`
        : ''}`;
  }

  // ---------- aumentos por nível e talentos ----------
  const FEAT_GROUP = { geral: 'Talentos Gerais', origem: 'Talentos de Origem', 'estilo-de-luta': 'Talentos de Estilo de Luta', 'dadiva-epica': 'Dádivas Épicas' };
  /** Livro, cap. 5: "Se for instruído a escolher um talento sem especificar uma categoria, você pode escolher qualquer categoria" (respeitando pré-requisitos). */
  const SLOT_CATS = ['geral', 'origem', 'estilo-de-luta'];
  function levelChoiceBlock(c, slot, d) {
    const ch = c.levelChoices[slot.level] || {};
    const taken = new Set(
      Object.entries(c.levelChoices)
        .filter(([lv, x]) => Number(lv) !== slot.level && Number(lv) <= c.level && x && x.featId)
        .map(([, x]) => x.featId)
    );
    CH.allFeatIds({ ...c, levelChoices: {} }).forEach((id) => taken.add(id));
    // Dádiva Épica tem pré-requisito de nível 19: só aparece no nível 19 (e vem primeiro, é a recomendada)
    const cats = slot.epic ? ['dadiva-epica', ...SLOT_CATS] : SLOT_CATS;
    const feats = W.DND_FEATS.filter((f) => cats.includes(f.category));
    const feat = W.DND_FEATS.find((f) => f.id === ch.featId);
    const opt = CH.featAsiOptions(feat);
    const asi = ch.asi || {};
    const savesProf = new Set((W.DND_CLASS_CORE[c.classId] || { saves: [] }).saves);
    let asiUi = '';
    if (opt && opt.kind === 'asi') {
      const mode = ch.mode || (Object.keys(asi).length === 2 ? '11' : '2');
      const keys = Object.keys(asi);
      asiUi = html`<div class="opt-row">
        <label class="opt ${mode === '2' ? 'is-selected' : ''}"><input type="radio" name="lcm-${slot.level}" data-lc-mode="${slot.level}" value="2" ${raw(mode === '2' ? 'checked' : '')} /> +2 em um atributo</label>
        <label class="opt ${mode === '11' ? 'is-selected' : ''}"><input type="radio" name="lcm-${slot.level}" data-lc-mode="${slot.level}" value="11" ${raw(mode === '11' ? 'checked' : '')} /> +1 em dois atributos</label></div>
        <div class="opt-row">${(mode === '2' ? [0] : [0, 1]).map((i) => html`<select data-lc-ab="${slot.level}" data-i="${i}" data-mode="${mode}"><option value="">Atributo…</option>${CORE.ABILITIES.map((a) => html`<option value="${a.id}" ${raw(keys[i] === a.id ? 'selected' : '')} ${raw(mode === '11' && keys[1 - i] === a.id ? 'disabled' : '')}>${a.name} (${d.scores[a.id]})</option>`)}</select>`)}</div>`;
    } else if (opt) {
      const abs = opt.abilities.filter((a) => !(opt.nonSaveProf && savesProf.has(a)));
      asiUi = html`<label class="field field--inline"><span>+1 em</span><select data-lc-ab="${slot.level}" data-i="0" data-mode="1"><option value="">Atributo…</option>${abs.map((a) => html`<option value="${a}" ${raw(Object.keys(asi)[0] === a ? 'selected' : '')}>${ABBR[a]}</option>`)}</select></label>`;
    }
    return html`<div class="level-choice">
      <h4>Nível ${slot.level} — ${slot.epic ? 'Dádiva Épica' : 'Aumento no Valor de Atributo'}</h4>
      <select data-lc-feat="${slot.level}"><option value="">Escolha um talento…</option>
        ${cats.map((cat) => html`<optgroup label="${FEAT_GROUP[cat]}">${feats.filter((f) => f.category === cat).map((f) => {
          const pr = CH.featPrereq(f, c, slot.level);
          const dup = taken.has(f.id) && !f.repeatable && f.id !== 'aumento-no-valor-de-atributo';
          const dis = (!pr.ok || dup) && f.id !== ch.featId;
          return html`<option value="${f.id}" ${raw(f.id === ch.featId ? 'selected' : '')} ${raw(dis ? 'disabled' : '')}>${f.name}${f.repeatable ? ' *' : ''}${!pr.ok ? ' — requer ' + pr.reasons.join(', ') : dup ? ' — já escolhido' : ''}</option>`;
        })}</optgroup>`)}
      </select>
      <small class="muted">Aumento no Valor de Atributo ou qualquer talento cujo pré-requisito você cumpra, inclusive de Origem. * pode ser escolhido mais de uma vez.</small>
      ${asiUi}
      ${feat && feat.id !== 'aumento-no-valor-de-atributo' ? html`<details class="acc"><summary>${feat.name}</summary><div class="acc__body prose">${featText(feat)}</div></details>` : ''}
    </div>`;
  }

  function optionList(title, group, chosen, attr, disabledFn, metaFn) {
    return html`<h3>${title} <small class="muted">(${chosen.length}/${group.count})</small></h3>
      <div class="option-pick">${group.items.map((it) => {
        const on = chosen.includes(it.id);
        const why = disabledFn ? disabledFn(it) : null;
        const dis = !on && (chosen.length >= group.count || !!why);
        return html`<label class="option-opt ${on ? 'is-selected' : ''} ${why && !on ? 'is-blocked' : ''}"><input type="checkbox" ${raw(`data-${attr}="${it.id}"`)} ${raw(on ? 'checked' : '')} ${raw(dis ? 'disabled' : '')} />
          <span><strong>${it.name}</strong>${metaFn ? html`<small>${metaFn(it)}</small>` : ''}${why && !on ? html`<small class="bad">${why}</small>` : ''}
          <small class="option-text">${(it.text || []).join(' ')}</small></span></label>`;
      })}</div>`;
  }

  /** Descarta escolhas que deixaram de valer (troca de classe/subclasse/nível). */
  function prune(c) {
    const d = CH.derive(c);
    const o = d.options;
    const keep = (arr, group) => arr.filter((id) => group && group.items.some((it) => it.id === id));
    c.weaponMasteries = keep(c.weaponMasteries, o.masteries);
    c.invocations = keep(c.invocations, o.invocations);
    c.metamagic = keep(c.metamagic, o.metamagic);
    c.maneuvers = keep(c.maneuvers, o.maneuvers);
    for (const lv of Object.keys(c.levelChoices)) if (!d.levelSlots.some((sl) => sl.level === Number(lv))) delete c.levelChoices[lv];
  }

  /** Partes da etapa Opções. which: lista de ids ('asi','masteries','invocations','metamagic','maneuvers') ou todas. */
  function opcoes(c, which) {
    if (!c.classId) return [];
    prune(c);
    const d = CH.derive(c);
    const o = d.options;
    const want = (k) => !which || which.includes(k);
    const parts = [];
    if (want('asi') && d.levelSlots.length)
      parts.push(html`<h3>Aumentos e Talentos por Nível</h3>
        <p class="muted">Em cada nível indicado, escolha <em>Aumento no Valor de Atributo</em> ou outro talento Geral cujos pré-requisitos você atenda. No nível 19, a Dádiva Épica.</p>
        ${d.levelSlots.map((sl) => levelChoiceBlock(c, sl, d))}`);
    if (want('masteries') && o.masteries)
      parts.push(html`${optionList('Maestria em Arma', { ...o.masteries, items: o.masteries.items.map((w) => ({ ...w, text: [] })) }, c.weaponMasteries, 'mastery', null, (w) => w.mastery + ' · ' + w.damage + ' ' + w.damageType)}
        <p class="muted">Você pode trocar uma dessas escolhas a cada Descanso Longo.</p>`);
    if (want('invocations') && o.invocations) {
      const chosenNames = o.invocations.items.filter((it) => c.invocations.includes(it.id)).map((it) => it.name);
      const block = (it) => {
        const pre = it.prerequisite || '';
        const lv = pre.match(/Nível (\d+)/);
        if (lv && c.level < Number(lv[1])) return 'Requer nível ' + lv[1];
        const miss = o.invocations.items.filter((x) => x.id !== it.id && pre.includes(x.name)).map((x) => x.name).filter((n) => !chosenNames.includes(n));
        return miss.length ? 'Requer ' + miss.join(', ') : null;
      };
      parts.push(optionList('Invocações Místicas', o.invocations, c.invocations, 'invocation', block, (it) => (it.prerequisite ? 'Pré-requisito: ' + it.prerequisite : 'Sem pré-requisito')));
    }
    if (want('metamagic') && o.metamagic) parts.push(optionList('Metamagia', o.metamagic, c.metamagic, 'metamagic', null, (it) => (it.cost ? 'Custo: ' + it.cost : '')));
    if (want('featChoices')) {
      const fc = featChoicesBlock(c, d);
      if (fc) parts.push(fc);
    }
    if (want('maneuvers') && o.maneuvers) parts.push(html`${optionList('Manobras', o.maneuvers, c.maneuvers, 'maneuver', null, null)}<p class="muted">Dados de Superioridade: ${o.maneuvers.dice}${o.maneuvers.die}.</p>`);
    return parts;
  }

  /** Escolhas dentro dos talentos: perícia (Especialista em Perícia, Mente Aguçada), magia (Tocado Por Fadas/Pelas Sombras), tipo de dano (Adepto Elemental). */
  function featChoicesBlock(c, d) {
    const SK = W.DND_CORE.SKILLS;
    const items = CH.featInstances(c).filter((fi) => ['especialista-em-pericia', 'mente-agucada', 'adepto-elemental'].includes(fi.id) || CH.FEAT_SPELL_SCHOOLS[fi.id]);
    if (!items.length) return '';
    const sel = (fi, field, label, opts, val) => html`<label class="field field--inline"><span>${label}</span><select data-feat-choice="${fi.key}" data-field="${field}"><option value="">Escolha…</option>${opts.map((o) => html`<option value="${o.value}" ${raw(o.value === val ? 'selected' : '')} ${raw(o.disabled && o.value !== val ? 'disabled' : '')}>${o.label}</option>`)}</select></label>`;
    const skill = (id) => d.skills.find((s) => s.id === id);
    return html`<h3>Escolhas dos Talentos</h3>${items.map((fi) => {
      const f = W.DND_FEATS.find((x) => x.id === fi.id);
      const ch = c.featChoices[fi.key] || {};
      let body = '';
      if (fi.id === 'especialista-em-pericia') {
        body = html`${sel(fi, 'skill', 'Proficiência em', SK.map((s) => ({ value: s.id, label: s.name + (skill(s.id).prof && s.id !== ch.skill ? ' (já tem)' : ''), disabled: skill(s.id).prof })), ch.skill)}
          ${sel(fi, 'expertise', 'Especialização em', SK.filter((s) => skill(s.id).prof).map((s) => ({ value: s.id, label: s.name + (skill(s.id).expertise && s.id !== ch.expertise ? ' (já tem)' : ''), disabled: skill(s.id).expertise })), ch.expertise)}`;
      } else if (fi.id === 'mente-agucada') {
        const base = CH.derive({ ...c, featChoices: { ...c.featChoices, [fi.key]: {} } }).skills;
        body = sel(fi, 'skill', 'Conhecimento Vasto', CH.KEEN_MIND_SKILLS.map((id) => ({ value: id, label: SK.find((s) => s.id === id).name + (base.find((s) => s.id === id).prof ? ' (já proficiente: Especialização)' : '') })), ch.skill);
      } else if (fi.id === 'adepto-elemental') {
        const used = CH.featInstances(c).filter((o) => o.id === fi.id && o.key !== fi.key).map((o) => (c.featChoices[o.key] || {}).damage);
        body = sel(fi, 'damage', 'Domínio Elemental', CH.ELEMENTAL_TYPES.map((t) => ({ value: t, label: t + (used.includes(t) ? ' (já escolhido)' : ''), disabled: used.includes(t) })), ch.damage);
      } else {
        const schools = CH.FEAT_SPELL_SCHOOLS[fi.id];
        const fixed = W.DND_SPELLS.find((s) => s.id === CH.FEAT_FIXED_SPELL[fi.id]);
        body = html`${sel(fi, 'spell', 'Magia de 1º círculo', W.DND_SPELLS.filter((s) => s.level === 1 && schools.includes(s.school)).map((s) => ({ value: s.id, label: s.name + ' · ' + s.school })), ch.spell)}
          <small class="muted">${schools.join(' ou ')}. Junto com ${fixed ? fixed.name : ''}, sempre preparadas.</small>`;
      }
      return html`<div class="level-choice"><h4>${f ? f.name : fi.id} <small class="muted">${fi.from}</small></h4>${body}</div>`;
    })}`;
  }

  // ---------- magias ----------
  function spellPicker(title, list, chosen, max, attr, locked) {
    return html`<h4>${title} <small class="muted">(${chosen.length}/${max})</small></h4>
      <input type="search" class="spell-filter" data-filter-for="${attr}" placeholder="Filtrar…" />
      <div class="spell-pick" data-pick-group="${attr}">${list.map((s) => {
        const on = chosen.includes(s.id);
        return html`<label class="spell-opt ${on ? 'is-selected' : ''}" data-name="${s.name.toLowerCase()}" title="${s.text[0] || ''}"><input type="checkbox" ${raw(`data-${attr}="${s.id}"`)} ${raw(on ? 'checked' : '')} ${raw((!on && chosen.length >= max) || (locked && locked.includes(s.id)) ? 'disabled' : '')} />
          <span>${s.name}<small>${s.level ? s.level + 'º · ' : ''}${s.school}${s.ritual ? ' · R' : ''}${s.concentration ? ' · C' : ''}</small></span></label>`;
      })}</div>`;
  }

  /** Partes da etapa Magias. which: 'cantrips','book','prepared','iniciado' (padrão: todas). */
  function magias(c, which) {
    const d = CH.derive(c);
    const sc = d.spellcasting;
    const want = (k) => !which || which.includes(k);
    const parts = [];
    if (sc) {
      // magias sempre preparadas da subclasse saem da escolha (não contam no limite)
      const always = new Set(d.subclassSpells.spells.map((x) => x.id));
      const alwaysNames = W.DND_SPELLS.filter((s) => always.has(s.id)).map((s) => s.name);
      // Segredos Mágicos (Bardo nível 10): magias preparadas também das listas de Clérigo, Druida e Mago (truques continuam de Bardo)
      const secrets = c.classId === 'bardo' && c.level >= 10;
      const lists = secrets ? [sc.list, 'Clérigo', 'Druida', 'Mago'] : [sc.list];
      const list = W.DND_SPELLS.filter((s) => s.classes.some((l) => lists.includes(l)) && !always.has(s.id));
      const cantrips = list.filter((s) => s.level === 0 && s.classes.includes(sc.list));
      const leveled = list.filter((s) => s.level >= 1 && s.level <= sc.maxSpellLevel);
      for (const id of sc.fixedCantrips) if (!c.cantrips.includes(id)) c.cantrips.unshift(id);
      const book = sc.spellbook != null;
      const preparable = book ? leveled.filter((s) => c.spellbook.includes(s.id)) : leveled;
      if (book) c.spells = c.spells.filter((id) => c.spellbook.includes(id));
      parts.push(html`<p>Atributo: <strong>${sc.abilityName}</strong> · CD <strong>${sc.saveDC}</strong> · Ataque <strong>${CORE.formatMod(sc.attack)}</strong> · Círculo máximo: <strong>${sc.maxSpellLevel}º</strong></p>
        ${alwaysNames.length ? html`<p class="muted">Sempre preparadas (${d.subclassSpells.feature}), fora do limite: ${alwaysNames.join(', ')}.</p>` : ''}
        ${secrets ? html`<p class="muted">Segredos Mágicos: as magias preparadas podem vir das listas de Bardo, Clérigo, Druida e Mago e contam como magias de Bardo.</p>` : ''}
        ${sc.fixedCantrips.length ? html`<p class="muted">Mãos Mágicas é um truque obrigatório desta subclasse e já está incluído.</p>` : ''}
        ${want('cantrips') && sc.cantrips ? spellPicker('Truques', cantrips, c.cantrips, sc.cantrips, 'cantrip', sc.fixedCantrips) : ''}
        ${want('book') && book ? html`<p class="muted">Seu grimório começa com 6 magias de 1º círculo e ganha 2 magias a cada nível de Mago (de círculos que você pode conjurar). Você prepara magias apenas do grimório.</p>${spellPicker('Grimório', leveled, c.spellbook, sc.spellbook, 'book')}` : ''}
        ${want('prepared') ? spellPicker('Magias preparadas', preparable, c.spells, sc.prepared, 'spell') : ''}`);
    }
    if (want('iniciado'))
      for (const fi of CH.featInstances(c).filter((x) => x.id === 'iniciado-em-magia')) {
        const fc = c.featChoices[fi.key] || { cantrips: [], spell: [] };
        // sem lista escolhida (fora do antecedente): "Escolha…" e nada de magias até escolher
        const listName = CH.initiateList(c, fi);
        const others = CH.featInstances(c).filter((x) => x.id === fi.id && x.key !== fi.key).map((x) => CH.initiateList(c, x)).filter(Boolean);
        const list = listName ? W.DND_SPELLS.filter((s) => s.classes.includes(listName)) : [];
        const ab = fc.ability || CH.INITIATE_LISTS[listName] || 'int';
        const pre = fi.n === 1 ? 'ini' : 'ini' + fi.n;
        parts.push(html`<h3>Iniciado em Magia${fi.n > 1 ? ' (' + fi.n + 'ª vez)' : ''} <small class="muted">${fi.from}</small></h3>
          ${fi.fixed
            ? html`<p class="muted">Lista de ${listName} (do antecedente).</p>`
            : html`<label class="field field--inline"><span>Lista</span><select data-ini-list="${fi.key}">${listName ? '' : html`<option value="" selected>Escolha…</option>`}${Object.keys(CH.INITIATE_LISTS).map((l) => html`<option value="${l}" ${raw(listName === l ? 'selected' : '')} ${raw(others.includes(l) && listName !== l ? 'disabled' : '')}>${l}${others.includes(l) ? ' (já escolhida)' : ''}</option>`)}</select></label>`}
          <label class="field field--inline"><span>Atributo de conjuração</span><select data-ini-ab="${fi.key}">${[['int', 'Inteligência'], ['sab', 'Sabedoria'], ['car', 'Carisma']].map(([k, n]) => html`<option value="${k}" ${raw(ab === k ? 'selected' : '')}>${n}</option>`)}</select></label>
          ${listName
            ? html`${spellPicker('Dois truques', list.filter((s) => s.level === 0), fc.cantrips || [], 2, pre + '-cantrip')}${spellPicker('Uma magia de 1º círculo', list.filter((s) => s.level === 1), fc.spell || [], 1, pre + '-spell')}`
            : html`<p class="muted">Escolha a lista para ver as magias.</p>`}`);
      }
    return parts;
  }

  // ---------- pendências (para a ficha) ----------
  /** Seções com escolhas incompletas, na ordem em que devem ser resolvidas. */
  function pendingSections(c) {
    const issues = CH.validate(c);
    const msgs = issues.map((i) => i.msg).join(' | ');
    const out = [];
    if (/subclasse/.test(msgs)) out.push('subclasse');
    if (issues.some((i) => i.step === 'classe' && /^Escolha:/.test(i.msg))) out.push('classChoices');
    if (/Aumento no Valor de Atributo|Dádiva Épica/.test(msgs)) out.push('asi');
    if (/Maestria em Arma/.test(msgs)) out.push('masteries');
    if (/Invocações/.test(msgs)) out.push('invocations');
    if (/Metamagia/.test(msgs)) out.push('metamagic');
    if (/manobras/.test(msgs)) out.push('maneuvers');
    if (issues.some((i) => i.step === 'pericias')) out.push('pericias');
    if (/truques/.test(msgs)) out.push('cantrips');
    if (/Grimório/.test(msgs)) out.push('book');
    if (/Prepare/.test(msgs)) out.push('prepared');
    if (issues.some((i) => i.step === 'opcoes' && /^Talento /.test(i.msg))) out.push('featChoices');
    if (issues.some((i) => /^Talento Iniciado em Magia/.test(i.msg))) out.push('iniciado');
    return out;
  }

  /** O que ainda falta, em texto (rodapé do diálogo Escolhas e aviso do Concluir): as mesmas etapas que geram as pendências. */
  function pendingMessages(c) {
    return CH.validate(c).filter((i) => ['classe', 'opcoes', 'pericias', 'magias'].includes(i.step)).map((i) => i.msg.replace(/\.$/, ''));
  }

  /** HTML com os seletores das seções pedidas (usado nos diálogos da ficha). */
  function sections(c, list) {
    const parts = [];
    const has = (k) => list.includes(k);
    if (has('subclasse')) parts.push(subclass(c));
    if (has('classChoices')) parts.push(classChoices(c));
    const opKeys = ['asi', 'featChoices', 'masteries', 'invocations', 'metamagic', 'maneuvers'];
    const op = opcoes(c, list.filter((k) => opKeys.includes(k)));
    if (op.length && list.some((k) => opKeys.includes(k))) parts.push(...op);
    if (has('pericias')) parts.push(html`<h3>Perícias</h3>${pericias(c)}`);
    const mg = list.filter((k) => ['cantrips', 'book', 'prepared', 'iniciado'].includes(k));
    if (mg.length) parts.push(html`<h3>Magias</h3>`, ...magias(c, mg));
    return html`${parts.map((p) => html`<div class="choice-section">${p}</div>`)}`;
  }

  // ---------- eventos ----------
  function click(c, t) {
    const ds = t.dataset;
    if (ds.pickSub) {
      c.subclassId = ds.pickSub;
      return true;
    }
    if (ds.classChoice) {
      c.classChoices[ds.classChoice] = ds.value;
      return true;
    }
    return false;
  }

  function change(c, t) {
    const ds = t.dataset;
    const tog = (arr, id) => (toggle(arr, id, t.checked), true);
    const ccsp = CH.classChoiceList(c).find((ch) => ch.spells && t.hasAttribute('data-ccsp-' + ch.id));
    if (ccsp) {
      const arr = Array.isArray(c.classChoices[ccsp.id]) ? c.classChoices[ccsp.id] : (c.classChoices[ccsp.id] = []);
      if (t.checked && arr.length >= ccsp.spells.count) return (t.checked = false), true;
      toggle(arr, t.getAttribute('data-ccsp-' + ccsp.id), t.checked);
      return true;
    }
    if (ds.ccMulti) {
      const ch = CH.classChoiceList(c).find((x) => x.id === ds.ccMulti);
      const arr = Array.isArray(c.classChoices[ds.ccMulti]) ? c.classChoices[ds.ccMulti] : (c.classChoices[ds.ccMulti] = []);
      if (t.checked && ch && arr.length >= multiOf(ch).count) return (t.checked = false), true;
      return tog(arr, ds.value);
    }
    if (ds.classSkill) return tog(c.classSkills, ds.classSkill);
    if (ds.extraSkill) return tog(c.extraSkills, ds.extraSkill);
    if (ds.expertise) return tog(c.expertise, ds.expertise);
    if (ds.cantrip) return tog(c.cantrips, ds.cantrip);
    if (ds.book) {
      toggle(c.spellbook, ds.book, t.checked);
      if (!t.checked) c.spells = c.spells.filter((x) => x !== ds.book);
      return true;
    }
    if (ds.spell) return tog(c.spells, ds.spell);
    if (ds.mastery) return tog(c.weaponMasteries, ds.mastery);
    if (ds.invocation) return tog(c.invocations, ds.invocation);
    if (ds.metamagic) return tog(c.metamagic, ds.metamagic);
    if (ds.maneuver) return tog(c.maneuvers, ds.maneuver);
    if (ds.lcFeat) {
      if (t.value) c.levelChoices[ds.lcFeat] = { featId: t.value, asi: {} };
      else delete c.levelChoices[ds.lcFeat];
      return true;
    }
    if (ds.lcMode) {
      const ch = c.levelChoices[ds.lcMode];
      if (ch) {
        ch.asi = {};
        ch.mode = t.value;
      }
      return true;
    }
    if (ds.lcAb) {
      const ch = c.levelChoices[ds.lcAb];
      if (!ch) return true;
      const keys = Object.keys(ch.asi || {});
      if (ds.mode === '2') ch.asi = t.value ? { [t.value]: 2 } : {};
      else if (ds.mode === '1') ch.asi = t.value ? { [t.value]: 1 } : {};
      else {
        keys[Number(ds.i)] = t.value;
        ch.asi = Object.fromEntries(keys.filter(Boolean).map((k) => [k, 1]));
      }
      return true;
    }
    if (ds.featChoice) {
      const ch = (c.featChoices[ds.featChoice] = { ...(c.featChoices[ds.featChoice] || {}) });
      if (t.value) ch[ds.field] = t.value;
      else delete ch[ds.field];
      return true;
    }
    if (ds.iniList !== undefined) {
      const key = ds.iniList || 'iniciado-em-magia';
      const old = c.featChoices[key] || {};
      c.featChoices[key] = { list: t.value, cantrips: [], spell: [], ...(old.ability ? { ability: old.ability } : {}) };
      return true;
    }
    if (ds.iniAb) {
      c.featChoices[ds.iniAb] = { cantrips: [], spell: [], ...(c.featChoices[ds.iniAb] || {}), ability: t.value };
      return true;
    }
    const iniKey = Object.keys(ds).map((k) => k.match(/^ini(\d*)(Cantrip|Spell)$/)).find(Boolean);
    if (iniKey) {
      const key = iniKey[1] ? 'iniciado-em-magia#' + iniKey[1] : 'iniciado-em-magia';
      const fi = CH.featInstances(c).find((x) => x.key === key);
      const fc = (c.featChoices[key] = { cantrips: [], spell: [], ...(c.featChoices[key] || {}) });
      if (!fc.list && fi) fc.list = CH.initiateList(c, fi) || 'Mago';
      const arr = iniKey[2] === 'Cantrip' ? (fc.cantrips = [...(fc.cantrips || [])]) : (fc.spell = [...(fc.spell || [])]);
      toggle(arr, ds[iniKey[0]], t.checked);
      return true;
    }
    return false;
  }

  /** Filtro de busca dos seletores de magia. */
  function input(t, scope) {
    if (!t.matches('.spell-filter')) return false;
    const q = t.value.toLowerCase();
    scope.querySelectorAll(`[data-pick-group="${t.dataset.filterFor}"] .spell-opt`).forEach((el) => (el.hidden = !!q && !el.dataset.name.includes(q)));
    return true;
  }

  window.DND_CHOICES = { subclass, classChoices, pericias, opcoes, magias, prune, pendingSections, pendingMessages, sections, click, change, input, toggle };
})();
