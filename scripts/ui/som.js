/*
 * Som dos dados (30/12): "o unico som será dos dados"; "pega o do ordem paranormal e tira os outros mantem so a rolagem".
 * Uma gravação só (sounds/d20-roll.wav, a mesma do Ordem), igual para toda rolagem, crítico e falha inclusive.
 * Volume e mudo ficam neste navegador.
 */
(function (root) {
  'use strict';
  const KEY = 'dnd55.som';
  const ARQUIVO = 'sounds/d20-roll.wav';
  const VOLUME = 0.5; // o mesmo do Ordem
  let audio = null;

  function ler() {
    try {
      const v = JSON.parse(localStorage.getItem(KEY) || '{}');
      return { mudo: v.mudo === true, volume: v.volume >= 0 && v.volume <= 1 ? Number(v.volume) : VOLUME };
    } catch (_) {
      return { mudo: false, volume: VOLUME };
    }
  }
  function gravar(o) {
    const v = { ...ler(), ...o };
    try {
      localStorage.setItem(KEY, JSON.stringify(v));
    } catch (_) {}
    if (audio && v.mudo) audio.pause();
    return v;
  }
  function preparar() {
    if (audio || typeof root.Audio !== 'function') return audio;
    audio = new root.Audio(ARQUIVO);
    audio.preload = 'auto';
    return audio;
  }

  /** Toca a rolagem do começo; uma rolagem nova corta a anterior. */
  function rolar() {
    const cfg = ler();
    if (cfg.mudo || !cfg.volume || !preparar()) return false;
    try {
      audio.pause();
      audio.volume = cfg.volume;
      try {
        audio.currentTime = 0;
      } catch (_) {}
      const p = audio.play();
      if (p) p.catch(() => {});
      return true;
    } catch (_) {
      return false; // sem áudio no aparelho: a rolagem segue muda
    }
  }

  preparar(); // já carregado na primeira rolagem
  root.DND_SOM = { rolar, ler, gravar };
})(typeof window !== 'undefined' ? window : globalThis);
