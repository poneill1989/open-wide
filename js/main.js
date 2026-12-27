import * as THREE from 'three';
import { Stage } from './engine.js';
import { loadPack } from './assets.js';
import { clamp, lerp, seg } from './world.js';
import * as hero from './ch/hero.js'; import * as implant from './ch/implant.js'; import * as full from './ch/full.js'; import * as lanap from './ch/lanap.js'; import * as sinus from './ch/sinus.js'; import * as veneers from './ch/veneers.js'; import * as airway from './ch/airway.js';
const $ = (s, r = document) => r.querySelector(s), $$ = (s, r = document) => [...r.querySelectorAll(s)];
// ground colours: [edge, glow] per chapter
const SKIN = { hero: ['#12040a', '#64142a'], implant: ['#060e15', '#24506d'], full: ['#120a05', '#7a4d26'], lanap: ['#02100c', '#12594a'], sinus: ['#afc0c8', '#f1f6f6'], veneers: ['#7a141c', '#cf3338'], airway: ['#04071a', '#22348a'], about: ['#12040a', '#3f0f1e'] };
const MOD = { hero, implant, full, lanap, sinus, veneers, airway };
const rgb = h => new THREE.Color().setStyle(h, THREE.LinearSRGBColorSpace);
const still = matchMedia('(prefers-reduced-motion:reduce)').matches || new URLSearchParams(location.search).has('still'), coarse = matchMedia('(pointer:coarse)').matches;
let stage; try { stage = new Stage($('#gl')); } catch (e) { console.error(e); document.body.classList.add('flat'); }
if (stage) {
  const CH = $$('section.ch').map(el => { const id = el.id, k = SKIN[id]; return { id, el, steps: $$('.step', el), edge: rgb(k[0]), glow: rgb(k[1]), side: el.classList.contains('l') ? 1 : el.classList.contains('r') ? -1 : 0, light: id === 'sinus', chip: k[0] + 'd9', ink: getComputedStyle(el).color, hud: $(`.hud[data-ch="${id}"]`), p: 0, w: null }; });
  const ctx = { mx: 0, my: 0, still }, ptr = { x: innerWidth * .64, y: innerHeight * .42, sx: innerWidth * .64, sy: innerHeight * .42, seen: false, drag: null, inCard: false };
  const lens = { user: null, a: 0 }, btn = $('#lens'), head = $('header'), wires = $('#wires'), LB = $('#labels');
  const setLens = v => { lens.user = v; btn.setAttribute('aria-pressed', String(!!v)); };
  btn.onclick = () => setLens(!(lens.user ?? false)); addEventListener('keydown', e => { if (e.key.toLowerCase() === 'x' && !e.metaKey && !e.ctrlKey && !/INPUT|TEXTAREA/.test(e.target.tagName)) setLens(!(lens.user ?? false)); });
  addEventListener('pointermove', e => { ptr.seen = true; ptr.x = e.clientX; ptr.y = e.clientY; ptr.inCard = !!e.target.closest?.('.index .card,.ctl,header,footer'); if (!coarse) { ctx.tx = e.clientX / innerWidth * 2 - 1; ctx.ty = e.clientY / innerHeight * 2 - 1; }
    const d = ptr.drag; if (d) { d.w.orbit.tx = clamp(d.ox - (e.clientX - d.x) * .28, -75, 75); if (!coarse) d.w.orbit.ty = clamp(d.oy + (e.clientY - d.y) * .2, -30, 45); } }, { passive: true });
  addEventListener('pointerdown', e => { if (e.target.closest?.('a,button,input,.ctl,.card') || (coarse && lens.user)) return; const c = active; if (c?.w) ptr.drag = { w: c.w, x: e.clientX, y: e.clientY, ox: c.w.orbit.tx, oy: c.w.orbit.ty }; });
  for (const n of ['pointerup', 'pointercancel']) addEventListener(n, () => ptr.drag = null);
  document.documentElement.addEventListener('pointerleave', () => ptr.seen = false);
  let rt; addEventListener('resize', () => { clearTimeout(rt); rt = setTimeout(() => { if (coarse && innerWidth === stage.w) return; stage.resize(); }, 120); });
  // interactive controls
  const shade = $('#shade'), jaw = $('#jaw'), by = id => CH.find(c => c.id === id);
  $('input', shade).oninput = e => { const v = +e.target.value; if (by('veneers').w) by('veneers').w.shade = v; $('output', shade).textContent = veneers.SHADES[Math.round(v)][0]; };
  $('input', jaw).oninput = e => { const v = +e.target.value; if (by('airway').w) by('airway').w.manual = v; $('output', jaw).textContent = v.toFixed(0) + ' mm'; }; $('output', jaw).textContent = '9 mm';
  let active = CH[0]; const pool = [];
  const tag = i => pool[i] ||= (() => { const d = document.createElement('div'); d.className = 'lb'; const b = document.createTextNode(''), s = document.createElement('small'); d.append(b, s); LB.append(d); const ns = 'http://www.w3.org/2000/svg', l = document.createElementNS(ns, 'line'), c = document.createElementNS(ns, 'circle'); c.setAttribute('r', 3); wires.append(l, c); return { d, b, s, l, c, on: true }; })();
  const pv = new THREE.Vector3(), trace = Array.from({ length: 260 }, (_, i) => Math.sin((i - 260) / 40 * 1.55));
  function progress(c, vh) { const mid = vh * (innerWidth < 821 ? .62 : .5), ys = c.steps.map(s => { const r = s.getBoundingClientRect(); return innerWidth < 821 ? r.bottom - vh * .3 : r.top + r.height / 2; }); if (mid <= ys[0]) return 0; for (let i = 0; i < ys.length - 1; i++) if (mid < ys[i + 1]) return i + (mid - ys[i]) / (ys[i + 1] - ys[i]); return ys.length - 1; }
  function hudUpdate(c) { const w = c.w, h = c.hud, q = k => $(`[data-k=${k}]`, h); if (c.id === 'implant' && w.dev) { $('.mk', h).setAttribute('transform', `translate(${clamp(w.dev.x * 15, -50, 50).toFixed(1)} ${clamp(w.dev.y * 15, -50, 50).toFixed(1)})`); q('a').textContent = w.dev.a.toFixed(1) + '°'; q('d').textContent = w.dev.d.toFixed(1) + ' mm'; }
    if (c.id === 'full') { const k = c.p < 3.6 ? seg(c.p, 1.4, 3.2) * .03 : lerp(.5, 1, seg(c.p, 4.2, 5)); $('.time i', h).style.transform = `scaleX(${Math.max(.02, k)})`; }
    if (c.id === 'lanap') { $('.mk', h).setAttribute('transform', `translate(0 ${8 + w.pocket * 14})`); q('v').textContent = w.pocket.toFixed(0) + ' mm'; }
    if (c.id === 'sinus') { const H = w.bone * 10; const r = $('.fill', h); r.setAttribute('height', H); r.setAttribute('y', 148 - H); q('v').textContent = w.bone.toFixed(1) + ' mm'; }
    if (c.id === 'airway') { const cv = $('canvas', h), x = cv.getContext('2d'); for (w.tq ??= w.phase; w.tq < w.phase; w.tq += 1 / 40) { trace.push(Math.sin(w.tq * 1.55) * (w.open < .1 ? .05 : Math.pow(w.open, .7))); if (trace.length > 260) trace.shift(); } x.clearRect(0, 0, 520, 170); x.lineWidth = 3; x.lineJoin = 'round'; x.strokeStyle = w.open < .25 ? '#ff8a66' : '#bcd6ff'; x.beginPath(); trace.forEach((v, i) => x[i ? 'lineTo' : 'moveTo'](i * 2, 85 - v * 66)); x.stroke(); q('f').textContent = w.open < .1 ? 'Stopped' : w.open < .75 ? 'Reduced' : 'Normal'; q('o').textContent = w.open < .1 ? 'Closed' : w.open < .75 ? 'Narrowed' : 'Open'; } }
  let last = 0, acc = 0, cnt = 0, T = 0; const F = stage.final.uniforms, slow = new URLSearchParams(location.search).has('fixed');
  function frame(ms, manual) {
    if (!manual) requestAnimationFrame(frame); const real = clamp((ms - last) / 1000 || .016, 0, .1); last = Math.max(last, ms); T += real; const dt = real, vw = innerWidth, vh = stage.h, small = vw < 821;
    acc += real; if (++cnt === 50) { const a = acc / 50; if (!slow && a > .026 && stage.dpr > .8 && document.hasFocus()) { stage.dpr = Math.max(.8, stage.dpr - .25); stage.resize(); } acc = cnt = 0; }
    const e = 1 - Math.exp(-dt * 5); ctx.mx += ((ctx.tx || 0) - ctx.mx) * e; ctx.my += ((ctx.ty || 0) - ctx.my) * e;
    const vis = CH.map(c => ({ c, r: c.el.getBoundingClientRect() })).filter(v => v.r.top < vh && v.r.bottom > 0), top = vis[0], bot = vis[1]; if (!top) return;
    F.e0.value.copy(top.c.edge); F.g0.value.copy(top.c.glow); let split = -1; if (bot) { F.e1.value.copy(bot.c.edge); F.g1.value.copy(bot.c.glow); split = 1 - bot.r.top / vh; } F.split.value = split; F.bow.value = bot ? .055 * Math.sin(Math.PI * clamp(split)) : 0;
    // text fades out before it reaches the header, or the model on a phone
    const cards = vis.flatMap(({ c }) => (c.cards ||= $$('.card', c.el)).map(k => ({ k, r: k.getBoundingClientRect(), y: small && c.id !== 'hero' ? vh * .43 : 62 }))).filter(q => q.r.bottom > 0 && q.r.top < vh);
    for (const { k, r, y } of cards) { const m = r.top < y + 44 ? `linear-gradient(to bottom,transparent ${(y - r.top).toFixed(0)}px,#000 ${(y + 44 - r.top).toFixed(0)}px)` : ''; if (k.m !== m) { k.m = m; k.style.maskImage = k.style.webkitMaskImage = m; } }
    const views = []; let n = 0; active = (bot && bot.r.top < vh * .5 ? bot : top).c;
    for (const c of CH) if (c.hud) c.hud.style.opacity = 0;
    vis.slice(0, 2).forEach(({ c, r }, i) => {
      const pan = (r.top > 0 ? r.top : r.bottom < vh ? r.bottom - vh : 0), pt = progress(c, vh); c.p += (pt - c.p) * (still || jump ? 1 : 1 - Math.exp(-dt * 6)); const p = c.p;
      const ox = small ? 0 : c.side * vw * .185, oy = (small ? -vh * (c.id === 'hero' ? .07 : .19) : 0) + pan; (i ? F.c1 : F.c0).value.set(.5 + ox / vw, .5 - oy / vh);
      const w = c.w; if (!w) return; const o = w.orbit; o.x += (o.tx - o.x) * e; o.y += (o.ty - o.y) * e; if (!ptr.drag) { o.tx *= 1 - dt * .25; o.ty *= 1 - dt * .25; }
      const pop = o.x, pe = o.y; o.x += coarse || still ? 0 : ctx.mx * 5; o.y -= coarse || still ? 0 : ctx.my * 3; w.frame(p, vw, vh, { x: ox, y: oy }); o.x = pop; o.y = pe; w.update(p, dt, still ? 0 : T, ctx); views.push(w);
      if (c.hud) { const a = seg(p, .7, 1) * (1 - seg(p, 5.2, 5.5)); c.hud.style.opacity = a; c.hud.style.transform = `translate(${c.side > 0 ? vw - c.hud.offsetWidth - Math.max(20, vw * .045) : Math.max(20, vw * .045)}px,${pan}px)`; if (a > .01) hudUpdate(c); }
      for (const l of w.labels) { const a = seg(p, l.from, l.from + .16) * (1 - seg(p, l.to - .14, l.to)); if (a < .02) continue; pv.copy(typeof l.at === 'function' ? l.at() : l.at).applyMatrix4(w.root.matrixWorld).project(w.camera); const x = (pv.x * .5 + .5) * vw, y = (-.5 * pv.y + .5) * vh, k = small ? .5 : clamp(vw / 1500, .7, 1.15), t = tag(n++); let ex = x + l.dx * k, ey = y + l.dy * k;
        if (t.text !== l.text) { t.b.data = t.text = l.text; t.s.textContent = l.sub; t.wd = t.d.offsetWidth; } const left = l.dx < 0; if (!left && ex + t.wd + 12 > vw) ex = vw - t.wd - 14; if (left && ex - t.wd - 12 < 0) ex = t.wd + 14; t.d.style.cssText = `opacity:${a};color:${c.ink};background:${c.chip};transform:translate(${left ? ex - t.wd : ex}px,${ey - 15}px);text-align:${left ? 'right' : 'left'}`; t.l.setAttribute('x1', x); t.l.setAttribute('y1', y); t.l.setAttribute('x2', x + (ex - x) * a); t.l.setAttribute('y2', y + (ey - y) * a); t.c.setAttribute('cx', x); t.c.setAttribute('cy', y); t.l.style.cssText = t.c.style.cssText = `opacity:${a};color:${c.ink}`; }
    });
    for (let i = n; i < pool.length; i++) { const t = pool[i]; t.d.style.opacity = t.l.style.opacity = t.c.style.opacity = 0; }
    jump = false; F.fall.value = small && active.id !== 'hero' ? .64 : 0; { const E = (active.w?.expo ?? 1.2); F.expo.value += (E - F.expo.value) * e; } F.veil.value = active.id === 'hero' ? 1 - .86 * seg(active.p, .42, .85) : 1; F.bloom.value = active.light ? .25 : .5;
    const first = active.id === 'hero' && active.p < .55 && ptr.seen && !coarse && document.body.classList.contains('ready'), want = (lens.user ?? first) && !ptr.inCard && views.length ? 1 : 0; lens.a += (want - lens.a) * (1 - Math.exp(-dt * 7)); if (lens.a < .004) lens.a = 0;
    if (coarse && !ptr.touched) { ptr.x = vw / 2; ptr.y = vh * .31; } const le = 1 - Math.exp(-dt * 13); ptr.sx += (ptr.x - ptr.sx) * le; ptr.sy += (ptr.y - ptr.sy) * le;
    const hy = 34, hc = (bot && bot.r.top < hy ? bot : top).c; head.classList.toggle('dark', hc.light); if (cur !== active.id) { cur = active.id; $$('nav a').forEach(a => a.getAttribute('href') === '#' + cur ? a.setAttribute('aria-current', 'true') : a.removeAttribute('aria-current')); }
    stage.render(views, { x: ptr.sx, y: ptr.sy, r: Math.min(vw, vh) * (small ? .27 : .19), a: lens.a }, T % 1000);
  }
  let cur = '', jump = false; if (coarse) addEventListener('touchmove', e => { if (!lens.user) return; ptr.touched = true; ptr.x = e.touches[0].clientX; ptr.y = e.touches[0].clientY - 30; }, { passive: true });
  const make = async c => { const m = MOD[c.id]; if (!m || c.w) return; const P = {}; await Promise.all(m.packs.map(async k => P[k] = await loadPack(k))); const w = m.build(stage, P); if (c.id === 'veneers') w.shade = +$('input', shade).value; w.frame(0, innerWidth, stage.h, { x: 0, y: 0 }); w.update(0, .016, 0, { ...ctx, still: true }); try { stage.r.setRenderTarget(stage.main); await stage.r.compileAsync(w.scene, w.camera); } catch { } if (c.id === 'hero') { const u = w.update; let f = 1; w.update = (...a) => { if (f) { f = 0; } u(...a); }; } c.w = w; if (w.end) by('about').w = w.end; };
  (async () => {
    const pc = $('#load span'), fonts = document.fonts.load('500 560px "Bodoni Moda"', 'Open wide.'); let k = 0; const tick = q => q.then(v => { k++; pc.textContent = Math.round(k / 4 * 100) + '%'; return v; });
    try { await Promise.all([tick(fonts), tick(loadPack('teeth')), tick(loadPack('arches'))]); const h = CH[0]; await tick(make(h)); }
    catch (e) { console.error(e); document.body.classList.add('flat'); return; }
    document.body.classList.add('ready'); requestAnimationFrame(frame);
    const want = CH.find(c => '#' + c.id === location.hash); if (want) { want.el.scrollIntoView({ behavior: 'instant' }); await make(want); jump = true; }
    for (const c of CH) { await make(c).catch(e => console.error(c.id, e)); await new Promise(r => setTimeout(r, 60)); } document.body.classList.add('all');
  })();
  // test hook: openWide.go('sinus', 3)
  window.openWide = { step(s) { let t = last; for (let i = 0; i < s * 20; i++) frame(t += 50, true); }, CH, stage, lens: setLens, ptr, go(id, p) { document.documentElement.style.scrollBehavior = 'auto'; const c = by(id), i = Math.floor(p), f = p - i, vh = stage.h, sm = innerWidth < 821, y = s => { const r = s.getBoundingClientRect(); return scrollY + (sm ? r.bottom - vh * .3 : r.top + r.height / 2); }, a = y(c.steps[i]), b = c.steps[i + 1] ? y(c.steps[i + 1]) : a; scrollTo(0, lerp(a, b, f) - vh * (sm ? .62 : .5)); jump = true; c.p = p; } };
}
