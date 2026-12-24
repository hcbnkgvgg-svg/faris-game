// يبني هندسة الحارة كاملة بالكود. نفس الملف يشتغل في المتصفح وفي أداة خبز الإضاءة (node).
(function (root) {
'use strict';
const TAU = Math.PI * 2;
const PLASTER = 0, STONE = 1, WOOD = 2, LATTICE = 3, TILE = 4, CLOTH = 5, BARK = 6, CLAY = 7, METAL = 8, LEAF = 9;
const SIZE = [3.2, 2, 1, 0.6, 1.0, 1, 1.2, 1, 1, 0.3]; // متر لكل تكرار
const GLOW = 255;

// الأماكن اللي يقدر اللاعب يمشي فيها [x0,x1,z0,z1]
const WALK = [[-16, 16, -13, 13], [-10, -6, -30, -13], [-10, 42, -34, -30], [38, 42, -30, -9], [32, 50, -9, 9], [16, 32, -2, 2], [2, 6, 13, 22]];
// المباني [x0,x1,z0,z1,ارتفاع,لون]
const T = [[1.04, 1.03, 1.0], [1, .95, .87], [.98, .9, .83], [.9, .97, 1.0], [1.02, .99, .92], [.96, .92, .87]];
const BLD = [
  [-6, 5, -22, -13, 9.6, 0], [5, 16, -22, -13, 8.2, 1], [16, 22, -22, -13, 9, 4], [-6, 8, -30, -22, 11, 2], [8, 22, -30, -22, 8.4, 3], [22, 38, -30, -13, 10, 1],
  [16, 32, -13, -2, 8.8, 4], [32, 38, -13, -9, 7.6, 2], [42, 54, -38, -9, 9.2, 0], [50, 59, -9, 9, 10.4, 1], [32, 59, 9, 19, 8.6, 5], [16, 32, 2, 13, 8, 2],
  [-16, -6, 13, 23, 8.6, 4], [-6, 2, 13, 24, 11, 1], [2, 6, 22, 30, 7.4, 0], [6, 16, 13, 24, 8.2, 3], [16, 32, 13, 23, 9.4, 0],
  [-27, -16, -13, -1, 10.6, 0], [-27, -16, -1, 13, 9.2, 5], [-27, -16, 13, 23, 7.8, 1], [-24, -10, -34, -13, 8.8, 2],
  [-24, -4, -44, -34, 9.4, 1], [-4, 12, -44, -34, 11, 0], [12, 28, -44, -34, 8.2, 4], [28, 42, -44, -34, 10.2, 2]];
// الجسور (السباط) فوق الأزقة [x0,x1,z0,z1,y0,h,axis] axis = اتجاه المشي
const BRIDGE = [[16, 20.5, -2, 2, 4.2, 8.8, 'x', 4], [27, 30, -2, 2, 4.4, 7.6, 'x', 2], [-10, -6, -21, -16.5, 4.0, 8.6, 'z', 2], [14, 18, -34, -30, 4.2, 8.0, 'x', 3], [38, 42, -22, -18, 4.2, 8.4, 'z', 1]];

function build() {
  let seed = 7; const R = () => { seed = (seed * 1664525 + 1013904223) >>> 0; return seed / 4294967296; }; const rr = (a, b) => a + (b - a) * R();
  const mk = () => ({ P: [], N: [], U: [], L: [], C: [], F: [], I: [] });
  const solid = mk(), soft = mk(); let G = solid;        // soft = وجهين (ورق وقماش)
  const colliders = [], lamps = [], light = { glow: [] };
  // ---- إطار التحويل
  let M = [0, 0, 0, 1, 0]; const st = [];
  const push = (x, y, z, a = 0) => { st.push(M); const [ox, oy, oz, c, s] = M, ca = Math.cos(a), sa = Math.sin(a); M = [ox + x * c + z * s, oy + y, oz - x * s + z * c, c * ca - s * sa, s * ca + c * sa]; };
  const pop = () => { M = st.pop(); };
  const at = (x, y, z, a, f) => { push(x, y, z, a); f(); pop(); };
  const world = (x, z) => [M[0] + x * M[3] + z * M[4], M[2] - x * M[4] + z * M[3]];
  const vert = (p, n, u, v, l, c, f) => { const [ox, oy, oz, ca, sa] = M; G.P.push(ox + p[0] * ca + p[2] * sa, oy + p[1], oz - p[0] * sa + p[2] * ca); G.N.push(n[0] * ca + n[2] * sa, n[1], -n[0] * sa + n[2] * ca); G.U.push(u, v); G.L.push(l); G.C.push(c[0], c[1], c[2]); G.F.push(f); return G.L.length - 1; };
  const sub = (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]], len = a => Math.hypot(a[0], a[1], a[2]);
  const cross = (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
  const nz = a => { const l = len(a) || 1; return [a[0] / l, a[1] / l, a[2] / l]; };
  const W = [1, 1, 1];
  // رباعي a,b,c,d عكس عقارب الساعة من الخارج. يتقسم لمربعات صغيرة عشان خبز الإضاءة
  function quad(a, b, c, d, l, col = W, o = {}) {
    const e1 = sub(b, a), e2 = sub(d, a), lu = Math.max(len(e1), len(sub(c, d))), lv = Math.max(len(e2), len(sub(c, b)));
    const n = o.n || nz(cross(sub(c, a), sub(d, b))), t = o.t || .8, nu = Math.max(1, Math.ceil(lu / t - .01)), nv = Math.max(1, Math.ceil(lv / t - .01)), s = SIZE[l] * (o.s || 1), f = o.f || 0;
    let u0 = o.u || 0, v0 = o.v || 0; const base = G.L.length;
    for (let j = 0; j <= nv; j++) for (let i = 0; i <= nu; i++) {
      const u = i / nu, v = j / nv, p = [0, 1, 2].map(k => (a[k] * (1 - u) + b[k] * u) * (1 - v) + (d[k] * (1 - u) + c[k] * u) * v);
      const nn = o.ns ? nz([0, 1, 2].map(k => { const q = o.ns[0][k] * (1 - u) + o.ns[1][k] * u; return o.ns[2] ? q * (1 - v) + (o.ns[3][k] * (1 - u) + o.ns[2][k] * u) * v : q; })) : n;
      let U = (u0 + u * lu) / s, V = (v0 - v * lv) / s; if (o.rot) [U, V] = [V, U];
      vert(p, nn, U, V, l, col, f);
    }
    for (let j = 0; j < nv; j++) for (let i = 0; i < nu; i++) { const k = base + j * (nu + 1) + i, m = k + nu + 1; G.I.push(k, k + 1, m + 1, k, m + 1, m); }
  }
  // صندوق بحواف مشطوفة
  function box(cx, cy, cz, sx, sy, sz, l, col = W, o = {}) {
    const b = o.b === undefined && Math.min(sx, sy, sz) < .115 ? 0 : Math.min(o.b === undefined ? .02 : o.b, sx * .3, sy * .3, sz * .3), x = sx / 2, y = sy / 2, z = sz / 2, skip = o.skip || '', u = R() * 3, v = R() * 3;
    const q = (a, bb, c, d) => { const A = p => [cx + p[0], cy + p[1], cz + p[2]]; const w = len(sub(bb, a)), h = len(sub(d, a)); quad(A(a), A(bb), A(c), A(d), l, col, { u, v, t: o.t || 1.2, f: o.f, s: o.s, rot: l === WOOD && w > h }); };
    const X = x - b, Y = y - b, Z = z - b;
    if (!skip.includes('f')) q([-X, -Y, z], [X, -Y, z], [X, Y, z], [-X, Y, z]);
    if (!skip.includes('k')) q([X, -Y, -z], [-X, -Y, -z], [-X, Y, -z], [X, Y, -z]);
    if (!skip.includes('r')) q([x, -Y, Z], [x, -Y, -Z], [x, Y, -Z], [x, Y, Z]);
    if (!skip.includes('l')) q([-x, -Y, -Z], [-x, -Y, Z], [-x, Y, Z], [-x, Y, -Z]);
    if (!skip.includes('t')) q([-X, y, Z], [X, y, Z], [X, y, -Z], [-X, y, -Z]);
    if (!skip.includes('b')) q([-X, -y, -Z], [X, -y, -Z], [X, -y, Z], [-X, -y, Z]);
    if (b > 0) {
      for (const s of [1, -1]) for (const e of [1, -1]) {
        const fl = (p, r, c, d) => (s * e > 0 ? q(p, r, c, d) : q(r, p, d, c));
        fl([s * X, -Y, e * z], [s * x, -Y, e * Z], [s * x, Y, e * Z], [s * X, Y, e * z]);
        fl([-X, s * Y, e * z], [X, s * Y, e * z], [X, s * y, e * Z], [-X, s * y, e * Z]);
        fl([s * x, e * Y, Z], [s * x, e * Y, -Z], [s * X, e * y, -Z], [s * X, e * y, Z]);
      }
    }
  }
  // جسم دوران: prof = [[نصف القطر, الارتفاع]...] من تحت لفوق
  function lathe(prof, seg, l, col = W, o = {}) {
    const sn = o.sm && prof.map((p, j) => { const a = prof[Math.max(0, j - 1)], b = prof[Math.min(prof.length - 1, j + 1)], L = Math.hypot(b[0] - a[0], b[1] - a[1]); return [(b[1] - a[1]) / L, (a[0] - b[0]) / L]; });
    let v = 0; for (let j = 0; j < prof.length - 1; j++) {
      const [r0, y0] = prof[j], [r1, y1] = prof[j + 1], sl = Math.hypot(r1 - r0, y1 - y0), ny = (r0 - r1) / (sl || 1), nr = (y1 - y0) / (sl || 1); if (sl < 1e-4) continue;
      const R0 = Math.max(r0, r1);
      for (let i = 0; i < seg; i++) {
        const a = i / seg * TAU, b = (i + 1) / seg * TAU, h = (a + b) / 2, S = Math.sin, C = Math.cos;
        const na = o.flat ? [S(h) * nr, ny, C(h) * nr] : [S(a) * nr, ny, C(a) * nr], nb = o.flat ? na : [S(b) * nr, ny, C(b) * nr];
        quad([S(a) * r0, y0, C(a) * r0], [S(b) * r0, y0, C(b) * r0], [S(b) * r1, y1, C(b) * r1], [S(a) * r1, y1, C(a) * r1], l, col, { ns: sn ? [[S(a) * sn[j][0], sn[j][1], C(a) * sn[j][0]], [S(b) * sn[j][0], sn[j][1], C(b) * sn[j][0]], [S(b) * sn[j + 1][0], sn[j + 1][1], C(b) * sn[j + 1][0]], [S(a) * sn[j + 1][0], sn[j + 1][1], C(a) * sn[j + 1][0]]] : [na, nb], u: a * R0, v: -v, t: o.t || 1.5, f: o.f, s: o.s });
      } v += sl;
    }
  }
  const cyl = (r, h, seg, l, c, o) => lathe([[r, 0], [r, h], [0, h]], seg, l, c, o);
  // ---- أقواس وفتحات
  function curve(w, k = .35, n = 7, rise) { // قوس مدبب، نقاط من اليسار لليمين
    const hw = w / 2, a1 = Math.acos(k / (1 + k)), out = []; const pk = Math.sqrt(1 + 2 * k), sc = rise ? rise / (hw * pk) : 1;
    for (let i = 0; i <= n; i++) { const a = a1 * i / n; out.push([(k - (1 + k) * Math.cos(a)) * hw, (1 + k) * Math.sin(a) * hw * sc]); }
    for (let i = n - 1; i >= 0; i--) out.push([-out[i][0], out[i][1]]); return out;
  }
  // فتحة: {x,y,w,h,arch,rise}. h للقمة
  function path(o) { if (!o.arch) return [[o.x - o.w / 2, o.y], [o.x - o.w / 2, o.y + o.h], [o.x + o.w / 2, o.y + o.h], [o.x + o.w / 2, o.y]]; const c = curve(o.w, o.k, 7, o.rise), top = c[7][1], sp = o.y + o.h - top; return [[o.x - o.w / 2, o.y], ...c.map(p => [o.x + p[0], sp + p[1]]), [o.x + o.w / 2, o.y]]; }
  function wall(w, h, ops, l, col, o = {}) {
    const y0 = o.y0 || 0, z = o.z || 0, uq = a => [...new Set(a.map(v => +v.toFixed(3)))].sort((a, b) => a - b);
    const xs = uq([0, w, ...ops.flatMap(p => [p.x - p.w / 2, p.x + p.w / 2])]), ys = uq([y0, h, ...ops.flatMap(p => [p.y, p.y + p.h])]);
    for (let j = 0; j < ys.length - 1; j++) for (let i = 0; i < xs.length - 1; i++) {
      const X = (xs[i] + xs[i + 1]) / 2, Y = (ys[j] + ys[j + 1]) / 2; if (ops.some(p => Math.abs(X - p.x) < p.w / 2 && Y > p.y && Y < p.y + p.h)) continue;
      quad([xs[i], ys[j], z], [xs[i + 1], ys[j], z], [xs[i + 1], ys[j + 1], z], [xs[i], ys[j + 1], z], l, col, { u: xs[i] + (o.u || 0), v: -ys[j], t: o.t });
    }
    for (const p of ops) {
      const pt = path(p), d = p.d || .3, T2 = p.y + p.h, L = p.rl === undefined ? l : p.rl;
      if (p.arch) for (let i = 1; i < pt.length - 2; i++) { const a = pt[i], b = pt[i + 1]; if (T2 - a[1] > .001 || T2 - b[1] > .001) quad([a[0], a[1], z], [b[0], b[1], z], [b[0], T2, z], [a[0], T2, z], l, col, { u: a[0] + (o.u || 0), v: -Math.min(a[1], b[1]) }); }
      let run = 0; for (let i = 0; i < pt.length - 1; i++) { const a = pt[i], b = pt[i + 1]; quad([a[0], a[1], z], [a[0], a[1], z - d], [b[0], b[1], z - d], [b[0], b[1], z], L, col, { v: -run, u: 0 }); run += Math.hypot(b[0] - a[0], b[1] - a[1]); }
      if (p.y > y0 + .01) quad([p.x - p.w / 2, p.y, z - d], [p.x - p.w / 2, p.y, z], [p.x + p.w / 2, p.y, z], [p.x + p.w / 2, p.y, z - d], L, col, { n: [0, 1, 0] });
    }
  }
  // تعبئة خلف الفتحة (باب أو مشربية)
  function fill(p, z, l, col, o = {}) {
    const pt = path(p), xs = p.arch ? pt.slice(1, -1) : [pt[1], pt[2]];
    for (let i = 0; i < xs.length - 1; i++) { const a = xs[i], b = xs[i + 1]; if (b[0] - a[0] < .001) continue; quad([a[0], p.y, z], [b[0], p.y, z], [b[0], b[1], z], [a[0], a[1], z], l, col, { u: a[0] - p.x, v: -p.y, n: [0, 0, 1], f: o.f, t: 3 }); }
  }
  // إطار بارز يمشي مع حد الفتحة
  function trim(p, wd, dp, l, col, z = 0, legs = true) {
    let pt = path(p); if (!legs) pt = pt.slice(1, -1); const n = pt.length, off = [];
    for (let i = 0; i < n; i++) { const a = pt[Math.max(0, i - 1)], b = pt[Math.min(n - 1, i + 1)]; let dx = b[0] - a[0], dy = b[1] - a[1], L = Math.hypot(dx, dy); let nx = -dy / L, ny = dx / L; if (!p.arch && (i === 1 || i === 2)) { nx *= 1.414; ny *= 1.414; } if (i === 0 && legs) { nx = -1; ny = 0; } if (i === n - 1 && legs) { nx = 1; ny = 0; } off.push([pt[i][0] + nx * wd, pt[i][1] + ny * wd]); }
    let run = 0; for (let i = 0; i < n - 1; i++) {
      const a = pt[i], b = pt[i + 1], A = off[i], B = off[i + 1], s = Math.hypot(b[0] - a[0], b[1] - a[1]), z1 = z + dp, o = { rot: l !== WOOD, t: .8, u: 0, v: -run };
      quad([A[0], A[1], z1], [a[0], a[1], z1], [b[0], b[1], z1], [B[0], B[1], z1], l, col, { ...o, n: [0, 0, 1] });
      quad([A[0], A[1], z], [A[0], A[1], z1], [B[0], B[1], z1], [B[0], B[1], z], l, col, o); quad([a[0], a[1], z1], [a[0], a[1], z], [b[0], b[1], z], [b[0], b[1], z1], l, col, o); run += s;
    }
  }
  const WD = [1, .95, .9], DARK = [.55, .5, .48], ST = [1, 1, 1], BLUE = [.35, .62, .8], TEAL = [.42, .75, .68];
  const PAINT = [WD, WD, [.5, .8, .95], [.55, .85, .72], DARK];
  function door(x, w, h, col) {
    const p = { x, y: 0, w, h, arch: 1, d: .38, rl: STONE }; const z = -.32, c = path(p), sp = h - curve(w, .35, 7)[7][1];
    fill(p, z, WOOD, col); trim(p, .2, .07, STONE, ST);
    for (const s of [-1, 1]) { box(x + s * w * .25, .28, z + .02, w * .4, .4, .05, WOOD, col); box(x + s * w * .25, .95, z + .02, w * .4, .7, .05, WOOD, col); box(x + s * w * .25, .95, z + .05, w * .22, .42, .04, WOOD, col); box(x + s * w * .25, 1.68, z + .02, w * .4, .55, .05, WOOD, col); for (let i = 0; i < 3; i++) for (let j = 0; j < 2; j++) box(x + s * w * (.12 + i * .13), .56 + j * .8, z + .03, .05, .05, .05, METAL, W, { b: 0, skip: 'k' }); box(x + s * .1, 1.2, z + .07, .05, .16, .05, METAL); }
    box(x, sp, z + .05, w, .13, .1, WOOD, DARK); box(x, h * .4, z + .04, .07, h * .8, .07, WOOD, DARK); fill({ ...p, y: sp + .06, h: h - sp - .06 }, z + .03, LATTICE, W);
    box(x, .07, .22, w + .5, .14, .62, STONE, ST); return p;
  }
  function window1(x, y, w, h, col, o = {}) { // شباك بقوس ومشربية ودرفات
    const p = { x, y, w, h, arch: 1, d: .26 }; fill(p, -.2, LATTICE, W); trim(p, .13, .05, o.wood ? WOOD : STONE, o.wood ? col : ST); box(x, y - .06, .06, w + .4, .12, .22, STONE, ST);
    box(x, y + h * .42, -.17, .05, h * .84, .05, WOOD, col); box(x, y + h * .45, -.17, w, .05, .05, WOOD, col);
    if (o.shut) { const sh = h - curve(w)[7][1]; for (const s of [-1, 1]) at(x + s * (w / 2 + .1), y, .06, s * .35, () => { box(s * w * .24, sh / 2, .02, w * .47, sh, .045, WOOD, col); for (let i = 0; i < 6; i++) box(s * w * .24, sh * (.12 + i * .15), .055, w * .36, .05, .03, WOOD, col, { b: .008 }); }); }
    return p;
  }
  function rawshan(x, y, w, h, d, col) { // الروشان الحجازي
    at(x, y, 0, 0, () => {
      for (const s of [-.4, 0, .4]) if (w > 1.5 || s) { box(s * w, -.18, d * .32, .13, .36, d * .64, WOOD, DARK); box(s * w, -.42, d * .16, .12, .26, d * .32, WOOD, DARK); }
      box(0, .05, d / 2, w + .1, .12, d + .1, WOOD, col); box(0, .15, d / 2, w + .02, .1, d + .02, WOOD, DARK);
      const n = Math.max(2, Math.round(w / .62)), lo = .2, mid = .95, hi = h - .5;
      box(0, (lo + mid) / 2, d / 2, w - .08, mid - lo, d - .04, WOOD, col, { skip: 'k' });
      for (let i = 0; i <= n; i++) box(-w / 2 + .05 + (w - .1) * i / n, (lo + hi) / 2, d - .035, .085, hi - lo, .085, WOOD, col);
      for (let i = 0; i < n; i++) { const cx = -w / 2 + .05 + (w - .1) * (i + .5) / n, pw = (w - .1) / n - .09; box(cx, (lo + mid) / 2, d - .01, pw - .1, mid - lo - .2, .05, WOOD, col); box(cx, (lo + mid) / 2, d + .02, pw - .26, mid - lo - .36, .04, WOOD, DARK); quad([cx - pw / 2, mid, d - .06], [cx + pw / 2, mid, d - .06], [cx + pw / 2, hi, d - .06], [cx - pw / 2, hi, d - .06], LATTICE, W, { u: cx }); }
      for (const s of [1, -1]) { const X = s * (w / 2 - .05), a = [X, mid, s > 0 ? d - .06 : 0], b = [X, mid, s > 0 ? 0 : d - .06]; quad(a, b, [b[0], hi, b[2]], [a[0], hi, a[2]], LATTICE); }
      for (const yy of [mid, (mid + hi) / 2 + .1, hi]) box(0, yy, d / 2, w + .02, .075, d + .02, WOOD, col);
      box(0, hi + .16, d / 2, w - .02, .26, d - .02, WOOD, DARK); for (let i = 0; i < n * 2; i++) box(-w / 2 + (i + .5) * w / n / 2, hi + .15, d, w / n / 2 - .06, .15, .03, WOOD, col);
      box(0, hi + .33, d / 2 + .04, w + .16, .1, d + .12, WOOD, col); box(0, hi + .43, d / 2 + .08, w + .3, .1, d + .2, WOOD, DARK);
      for (let i = 0; i < n * 2; i++) box(-w / 2 + (i + .5) * w / n / 2, hi + .54, d + .13, .14, .16, .05, WOOD, col, { b: 0 });
    });
  }
  function lanternBody(s = 1) { // فانوس معلق، أصله من فوق
    box(0, -.02 * s, 0, .05 * s, .04 * s, .05 * s, METAL); lathe([[.17 * s, -.14 * s], [.05 * s, -.03 * s], [0, -.02 * s]], 6, METAL, W, { flat: 1 });
    lathe([[.1 * s, -.46 * s], [.13 * s, -.16 * s]], 6, CLOTH, [1, .82, .5], { flat: 1, f: GLOW }); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; box(Math.sin(a) * .125 * s, -.31 * s, Math.cos(a) * .125 * s, .022 * s, .32 * s, .022 * s, METAL, W, { b: 0 }); }
    lathe([[0, -.55 * s], [.06 * s, -.52 * s], [.12 * s, -.47 * s], [.12 * s, -.44 * s]], 6, METAL, W, { flat: 1 });
  }
  function addLamp(x, y, z, p = 1) { const w = world(x, z); lamps.push([w[0], M[1] + y, w[1], p]); }
  function wallLantern(x, y) { at(x, y, 0, 0, () => { box(0, 0, .02, .1, .3, .04, METAL); box(0, .1, .26, .035, .035, .5, METAL); box(0, -.02, .14, .03, .03, .3, METAL); at(0, .08, .48, 0, () => lanternBody(1)); addLamp(0, -.2, .6, 1); }); }
  // ---- نبات
  function leaf(x, y, z, s, col, flag, up = .3) { const a = R() * TAU, b = rr(-.9, .9), n = nz([Math.sin(a) * Math.cos(b), up + Math.sin(b) * .8, Math.cos(a) * Math.cos(b)]); let t = nz(cross(n, [R() - .5, R() - .5, R() - .5])); const q = cross(n, t), w = s * .42; const k = G.L.length; const pt = [[-1, 0], [0, -1], [1, 0], [0, 1]]; pt.forEach(([i, j]) => vert([x + t[0] * i * s + q[0] * j * w, y + t[1] * i * s + q[1] * j * w, z + t[2] * i * s + q[2] * j * w], n, .5 + j * .5, .5 + i * .5, LEAF, col, flag)); G.I.push(k, k + 1, k + 2, k, k + 2, k + 3); }
  const vary = (c, v) => { const k = 1 + rr(-v, v), h = rr(-v, v) * .3; return [c[0] * k + h * .3, c[1] * k, c[2] * k - h * .1]; };
  function blob(cx, cy, cz, rx, ry, rz, n, cols, s, flag = 50) { G = soft; for (let i = 0; i < n; i++) { const a = R() * TAU, u = rr(-1, 1), r = Math.pow(R(), .35), q = Math.sqrt(1 - u * u), sh = .55 + .45 * r; const c = vary(cols[Math.floor(R() * cols.length)], .22); leaf(cx + Math.cos(a) * q * r * rx, cy + u * r * ry, cz + Math.sin(a) * q * r * rz, s * rr(.7, 1.3), c.map(v => v * sh), flag); } G = solid; }
  const GRN = [[.2, .36, .1], [.26, .42, .13], [.15, .29, .09]], PINK = [[.86, .1, .36], [.95, .2, .48], [.72, .06, .32]];
  function bougain(w, y, drop) { // جهنمية تتدلى من أعلى الجدار
    for (let i = 0; i < 5; i++) { const t = R(), x = (t - .5) * w, dd = drop * (1 - Math.abs(t - .5) * 1.3) * rr(.5, 1); for (let j = 0; j < 4; j++) { const yy = y - dd * j / 4, s = .55 - j * .08; blob(x + rr(-.2, .2), yy, .2, s, .42, .26, 80, GRN, .075, 35); blob(x + rr(-.2, .2), yy, .28, s, .42, .26, 100, PINK, .06, 45); } }
  }
  function palm(h, lean) {
    const pt = t => [Math.sin(lean) * t * t * h * .22, t * h, Math.cos(lean) * t * t * h * .1], S = 9, N = 18;
    for (let j = 0; j < N; j++) { const a = pt(j / N), b = pt((j + 1) / N), r = .2 - .05 * j / N + (j === 0 ? .06 : 0); for (let i = 0; i < S; i++) { const p = i / S * TAU, q = (i + 1) / S * TAU, C = Math.cos, Q = Math.sin, r0 = r * .97, r1 = r * 1.04; quad([a[0] + Q(p) * r0, a[1], a[2] + C(p) * r0], [a[0] + Q(q) * r0, a[1], a[2] + C(q) * r0], [b[0] + Q(q) * r1, b[1], b[2] + C(q) * r1], [b[0] + Q(p) * r1, b[1], b[2] + C(p) * r1], BARK, W, { ns: [[Q(p), -.1, C(p)], [Q(q), -.1, C(q)]], u: p * .2, v: -j * h / N }); } }
    const top = pt(1); G = soft;
    for (let i = 0; i < 30; i++) {
      const a = i * 2.39996, el = 1.25 - i / 30 * 1.75, L = rr(2.3, 3.1), dry = i > 25, dir = [Math.sin(a), Math.cos(a)], sd = [Math.cos(a), -Math.sin(a)]; let p = [top[0], top[1] + .05, top[2]], e = el; const n = 24;
      for (let j = 0; j < n; j++) {
        const s = L / n, q = [p[0] + dir[0] * Math.cos(e) * s, p[1] + Math.sin(e) * s, p[2] + dir[1] * Math.cos(e) * s], w = .035 * (1 - j / n) + .008; e -= .042 + j * .0026;
        const c = dry ? [.55, .42, .2] : vary([.24, .37, .13], .15), fl = Math.min(110, 10 + j * 5);
        const k = G.L.length; for (const [g, m] of [[p, -1], [p, 1], [q, 1], [q, -1]]) vert([g[0] + sd[0] * w * m, g[1], g[2] + sd[1] * w * m], [0, 1, 0], .5, 0, LEAF, dry ? c : [.42, .45, .2], fl); G.I.push(k, k + 1, k + 2, k, k + 2, k + 3);
        if (j > 2) for (const m of [-1, 1]) { const ll = .62 * Math.sin(Math.PI * Math.min(1, .16 + j / n * .86)) + .1, tx = [sd[0] * m * .8 + dir[0] * .6, .28 - j * .022, sd[1] * m * .8 + dir[1] * .6], e2 = [q[0] + tx[0] * ll, q[1] + tx[1] * ll, q[2] + tx[2] * ll], ww = .024; const nn = nz([-sd[0] * m * .35, 1, -sd[1] * m * .35]), k2 = G.L.length; const md = [p[0] + tx[0] * ll * .5, p[1] + tx[1] * ll * .5 + .01, p[2] + tx[2] * ll * .5]; vert(p, nn, .5, 1, LEAF, c, fl); vert([md[0] + dir[0] * ww, md[1], md[2] + dir[1] * ww], nn, .9, .5, LEAF, c, fl + 8); vert(e2, nn, .5, 0, LEAF, c, fl + 18); vert([md[0] - dir[0] * ww, md[1], md[2] - dir[1] * ww], nn, .1, .5, LEAF, c, fl + 8); G.I.push(k2, k2 + 1, k2 + 2, k2, k2 + 2, k2 + 3); }
        p = q;
      }
    }
    G = solid; for (let i = 0; i < 16; i++) { const a = i * 2.4; at(top[0], top[1] - .25, top[2], a, () => box(0, .05, .15, .07, .4, .06, BARK, [1, .9, .7])); }
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 1; for (let j = 0; j < 16; j++) at(top[0] + Math.sin(a) * .42 + rr(-.12, .12), top[1] - .35 - R() * .5, top[2] + Math.cos(a) * .42 + rr(-.12, .12), 0, () => box(0, 0, 0, .05, .075, .05, CLAY, [.62, .3, .16], { b: 0 })); }
  }
  function tube(a, b, r0, r1, seg, l, c) { const d = nz(sub(b, a)), s = nz(cross(d, Math.abs(d[1]) > .9 ? [1, 0, 0] : [0, 1, 0])), t = cross(s, d); const pt = (p, r, i) => { const an = i / seg * TAU, C = Math.cos(an), S = Math.sin(an); return [[p[0] + (s[0] * C + t[0] * S) * r, p[1] + (s[1] * C + t[1] * S) * r, p[2] + (s[2] * C + t[2] * S) * r], [s[0] * C + t[0] * S, s[1] * C + t[1] * S, s[2] * C + t[2] * S]]; }; for (let i = 0; i < seg; i++) { const A = pt(a, r0, i), B = pt(a, r0, i + 1), C = pt(b, r1, i + 1), D = pt(b, r1, i); quad(B[0], A[0], D[0], C[0], l, c, { ns: [B[1], A[1]], t: 1 }); } }
  function bigTree() { const rec = (p, d, L, r, n) => { const q = [p[0] + d[0] * L, p[1] + d[1] * L, p[2] + d[2] * L]; tube(p, q, r, r * .72, n > 2 ? 9 : 5, WOOD, [.92, .88, .8]); if (n <= 2) blob(q[0], q[1], q[2], .95, .6, .95, n ? 90 : 170, [[.24, .34, .16], [.31, .41, .2], [.18, .28, .12]], .085, 55); if (!n) return; const m = n > 3 ? 4 : 3; for (let i = 0; i < m; i++) { const a = i / m * TAU + R() * 1.3; rec(q, nz([d[0] * .6 + Math.sin(a) * .75, d[1] * .55 + .28, d[2] * .6 + Math.cos(a) * .75]), L * rr(.66, .84), r * .66, n - 1); } }; rec([0, 0, 0], [.08, 1, .04], 1.9, .34, 4); }
  // ---- أغراض
  function jar(s, c = W) { lathe([[.13, 0], [.24, .12], [.3, .34], [.26, .56], [.13, .7], [.11, .76], [.15, .82], [.13, .82], [.09, .74]].map(p => [p[0] * s, p[1] * s]), 16, CLAY, c, { t: 2, sm: 1 }); }
  function planter(w, h) { box(0, h / 2, w / 2 - .11, w, h, .22, STONE, ST); box(0, h / 2, -w / 2 + .11, w, h, .22, STONE, ST); box(w / 2 - .11, h / 2, 0, .22, h, w - .44, STONE, ST); box(-w / 2 + .11, h / 2, 0, .22, h, w - .44, STONE, ST); for (const a of [0, 1, 2, 3]) at(0, 0, 0, a * Math.PI / 2, () => { quad([-w / 2 + .1, .1, w / 2 + .004], [w / 2 - .1, .1, w / 2 + .004], [w / 2 - .1, h - .1, w / 2 + .004], [-w / 2 + .1, h - .1, w / 2 + .004], TILE); }); quad([-w / 2, h - .08, w / 2], [w / 2, h - .08, w / 2], [w / 2, h - .08, -w / 2], [-w / 2, h - .08, -w / 2], CLAY, [.32, .28, .25]); }
  function crate(w, h, d) { for (let i = 0; i < 3; i++) for (const s of [1, -1]) { box(0, h * (.18 + i * .32), s * d / 2, w, h * .24, .03, WOOD, [1.2, 1.1, .95]); box(s * w / 2, h * (.18 + i * .32), 0, .03, h * .24, d, WOOD, [1.2, 1.1, .95]); } for (const a of [1, -1]) for (const b of [1, -1]) box(a * (w / 2 - .03), h / 2, b * (d / 2 - .03), .05, h, .05, WOOD); box(0, .04, 0, w, .04, d, WOOD); }
  function fruit(w, h, d, c) { for (let i = 0; i < 40; i++) { const r = rr(.05, .066); at(rr(-.5, .5) * (w - .12), h + rr(-.07, .05), rr(-.5, .5) * (d - .12), 0, () => lathe([[r * .75, -r * .6], [r, .05 * r], [r * .68, r * .72], [.001, r]], 8, CLAY, vary(c, .15), { s: 3, sm: 1 })); } }
  function cloth(P0, P1, P2, P3, sag, c1, c2, flag = 30, stripes = 8) { G = soft; const nu = stripes * 2, nv = 10; const pos = (u, v) => { const p = [0, 1, 2].map(k => (P0[k] * (1 - u) + P1[k] * u) * (1 - v) + (P3[k] * (1 - u) + P2[k] * u) * v); p[1] -= sag * 4 * (u * (1 - u) * .5 + v * (1 - v) * .5) * (1 + .12 * Math.sin(u * 40)); return p; }; for (let i = 0; i < nu; i++) { const c = (i >> 1) % 2 ? c1 : c2; for (let j = 0; j < nv; j++) { const a = pos(i / nu, j / nv), b = pos((i + 1) / nu, j / nv), cc = pos((i + 1) / nu, (j + 1) / nv), d = pos(i / nu, (j + 1) / nv); const n = nz(cross(sub(cc, a), sub(d, b))); const k = G.L.length, e = (u, v) => Math.round(flag * Math.sin(Math.PI * u) * Math.sin(Math.PI * v)); vert(a, n, i / 8, j / 8, CLOTH, c, e(i / nu, j / nv)); vert(b, n, (i + 1) / 8, j / 8, CLOTH, c, e((i + 1) / nu, j / nv)); vert(cc, n, (i + 1) / 8, (j + 1) / 8, CLOTH, c, e((i + 1) / nu, (j + 1) / nv)); vert(d, n, i / 8, (j + 1) / 8, CLOTH, c, e(i / nu, (j + 1) / nv)); G.I.push(k, k + 1, k + 2, k, k + 2, k + 3); } } G = solid; }
  const collide = (x, z, hx, hz) => { const p = world(x, z), t = Math.abs(M[3]) > .5; colliders.push([p[0], p[1], t ? hx : hz, t ? hz : hx]); };
  const collideR = (x, z, r) => { const p = world(x, z); colliders.push([p[0], p[1], r]); };
  function stall(c1, goods) { const w = 3, d = 1.7; collide(0, 0, w / 2, d / 2); for (const a of [-1, 1]) { box(a * w / 2, 1.25, -d / 2, .09, 2.5, .09, WOOD); box(a * w / 2, 1.05, d / 2, .09, 2.1, .09, WOOD); box(a * w / 2, .4, 0, .07, .8, d * .8, WOOD, DARK); } box(0, .82, 0, w, .07, d, WOOD); box(0, .45, d / 2 - .06, w, .7, .05, WOOD, c1.map(v => v * .7 + .2)); box(0, 2.48, -d / 2, w + .2, .07, .07, WOOD); box(0, 2.1, d / 2, w + .2, .07, .07, WOOD); cloth([-w / 2 - .25, 2.03, d / 2 + .4], [w / 2 + .25, 2.03, d / 2 + .4], [w / 2 + .25, 2.56, -d / 2 - .1], [-w / 2 - .25, 2.56, -d / 2 - .1], .05, c1, [.95, .92, .84], 14, 9); for (let i = 0; i < 4; i++) at(-w / 2 + .42 + i * .72, .86, .1, 0, () => { crate(.62, .2, .95); fruit(.6, .19, .92, goods[i]); }); at(0, 2.35, 0, 0, () => { lanternBody(.9); addLamp(0, -.3, 0, .8); }); }
  function bench(w) { collide(0, 0, w / 2, .25); for (const s of [-1, 1]) box(s * (w / 2 - .25), .2, 0, .3, .4, .42, STONE, ST); box(0, .45, 0, w, .11, .52, STONE, ST, { b: .03 }); }
  function post() { collideR(0, 0, .2); lathe([[.24, 0], [.24, .1], [.17, .16], [.15, .5], [.09, .58], [.06, .7], [.05, 2.7], [.08, 2.74], [.05, 2.8], [.04, 3.05], [0, 3.1]], 12, METAL, [.62, .7, .72]); for (const s of [-1, 1]) { box(s * .24, 2.86, 0, .48, .035, .035, METAL, [.62, .7, .72]); at(s * .44, 2.84, 0, 0, () => lanternBody(1.1)); } addLamp(0, 2.55, 0, 1.6); }
  function carpet(w, d, c) { box(0, .012, 0, w, .016, d, CLOTH, c, { b: 0 }); box(0, .022, 0, w * .8, .008, d * .86, CLOTH, [.12, .16, .3], { b: 0 }); box(0, .028, 0, w * .66, .008, d * .74, CLOTH, c, { b: 0 }); for (let i = -2; i <= 2; i++) at(0, .034, i * d * .13, Math.PI / 4, () => box(0, 0, 0, d * .075, .006, d * .075, CLOTH, i % 2 ? [.9, .8, .55] : [.2, .4, .5], { b: 0 })); }
  function grass(x, z, n, sp) { G = soft; for (let i = 0; i < n; i++) { const gx = x + rr(-sp, sp), gz = z + rr(-sp, sp), a = R() * TAU, h = rr(.05, .17), w = .006, c = vary([.27, .38, .1], .25), lx = rr(-.06, .06), lz = rr(-.06, .06), k = G.L.length; vert([gx - Math.cos(a) * w, 0, gz - Math.sin(a) * w], [0, 1, 0], .4, 1, LEAF, c.map(v => v * .5), 0); vert([gx + Math.cos(a) * w, 0, gz + Math.sin(a) * w], [0, 1, 0], .6, 1, LEAF, c.map(v => v * .5), 0); vert([gx + lx, h, gz + lz], [0, 1, 0], .5, 0, LEAF, c, 12); G.I.push(k, k + 1, k + 2); } G = solid; }

  // ================= الواجهات =================
  const inR = (x, z, r) => x > r[0] && x < r[1] && z > r[2] && z < r[3];
  const inWalk = (x, z) => WALK.some(r => inR(x, z, r)), bAt = (x, z) => BLD.find(b => inR(x, z, b));
  function facade(w, h, tint, alley, west) {
    const g = west ? 5 : 3.7, c = tint, n = Math.max(1, Math.round(w / 3.1)), bw = w / n, ops = [], post2 = []; const paint = PAINT[Math.floor(R() * PAINT.length)], top = h - .85; let hasDoor = false;
    const blocked = (x, y) => { const p = world(x, .4); return BRIDGE.some(b => inR(p[0], p[1], [b[0] - .9, b[1] + .9, b[2] - .9, b[3] + .9]) && y > b[4] - .7); }; const under = x => { const p = world(x, .4); return BRIDGE.some(b => inR(p[0], p[1], [b[0], b[1], b[2], b[3]])); };
    for (let i = 0; i < n; i++) {
      const x = bw * (i + .5); if (bw > 1.7) { const k = R(); if (!under(x) && ((k < .5 && !hasDoor) || (n === 1 && w > 2.4))) { hasDoor = true; ops.push(door(x, Math.min(1.5, bw * .55), 2.75, paint)); if (bw > 2.6) wallLantern(x + 1.25, 2.55); } else if (k < .85) ops.push(window1(x, 1.35, .85, 1.5, paint, { shut: k > .55 && bw > 2.6, wood: 1 })); else { box(x, .22, .3, Math.min(1.7, bw * .7), .44, .5, STONE, ST); if (R() < .6) wallLantern(x, 2.6); } }
      for (let fl = 0; g + fl * 3.1 + 2.5 < top; fl++) { const y = g + fl * 3.1, q = R(); if (blocked(x, y + 2.4) || bw < 1.8) continue; if (q < (alley ? .34 : .58) && bw > 2.3) rawshan(x, y + .15, Math.min(2.2, bw * .72), 2.45, alley ? .55 : .8, paint); else if (bw > 2.4) for (const s of [-1, 1]) ops.push(window1(x + s * .62, y + .55, .78, 1.6, paint, { wood: q > .8 })); else ops.push(window1(x, y + .55, .8, 1.6, paint)); }
    }
    wall(w, h, ops, PLASTER, c, { u: R() * 9 });
    // قاعدة حجرية مقطوعة عند الأبواب
    let x0 = 0; for (const d of [...ops.filter(o => o.y === 0).sort((a, b) => a.x - b.x), { x: w + 1, w: 2 - .42 }]) { const x1 = Math.min(w, d.x - d.w / 2 - .21); if (x1 - x0 > .05) box((x0 + x1) / 2, .42, .035, x1 - x0, .84, .07, STONE, ST, { skip: 'k', b: .015 }); x0 = d.x + d.w / 2 + .21; }
    box(w / 2, g - .12, .045, w, .16, .09, STONE, ST, { skip: 'k' }); box(w / 2, h - 1, .06, w, .18, .12, STONE, ST, { skip: 'k' });
    for (let x = .35; x < w - .2; x += .62) if (!blocked(x, h - 1.3)) tube([x, h - 1.32, -.05], [x, h - 1.32, .34], .065, .06, 6, WOOD, DARK), box(x, h - 1.32, .34, .09, .09, .01, WOOD, WD, { b: 0 });
  }
  const FR = [[0, 1], [Math.PI / 2, 0], [Math.PI, 0], [-Math.PI / 2, 1]];
  BLD.forEach((b, bi) => {
    const [x0, x1, z0, z1, h, t] = b, tint = T[t], sides = [[x0, z1, 0, x1 - x0], [x1, z1, Math.PI / 2, z1 - z0], [x1, z0, Math.PI, x1 - x0], [x0, z0, -Math.PI / 2, z1 - z0]];
    sides.forEach(([ox, oz, a, w], si) => at(ox, 0, oz, a, () => {
      const cls = i => { const p = world(i * .5 + .25, .3); if (inWalk(p[0], p[1])) return 'w'; const n = bAt(p[0], p[1]); return n ? n : 'o'; }; const N = Math.round(w * 2); let s = 0;
      for (let i = 1; i <= N; i++) { const k = cls(s); if (i < N && cls(i) === k) continue; const a0 = s * .5, L = (i - s) * .5; s = i;
        at(a0, 0, 0, 0, () => { if (k === 'w') { const c = world(L / 2, .3), pl = inR(c[0], c[1], WALK[0]), ct = inR(c[0], c[1], WALK[4]); facade(L, h, tint, !(pl || ct), pl && c[0] < -15); } else if (k === 'o') wall(L, h, [], PLASTER, tint, { t: 2.5 }); else if (k[4] < h - .1) wall(L, h, [], PLASTER, tint, { y0: k[4] - .9, t: 1.6 }); }); }
      // درابزين السطح
      box(w / 2, h - .02, -.16, w, .1, .4, STONE, ST, { t: 2 }); quad([w - .3, h - .9, -.3], [.3, h - .9, -.3], [.3, h, -.3], [w - .3, h, -.3], PLASTER, tint, { t: 2 });
      if (bi % 3 !== 1) for (let x = .5; x < w - .3; x += .95) { box(x, h + .16, -.16, .5, .28, .24, PLASTER, tint); box(x, h + .38, -.16, .24, .2, .24, PLASTER, tint); }
    }));
    quad([x0, h - .85, z1], [x1, h - .85, z1], [x1, h - .85, z0], [x0, h - .85, z0], PLASTER, tint.map(v => v * .86), { t: 2 });
    const cx = (x0 + x1) / 2, cz = (z0 + z1) / 2; if (bi % 2 === 0 && x1 - x0 > 7) { box(cx - 1.5, h + .4, cz, 3, 2.5, 2.6, PLASTER, tint, { t: 1.2 }); box(cx - 1.5, h + 1.7, cz, 3.2, .12, 2.8, STONE); box(cx - .02, h + .1, cz, .08, 1.8, .9, WOOD, BLUE); }
    for (let i = 0; i < 3; i++) at(rr(x0 + 1, x1 - 1), h - .85, rr(z0 + 1, z1 - 1), 0, () => jar(rr(.9, 1.5)));
  });
  // ---- الجسور
  BRIDGE.forEach(([x0, x1, z0, z1, y0, h, ax, t]) => {
    const tint = T[t], X = ax === 'x', w = X ? z1 - z0 : x1 - x0, L = X ? x1 - x0 : z1 - z0, cx = (x0 + x1) / 2, cz = (z0 + z1) / 2;
    for (const s of [0, 1]) at(cx, 0, cz, (X ? Math.PI / 2 : 0) + s * Math.PI, () => at(-w / 2, 0, L / 2, 0, () => {
      const o = { x: w / 2, y: 0, w: w - .7, h: y0, arch: 1, rise: 1.55, d: .55, rl: STONE }, ops = [o]; if (h - y0 > 3.4) { ops.push(window1(w / 2 - .7, y0 + 1.1, .75, 1.6, TEAL, { wood: 1 }), window1(w / 2 + .7, y0 + 1.1, .75, 1.6, TEAL, { wood: 1 })); }
      wall(w, h, ops, PLASTER, tint); trim(o, .3, .06, STONE, ST); box(w / 2, y0 + .5, .05, w, .15, .1, STONE); box(w / 2, h, -.14, w, .12, .36, STONE); collide(.17, -.27, .17, .28); collide(w - .17, -.27, .17, .28);
      wall(w, y0 + .3, [{ ...o, d: .001 }], PLASTER, tint, { z: -.55 }); // ظهر القوس يتغطى بالسقف
      const back = L / 2; void back;
    }));
    at(cx, 0, cz, X ? Math.PI / 2 : 0, () => { quad([-w / 2, y0 + .16, -L / 2 + .5], [w / 2, y0 + .16, -L / 2 + .5], [w / 2, y0 + .16, L / 2 - .5], [-w / 2, y0 + .16, L / 2 - .5], WOOD, DARK); for (let z = -L / 2 + .85; z < L / 2 - .5; z += .55) box(0, y0 + .07, z, w, .18, .16, WOOD); quad([-w / 2, h - .3, L / 2], [w / 2, h - .3, L / 2], [w / 2, h - .3, -L / 2], [-w / 2, h - .3, -L / 2], PLASTER, tint, { t: 2 }); at(0, y0 - .3, 0, 0, () => { box(0, .16, 0, .02, .34, .02, METAL); lanternBody(1.3); addLamp(0, -.45, 0, 1.3); }); });
  });
  // ---- الرواق الغربي
  at(-13, 0, 12.6, Math.PI / 2, () => { // محور x يمشي باتجاه -z
    const w = 25.2, n = 7, bw = w / n, h = 5, ops = []; for (let i = 0; i < n; i++) ops.push({ x: bw * (i + .5), y: 0, w: bw - .62, h: 3.95, arch: 1, d: .52, rl: STONE });
    wall(w, h, ops, STONE, [1.02, 1, .96]); at(w, 0, -.52, Math.PI, () => wall(w, h, ops.map(o => ({ ...o, x: w - o.x, d: .001 })), PLASTER, T[0]));
    ops.forEach(o => { trim(o, .17, .07, STONE, [1.08, 1.04, .98], 0, false); trim(o, .15, .06, STONE, [1.08, 1.04, .98], -.6, false); });
    for (let i = 0; i <= n; i++) { const x = bw * i, cw = i % n ? .62 : .31, ox = i === 0 ? .155 : i === n ? w - .155 : x; box(ox, .2, -.26, cw + .16, .4, .7, STONE); box(ox, 1.92, -.26, cw + .14, .16, .68, STONE); collide(ox, -.26, cw / 2 + .06, .34); quad([ox - cw / 2 + .06, .5, .006], [ox + cw / 2 - .06, .5, .006], [ox + cw / 2 - .06, 1.75, .006], [ox - cw / 2 + .06, 1.75, .006], TILE, W); }
    for (const o of ops) at(o.x, 3.75, -1.7, 0, () => { box(0, .45, 0, .02, .9, .02, METAL); lanternBody(1.25); addLamp(0, -.4, 0, 1.1); });
    quad([0, 4.62, -3], [w, 4.62, -3], [w, 4.62, -.5], [0, 4.62, -.5], WOOD, DARK); for (let x = .4; x < w; x += .6) box(x, 4.52, -1.75, .15, .2, 2.5, WOOD);
    box(w / 2, h + .06, -1.4, w, .12, 3.1, STONE, ST); box(w / 2, h + .45, -.12, w, .7, .24, PLASTER, T[0]); box(w / 2, h + .84, -.12, w + .06, .1, .36, STONE);
    for (let i = 0; i < n; i++) quad([bw * i + .5, h + .2, .005], [bw * (i + 1) - .5, h + .2, .005], [bw * (i + 1) - .5, h + .7, .005], [bw * i + .5, h + .7, .005], TILE);
    for (const [e, a] of [[0, -Math.PI / 2], [w, Math.PI / 2]]) at(e, 0, a < 0 ? -3 : 0, a, () => { const o = { x: 1.5, y: 0, w: 1.9, h: 3.6, arch: 1, d: .3, rl: STONE }; wall(3, h, [o], PLASTER, T[0]); trim(o, .16, .05, STONE, ST); });
    at(5.3, h + .9, 0, 0, () => bougain(3.2, 0, 1.7)); at(20, h + .9, 0, 0, () => bougain(2.6, 0, 1.3));
  });
  // ---- النافورة
  const oct = (r, y0, r1, y1, l, c, o) => lathe([[r, y0], [r1, y1]], 8, l, c, { flat: 1, t: .8, ...o });
  at(0, 0, 0, Math.PI / 8, () => {
    oct(4.15, 0, 4.15, .1, STONE); oct(4.15, .1, 3.3, .1, STONE); // درجة
    oct(2.75, .1, 2.75, .2, STONE); oct(2.75, .2, 2.6, .26, STONE); oct(2.6, .26, 2.6, .7, TILE); oct(2.6, .7, 2.78, .74, STONE); oct(2.78, .74, 2.78, .84, STONE); oct(2.78, .84, 2.74, .87, STONE); oct(2.74, .87, 2.36, .87, STONE); oct(2.36, .87, 2.32, .84, STONE); oct(2.32, .84, 2.32, .15, TILE); oct(2.32, .2, 0, .2, TILE); oct(3.3, .1, 2.75, .1, STONE);
    for (let i = 0; i < 8; i++) at(0, 0, 0, (i + .5) / 8 * TAU + Math.PI / 8 * 0, () => { });
  });
  lathe([[.5, .2], [.5, .5], [.3, .62], [.2, .8], [.24, 1.0], [.17, 1.2], [.3, 1.36], [.95, 1.5], [1.12, 1.62], [1.14, 1.68], [1.06, 1.68], [.9, 1.58], [.2, 1.5]], 28, STONE, [1.05, 1.03, 1]);
  lathe([[.16, 1.5], [.13, 1.9], [.17, 2.0], [.11, 2.1], [.45, 2.24], [.56, 2.34], [.57, 2.39], [.51, 2.39], [.4, 2.32], [.1, 2.28]], 24, STONE, [1.05, 1.03, 1]); lathe([[.08, 2.25], [.06, 2.5], [.1, 2.58], [.04, 2.68], [0, 2.7]], 14, METAL);
  colliders.push([0, 0, 2.95]);
  // ---- حدود الرصف (شرائط حجر بين مناطق البلاط)
  const curb = (x0, z0, x1, z1) => { const X = Math.abs(x1 - x0) > Math.abs(z1 - z0), L = Math.abs(X ? x1 - x0 : z1 - z0), n = Math.max(1, Math.round(L / 1.1)); for (let i = 0; i < n; i++) { const t = (i + .5) / n, c = 1 + rr(-.1, .08); box(x0 + (x1 - x0) * t, -.02, z0 + (z1 - z0) * t, X ? L / n - .012 : .3, .07, X ? .3 : L / n - .012, STONE, [c, c, c], { b: .012, skip: 'b' }); } };
  for (const s of [-1, 1]) { curb(-12.6, s * 10, 13, s * 10); curb(13, s * 1.5, 13, s * 10); curb(-12.8 + .3, s * 1.5, -3.9, s * 1.5); curb(3.9, s * 1.5, 13, s * 1.5); curb(s * 1.5, 3.9, s * 1.5, 10); curb(s * 1.5, -3.9, s * 1.5, -10); }
  curb(16, -2, 16, 2); curb(32, -2, 32, 2); curb(-10, -13, -6, -13); curb(-10, -30, -6, -30); curb(38, -30, 42, -30); curb(38, -9, 42, -9); curb(2, 13, 6, 13);
  for (const s of [-1, 1]) { curb(35, s * 6, 47, s * 6); curb(41 + s * 6, -6, 41 + s * 6, 6); }
  // ---- نخيل وأحواض
  for (const [x, z, h, l] of [[-7.2, -6, 7.2, 1], [7.2, -6, 6.4, 2.5], [-7.2, 6, 6.6, 4], [7.2, 6, 7.6, 5.4]]) at(x, 0, z, 0, () => { planter(1.9, .55); collide(0, 0, .98, .98); at(0, .4, 0, 0, () => palm(h, l)); for (let i = 0; i < 6; i++) { const a = i / 6 * TAU; blob(Math.sin(a) * .55, .62, Math.cos(a) * .55, .27, .24, .27, 110, i % 2 ? GRN : [...GRN, [.95, .75, .2]], .045, 20); } });
  for (const [x, z, a] of [[-7.2, -3.9, 0], [7.2, -3.9, 0], [-7.2, 3.9, 0], [7.2, 3.9, 0], [10.6, 7.4, Math.PI / 2], [10.6, -7.6, Math.PI / 2]]) at(x, 0, z, a, () => bench(2));
  for (const [x, z] of [[-3.4, -9], [3.4, -9], [-3.4, 9], [3.4, 9], [12, -3.2], [12, 3.2]]) at(x, 0, z, x > 10 ? Math.PI / 2 : 0, post);
  // ---- السوق
  at(10.4, 0, -11.2, 0, () => stall([.62, .1, .1], [[.85, .32, .08], [.72, .1, .08], [.9, .7, .15], [.35, .5, .15]])); at(14.6, 0, -7.2, -Math.PI / 2, () => stall([.1, .3, .5], [[.9, .62, .2], [.55, .28, .12], [.8, .2, .12], [.42, .2, .3]])); at(14.7, 0, 7.4, -Math.PI / 2, () => stall([.12, .42, .36], [[.4, .52, .18], [.88, .4, .1], [.7, .12, .1], [.92, .75, .3]]));
  const cluster = (x, z, n) => at(x, 0, z, 0, () => { for (let i = 0; i < n; i++) { const a = i * 2.2, r = i ? .55 : 0, s = rr(.8, 1.4); at(Math.sin(a) * r, 0, Math.cos(a) * r, 0, () => jar(s, vary([1, .95, .9], .15))); collideR(Math.sin(a) * r, Math.cos(a) * r, .3 * s); } });
  cluster(12.2, 11.8, 4); cluster(-9, 12.1, 3); cluster(-15.2, -12, 3); cluster(4.9, 20.9, 3); cluster(48.8, -7.8, 4); cluster(33.2, 7.7, 3); cluster(-9.3, -29, 2); cluster(40.9, -32.8, 3); cluster(23, 1.45, 1);
  for (const [x, z, a] of [[12.7, -12.2, .2], [8, -12.3, -.1], [15.3, 9.6, .1], [37, -8.2, .15], [3, 20.8, .3]]) at(x, 0, z, a, () => { crate(.75, .55, .6); collideR(0, 0, .45); at(.05, .56, 0, .3, () => crate(.6, .42, .5)); });
  at(-14.4, 0, 3.6, 0, () => carpet(1.6, 2.7, [.5, .07, .07])); at(-14.4, 0, -3.8, 0, () => carpet(1.5, 2.6, [.08, .2, .36]));
  for (const z of [3.6, -3.8]) at(-15.55, 0, z, 0, () => { box(0, .22, 0, .75, .44, 2.6, WOOD); box(0, .5, 0, .72, .14, 2.5, CLOTH, z > 0 ? [.55, .1, .1] : [.1, .25, .42], { b: .05 }); for (const s of [-1, 0, 1]) box(-.22, .74, s * .82, .2, .4, .74, CLOTH, s ? [.85, .72, .48] : [.16, .34, .42], { b: .07 }); collide(0, 0, .4, 1.3); });
  // ---- الساحة الثانية: شجرة وبئر
  at(41, 0, 0, 0, () => { lathe([[1.7, 0], [1.7, .5], [1.75, .54], [1.75, .64], [1.4, .64], [1.38, .5]], 24, STONE, W, { t: .7 }); lathe([[1.4, .5], [0, .56]], 24, CLAY, [.32, .28, .25]); collideR(0, 0, 1.8); at(0, .4, 0, 0, bigTree); for (let i = 0; i < 7; i++) { const a = i / 7 * TAU; blob(Math.sin(a) * 1.05, .7, Math.cos(a) * 1.05, .28, .22, .28, 50, GRN, .06, 18); } });
  at(46.6, 0, 4.2, .4, () => { lathe([[.95, 0], [.95, .8], [1.0, .84], [1.0, .94], [.72, .94], [.72, .1], [0, .1]], 20, STONE, W, { t: .6 }); collideR(0, 0, 1.05); for (const s of [-1, 1]) box(s * .86, 1.6, 0, .14, 1.6, .14, WOOD); box(0, 2.3, 0, 2, .16, .16, WOOD); tube([-.75, 1.75, 0], [.75, 1.75, 0], .09, .09, 10, WOOD, W); tube([0, 1.75, .08], [0, 1.05, .08], .012, .012, 5, CLOTH, [.7, .6, .4]); at(0, .8, .08, 0, () => lathe([[.12, 0], [.16, .26], [.145, .26], [.11, .04]], 12, WOOD)); for (const s of [-1, 1]) quad(s > 0 ? [-1.15, 2.35, .75] : [1.15, 2.35, -.75], s > 0 ? [1.15, 2.35, .75] : [-1.15, 2.35, -.75], s > 0 ? [1.15, 2.95, 0] : [-1.15, 2.95, 0], s > 0 ? [-1.15, 2.95, 0] : [1.15, 2.95, 0], WOOD, WD); });
  for (const [x, z] of [[36, -5], [46.5, -5], [36, 5]]) at(x, 0, z, 0, post); at(41, 0, -5, 0, () => bench(2.2)); at(41, 0, 5, 0, () => bench(2.2)); at(35.6, 0, 0, Math.PI / 2, () => bench(2.2));
  // ---- قماش يظلل الأزقة
  const CR = [.93, .88, .76]; cloth([21.5, 5.3, 2], [25.5, 5.1, 2], [25.5, 5.5, -2], [21.5, 5.2, -2], .35, [.66, .16, .12], CR, 60); cloth([-10, 5.2, -24], [-10, 5.4, -28], [-6, 5.1, -28], [-6, 5.4, -24], .35, [.13, .36, .5], CR, 60); cloth([0, 5.5, -30], [5, 5.2, -30], [5, 5.6, -34], [0, 5.3, -34], .4, [.8, .5, .14], CR, 60); cloth([24, 5.5, -30], [29, 5.2, -30], [29, 5.6, -34], [24, 5.4, -34], .4, [.14, .4, .34], CR, 60); cloth([38, 5.4, -11.5], [38, 5.2, -15.5], [42, 5.5, -15.5], [42, 5.3, -11.5], .35, [.66, .16, .12], CR, 60);
  // ---- جهنميات على الجدران
  at(5.2, 0, -12.95, 0, () => bougain(2.6, 6.6, 3.4)); at(16 - .05, 0, 3.4, -Math.PI / 2, () => bougain(2.6, 7, 3.2)); at(45, 0, -8.95, 0, () => bougain(3, 7.2, 3.8)); at(-6.05, 0, -25.6, -Math.PI / 2, () => bougain(2, 6.4, 2.6)); at(10, 0, -33.95, 0, () => bougain(3, 6.8, 3)); at(6.1, 0, 12.95, Math.PI, () => bougain(2.4, 6.6, 2.8));
  // ---- فوانيس إضافية في الأزقة
  for (const [x, z, a] of [[-9.98, -14.4, Math.PI / 2], [-6.02, -29.2, -Math.PI / 2], [21, -30.02, Math.PI], [34, -33.98, 0], [41.98, -25.5, -Math.PI / 2], [38.02, -10.4, Math.PI / 2], [6, -33.98, 0], [2.02, 17.4, Math.PI / 2], [24, 1.98, Math.PI]]) at(x, 0, z, a, () => wallLantern(0, 2.7));
  // ---- برج المراقبة (معلم الحارة)
  at(11, 0, -26, 0, () => { const lv = [[2.3, 7], [2.05, 17]]; for (let i = 0; i < 4; i++) at(0, 0, 0, i * Math.PI / 2, () => { for (let j = 0; j < 5; j++) { const y0 = 7 + j * 2, y1 = y0 + 2, a = 2.4 - j * .1, b = a - .1; quad([-a, y0, a], [a, y0, a], [b, y1, b], [-b, y1, b], PLASTER, T[4]); if (j) box(0, y0, a, a * 2 + .1, .12, .1, STONE); } fill({ x: 0, y: 13.6, w: .8, h: 1.7, arch: 1 }, 2.12, LATTICE, W); trim({ x: 0, y: 13.6, w: .8, h: 1.7, arch: 1 }, .14, .08, STONE, ST, 2.08); box(0, 17.1, 1.95, 4.3, .3, .5, STONE); for (let x = -1.6; x <= 1.7; x += .8) { box(x, 17.6, 1.95, .46, .75, .35, PLASTER, T[4]); box(x, 18.05, 1.95, .24, .22, .35, PLASTER, T[4]); } }); quad([-2, 17, 2], [2, 17, 2], [2, 17, -2], [-2, 17, -2], PLASTER, T[4]); void lv; });
  // ---- عشب وأوراق ساقطة
  const edge = []; for (const b of BLD) for (let i = 0; i < 60; i++) { const s = Math.floor(R() * 4), t = R(), x = s < 2 ? b[0] + (b[1] - b[0]) * t : s === 2 ? b[0] - .16 : b[1] + .16, z = s >= 2 ? b[2] + (b[3] - b[2]) * t : s === 0 ? b[2] - .16 : b[3] + .16; if (inWalk(x, z)) edge.push([x, z]); } edge.slice(0, 260).forEach(p => grass(p[0], p[1], 26, .13));
  for (const [x, z] of [[-7.2, -6], [7.2, -6], [-7.2, 6], [7.2, 6]]) for (let i = 0; i < 10; i++) { const s = R() < .5, a = rr(-1, 1), e = (R() < .5 ? -1 : 1) * 1.03; grass(x + (s ? a : e), z + (s ? e : a), 16, .09); }
  G = soft; for (let i = 0; i < 420; i++) { const w = WALK[[0, 0, 4, 4, 4, 1, 2, 3][i % 8]], x = rr(w[0], w[1]), z = rr(w[2], w[3]); if (Math.hypot(x, z) < 4.3) continue; leaf(x, .035, z, rr(.03, .055), i % 3 ? vary([.5, .34, .1], .3) : vary([.85, .15, .38], .2), 0, 5); } G = solid;
  // ---- بيوت الخلفية
  solid.bg = solid.L.length; const used = (x, z, m) => [...WALK, ...BLD].some(r => x > r[0] - m && x < r[1] + m && z > r[2] - m && z < r[3] + m);
  for (let gx = -92; gx < 125; gx += 13) for (let gz = -110; gz < 98; gz += 13) { const x = gx + rr(-2, 2), z = gz + rr(-2, 2); if (used(x, z, 7.2) || R() < .1) continue; const w = rr(8, 12), d = rr(8, 12), h = rr(5, 11), t = T[Math.floor(R() * 6)]; box(x, h / 2, z, w, h, d, PLASTER, t, { t: 4, b: 0, skip: 'b' }); box(x, h, z, w + .2, .25, d + .2, STONE, ST, { t: 9, b: 0 }); if (R() < .5) box(x + 1, h + 1, z, 3, 2, 3, PLASTER, t, { t: 4, b: 0 }); for (let y = 2; y < h - 1.8; y += 3) for (let i = -1; i <= 1; i++) for (const s of [-1, 1]) { box(x + i * w * .3, y + .7, z + s * d / 2, .8, 1.4, .06, LATTICE, W, { b: 0, t: 3 }); box(x + s * w / 2, y + .7, z + i * d * .3, .06, 1.4, .8, LATTICE, W, { b: 0, t: 3 }); } }
  quad([-150, -.06, 150], [190, -.06, 150], [190, -.06, -170], [-150, -.06, -170], PLASTER, [.82, .7, .56], { t: 60 });
  for (const [x, z] of [[-31, -20], [-34, 6], [-30, 30], [8, 34], [30, 30], [64, 14], [62, -22], [20, -52], [-12, -52], [48, -46]]) at(x, 0, z, 0, () => palm(rr(8, 11), R() * 6));

  // ---- الأرضية: كل منطقة لها اتجاه وإزاحة خاصة عشان ما يبان التكرار
  const floor = { P: [], U: [], I: [] }, S = 2.0; const patch = (x0, x1, z0, z1, rot) => { const ou = R(), ov = R(), k = floor.P.length / 3; for (const [x, z] of [[x0, z0], [x1, z0], [x1, z1], [x0, z1]]) { floor.P.push(x, 0, z); floor.U.push(rot ? z / S + ou : x / S + ou, rot ? -x / S + ov : z / S + ov, rot); } floor.I.push(k, k + 2, k + 1, k, k + 3, k + 2); };
  const cell = (xs, zs, f) => { for (let i = 0; i < xs.length - 1; i++) for (let j = 0; j < zs.length - 1; j++) patch(xs[i], xs[i + 1], zs[j], zs[j + 1], f(i, j)); };
  cell([-16, -12.6, -1.5, 1.5, 13, 16], [-13, -10, -1.5, 1.5, 10, 13], (i, j) => i === 0 || i === 4 ? 1 : j === 0 || j === 4 ? 0 : i === 2 ? 0 : j === 2 ? 1 : (i + j) % 4 === 2 || i === j ? 0 : 1);
  patch(-10, -6, -30, -13, 0); for (let i = 0; i < 4; i++) patch(-10 + i * 13, 3 + i * 13, -34, -30, 1); patch(38, 42, -30, -9, 0); patch(16, 32, -2, 2, 1); patch(2, 6, 13, 22, 0); cell([32, 35, 47, 50], [-9, -6, 6, 9], (i, j) => i !== 1 ? 1 : j === 1 ? 1 : 0);
  return { solid, soft, floor, colliders, lamps };
}
const LM = { x0: -16, x1: 50, z0: -34, z1: 22, w: 792, h: 672 }; // خريطة إضاءة الأرض
root.Hara = { build, WALK, BLD, BRIDGE, LM, SIZE };
})(typeof window === 'undefined' ? globalThis : window);
