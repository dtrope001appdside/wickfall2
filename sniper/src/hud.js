const $ = i => document.getElementById(i);
export function createHud(ctx) {
  const cross = $('cross').children, marker = $('marker'), map = $('map'), m = map.getContext('2d');
  let mk = 0, banner = 0, bannerT = 9, dmg = 0, last = {}; const dirs = [], pv = ctx.player.position.clone();
  const arc = (r, h) => `M${(-r * Math.sin(h)).toFixed(1)} ${(-r * Math.cos(h)).toFixed(1)}A${r} ${r} 0 0 1 ${(r * Math.sin(h)).toFixed(1)} ${(-r * Math.cos(h)).toFixed(1)}`;
  const set = (id, v) => { if (last[id] !== v) { last[id] = v; $(id).textContent = v; } };
  ctx.events.on('hit', e => { mk = 0.22; marker.classList.toggle('kill', !!e.killed); ctx.audio.play(e.part === 'head' ? 'headshot' : 'hitmarker'); });
  ctx.events.on('banner', b => { $('banner').children[0].textContent = b.title; $('banner').children[1].textContent = b.text; banner = 3; bannerT = 0; });
  const bearing = v => Math.atan2(v.x - ctx.player.position.x, -(v.z - ctx.player.position.z)) + ctx.player.yaw;
  ctx.events.on('feed', t => { const d = document.createElement('div'), s = document.createElement('span'); s.textContent = t.text ?? t; if (t.headshot) { d.className = 'head'; d.innerHTML = '<svg viewBox="0 0 20 20" aria-hidden="true"><circle cx="10" cy="10" r="5.5"/><path d="M10 1v6M10 13v6M1 10h6M13 10h6"/></svg><b>Headshot</b>'; } d.append(s); $('feed').prepend(d); while ($('feed').children.length > 4) $('feed').lastChild.remove(); setTimeout(() => d.style.opacity = 0, 3000); setTimeout(() => d.remove(), 3600); });
  ctx.events.on('points', n => { const d = document.createElement('div'); d.textContent = '+' + n; $('points').replaceChildren(d); });
  ctx.events.on('playerHurt', e => { dmg = 1; if (!e.from) return; const i = document.createElement('i'), k = Math.min(1, e.amount / 34), p = arc(150, 0.17 + 0.3 * k); i.style.setProperty('--w', 11 + 11 * k + 'px'); i.innerHTML = `<svg viewBox="-190 -190 380 380"><path class="o" d="${p}"/><path class="f" d="${p}"/><path class="c" d="${p}"/></svg>`; $('dirs').append(i); dirs.push({ i, from: e.from.clone(), t: 1.5 }); if (dirs.length > 5) dirs.shift().i.remove(); });
  // static map layer, 6 px per metre: filled footprints, then solid cover by height. Small clutter is left out
  const S = 352, Z = 5.4, CY = 226, K = 6, base = document.createElement('canvas'); base.width = base.height = 100 * K; const bg = base.getContext('2d');
  bg.setTransform(K, 0, 0, K, 50 * K, 50 * K); bg.fillStyle = '#565c69'; bg.fillRect(-46, -46, 92, 92);
  const B = ctx.physics.boxes.filter(b => !(b.ex > 12 && b.ez > 12 && b.hy > 12) && Math.abs(b.x) - b.ex < 47 && Math.abs(b.z) - b.ez < 47), paint = (b, c) => { bg.fillStyle = c; bg.save(); bg.translate(b.x, b.z); bg.rotate(-Math.atan2(b.s, b.c)); bg.fillRect(-b.hx, -b.hz, b.hx * 2, b.hz * 2); bg.restore(); };
  for (const b of B) if (b.y - b.hy > 2.2 && Math.min(b.hx, b.hz) > 3) paint(b, '#8d93a0'); // roof slabs
  if (B.some(b => b.x > 20 && b.x < 42 && b.z < -11 && b.z > -35 && b.hy > 1.5)) { bg.fillStyle = '#8d93a0'; bg.fillRect(21, -34, 20, 22); } // the hangar roof has no collider
  for (const b of B) { const top = b.y + b.hy, w = Math.max(b.hx, b.hz) * 2, n = Math.min(b.hx, b.hz) * 2; if (top < 0.6 || b.y - b.hy > 1.6 || w < 1.1 || w * n < 0.35) continue; paint(b, top > 1.7 ? '#f0ebe1' : '#b9b6b0'); }
  return {
    update(dt) {
      const g = ctx.game, p = ctx.player, w = ctx.weapons.state, H = ctx.H;
      set('waveNo', g.wave ? 'Wave ' + g.wave : 'Stand by'); set('waveLeft', g.breakT > 0 ? 'Next wave in ' + Math.ceil(g.breakT) : g.left + ' remaining');
      set('scoreNo', g.score.toLocaleString('en')); set('wname', w.name); set('mag', w.mag); set('reserve', w.reserve);
      $('mag').classList.toggle('low', w.mag <= w.magSize * 0.25);
      if (last.n !== w.grenades) { last.n = w.grenades; $('nades').innerHTML = '<i></i>'.repeat(w.grenades); }
      set('hint', w.reloading ? '' : w.mag === 0 ? (w.reserve ? (ctx.touch ? 'Tap reload' : 'Press R to reload') : 'Out of ammunition. Change weapon or find a crate') : w.mag <= w.magSize * 0.2 && w.reserve ? 'Reload' : '');
      const gap = Math.max(4, Math.tan(w.spread) / Math.tan(ctx.camera.fov * Math.PI / 360) * H / 2);
      cross[0].style.transform = `translateY(${-gap - 9}px)`; cross[1].style.transform = `translateY(${gap}px)`; cross[2].style.transform = `translateX(${-gap - 9}px)`; cross[3].style.transform = `translateX(${gap}px)`;
      $('cross').style.opacity = p.alive && !p.sprinting && !w.reloading ? Math.max(0, 1 - w.ads * 2.5) : 0;
      mk -= dt; marker.style.opacity = Math.max(0, mk / 0.12); banner = p.alive ? banner - dt : 0; bannerT += dt; $('banner').style.opacity = banner > 0 ? Math.max(0, 1 - Math.max(0, w.ads - 0.3) * 4) : 0; $('banner').classList.toggle('small', bannerT > 1.1);
      dmg = Math.max(0, dmg - dt * 1.4); $('damage').style.opacity = Math.max(dmg * 0.55, 1 - p.health / 55);
      $('hbar').firstElementChild.style.transform = `scaleX(${p.health / 100})`; $('health').style.opacity = p.health < 99.5 ? 1 : 0.85; set('hp', Math.ceil(p.health)); $('health').classList.toggle('low', p.health < 35);
      set('perks', [p.perks?.armour && 'Armour', p.perks?.medic && 'Dressing', p.perks?.light && 'Light kit'].filter(Boolean).join(', '));
      for (let i = dirs.length - 1; i >= 0; i--) { const d = dirs[i]; d.t -= dt; if (d.t <= 0) { d.i.remove(); dirs.splice(i, 1); continue; } const a = bearing(d.from); d.i.style.setProperty('--a', a + 'rad'); d.i.style.opacity = Math.min(1, d.t * 1.6); }
      // grenades close enough to hurt
      const near = p.alive ? g.threats.filter(n => n.pos.distanceTo(p.position) < 12) : [], nw = $('nadeWarn'); while (nw.children.length > near.length) nw.lastChild.remove();
      near.forEach((n, i) => { let e = nw.children[i]; if (!e) { e = document.createElement('i'); e.innerHTML = '<svg viewBox="0 0 46 58"><path class="t" d="M23 1l11 14h6v41H6V15h6z"/><path class="g" d="M20 24h7v3h5v3h-4a10 11 0 1 1-10 0v-3h2z"/></svg>'; nw.append(e); } e.style.setProperty('--a', bearing(n.pos) + 'rad'); e.style.opacity = 0.78 + 0.22 * Math.sin(ctx.time * (n.t < 1.2 ? 30 : 14)); });
      // objective: progress, and a marker clamped to the screen edge
      const h = g.hold, o = h ? h.pos : g.drop?.pos; $('hold').hidden = !h; if (h) { const t = h.inside ? 'Holding' : 'Reach the marked area'; if (last.h !== t) { last.h = t; $('hold').firstElementChild.textContent = t; } $('hold').querySelector('i').style.transform = `scaleX(${h.t / h.need})`; }
      const d = o ? Math.hypot(o.x - p.position.x, o.z - p.position.z) : 0, on = o && p.alive && d > (h ? 5.5 : 1); $('goal').hidden = !on;
      if (on) { pv.set(o.x, h ? 3.4 : 1.3, o.z).applyMatrix4(ctx.camera.matrixWorldInverse); const back = pv.z > -0.1, W = ctx.W, a = bearing(o); pv.applyMatrix4(ctx.camera.projectionMatrix); let x = (pv.x + 1) / 2 * W, y = (1 - pv.y) / 2 * H; if (back || x < 40 || x > W - 40) { x = Math.sin(a) < 0 ? 40 : W - 40; y = H * 0.5; }
        y = Math.max(H * 0.24, Math.min(H * 0.74, y)); $('goal').style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-100%)`; $('goal').style.opacity = 1 - 0.75 * w.ads; const t = Math.round(d) + ' m', q = h ? 'Hold' : g.drop.perk[1]; if (last.g !== q + t) { last.g = q + t; $('goal').children[1].textContent = q; $('goal').children[2].textContent = t; } }
      // map: player low in the disc, view cone, north tick
      m.setTransform(1, 0, 0, 1, 0, 0); m.clearRect(0, 0, S, S); m.save(); m.beginPath(); m.arc(176, 176, 172, 0, 7); m.clip(); m.fillStyle = '#10131ad0'; m.fillRect(0, 0, S, S);
      m.translate(176, CY); m.rotate(p.yaw); m.scale(Z, Z); m.translate(-p.position.x, -p.position.z); m.globalAlpha = 0.88; m.drawImage(base, -50, -50, 100, 100); m.globalAlpha = 1;
      for (const c of ctx.world.ammoCrates) { m.fillStyle = '#1a0d06'; m.fillRect(c.x - 1.5, c.z - 1.5, 3, 3); m.fillStyle = '#ffd08a'; m.fillRect(c.x - 1.1, c.z - 1.1, 2.2, 2.2); }
      if (h) { m.strokeStyle = '#ffb35c'; m.fillStyle = '#ffb35c44'; m.lineWidth = 0.7; m.beginPath(); m.arc(o.x, o.z, 5.5, 0, 7); m.fill(); m.stroke(); } else if (o) { m.fillStyle = '#ffb35c'; m.beginPath(); m.moveTo(o.x, o.z - 2.2); m.lineTo(o.x + 2.2, o.z); m.lineTo(o.x, o.z + 2.2); m.lineTo(o.x - 2.2, o.z); m.fill(); }
      m.lineWidth = 0.5; m.strokeStyle = '#1a0604'; m.fillStyle = '#ff5533'; for (const e of ctx.enemies.list) if (e.alive && e.position && (e.lastShot > ctx.time - 2.5 || e.position.distanceTo(p.position) < 14)) { m.beginPath(); m.arc(e.position.x, e.position.z, 1.5, 0, 7); m.fill(); m.stroke(); }
      m.restore(); const fov = Math.atan(Math.tan(ctx.camera.fov * Math.PI / 360) * ctx.camera.aspect); m.save(); m.beginPath(); m.arc(176, 176, 172, 0, 7); m.clip(); m.fillStyle = '#ffffff24'; m.beginPath(); m.moveTo(176, CY); m.arc(176, CY, 300, -Math.PI / 2 - fov, -Math.PI / 2 + fov); m.fill(); m.restore();
      m.fillStyle = '#fff'; m.strokeStyle = '#10131a'; m.lineWidth = 3; m.beginPath(); m.moveTo(176, CY - 17); m.lineTo(188, CY + 13); m.lineTo(176, CY + 6); m.lineTo(164, CY + 13); m.closePath(); m.stroke(); m.fill();
      m.lineWidth = 3; m.strokeStyle = '#f3efe88c'; m.beginPath(); m.arc(176, 176, 172, 0, 7); m.stroke();
      const nx = 176 + Math.sin(p.yaw) * 152, ny = 176 - Math.cos(p.yaw) * 152; m.fillStyle = '#10131ae6'; m.beginPath(); m.arc(nx, ny, 17, 0, 7); m.fill(); m.fillStyle = '#ffd9a0'; m.font = '700 25px "Saira Condensed","Arial Narrow",sans-serif'; m.textAlign = 'center'; m.textBaseline = 'middle'; m.fillText('N', nx, ny + 1);
    }
  };
}
