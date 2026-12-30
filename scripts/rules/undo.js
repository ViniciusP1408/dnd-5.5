/*
 * Desfazer a última ação da ficha (30/12): pedido do usuário, "Desfazer a ultima ação é bastante útil".
 * Guarda como a ficha estava antes de cada ação. Tudo o que muda no mesmo clique (gastar o espaço, rolar, curar) é uma
 * ação só. O histórico de rolagens não conta e não volta: dado rolado continua rolado.
 * Só dados, sem tela: a ficha chama marcar(ficha, grupo, nome) sempre que grava.
 */
(function (root) {
  'use strict';
  const LIMITE = 30;

  /** A ficha em texto, sem a imagem (pesada, guardada à parte) e sem o histórico de rolagens. */
  const texto = (c) => JSON.stringify({ ...c, portrait: '', state: { ...c.state, rollLog: [] } });

  const soma = (o) => Object.values(o || {}).reduce((a, b) => a + (Number(b) || 0), 0);
  const igual = (a, b) => JSON.stringify(a) === JSON.stringify(b);

  /** O que mudou de `a` para `b`, em poucas palavras. */
  function descrever(a, b) {
    const x = a.state || {};
    const y = b.state || {};
    if (a.level !== b.level) return 'nível ' + a.level + ' → ' + b.level;
    const r = [];
    if (x.hp !== y.hp) r.push('PV ' + (x.hp == null ? 'cheios' : x.hp) + ' → ' + y.hp);
    if ((x.tempHp || 0) !== (y.tempHp || 0)) r.push('PV temporários ' + (x.tempHp || 0) + ' → ' + (y.tempHp || 0));
    if (soma(x.slotsUsed) !== soma(y.slotsUsed) || (x.pactUsed || 0) !== (y.pactUsed || 0)) r.push('espaço de magia');
    if (!igual(x.resources, y.resources)) r.push('uso de recurso');
    if (!igual(x.conditions, y.conditions)) r.push('condições');
    if (!igual(x.deathSaves, y.deathSaves)) r.push('salvaguarda contra morte');
    if ((x.concentration || '') !== (y.concentration || '')) r.push('Concentração');
    if (!igual(a.items, b.items)) r.push('inventário');
    if (!igual(a.coins, b.coins)) r.push('moedas');
    return r.slice(0, 2).join(' e ') || 'última mudança';
  }

  function criar(limite) {
    const max = limite || LIMITE;
    let pilha = []; // [{ antes, imagem, grupo, nome }]
    let base = null; // { texto, imagem } da última gravação
    const topo = () => pilha[pilha.length - 1] || null;
    return {
      /** Estado de partida (ao abrir a ficha ou depois de desfazer). */
      comecar(c) {
        base = { texto: texto(c), imagem: c.portrait };
      },
      /** A ficha mudou. `grupo` igual ao da mudança anterior = mesma ação. */
      marcar(c, grupo, nome) {
        const agora = texto(c);
        if (!base) return this.comecar(c);
        if (agora === base.texto && c.portrait === base.imagem) return;
        const t = topo();
        if (t && grupo != null && t.grupo === grupo) {
          if (nome) t.nome = nome;
        } else {
          pilha.push({ antes: base.texto, imagem: base.imagem, grupo, nome: nome || '' });
          if (pilha.length > max) pilha.shift();
        }
        base = { texto: agora, imagem: c.portrait };
        // a ação voltou sozinha ao ponto de partida (marcou e desmarcou no mesmo gesto): nada a desfazer
        const u = topo();
        if (u && u.antes === agora && u.imagem === c.portrait) pilha.pop();
      },
      get tamanho() {
        return pilha.length;
      },
      /** Nome da ação que o próximo desfazer reverte, ou ''. */
      nome() {
        const t = topo();
        return t ? t.nome || descrever(JSON.parse(t.antes), JSON.parse(base.texto)) : '';
      },
      /** Devolve { ficha, nome } de antes da última ação, com a imagem certa e o histórico de rolagens atual. */
      desfazer(rolagens) {
        const t = topo();
        if (!t) return null;
        const nome = this.nome();
        pilha.pop();
        const ficha = JSON.parse(t.antes);
        ficha.portrait = t.imagem;
        ficha.state.rollLog = rolagens || [];
        return { ficha, nome };
      },
    };
  }

  root.DND_UNDO = { criar, descrever };
})(typeof window !== 'undefined' ? window : globalThis);
