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
  function classChoices(c) {
    const core = W.DND_CLASS_CORE[c.classId];
    if (!core) return '';
    return html`${(core.choices || []).filter((ch) => ch.level <= c.level).map((ch) => {
      if (ch.feat) {
        const feats = W.DND_FEATS.filter((f) => f.category === ch.feat);
        return html`<h4>${ch.label} <small class="muted">(nível ${ch.level})</small></h4>
          <div class="grid grid--cards">${feats.map((f) => html`<button type="button" class="card ${c.classChoices[ch.id] === f.id ? 'is-selected' : ''}" data-class-choice="${ch.id}" data-value="${f.id}"><span class="card__title">${f.name}</span><span class="card__meta">${f.benefits.map((b) => b.text).join(' ').slice(0, 150)}…</span></button>`)}</div>`;
      }
      return html`<h4>${ch.label}</h4><div class="grid grid--cards">${ch.options.map((o) => html`<button type="button" class="card ${c.classChoices[ch.id] === o.id ? 'is-selected' : ''}" data-class-choice="${ch.id}" data-value="${o.id}"><span class="card__title">${o.label}</span><span class="card__meta">${o.hint}</span></button>`)}</div>`;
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
          // Iniciado em Magia repetível (outra lista): a ficha ainda só guarda as magias de uma lista
          const noSecond = f.id === 'iniciado-em-magia' && taken.has(f.id);
          const dis = (!pr.ok || dup || noSecond) && f.id !== ch.featId;
          return html`<option value="${f.id}" ${raw(f.id === ch.featId ? 'selected' : '')} ${raw(dis ? 'disabled' : '')}>${f.name}${f.repeatable ? ' *' : ''}${!pr.ok ? ' — requer ' + pr.reasons.join(', ') : dup ? ' — já escolhido' : noSecond ? ' — 2ª vez ainda não suportada na ficha' : ''}</option>`;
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
    if (want('maneuvers') && o.maneuvers) parts.push(html`${optionList('Manobras', o.maneuvers, c.maneuvers, 'maneuver', null, null)}<p class="muted">Dados de Superioridade: ${o.maneuvers.dice}${o.maneuvers.die}.</p>`);
    return parts;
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
      const list = W.DND_SPELLS.filter((s) => s.classes.includes(sc.list));
      const cantrips = list.filter((s) => s.level === 0);
      const leveled = list.filter((s) => s.level >= 1 && s.level <= sc.maxSpellLevel);
      for (const id of sc.fixedCantrips) if (!c.cantrips.includes(id)) c.cantrips.unshift(id);
      const book = sc.spellbook != null;
      const preparable = book ? leveled.filter((s) => c.spellbook.includes(s.id)) : leveled;
      if (book) c.spells = c.spells.filter((id) => c.spellbook.includes(id));
      parts.push(html`<p>Atributo: <strong>${sc.abilityName}</strong> · CD <strong>${sc.saveDC}</strong> · Ataque <strong>${CORE.formatMod(sc.attack)}</strong> · Círculo máximo: <strong>${sc.maxSpellLevel}º</strong></p>
        ${sc.fixedCantrips.length ? html`<p class="muted">Mãos Mágicas é um truque obrigatório desta subclasse e já está incluído.</p>` : ''}
        ${want('cantrips') && sc.cantrips ? spellPicker('Truques', cantrips, c.cantrips, sc.cantrips, 'cantrip', sc.fixedCantrips) : ''}
        ${want('book') && book ? html`<p class="muted">Seu grimório começa com 6 magias de 1º círculo e ganha 2 magias a cada nível de Mago (de círculos que você pode conjurar). Você prepara magias apenas do grimório.</p>${spellPicker('Grimório', leveled, c.spellbook, sc.spellbook, 'book')}` : ''}
        ${want('prepared') ? spellPicker('Magias preparadas', preparable, c.spells, sc.prepared, 'spell') : ''}`);
    }
    if (want('iniciado') && CH.allFeatIds(c).includes('iniciado-em-magia')) {
      const fc = c.featChoices['iniciado-em-magia'] || { list: 'Mago', cantrips: [], spell: [] };
      const list = W.DND_SPELLS.filter((s) => s.classes.includes(fc.list));
      parts.push(html`<h3>Iniciado em Magia</h3>
        <label class="field field--inline"><span>Lista</span><select data-ini-list>${['Clérigo', 'Druida', 'Mago'].map((l) => html`<option ${raw(fc.list === l ? 'selected' : '')}>${l}</option>`)}</select></label>
        ${spellPicker('Dois truques', list.filter((s) => s.level === 0), fc.cantrips, 2, 'ini-cantrip')}
        ${spellPicker('Uma magia de 1º círculo', list.filter((s) => s.level === 1), fc.spell, 1, 'ini-spell')}`);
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
    return out;
  }

  /** HTML com os seletores das seções pedidas (usado nos diálogos da ficha). */
  function sections(c, list) {
    const parts = [];
    const has = (k) => list.includes(k);
    if (has('subclasse')) parts.push(subclass(c));
    if (has('classChoices')) parts.push(classChoices(c));
    const op = opcoes(c, list.filter((k) => ['asi', 'masteries', 'invocations', 'metamagic', 'maneuvers'].includes(k)));
    if (op.length && list.some((k) => ['asi', 'masteries', 'invocations', 'metamagic', 'maneuvers'].includes(k))) parts.push(...op);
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
    if (ds.iniList !== undefined) {
      c.featChoices['iniciado-em-magia'] = { list: t.value, cantrips: [], spell: [] };
      return true;
    }
    if (ds.iniCantrip || ds.iniSpell) {
      const fc = (c.featChoices['iniciado-em-magia'] = c.featChoices['iniciado-em-magia'] || { list: 'Mago', cantrips: [], spell: [] });
      toggle(ds.iniCantrip ? fc.cantrips : fc.spell, ds.iniCantrip || ds.iniSpell, t.checked);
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

  window.DND_CHOICES = { subclass, classChoices, pericias, opcoes, magias, prune, pendingSections, sections, click, change, input, toggle };
})();
