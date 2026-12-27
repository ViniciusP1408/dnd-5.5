/*
 * Botão Voltar do cabeçalho: guarda por onde a pessoa passou nesta aba e volta para a tela anterior,
 * na altura da página em que ela estava. O índice de cada parada fica em history.state e a trilha no
 * sessionStorage, então o voltar e o avançar do navegador continuam valendo e andam junto.
 */
(function (root) {
  'use strict';
  const KEY = 'dnd55.trilha';
  const PAGINAS = { 'index.html': 'Início', 'compendio.html': 'Compêndio', 'personagens.html': 'Personagens', 'criador.html': 'Criar Personagem', 'ficha.html': 'Ficha', 'grandchase.html': 'Grand Chase' };

  // ---------- regras (sem tela, testadas em tests/nav.test.cjs) ----------
  const arquivo = (url) => new URL(url, 'http://x/').pathname.split('/').pop() || 'index.html';
  const nomePagina = (url) => PAGINAS[arquivo(url)] || 'Início';
  const nomeTitulo = (titulo) => String(titulo || '').split(' · ')[0].trim();

  /** Parada anterior de verdade: pula telas já concluídas (criador depois de salvar) e repetições da tela atual. */
  function anterior(pilha, i) {
    for (let k = i - 1; k >= 0; k--) if (!pilha[k].pular && pilha[k].url !== pilha[i].url) return k;
    return -1;
  }
  /** Para onde voltar quando não há caminho guardado (favorito, link direto): a tela que contém esta. */
  function telaMae(url) {
    const u = new URL(url, 'http://x/');
    const f = arquivo(url);
    const id = u.searchParams.get('id');
    if (f === 'index.html') return null;
    if (f === 'criador.html' && id) return 'ficha.html?id=' + encodeURIComponent(id);
    if (f === 'ficha.html' || f === 'criador.html') return 'personagens.html';
    const [aba, item] = u.hash.slice(1).split('/');
    return item ? f + '#' + aba : 'index.html';
  }
  /** Só dá para usar o histórico do navegador se nenhuma parada do caminho veio de fora do site. */
  const contigua = (pilha, de, ate) => pilha.slice(ate + 1, de + 1).every((p) => !p.solta);

  const API = { anterior, telaMae, nomePagina, contigua, montar() {}, trocar() {}, concluir() {} };
  root.DND_NAV = API;
  if (typeof document === 'undefined' || !root.sessionStorage) return;

  // ---------- trilha desta aba ----------
  let pilha = [];
  let atual = -1;
  let destino = null; // parada que uma troca de endereço (location.replace) vai ocupar
  let altura = 0;
  let botao = null;

  const indice = () => (history.state && Number.isInteger(history.state.trilha) ? history.state.trilha : null);
  const mesmaOrigem = (url) => {
    try {
      return !!url && new URL(url).origin === location.origin;
    } catch (_) {
      return false;
    }
  };
  function ler() {
    try {
      const d = JSON.parse(sessionStorage.getItem(KEY) || 'null');
      if (d && Array.isArray(d.pilha)) ({ pilha, atual, destino = null } = d);
    } catch (_) {}
  }
  function gravar() {
    try {
      sessionStorage.setItem(KEY, JSON.stringify({ pilha, atual, destino }));
    } catch (_) {}
  }
  /** Antes de sair de uma tela: nome e altura dela, para o botão e para a volta. */
  function fotografar() {
    const p = pilha[atual];
    if (!p) return;
    p.nome = nomeTitulo(document.title);
    p.y = Math.round(altura);
  }
  function parar(i, extra) {
    pilha = pilha.slice(0, i);
    pilha[i] = { url: location.href, nome: '', y: 0, ...extra };
    atual = i;
    destino = null;
    history.replaceState({ ...history.state, trilha: i }, '');
  }

  function entrar() {
    ler();
    const i = indice();
    if (i !== null && pilha[i]) {
      const y = i !== atual ? pilha[i].y : 0; // recarregar a página não mexe na altura
      atual = i;
      destino = null;
      pilha[i].url = location.href;
      if (y) devolverAltura(y);
    } else if (destino !== null && destino <= pilha.length) {
      const y = (pilha[destino] || {}).y;
      parar(destino, { solta: (pilha[destino] || {}).solta });
      if (y) devolverAltura(y);
    } else if (history.length === 1 || atual < 0) {
      // aba nova: se um link do próprio site a abriu, a volta é para aquela tela
      pilha = [];
      parar(0, history.length === 1 && mesmaOrigem(document.referrer) ? { origem: document.referrer } : {});
    } else {
      parar(atual + 1, mesmaOrigem(document.referrer) ? {} : { solta: true });
    }
    gravar();
  }
  function mudouHash() {
    if (pilha[atual] && location.href === pilha[atual].url && indice() === atual) return;
    fotografar();
    const i = indice();
    if (i !== null && pilha[i]) {
      atual = i;
      pilha[i].url = location.href;
      devolverAltura(pilha[i].y);
    } else if (destino !== null) {
      const y = (pilha[destino] || {}).y || 0;
      parar(destino, { solta: (pilha[destino] || {}).solta });
      devolverAltura(y);
    } else parar(atual + 1);
    gravar();
    pintar();
  }

  /** Volta à altura guardada depois que a tela for desenhada; desiste se a pessoa rolar ou tocar antes. */
  function devolverAltura(y) {
    const fim = performance.now() + 1500;
    let parou = false;
    const parar = () => (parou = true);
    const gestos = ['wheel', 'touchstart', 'keydown', 'mousedown'];
    gestos.forEach((g) => addEventListener(g, parar, { once: true, passive: true, capture: true }));
    const tentar = () => {
      const cabe = document.documentElement.scrollHeight - innerHeight >= y - 2;
      if (!parou && cabe && document.readyState !== 'loading') {
        scrollTo({ top: y, behavior: 'instant' });
        altura = y;
        parou = true;
      }
      if (!parou && performance.now() < fim) return setTimeout(tentar, 40);
      gestos.forEach((g) => removeEventListener(g, parar, { capture: true }));
    };
    setTimeout(tentar, 40);
  }

  // as abas do site conversam só para saber se a tela que abriu esta ainda existe
  const semHash = (url) => String(url).split('#')[0];
  const canal = root.BroadcastChannel ? new BroadcastChannel('dnd55.nav') : null;
  let aberta = false;
  if (canal)
    canal.onmessage = ({ data }) => {
      if (data.pergunta && data.pergunta === semHash(location.href)) canal.postMessage({ resposta: true });
      if (data.resposta) aberta = true;
    };

  // ---------- botão ----------
  function alvo() {
    const k = anterior(pilha, atual);
    if (k >= 0) return { k, nome: pilha[k].nome || nomePagina(pilha[k].url) };
    const p = pilha[atual] || {};
    if (p.origem) return { origem: p.origem, nome: nomePagina(p.origem) };
    const mae = telaMae(location.href);
    return mae ? { url: mae, nome: nomePagina(mae) } : null;
  }
  function pintar() {
    if (!botao) return;
    const a = alvo();
    botao.hidden = !a;
    if (!a) return;
    const texto = 'Voltar para ' + a.nome;
    botao.title = texto;
    botao.setAttribute('aria-label', texto);
  }
  function substituir(url, k) {
    fotografar();
    destino = k;
    gravar();
    location.replace(url);
  }
  function voltar() {
    const a = alvo();
    if (!a) return;
    if (a.k != null) {
      if (contigua(pilha, atual, a.k)) return history.go(a.k - atual);
      return substituir(pilha[a.k].url, a.k);
    }
    if (a.origem) {
      // tela de origem ainda aberta na outra aba: fechar esta leva de volta a ela; senão (ou se o navegador não deixar), abre aqui
      aberta = false;
      if (canal) canal.postMessage({ pergunta: semHash(a.origem) });
      return setTimeout(() => {
        if (aberta) root.close();
        setTimeout(() => substituir(a.origem, 0), aberta ? 250 : 0);
      }, 200);
    }
    substituir(a.url, 0);
  }

  API.montar = (el) => {
    botao = el;
    if (!botao) return;
    botao.addEventListener('click', voltar);
    pintar();
  };
  /** Troca o endereço da tela atual sem criar parada nova (ex.: escolher outro herói). */
  API.trocar = (url) => {
    history.replaceState(history.state, '', url);
    if (pilha[atual]) pilha[atual].url = location.href;
    gravar();
    pintar();
  };
  /** A tela atual terminou o que tinha a fazer (personagem salvo): o Voltar não passa mais por ela. */
  API.concluir = () => {
    if (pilha[atual]) pilha[atual].pular = true;
    gravar();
  };

  entrar();
  addEventListener('popstate', mudouHash);
  addEventListener('hashchange', mudouHash);
  // no clique também: ao trocar de #, o navegador pode rolar antes de avisar
  const medir = () => {
    if (pilha[atual] && location.href === pilha[atual].url) altura = scrollY;
  };
  addEventListener('scroll', medir, { passive: true });
  addEventListener('click', medir, true);
  addEventListener('pagehide', () => {
    ler(); // concluir() e trocar() já gravaram; aqui só entram nome e altura
    medir();
    fotografar();
    gravar();
  });
  addEventListener('pageshow', (e) => {
    if (!e.persisted) return;
    ler();
    atual = indice() !== null ? indice() : atual;
    destino = null;
    gravar();
    pintar();
  });
})(typeof window !== 'undefined' ? window : globalThis);
