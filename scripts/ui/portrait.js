/*
 * Imagem do personagem (padrão do retrato do Ordo, adaptado ao armazenamento no navegador).
 * Aceita JPG, PNG ou WebP até 5 MB; reduz para no máximo 800 px e ~250 KB (WebP com transparência,
 * ou JPEG quando o navegador não gera WebP) e guarda como data URL dentro do personagem.
 */
(function (root) {
  'use strict';
  const MAX_FILE = 5 * 1024 * 1024;
  const MAX_DATA = 340000; // caracteres do data URL (~250 KB)
  const TYPES = ['image/jpeg', 'image/png', 'image/webp'];
  const DATA_RE = /^data:image\/(?:jpeg|png|webp);base64,[A-Za-z0-9+/]+={0,2}$/;

  const valid = (data) => typeof data === 'string' && data.length <= MAX_DATA && DATA_RE.test(data);

  function validateFile(file) {
    if (!file || !TYPES.includes(file.type)) throw new Error('Escolha uma imagem JPG, PNG ou WebP.');
    if (!file.size || file.size > MAX_FILE) throw new Error('A imagem deve ter até 5 MB.');
  }

  const toData = (blob) =>
    new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(new Error('Não foi possível ler a imagem.'));
      r.readAsDataURL(blob);
    });

  async function prepare(file) {
    validateFile(file);
    const img = new Image();
    const url = URL.createObjectURL(file);
    try {
      await new Promise((resolve, reject) => {
        img.onload = resolve;
        img.onerror = () => reject(new Error('Não foi possível abrir a imagem. Escolha outro arquivo.'));
        img.src = url;
      });
      if (img.naturalWidth * img.naturalHeight > 40000000) throw new Error('Imagem muito grande. Escolha uma versão com menos de 40 megapixels.');
      for (const edge of [800, 600, 400]) {
        const cv = document.createElement('canvas');
        const k = Math.min(1, edge / Math.max(img.naturalWidth, img.naturalHeight));
        cv.width = Math.max(1, Math.round(img.naturalWidth * k));
        cv.height = Math.max(1, Math.round(img.naturalHeight * k));
        const ctx = cv.getContext('2d');
        ctx.drawImage(img, 0, 0, cv.width, cv.height);
        for (const q of [0.85, 0.7, 0.55, 0.4]) {
          let blob = await new Promise((res) => cv.toBlob(res, 'image/webp', q));
          if (!blob || blob.type !== 'image/webp') {
            // sem WebP: JPEG sobre fundo escuro (o tema da ficha)
            const flat = document.createElement('canvas');
            flat.width = cv.width;
            flat.height = cv.height;
            const fc = flat.getContext('2d');
            fc.fillStyle = '#1e2128';
            fc.fillRect(0, 0, flat.width, flat.height);
            fc.drawImage(cv, 0, 0);
            blob = await new Promise((res) => flat.toBlob(res, 'image/jpeg', q));
          }
          if (blob) {
            const data = await toData(blob);
            if (valid(data)) return data;
          }
        }
      }
      throw new Error('A imagem ficou muito pesada. Escolha uma versão menor.');
    } finally {
      URL.revokeObjectURL(url);
    }
  }

  /** Iniciais para quando não há imagem. */
  const initials = (name) =>
    String(name || '?')
      .trim()
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((w) => w[0].toUpperCase())
      .join('') || '?';

  const api = { valid, validateFile, prepare, initials, MAX_DATA };
  if (typeof module === 'object' && module.exports) module.exports = api;
  root.DND_PORTRAIT = api;
})(typeof window === 'object' ? window : globalThis);
