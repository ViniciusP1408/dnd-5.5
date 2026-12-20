/* Página inicial: atalhos e personagens recentes. */
(function () {
  'use strict';
  const { html, raw, $, mountHeader } = window.DND_DOM;
  // miniaturas dos cartões: ilustrações do livro que o site já usa (arte + máscara de recorte)
  const CL = (n, ext) => ['images/classes/' + n + '-1.jpg', 'images/classes/' + n + '-1-mascara.' + ext];
  const THUMB = {
    classes: CL('guerreiro', 'png'),
    magias: CL('mago', 'png'),
    talentos: CL('campeao', 'jpg'),
    especies: CL('guardiao', 'png'),
    antecedentes: CL('ladino', 'png'),
    regras: CL('clerigo', 'png'),
    mudancas: CL('paladino', 'png'),
  };

  async function render() {
    mountHeader('inicio');
    const app = $('#app');
    const chars = (await window.dndStore.list()).slice(0, 4);
    app.innerHTML = String(html`
      <section class="hero panel panel--ornate">
        <div class="hero__art" aria-hidden="true"></div>
        <p class="hero__kicker">Livro do Jogador · Regras de 2024</p>
        <h1>Grimório de Aventureiros</h1>
        <p class="hero__lead">Crie personagens de D&amp;D 5.5 passo a passo e consulte todas as regras, classes, subclasses, magias, talentos e equipamentos num só lugar.</p>
        <div class="btn-row">
          <a class="btn btn--primary" href="criador.html">✦ Criar personagem</a>
          <a class="btn" href="compendio.html">Abrir o compêndio</a>
          <a class="btn btn--ghost" href="personagens.html">Meus personagens</a>
        </div>
      </section>

      <section class="home-grid">
        ${[
          ['compendio.html#classes', 'Classes', '12 classes e 48 subclasses, com tabela de progressão e todas as características.'],
          ['compendio.html#magias', 'Magias', '391 magias com filtros por classe, círculo, escola, ritual e concentração.'],
          ['compendio.html#talentos', 'Talentos', 'Talentos de Origem, Gerais, Estilos de Luta e Dádivas Épicas.'],
          ['compendio.html#especies', 'Espécies', 'Aasimar, Anão, Draconato, Elfo, Gnomo, Golias, Humano, Orc, Pequenino e Tiferino.'],
          ['compendio.html#antecedentes', 'Antecedentes', '16 antecedentes: atributos, talento, perícias e ferramenta.'],
          ['compendio.html#regras', 'Regras & Glossário', 'Jogando o Jogo, Criação de Personagens, Conjuração, condições e definições.'],
          ['compendio.html#mudancas', 'Mudanças 5.0 → 5.5', 'O que mudou do Livro do Jogador de 2014 para o de 2024: regras gerais, classes e espécies.'],
        ].map(([href, t, d]) => {
          const art = THUMB[href.split('#')[1]];
          return html`<a class="card card--home" href="${href}">${art ? html`<img class="card__thumb" src="${art[0]}" alt="" loading="lazy" decoding="async" style="${raw(art[1] ? "-webkit-mask-image: url('" + art[1] + "'); mask-image: url('" + art[1] + "')" : '')}" />` : ''}<span class="card__title">${window.DND_DOM.icon(href.split('#')[1])}${t}</span><span class="card__meta">${d}</span></a>`;
        })}
      </section>

      <section class="panel">
        <div class="page-title"><h2>Personagens recentes</h2><a href="personagens.html">Ver todos →</a></div>
        ${chars.length
          ? html`<div class="grid grid--cards">${chars.map((c) => {
              const d = window.DND_CHARACTER.derive(c);
              return html`<a class="card card--char" href="ficha.html?id=${encodeURIComponent(c.id)}">
                ${c.portrait ? html`<img class="card__pic" src="${c.portrait}" alt="" />` : html`<span class="card__pic card__pic--initials" aria-hidden="true">${window.DND_PORTRAIT ? window.DND_PORTRAIT.initials(c.name) : (c.name || '?').slice(0, 1)}</span>`}
                <span class="card__title">${c.name || 'Sem nome'}</span>
                <span class="card__meta">${[d.species && d.species.name, d.cls && d.cls.name, 'nível ' + c.level].filter(Boolean).join(' · ')}</span>
              </a>`;
            })}</div>`
          : html`<div class="empty">Nenhum personagem ainda. <a href="criador.html">Crie o primeiro!</a></div>`}
      </section>

    `);
  }

  document.addEventListener('DOMContentLoaded', render);
})();
