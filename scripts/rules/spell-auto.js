/* Lê o texto de uma magia e descobre como automatizá-la: ataque, salvaguarda, dano/cura e aprimoramentos. */
(function (root) {
  'use strict';
  const ABIL = { Força: 'for', Destreza: 'des', Constituição: 'con', Inteligência: 'int', Sabedoria: 'sab', Carisma: 'car' };
  const cache = new Map();

  function analyze(spell) {
    if (!spell) return null;
    if (!spell._edited && cache.has(spell.id)) return cache.get(spell.id);
    const t = (spell.text || []).join(' ');
    const out = { attack: null, save: null, damage: null, damageType: null, heal: null, healMod: false, upcast: null, cantripScale: false, concentration: !!spell.concentration };
    const atk = t.match(/ataque mágico (corpo a corpo|à distância)|jogada de ataque mágico (corpo a corpo|à distância)?/i);
    if (atk) out.attack = (atk[1] || atk[2] || '').toLowerCase().includes('corpo') ? 'corpo' : 'distancia';
    const sv = t.match(/salvaguarda de (Força|Destreza|Constituição|Inteligência|Sabedoria|Carisma)/);
    if (sv) out.save = ABIL[sv[1]];
    const heal = t.match(/recupera[^.]*?(\d+d\d+)(\s+mais seu modificador de atributo de conjuração)?/i);
    const dmg = t.match(/(\d+d\d+(?:\s*\+\s*\d+)?)\s+pontos de dano\s+([A-Za-zÀ-ú]+)/) || t.match(/(\d+d\d+(?:\s*\+\s*\d+)?)\s+de dano\s+([A-Za-zÀ-ú]+)/);
    if (heal && (!dmg || heal.index < dmg.index)) {
      out.heal = heal[1];
      out.healMod = !!heal[2];
    } else if (dmg) {
      out.damage = dmg[1].replace(/\s+/g, '');
      out.damageType = dmg[2];
    }
    const hl = spell.higherLevels || '';
    const up = hl.match(/aumenta em (\d+d\d+) para cada círculo/);
    if (up) out.upcast = up[1];
    if (spell.level === 0 && /níveis 5/.test(spell.cantripUpgrade || '')) out.cantripScale = true;
    if (!spell._edited) cache.set(spell.id, out);
    return out;
  }

  /** Expressão de dano/cura para o nível do personagem e círculo usado. */
  function effectExpr(spell, info, charLevel, slotLevel, castMod) {
    const base = info.damage || info.heal;
    if (!base) return null;
    let expr = base;
    if (info.cantripScale) {
      const times = 1 + (charLevel >= 5) + (charLevel >= 11) + (charLevel >= 17);
      expr = root.DND_DICE.scaleDice(expr, times);
    }
    if (info.upcast && slotLevel > spell.level) {
      const extra = slotLevel - spell.level;
      const [, n, s] = info.upcast.match(/(\d+)d(\d+)/);
      expr += `+${Number(n) * extra}d${s}`;
    }
    if (info.heal && info.healMod) expr += (castMod >= 0 ? '+' : '') + castMod;
    return expr;
  }

  const api = { analyze, effectExpr };
  root.DND_SPELL_AUTO = api;
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : globalThis);
