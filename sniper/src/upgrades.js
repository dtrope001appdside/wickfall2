// What a run gives back: a card after every wave, a rank that carries over, and three missions a day. Nothing here is bought.
import { PAIRS } from './rounds.js';
// the second list changes how the guns behave. One of these is in every hand
const gun = k => (g, p, m) => { m[k] = 1; };
const GUNS = [
  ['bounce', 'Ricochet', 'Rounds jump on to the next enemy', 1, gun('bounce')], ['burn', 'Fire rounds', 'Hits set soldiers alight', 1, gun('burn')],
  ['arc', 'Lightning', 'Each kill strikes two more enemies', 1, gun('arc')], ['burst', 'Head burst', 'Headshot kills explode', 1, gun('burst')],
  ['split', 'Cluster grenade', 'Each grenade splits into four more', 1, gun('split')], ['twin', 'Twin barrel', 'Two rounds with every shot', 1, gun('twin')],
  ['rush', 'Rapid fire', 'Three quick kills: shoot 50% faster', 1, gun('rush')], ['final', 'Last rounds', 'End of the magazine hits twice as hard', 1, gun('final')]
];
const POOL = [
  ['armour', 'Armour plates', 'A quarter less damage', 1, (g, p) => { p.perks.armour = true; }],
  ['medic', 'Field dressing', 'Health returns sooner and faster', 1, (g, p) => { p.perks.medic = true; }],
  ['light', 'Light kit', 'Move 10% faster', 1, (g, p) => { p.perks.light = true; }],
  ['flak', 'Flak vest', 'Explosions hurt 40% less', 1, (g, p) => { p.perks.flak = true; }],
  ['last', 'Last stand', 'Survive one fatal hit per wave', 1, (g, p) => { p.perks.last = true; }],
  ['leech', 'Second wind', 'Each kill returns 12 health', 1, (g, p) => { p.perks.leech = true; }],
  ['scav', 'Scavenger', 'Each kill returns ammunition', 1, (g, p) => { p.perks.scav = true; }],
  ['squad', 'Squad leader', 'Your squad hits twice as hard', 1, (g, p) => { p.perks.squad = true; }],
  ['dmg', 'Heavy rounds', '20% more damage', 3, (g, p, m) => { m.dmg *= 1.2; }],
  ['head', 'Marksman', 'Headshots do 40% more', 2, (g, p, m) => { m.head *= 1.4; }],
  ['reload', 'Fast hands', 'Reload 35% faster', 2, (g, p, m) => { m.reload *= 1.35; }],
  ['steady', 'Steady grip', '35% tighter fire from the hip', 1, (g, p, m) => { m.spread *= 0.65; }],
  ['mag', 'Big magazines', '40% more in every magazine', 2, (g, p, m) => { m.mag *= 1.4; }],
  ['nade', 'Demolition', 'Two more grenades, wider blast', 2, (g, p, m) => { m.nadeMax += 2; m.nade *= 1.2; }],
  ['air', 'Drone hunter', '60% more damage to aircraft', 1, (g, p, m) => { m.air *= 1.6; }]
];
const ICON = {
  bounce: 'M3 6l7 12 4-8 7 6M17 16h4v-4', burn: 'M12 21c-4 0-6-3-6-6 0-4 4-5 4-11 4 2 8 6 8 11 0 3-2 6-6 6z', arc: 'M13 2L5 13h6l-1 9 9-12h-6z', burst: 'M12 9a3 3 0 100 6 3 3 0 000-6zM12 2v4M12 18v4M2 12h4M18 12h4M5 5l3 3M16 16l3 3M19 5l-3 3M8 16l-3 3', split: 'M12 10a3 3 0 100-6 3 3 0 000 6zM5 20a2 2 0 100-4 2 2 0 000 4zM12 21a2 2 0 100-4 2 2 0 000 4zM19 20a2 2 0 100-4 2 2 0 000 4M10 10l-4 5M12 11v5M14 10l4 5', twin: 'M7 21V9l2-5 2 5v12zM14 21V9l2-5 2 5v12z', rush: 'M4 5l7 7-7 7M12 5l7 7-7 7', final: 'M5 20V12l1.500-3L8 12v8zM10.500 20V9l1.500-4 1.500 4v11zM16 20V5l1.500-3L19 5v15z',
  armour: 'M12 3l8 3v6c0 5-4 8-8 9-4-1-8-4-8-9V6z', medic: 'M9 4h6v5h5v6h-5v5H9v-5H4V9h5z', light: 'M4 17l6-5-3-3 7-5M12 20l6-6-4-3', flak: 'M6 4h12v16H6zM6 9h12M6 14h12', last: 'M12 20C5 15 3 11 4 8c1-4 6-4 8 0 2-4 7-4 8 0 1 3-1 7-8 12z', leech: 'M3 12h4l3-7 4 14 3-7h4', scav: 'M5 20V9l2-4 2 4v11zM13 20V9l2-4 2 4v11z', squad: 'M8 11a3 3 0 100-6 3 3 0 000 6zM2 20c0-5 3-7 6-7s6 2 6 7M16 11a3 3 0 100-6M17 13c3 0 5 2 5 7',
  dmg: 'M12 2v6M12 16v6M2 12h6M16 12h6M12 12h.1', head: 'M12 19a7 7 0 100-14 7 7 0 000 14zM12 2v6M12 16v6M2 12h6M16 12h6', reload: 'M20 12a8 8 0 11-3-6M18 2v5h-5', steady: 'M4 14h16M7 14v5M17 14v5M8 9h8M12 5v4', mag: 'M8 3h8l2 18h-8zM10 8h7M11 13h7', nade: 'M10 6h4v3h-4zM14 6h4l2 5M12 21a6 6 0 100-12 6 6 0 000 12z', air: 'M12 14a2 2 0 100-4 2 2 0 000 4zM5 5l5 5M19 5l-5 5M5 19l5-5M19 19l-5-5'
};
export const RANKS = [['Recruit', 0, ''], ['Private', 40, 'start each game with an upgrade'], ['Corporal', 120, 'choose from four upgrades'], ['Sergeant', 250, 'carry six grenades'], ['Lieutenant', 450, 'one more soldier in your squad'], ['Captain', 800, 'start with the rocket launcher'], ['Major', 2000, 'start with two upgrades'], ['Colonel', 4500, '10% more damage']];
// gun finishes: a look, earned by rank. rgb multiplies the painted parts of every weapon
const FINISH = [['Field black', 0, '#2d2f33', 1, 1, 1], ['Desert', 1, '#c2a06a', 5.2, 3.9, 2.2], ['Forest', 2, '#5f7a3f', 2.1, 3, 1.3], ['Arctic', 3, '#dfe7ec', 9, 9.6, 10], ['Ember', 5, '#c23a1e', 6.5, 1.3, 0.7], ['Gold', 7, '#e8b33c', 11, 7, 1.7]];
const MISSIONS = [['drone', 12, 'Shoot down 12 drones'], ['head', 15, 'Score 15 headshots'], ['wave', 5, 'Reach wave 5', 'max'], ['heli', 1, 'Destroy a gunship'], ['shotgun', 15, 'Drop 15 soldiers with the shotgun'], ['sniper', 12, 'Drop 12 soldiers with the sniper rifle'], ['hold', 2, 'Hold 2 points to the end'], ['chain', 12, 'Get a chain of 12 kills', 'max'], ['blast', 10, 'Drop 10 soldiers with explosives'], ['shield', 4, 'Drop 4 shield carriers'], ['kill', 60, 'Drop 60 soldiers'], ['snipers', 3, 'Drop 3 enemy snipers']];
export function createUpgrades(ctx, store) {
  const $ = i => document.getElementById(i), g = ctx.game, taken = {}; let offer = null, queued = 0, xp = (v => store.get('ranks2', 0) ? v : v >= 2000 ? v + 2500 : v >= 1200 ? v + 800 : v >= 750 ? v + 50 : v)(+store.get('xp', 0) || 0), gained = 0, banked = 0, before = xp;
  store.set('ranks2', 1); store.set('xp', Math.round(xp)); // nobody loses a rank to the longer ladder
  const rankOf = x => { let i = 0; while (i < RANKS.length - 1 && x >= RANKS[i + 1][1]) i++; return i; };
  const troop = () => { ctx.rankExtra = rankOf(xp) >= 4 ? 1 : 0; }; troop();
  // ---- cards
  function deal(title) { const free = POOL.filter(c => (taken[c[0]] || 0) < c[3]); offer = []; const n = rankOf(xp) >= 2 ? 4 : 3, guns = GUNS.filter(c => !taken[c[0]] && (c[0] !== 'burst' || g.wave > 0)); if (guns.length) { const fit = guns.filter(c => PAIRS.some(q => q[0] === c[0] && taken[q[1]] || q[1] === c[0] && taken[q[0]])); const from = fit.length && Math.random() < 0.6 ? fit : guns; offer.push(from[Math.random() * from.length | 0]); } while (offer.length < n && free.length) offer.push(free.splice(Math.random() * free.length | 0, 1)[0]); if (!offer.length) { offer = null; return; }
    const box = $('cards'); box.hidden = false; box.innerHTML = '<b></b><div>' + offer.map((c, i) => `<button data-i="${i}"${GUNS.includes(c) ? ' class="gun"' : ''}><svg viewBox="0 0 24 24" aria-hidden="true"><path d="${ICON[c[0]]}"/></svg><strong></strong><span></span><kbd>${i + 1}</kbd></button>`).join('') + '</div>'; box.firstChild.textContent = title;
    offer.forEach((c, i) => { const e = box.querySelectorAll('button')[i]; e.children[1].textContent = c[1]; e.children[2].textContent = c[2]; }); }
  function take(i) { const c = offer?.[i]; if (!c) return; taken[c[0]] = (taken[c[0]] || 0) + 1; c[4](g, ctx.player, ctx.weapons.state.mods); offer = null; $('cards').hidden = true; ctx.weapons.refill(); ctx.audio.play('pickup'); ctx.events.emit('feed', { text: c[1], ally: true }); const pair = PAIRS.find(q => (q[0] === c[0] || q[1] === c[0]) && taken[q[0]] && taken[q[1]]); if (pair) ctx.events.emit('banner', { title: pair[2], text: pair[3], small: true }); if (queued > 0) { queued--; deal('One more upgrade'); } }
  // a tap takes a card; a finger that moves was only looking around
  let sel = null; const C = $('cards'); C.addEventListener('pointerdown', e => { const b = e.target.closest('button'); if (b && g.state === 'play') { e.preventDefault(); e.stopPropagation(); C.setPointerCapture?.(e.pointerId); sel = { id: e.pointerId, i: +b.dataset.i, x: e.clientX, y: e.clientY, far: 0 }; } });
  C.addEventListener('pointermove', e => { if (sel?.id !== e.pointerId) return; const a = ctx.toStage(e.clientX, e.clientY), b = ctx.toStage(sel.x, sel.y), x = a[0] - b[0], y = a[1] - b[1]; sel.far += Math.hypot(x, y); sel.x = e.clientX; sel.y = e.clientY; if (sel.far > 14) ctx.touchUi?.look(x, y); });
  C.addEventListener('pointerup', e => { if (sel?.id !== e.pointerId) return; const s = sel; sel = null; if (s.far <= 14) take(s.i); }); C.addEventListener('pointercancel', () => { sel = null; });
  // ---- missions of the day, the same three for everybody
  const day = new Date(), key = day.getFullYear() * 10000 + (day.getMonth() + 1) * 100 + day.getDate(), today = (() => { let s = key * 7919 % 2147483647; const l = MISSIONS.slice(), out = []; while (out.length < 3) { s = s * 16807 % 2147483647; out.push(l.splice(s % l.length, 1)[0]); } return out; })();
  let prog = {}; try { const o = JSON.parse(store.get('day', '{}')); if (o.key === key) prog = o.p || {}; } catch {}
  const save = () => { store.set('day', JSON.stringify({ key, p: prog })); store.set('xp', Math.round(xp)); };
  function count(id, n = 1) { const m = today.find(m => m[0] === id); if (!m || (prog[id] || 0) >= m[1]) return; prog[id] = m[3] ? Math.max(prog[id] || 0, n) : (prog[id] || 0) + n; if (prog[id] >= m[1]) { prog[id] = m[1]; xp += 40; gained += 40; ctx.events.emit('feed', { text: 'Mission done: ' + m[2], ally: true }); ctx.audio.play('waveClear'); save(); } }
  ctx.events.on('enemyKilled', e => { if (e.by) return; count('kill'); if (e.part === 'head') count('head'); if (e.blast) count('blast'); else if (ctx.weapons.state.index === 2) count('shotgun'); else if (ctx.weapons.state.index === 1) count('sniper'); if (e.role === 'shield') count('shield'); if (e.role === 'sniper') count('snipers'); reward(); });
  ctx.events.on('targetDown', e => { if (e.by) return; count(e.kind === 'heli' ? 'heli' : 'drone'); reward(); }); ctx.events.on('streak', s => count('chain', s.n)); ctx.events.on('held', () => count('hold'));
  function reward() { const p = ctx.player; if (p.perks.leech) p.health = Math.min(100, p.health + 12); if (p.perks.scav) ctx.weapons.scavenge(); }
  function paint(i) { const f = FINISH[i] || FINISH[0]; ctx.camera.traverse(o => { for (const m of [].concat(o.material || [])) if (m.name === 'vm-metal' || m.name === 'vm-poly') { const k = m.name === 'vm-poly' ? 0.75 : 1; m.color.setRGB(1 + (f[3] - 1) * k, 1 + (f[4] - 1) * k, 1 + (f[5] - 1) * k); } }); }
  let finish = Math.max(0, FINISH.findIndex((f, i) => i === +store.get('finish', 0) && f[1] <= rankOf(xp))); paint(finish);
  const api = {
    deal, take, get offer() { return offer; }, wave(n) { ctx.player.usedLast = false; while (offer) take(0); count('wave', n); },
    start() { for (const k in taken) delete taken[k]; offer = null; $('cards').hidden = true; gained = banked = 0; before = xp; const r = rankOf(xp), m = ctx.weapons.state.mods; troop(); if (r >= 3) m.nadeMax += 2; if (r >= 7) m.dmg *= 1.1; if (r >= 5) ctx.weapons.own(4); ctx.weapons.refill(); queued = r >= 6 ? 1 : 0; if (r >= 1) { deal('Choose an upgrade to start with'); g.breakT = r >= 6 ? 12 : 8; } },
    bank() { const n = (g.score || 0) / 100 - banked; if (n > 0) { xp += n; gained += n; banked += n; } save(); troop(); },
    near() { let b = null; for (const m of today) { const v = prog[m[0]] || 0, left = m[1] - v; if (left > 0 && !m[3] && v / m[1] >= 0.3 && (!b || left / m[1] < b[1])) b = [`Mission nearly done: ${m[2].toLowerCase()}, ${left} to go.`, left / m[1]]; } return b ? b[0] : ''; },
    end() { const a = rankOf(before); api.bank(); offer = null; $('cards').hidden = true; const b = rankOf(xp); return { gained: Math.round(gained), up: b > a ? RANKS[b] : null }; },
    finish: paint, draw() { const r = rankOf(xp), n = RANKS[r + 1];
      $('finish').replaceChildren(...FINISH.map((f, i) => { const b = document.createElement('button'), open = f[1] <= r; b.style.setProperty('--c', f[2]); b.setAttribute('aria-pressed', i === finish); b.disabled = !open; const s = document.createElement('span'); s.textContent = open ? f[0] : RANKS[f[1]][0]; b.append(document.createElement('i'), s); b.onclick = () => { finish = i; store.set('finish', i); paint(i); ctx.audio.play('uiClick'); api.draw(); }; return b; })); $('rankName').textContent = RANKS[r][0]; $('rankNext').textContent = n ? `${Math.floor(n[1] - xp + 0.999)} points to ${n[0]}: ${n[2]}` : 'Highest rank'; $('rankBar').firstElementChild.style.width = (n ? (xp - RANKS[r][1]) / (n[1] - RANKS[r][1]) : 1) * 100 + '%';
      $('missions').replaceChildren(...today.map(m => { const l = document.createElement('li'), v = Math.min(m[1], prog[m[0]] || 0), a = document.createElement('span'), b = document.createElement('b'); if (v >= m[1]) l.className = 'done'; a.textContent = m[2]; b.textContent = v >= m[1] ? 'Done' : v + ' of ' + m[1]; l.append(a, b); return l; })); }
  };
  return api;
}
