/* Criador de personagem (assistente em etapas). ?id=<id> edita um personagem existente. */
(function () {
  'use strict';
  const { html, raw, $, $$, mountHeader, toast, qs, paragraphs, setHTML } = window.DND_DOM;
  const CHO = window.DND_CHOICES;
  const INV = window.DND_INVENTORY;
  const W = window;
  const CH = W.DND_CHARACTER;
  const CORE = W.DND_CORE;
  const DRAFT_KEY = 'dnd55.draft';

  const STEPS = [
    { id: 'classe', label: 'Classe' },
    { id: 'origem', label: 'Origem' },
    { id: 'atributos', label: 'Atributos' },
    { id: 'opcoes', label: 'Opções' },
    { id: 'pericias', label: 'Perícias' },
    { id: 'magias', label: 'Magias' },
    { id: 'detalhes', label: 'Detalhes' },
    { id: 'revisao', label: 'Revisão' },
  ];
  const ABBR = Object.fromEntries(CORE.ABILITIES.map((a) => [a.id, a.name]));
  const byId = (list, id) => list.find((x) => x.id === id) || null;

  let c = null; // personagem em edição
  let step = 'classe';
  let editing = false;
  let regenItems = false;

  // ---------- persistência do rascunho ----------
  function saveDraft() {
    if (editing) return;
    try {
      localStorage.setItem(DRAFT_KEY, JSON.stringify({ c, step }));
    } catch (_) {}
  }
  function loadDraft() {
    try {
      const d = JSON.parse(localStorage.getItem(DRAFT_KEY) || 'null');
      return d && d.c ? d : null;
    } catch (_) {
      return null;
    }
  }

  // ---------- helpers ----------
  const cc = () => W.DND_CLASS_CORE[c.classId] || null;
  const cls = () => byId(W.DND_CLASSES, c.classId);
  const bg = () => byId(W.DND_BACKGROUNDS, c.backgroundId);
  const sp = () => byId(W.DND_SPECIES, c.speciesId);
  const spc = () => W.DND_SPECIES_CORE[c.speciesId] || null;
  const skillName = (id) => (CORE.SKILLS.find((s) => s.id === id) || {}).name || id;
  const skillIdByName = (n) => (CORE.SKILLS.find((s) => s.name === n) || {}).id;

  function bgSkillIds() {
    const b = bg();
    return b ? b.skills.map(skillIdByName).filter(Boolean) : [];
  }
  /** originFeats = [talento do antecedente, talento extra do Humano (Versátil)] */
  function syncOriginFeats() {
    const b = bg();
    const main = b ? CH.featIdFromName(b.feat) : null;
    const extra = spc() && spc().extraOriginFeat ? c.originFeats[1] || null : null;
    c.originFeats = [main, extra];
  }

  // ---------- render ----------
  let renderedStep = null;
  function render() {
    const issues = CH.validate(c);
    const stepIssues = (id) => issues.filter((i) => i.step === id).length;
    // setHTML: escolher uma opção não faz as listas roláveis voltarem ao topo
    // trocar de passo começa do topo; no mesmo passo, as listas ficam onde estavam
    const keep = renderedStep === step;
    renderedStep = step;
    (keep ? setHTML : (el, m) => (el.innerHTML = String(m)))($('#app'), html`
      <div class="page-title">
        <div><h1>${editing ? 'Editar personagem' : 'Criar personagem'}</h1><p>${c.name || 'Novo aventureiro'} · nível ${c.level}</p></div>
        <div class="btn-row no-print">
          ${editing ? html`<a class="btn btn--ghost" href="ficha.html?id=${encodeURIComponent(c.id)}">Ver ficha</a>` : html`<button class="btn btn--ghost" type="button" data-act="reset">Recomeçar</button>`}
          <button class="btn btn--primary" type="button" data-act="save">Salvar</button>
        </div>
      </div>
      <ol class="wizard-steps">
        ${STEPS.map((s, i) => html`<li><button type="button" data-step="${s.id}" class="${s.id === step ? 'is-active' : ''} ${stepIssues(s.id) ? '' : 'is-done'}"><span class="wizard-steps__n">${i + 1}</span>${s.label}${stepIssues(s.id) ? html`<span class="wizard-steps__badge" title="Pendências">${stepIssues(s.id)}</span>` : ''}</button></li>`)}
      </ol>
      <div class="wizard-body">
        <section class="wizard-main">${STEP_VIEWS[step]()}</section>
        <aside class="wizard-side panel no-print">${summary()}</aside>
      </div>
      <div class="wizard-nav btn-row">
        ${step !== STEPS[0].id ? html`<button class="btn" type="button" data-act="prev">← Voltar</button>` : ''}
        <span style="flex:1"></span>
        ${step !== 'revisao' ? html`<button class="btn btn--primary" type="button" data-act="next">Avançar →</button>` : html`<button class="btn btn--primary" type="button" data-act="save">Salvar personagem</button>`}
      </div>
    `);
    saveDraft();
  }

  function summary() {
    const d = CH.derive(c);
    return html`<h3>Resumo</h3>
      <dl class="summary">
        <dt>Classe</dt><dd>${d.cls ? d.cls.name + (d.subclass ? ' · ' + d.subclass.name : '') : '—'}</dd>
        <dt>Espécie</dt><dd>${d.species ? d.species.name : '—'}</dd>
        <dt>Antecedente</dt><dd>${d.background ? d.background.name : '—'}</dd>
      </dl>
      <div class="mini-scores">${CORE.ABILITIES.map((a) => html`<div><small>${a.short}</small><strong>${d.scores[a.id]}</strong><span>${CORE.formatMod(d.mods[a.id])}</span></div>`)}</div>
      <div class="mini-stats"><span>PV <strong>${d.hpMax}</strong></span><span>CA <strong>${d.ac.value}</strong></span><span>Inic. <strong>${CORE.formatMod(d.initiative)}</strong></span><span>Desl. <strong>${String(d.speed).replace('.', ',')} m</strong></span></div>`;
  }

  // ---------- etapa 1: classe ----------
  function viewClasse() {
    const k = cls();
    const core = cc();
    return html`
      <div class="panel">
        <div class="row-between"><h2>Escolha uma classe</h2>
          <label class="field field--inline"><span>Nível</span>
            <select data-bind="level">${Array.from({ length: 20 }, (_, i) => html`<option value="${i + 1}" ${raw(c.level === i + 1 ? 'selected' : '')}>${i + 1}</option>`)}</select></label></div>
        <div class="grid grid--cards">${W.DND_CLASSES.map((x) => {
          const xc = W.DND_CLASS_CORE[x.id];
          return html`<button type="button" class="card ${x.id === c.classId ? 'is-selected' : ''}" data-pick-class="${x.id}">
            <span class="card__title">${x.name}</span>
            <span class="card__meta">d${xc.hitDie} · ${xc.primary.map((a) => ABBR[a]).join(xc.primaryOr ? ' ou ' : ' e ')}</span>
            <span class="card__meta">${xc.spellcasting ? { full: 'Conjurador pleno', half: 'Meio-conjurador', pact: 'Magia de Pacto' }[xc.spellcasting.type] : 'Marcial'}</span>
          </button>`;
        })}</div>
      </div>
      ${k
        ? html`<div class="panel">
          <h3>${k.name}</h3>
          <div class="prose">${paragraphs(k.intro.slice(0, 2))}</div>
          <p><strong>Salvaguardas:</strong> ${core.saves.map((a) => ABBR[a]).join(' e ')} · <strong>Armaduras:</strong> ${core.armor.length ? core.armor.map((a) => W.DND_CLASS_LABELS.ARMOR_LABEL[a]).join(', ') : 'nenhuma'} · <strong>Armas:</strong> ${core.weapons.map((w) => W.DND_CLASS_LABELS.WEAPON_LABEL[w]).join(', ')}</p>
          ${CHO.subclass(c)}
          ${CHO.classChoices(c)}
          <h4>Características até o nível ${c.level}</h4>
          <ul class="feature-list">${CH.features(c).map((f) => html`<li><span class="chip">${f.level}</span> ${f.name} <small class="muted">${f.source}</small></li>`)}</ul>
        </div>`
        : ''}`;
  }
  // ---------- etapa 2: origem ----------
  function viewOrigem() {
    const b = bg();
    const s = sp();
    const sc = spc();
    const originFeats = W.DND_FEATS.filter((f) => f.category === 'origem');
    return html`
      <div class="panel">
        <h2>Antecedente</h2>
        <div class="grid grid--cards">${W.DND_BACKGROUNDS.map((x) => html`<button type="button" class="card ${x.id === c.backgroundId ? 'is-selected' : ''}" data-pick-bg="${x.id}">
          <span class="card__title">${x.name}</span>
          <span class="card__meta">${x.abilities.map((a) => ABBR[a].slice(0, 3)).join(', ')} · ${x.feat}</span>
          <span class="card__meta">${x.skills.join(', ')} · ${x.tool}</span></button>`)}</div>
        ${b ? html`<p class="muted bg-desc">${b.description}</p><p><strong>Equipamento:</strong> ${b.equipment}</p>` : ''}
      </div>
      <div class="panel">
        <h2>Espécie</h2>
        <div class="grid grid--cards">${W.DND_SPECIES.map((x) => html`<button type="button" class="card ${x.id === c.speciesId ? 'is-selected' : ''}" data-pick-species="${x.id}">
          <span class="card__title">${x.name}${x.homebrew ? html` <span class="chip chip--accent">Homebrew</span>` : ''}</span><span class="card__meta">${x.size.split('(')[0]}· ${x.speed}</span>
          <span class="card__meta">${x.traits.filter((t) => t.title).map((t) => t.title).slice(0, 4).join(', ')}</span></button>`)}</div>
        ${s
          ? html`<div class="species-detail">
            <h3>Traços de ${s.name}</h3>
            <div class="prose">${s.traits.map((t) => (t.title ? html`<p><span class="rule-title">${t.title}.</span> ${t.text}</p>` : html`<p>${t.text}</p>`))}</div>
            ${(sc && sc.choices ? sc.choices : []).map((ch) => html`<h4>${ch.label}</h4>
              <div class="opt-row">${ch.options.map((o) => html`<label class="opt ${c.speciesChoices[ch.id] === o.id ? 'is-selected' : ''}"><input type="radio" name="sp-${ch.id}" data-species-choice="${ch.id}" value="${o.id}" ${raw(c.speciesChoices[ch.id] === o.id ? 'checked' : '')} /> <span><strong>${o.label}</strong>${o.cols ? html`<small>${o.cols.join(' · ')}</small>` : o.hint ? html`<small>${o.hint}</small>` : ''}</span></label>`)}</div>`)}
            ${sc && sc.extraOriginFeat
              ? html`<h4>Versátil — talento de Origem extra</h4>
                <select data-extra-feat><option value="">Escolha…</option>${originFeats.map((f) => html`<option value="${f.id}" ${raw(c.originFeats[1] === f.id ? 'selected' : '')}>${f.name}</option>`)}</select>`
              : ''}
          </div>`
          : ''}
      </div>
      <div class="panel">
        <h2>Idiomas</h2>
        <p>Você conhece o <strong>Comum</strong> e mais dois idiomas da tabela Idiomas Comuns. <span class="muted">(${c.languages.length}/2)</span></p>
        <div class="opt-row">${CORE.LANGUAGES.common.map((l) => html`<label class="check opt ${c.languages.includes(l) ? 'is-selected' : ''}"><input type="checkbox" data-lang="${l}" ${raw(c.languages.includes(l) ? 'checked' : '')} ${raw(!c.languages.includes(l) && c.languages.length >= 2 ? 'disabled' : '')} /> ${l}</label>`)}</div>
      </div>`;
  }

  // ---------- etapa 3: atributos ----------
  function viewAtributos() {
    const b = bg();
    const method = c.abilityMethod;
    let input;
    if (method === 'padrao') {
      input = html`<p class="muted">Atribua cada valor do Conjunto Padrão (15, 14, 13, 12, 10, 8) a um atributo.</p>
        <div class="score-grid">${CORE.ABILITIES.map((a) => html`<label class="score-box"><span>${a.name}</span>
          <select data-score="${a.id}">${CORE.STANDARD_ARRAY.map((v) => html`<option value="${v}" ${raw(c.baseScores[a.id] === v ? 'selected' : '')}>${v}</option>`)}</select></label>`)}</div>
        <p class="muted">Ao escolher um valor já usado, os dois atributos trocam entre si.</p>`;
    } else if (method === 'compra') {
      const cost = CORE.pointBuyCost(c.baseScores);
      input = html`<p>Pontos gastos: <strong class="${cost > 27 ? 'bad' : ''}">${cost}</strong> / 27</p>
        <div class="score-grid">${CORE.ABILITIES.map((a) => html`<div class="score-box"><span>${a.name}</span>
          <div class="stepper"><button type="button" class="btn btn--sm" data-pb="${a.id}" data-d="-1" ${raw(c.baseScores[a.id] <= 8 ? 'disabled' : '')}>−</button>
          <strong>${c.baseScores[a.id]}</strong>
          <button type="button" class="btn btn--sm" data-pb="${a.id}" data-d="1" ${raw(c.baseScores[a.id] >= 15 || cost + (CORE.POINT_BUY.cost[c.baseScores[a.id] + 1] - CORE.POINT_BUY.cost[c.baseScores[a.id]]) > 27 ? 'disabled' : '')}>+</button></div>
          <small class="muted">custo ${CORE.POINT_BUY.cost[c.baseScores[a.id]]}</small></div>`)}</div>`;
    } else {
      input = html`<p class="muted">Valores rolados (4d6, descartando o menor) ou definidos pelo Mestre.</p>
        <div class="score-grid">${CORE.ABILITIES.map((a) => html`<label class="score-box"><span>${a.name}</span><input type="number" min="3" max="20" data-score="${a.id}" value="${c.baseScores[a.id]}" /></label>`)}</div>`;
    }
    const bonusMode = Object.values(c.backgroundBonus).some((v) => Number(v) === 2) ? '21' : Object.keys(c.backgroundBonus).length === 3 ? '111' : '21';
    const d = CH.derive(c);
    return html`
      <div class="panel">
        <h2>Valores de Atributo</h2>
        <div class="opt-row">
          ${[['padrao', 'Conjunto Padrão'], ['compra', 'Compra de Pontos'], ['manual', 'Rolagem / Manual']].map(([id, l]) => html`<label class="opt ${method === id ? 'is-selected' : ''}"><input type="radio" name="method" data-method="${id}" ${raw(method === id ? 'checked' : '')} /> ${l}</label>`)}
        </div>
        ${input}
      </div>
      <div class="panel">
        <h2>Bônus do Antecedente</h2>
        ${b
          ? html`<p>${b.name}: <strong>${b.abilities.map((a) => ABBR[a]).join(', ')}</strong>. Aumente um em 2 e outro em 1, ou os três em 1 (máximo 20).</p>
            <div class="opt-row">
              <label class="opt ${bonusMode === '21' ? 'is-selected' : ''}"><input type="radio" name="bmode" data-bmode="21" ${raw(bonusMode === '21' ? 'checked' : '')} /> +2 / +1</label>
              <label class="opt ${bonusMode === '111' ? 'is-selected' : ''}"><input type="radio" name="bmode" data-bmode="111" ${raw(bonusMode === '111' ? 'checked' : '')} /> +1 / +1 / +1</label>
            </div>
            ${bonusMode === '21'
              ? html`<div class="opt-row">
                <label class="field field--inline"><span>+2 em</span><select data-bonus="2"><option value="">—</option>${b.abilities.map((a) => html`<option value="${a}" ${raw(Number(c.backgroundBonus[a]) === 2 ? 'selected' : '')}>${ABBR[a]}</option>`)}</select></label>
                <label class="field field--inline"><span>+1 em</span><select data-bonus="1"><option value="">—</option>${b.abilities.map((a) => html`<option value="${a}" ${raw(Number(c.backgroundBonus[a]) === 1 ? 'selected' : '')}>${ABBR[a]}</option>`)}</select></label>
              </div>`
              : ''}`
          : html`<p class="muted">Escolha um antecedente na etapa Origem.</p>`}
        ${Object.values(c.asi).some(Number)
          ? html`<h4>Aumentos manuais (fichas antigas)</h4><p class="muted">Use a etapa Opções para os aumentos por nível; zere estes campos ao migrar.</p>
            <div class="score-grid score-grid--sm">${CORE.ABILITIES.map((a) => html`<label class="score-box"><span>${a.short}</span><input type="number" min="0" max="10" data-asi="${a.id}" value="${c.asi[a.id] || 0}" /></label>`)}</div>`
          : ''}
      </div>
      <div class="panel">
        <h3>Resultado</h3>
        <div class="score-grid">${CORE.ABILITIES.map((a) => html`<div class="score-final"><small>${a.name}</small><strong>${d.scores[a.id]}</strong><span>${CORE.formatMod(d.mods[a.id])}</span></div>`)}</div>
      </div>`;
  }

  // ---------- etapa 4: perícias ----------
  function viewPericias() {
    return html`<div class="panel"><h2>Perícias</h2>${CHO.pericias(c)}</div>`;
  }

  // ---------- etapa 4: opções (aumentos por nível, talentos, maestrias, invocações, metamagia, manobras) ----------
  function viewOpcoes() {
    if (!c.classId) return html`<div class="panel"><p class="muted">Escolha uma classe primeiro.</p></div>`;
    const parts = CHO.opcoes(c);
    if (!parts.length) return html`<div class="panel"><h2>Opções</h2><p class="muted">Nada a escolher aqui para ${cls().name} no nível ${c.level}.</p></div>`;
    return html`${parts.map((x) => html`<div class="panel">${x}</div>`)}`;
  }

  // ---------- etapa 5: magias ----------
  function viewMagias() {
    const d = CH.derive(c);
    const sc = d.spellcasting;
    const parts = [];
    if (d.speciesCantrips.length) parts.push(html`<div class="panel"><h3>Magias da espécie</h3><p>${d.speciesCantrips.map((n) => html`<span class="chip">${n}</span> `)}</p></div>`);
    const mg = CHO.magias(c);
    if (!sc) parts.push(html`<div class="panel"><h2>Magias</h2><p class="muted">${d.cls ? d.cls.name + ' não conjura magias pela classe' + (c.subclassId ? ' (algumas subclasses concedem magias — veja as características).' : '.') : 'Escolha uma classe primeiro.'}</p></div>`);
    else parts.push(html`<div class="panel"><h2>Magias de ${sc.list}${d.subclass && !d.classCore.spellcasting ? ' (' + d.subclass.name + ')' : ''}</h2>${mg.shift()}</div>`);
    for (const x of mg) parts.push(html`<div class="panel">${x}</div>`);
    return html`${parts}`;
  }

  // ---------- etapa 6: detalhes ----------
  function viewDetalhes() {
    const k = cls();
    const b = bg();
    const t = c.details;
    return html`
      <div class="panel">
        <h2>Identidade</h2>
        <div class="grid grid--2">
          <label class="field"><span>Nome do personagem</span><input type="text" data-bind="name" value="${c.name}" maxlength="80" /></label>
          <label class="field"><span>Jogador</span><input type="text" data-bind="player" value="${c.player}" maxlength="80" /></label>
        </div>
        <h4>Alinhamento</h4>
        <div class="align-grid">${CORE.ALIGNMENTS.map((a) => html`<label class="opt ${c.alignment === a.id ? 'is-selected' : ''}"><input type="radio" name="align" data-align="${a.id}" ${raw(c.alignment === a.id ? 'checked' : '')} /> ${a.name}</label>`)}</div>
      </div>
      <div class="panel">
        <h2>Equipamento Inicial</h2>
        ${k ? html`<p><strong>${k.name}:</strong> ${k.equipment}</p>
          <div class="opt-row">${(k.equipment.match(/\(([A-C])\)/g) || ['(A)', '(B)']).map((m) => m[1]).map((o) => html`<label class="opt ${c.equipmentChoice.class === o ? 'is-selected' : ''}"><input type="radio" name="eqc" data-eq="class" value="${o}" ${raw(c.equipmentChoice.class === o ? 'checked' : '')} /> Opção ${o}</label>`)}</div>` : ''}
        ${b ? html`<p><strong>${b.name}:</strong> ${b.equipment}</p>
          <div class="opt-row">${['A', 'B'].map((o) => html`<label class="opt ${c.equipmentChoice.background === o ? 'is-selected' : ''}"><input type="radio" name="eqb" data-eq="background" value="${o}" ${raw(c.equipmentChoice.background === o ? 'checked' : '')} /> Opção ${o}</label>`)}</div>` : ''}
        ${(() => {
          const se = INV.startingEquipment(c);
          return html`<h4>Você recebe</h4>
            <ul class="start-items">${se.items.map((i) => html`<li><span>${i.qty > 1 ? i.qty + '× ' : ''}${i.name}${i.notes ? html` <small class="muted">(${i.notes})</small>` : ''}</span>${i.equipped ? html`<small class="chip chip--accent">${i.kind === 'arma' ? 'empunhada' : 'vestida'}</small>` : ''}</li>`)}</ul>
            <p><strong>${se.coins} PO</strong> <span class="muted">· os itens viram o inventário da ficha (com peso, quantidade e equipar).</span></p>
            ${editing && c.items.length ? html`<label class="check"><input type="checkbox" data-regen-items ${raw(regenItems ? 'checked' : '')} /> Substituir o inventário atual por este equipamento inicial ao salvar</label>` : ''}`;
        })()}
      </div>
      <div class="panel">
        <h2>Aparência e Personalidade</h2>
        <div class="grid grid--cards">${[['age', 'Idade'], ['height', 'Altura'], ['weight', 'Peso'], ['eyes', 'Olhos'], ['hair', 'Cabelo'], ['skin', 'Pele']].map(([k2, l]) => html`<label class="field"><span>${l}</span><input type="text" data-detail="${k2}" value="${t[k2]}" maxlength="40" /></label>`)}</div>
        ${[['appearance', 'Aparência'], ['personality', 'Traços de personalidade'], ['ideals', 'Ideais'], ['bonds', 'Vínculos'], ['flaws', 'Defeitos'], ['backstory', 'História']].map(([k2, l]) => html`<label class="field"><span>${l}</span><textarea data-detail="${k2}" rows="3">${W.DND_HOMEBREW.esconderNomes(t[k2])}</textarea></label>`)}
      </div>`;
  }

  // ---------- etapa 7: revisão ----------
  function viewRevisao() {
    const issues = CH.validate(c);
    const d = CH.derive(c);
    return html`
      <div class="panel">
        <h2>Revisão</h2>
        ${issues.length
          ? html`<div class="issues"><p><strong>Pendências:</strong></p><ul>${issues.map((i) => html`<li><a href="#" data-step-link="${i.step}">${STEPS.find((s) => s.id === i.step).label}</a>: ${i.msg}</li>`)}</ul><p class="muted">Você pode salvar mesmo assim e terminar depois.</p></div>`
          : html`<p class="ok">Tudo pronto! ✦</p>`}
        <div class="review-grid">
          <div><small>PV máximos</small><strong>${d.hpMax}</strong></div>
          <div><small>Classe de Armadura</small><strong>${d.ac.value}</strong><span>${d.ac.label}</span></div>
          <div><small>Iniciativa</small><strong>${CORE.formatMod(d.initiative)}</strong></div>
          <div><small>Deslocamento</small><strong>${String(d.speed).replace('.', ',')} m</strong></div>
          <div><small>Bônus de Proficiência</small><strong>+${d.pb}</strong></div>
          <div><small>Percepção Passiva</small><strong>${d.passivePerception}</strong></div>
          ${d.spellcasting ? html`<div><small>CD de Magia</small><strong>${d.spellcasting.saveDC}</strong></div>` : ''}
        </div>
        <h4>Salvaguardas</h4>
        <p>${d.saves.map((s) => html`<span class="chip ${s.prof ? 'chip--accent' : ''}">${s.name} ${CORE.formatMod(s.value)}</span> `)}</p>
        <h4>Perícias com proficiência</h4>
        <p>${d.skills.filter((s) => s.prof).map((s) => html`<span class="chip chip--accent">${s.name} ${CORE.formatMod(s.value)}${s.expertise ? ' ★' : ''}</span> `)}</p>
        <h4>Talentos</h4>
        <p>${d.feats.map((f) => html`<span class="chip">${f.name}</span> `)}</p>
      </div>`;
  }

  const STEP_VIEWS = { classe: viewClasse, origem: viewOrigem, atributos: viewAtributos, opcoes: viewOpcoes, pericias: viewPericias, magias: viewMagias, detalhes: viewDetalhes, revisao: viewRevisao };

  // ---------- eventos ----------
  function toggle(arr, v, on) {
    const i = arr.indexOf(v);
    if (on && i < 0) arr.push(v);
    if (!on && i >= 0) arr.splice(i, 1);
  }

  function onClick(e) {
    const t = e.target.closest('button, a[data-step-link]');
    if (!t) return;
    const ds = t.dataset;
    if (CHO.click(c, t)) return render();
    if (ds.step) return goStep(ds.step);
    if (ds.stepLink) {
      e.preventDefault();
      return goStep(ds.stepLink);
    }
    if (ds.pickClass) {
      if (c.classId !== ds.pickClass) {
        c.classId = ds.pickClass;
        c.subclassId = null;
        c.classChoices = {};
        c.classSkills = [];
        c.expertise = [];
        c.cantrips = [];
        c.spells = [];
        const sa = (W.DND_CLASS_CORE[c.classId].startingArmor || {}).A || [];
        c.armorId = sa.find((x) => x !== 'escudo') || null;
        c.shield = sa.includes('escudo');
        c.equipmentChoice.class = 'A';
      }
      return render();
    }
    if (ds.pickBg) {
      if (c.backgroundId !== ds.pickBg) {
        c.backgroundId = ds.pickBg;
        c.backgroundBonus = {};
        syncOriginFeats();
        const fixed = bgSkillIds();
        c.classSkills = c.classSkills.filter((s) => !fixed.includes(s));
      }
      return render();
    }
    if (ds.pickSpecies) {
      if (c.speciesId !== ds.pickSpecies) {
        c.speciesId = ds.pickSpecies;
        c.speciesChoices = {};
        c.extraSkills = [];
        syncOriginFeats();
      }
      return render();
    }
    if (ds.pb) {
      const v = c.baseScores[ds.pb] + Number(ds.d);
      if (v >= 8 && v <= 15) c.baseScores[ds.pb] = v;
      return render();
    }
    if (ds.act === 'next') return goStep(STEPS[Math.min(STEPS.length - 1, STEPS.findIndex((s) => s.id === step) + 1)].id);
    if (ds.act === 'prev') return goStep(STEPS[Math.max(0, STEPS.findIndex((s) => s.id === step) - 1)].id);
    if (ds.act === 'save') return save();
    if (ds.act === 'reset') {
      if (!confirm('Descartar o rascunho atual e recomeçar?')) return;
      localStorage.removeItem(DRAFT_KEY);
      c = CH.blank();
      c.baseScores = { for: 15, des: 14, con: 13, int: 12, sab: 10, car: 8 };
      step = 'classe';
      return render();
    }
  }

  function onChange(e) {
    const t = e.target;
    const ds = t.dataset;
    if (CHO.change(c, t)) return render();
    if (ds.regenItems !== undefined) {
      regenItems = t.checked;
      return;
    }
    if (ds.bind) {
      c[ds.bind] = ds.bind === 'level' ? Number(t.value) : t.value;
      if (ds.bind === 'level') {
        if (c.level < 3) c.subclassId = null;
        return render();
      }
      return saveDraft();
    }
    if (ds.detail) {
      c.details[ds.detail] = W.DND_HOMEBREW.devolverNomes(t.value);
      return saveDraft();
    }
    if (ds.speciesChoice) {
      c.speciesChoices[ds.speciesChoice] = t.value;
      if (ds.speciesChoice === 'sentidos') c.classSkills = c.classSkills.filter((s) => s !== t.value);
      return render();
    }
    if (ds.extraFeat !== undefined) {
      c.originFeats[1] = t.value || null;
      return render();
    }
    if (ds.lang) {
      toggle(c.languages, ds.lang, t.checked);
      return render();
    }
    if (ds.method) {
      c.abilityMethod = ds.method;
      if (ds.method === 'padrao') c.baseScores = { for: 15, des: 14, con: 13, int: 12, sab: 10, car: 8 };
      if (ds.method === 'compra') c.baseScores = { for: 8, des: 8, con: 8, int: 8, sab: 8, car: 8 };
      return render();
    }
    if (ds.score) {
      const v = Math.max(3, Math.min(20, Number(t.value) || 8));
      if (c.abilityMethod === 'padrao') {
        // troca valores para manter o conjunto padrão sem repetição
        const other = Object.keys(c.baseScores).find((k) => k !== ds.score && c.baseScores[k] === v);
        if (other) c.baseScores[other] = c.baseScores[ds.score];
      }
      c.baseScores[ds.score] = v;
      return render();
    }
    if (ds.asi) {
      const v = Math.max(0, Number(t.value) || 0);
      if (v) c.asi[ds.asi] = v;
      else delete c.asi[ds.asi];
      return render();
    }
    if (ds.bmode) {
      const b = bg();
      c.backgroundBonus = ds.bmode === '111' && b ? Object.fromEntries(b.abilities.map((a) => [a, 1])) : {};
      return render();
    }
    if (ds.bonus) {
      const val = Number(ds.bonus);
      for (const k of Object.keys(c.backgroundBonus)) if (Number(c.backgroundBonus[k]) === val) delete c.backgroundBonus[k];
      if (t.value) {
        delete c.backgroundBonus[t.value];
        c.backgroundBonus[t.value] = val;
      }
      return render();
    }
    if (ds.align) {
      c.alignment = ds.align;
      return render();
    }
    if (ds.eq) {
      c.equipmentChoice[ds.eq] = t.value;
      return render();
    }
  }

  function onInput(e) {
    const t = e.target;
    if (CHO.input(t, document)) return;
    if (t.dataset.bind === 'name' || t.dataset.bind === 'player' || t.dataset.bind === 'inventory') {
      c[t.dataset.bind] = t.value;
      saveDraft();
      const sub = $('.page-title p');
      if (sub && t.dataset.bind === 'name') sub.textContent = (c.name || 'Novo aventureiro') + ' · nível ' + c.level;
    }
    if (t.dataset.detail) {
      c.details[t.dataset.detail] = W.DND_HOMEBREW.devolverNomes(t.value);
      saveDraft();
    }
  }

  function goStep(id) {
    step = id;
    render();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  async function save() {
    if (!c.name.trim()) {
      toast('Dê um nome ao personagem antes de salvar.', 'err');
      return goStep('detalhes');
    }
    if (!c.itemsInit || regenItems) {
      const se = INV.startingEquipment(c);
      c.items = se.items;
      c.coins = { ...c.coins, po: se.coins };
      c.itemsInit = true;
    }
    const d = CH.derive(c);
    if (c.state.hp == null || c.state.hp > d.hpMax) c.state.hp = d.hpMax;
    const saved = await W.dndStore.save(c);
    if (!editing) localStorage.removeItem(DRAFT_KEY);
    toast('Personagem salvo!', 'ok');
    W.DND_NAV.concluir(); // o Voltar da ficha não cai no criador de algo já salvo
    location.href = 'ficha.html?id=' + encodeURIComponent(saved.id);
  }

  async function init() {
    mountHeader('criador');
    const id = qs('id');
    if (id) {
      const found = await W.dndStore.get(id);
      if (found) {
        c = found;
        editing = true;
      }
    }
    if (!c) {
      const d = loadDraft();
      if (d) {
        c = CH.normalize(d.c);
        step = STEPS.some((s) => s.id === d.step) ? d.step : 'classe';
      } else {
        c = CH.blank();
        c.baseScores = { for: 15, des: 14, con: 13, int: 12, sab: 10, car: 8 };
      }
    }
    const app = $('#app');
    app.addEventListener('click', onClick);
    app.addEventListener('change', onChange);
    app.addEventListener('input', onInput);
    render();
  }

  document.addEventListener('DOMContentLoaded', init);
})();
