// 단원별 실험. mount(host, 정의)가 캔버스, 조절기, 읽기판을 만든다.
const probeEl = document.createElement('i');
probeEl.hidden = true; document.body.append(probeEl);
const col = n => { probeEl.style.color = `var(--${n})`; return getComputedStyle(probeEl).color; };
const calm = matchMedia('(prefers-reduced-motion:reduce)').matches;
const FONT = '"IBM Plex Sans KR",sans-serif';
let live = []; // 지금 화면에 있는 실험들

// 그리기 도구
const T = {
  arrow(c, x1, y1, x2, y2, color, w = 3) {
    const L = Math.hypot(x2 - x1, y2 - y1); if (L < 1.5) return;
    const a = Math.atan2(y2 - y1, x2 - x1), h = Math.min(4 + w * 3, L * .6);
    c.strokeStyle = c.fillStyle = color; c.lineWidth = w; c.setLineDash([]);
    c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2 - h * .8 * Math.cos(a), y2 - h * .8 * Math.sin(a)); c.stroke();
    c.beginPath(); c.moveTo(x2, y2); c.lineTo(x2 - h * Math.cos(a - .42), y2 - h * Math.sin(a - .42)); c.lineTo(x2 - h * Math.cos(a + .42), y2 - h * Math.sin(a + .42)); c.fill();
  },
  text(c, s, x, y, color, size = 15, al = 'center', bold = true) { c.font = `${bold ? 700 : 400} ${size}px ${FONT}`; c.textAlign = al; c.textBaseline = 'middle'; c.fillStyle = color; c.fillText(s, x, y); },
  charge(c, x, y, q, r, pos, neg) {
    c.setLineDash([]); c.fillStyle = q > 0 ? pos : q < 0 ? neg : '#888'; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill();
    c.strokeStyle = '#fff'; c.lineWidth = Math.max(2, r / 6); c.beginPath(); c.moveTo(x - r * .5, y); c.lineTo(x + r * .5, y); if (q > 0) { c.moveTo(x, y - r * .5); c.lineTo(x, y + r * .5); } if (q) c.stroke();
  },
  dot(c, x, y, r, color) { c.fillStyle = color; c.beginPath(); c.arc(x, y, r, 0, 7); c.fill(); },
  line(c, x1, y1, x2, y2, color, w = 2, dash = []) { c.strokeStyle = color; c.lineWidth = w; c.setLineDash(dash); c.beginPath(); c.moveTo(x1, y1); c.lineTo(x2, y2); c.stroke(); c.setLineDash([]); },
};
// 점전하 Q들의 장 (거리: 픽셀)
const fieldAt = (Q, x, y, p = 3) => { let ex = 0, ey = 0; for (const q of Q) { const dx = x - q.x, dy = y - q.y, r = Math.hypot(dx, dy) || 1e-3; ex += q.q * dx / r ** p; ey += q.q * dy / r ** p; } return [ex, ey]; };
function fieldLines(c, Q, W, H, color, n, w) {
  const sum = Q.reduce((s, q) => s + q.q, 0), sg = sum < 0 ? -1 : 1;
  c.strokeStyle = color; c.lineWidth = w;
  for (const s of Q.filter(q => q.q * sg > 0)) for (let i = 0; i < n; i++) {
    const a0 = (i + .5) / n * 2 * Math.PI; let x = s.x + 16 * Math.cos(a0), y = s.y + 16 * Math.sin(a0); const P = [[x, y]];
    for (let k = 0; k < 900; k++) {
      const [ex, ey] = fieldAt(Q, x, y), m = Math.hypot(ex, ey) || 1; x += sg * ex / m * 5; y += sg * ey / m * 5; P.push([x, y]);
      if (x < -500 || y < -500 || x > W + 500 || y > H + 500 || Q.some(q => q !== s && Math.hypot(x - q.x, y - q.y) < 12)) break;
    }
    c.setLineDash([]); c.beginPath(); P.forEach((p, k) => k ? c.lineTo(...p) : c.moveTo(...p)); c.stroke();
    const vis = P.map((p, i) => i).filter(i => P[i][0] > 8 && P[i][1] > 8 && P[i][0] < W - 8 && P[i][1] < H - 8), m = vis[Math.floor(vis.length / 2)];
    if (vis.length > 16 && P[m + 2]) { const a = P[m], b = P[m + 2], an = Math.atan2(b[1] - a[1], b[0] - a[0]) + (sg < 0 ? Math.PI : 0), h = 5 + w * 1.5; c.save(); c.fillStyle = color; c.translate(...a); c.rotate(an); c.beginPath(); c.moveTo(h, 0); c.lineTo(-h * .8, -h * .75); c.lineTo(-h * .8, h * .75); c.fill(); c.restore(); }
  }
}

function mount(host, d, canvas) {
  const s = {}; let W = 0, H = 0, act = 0, drag = -1, t0 = 0;
  (d.ctl || []).forEach(k => s[k.k] = k.v); Object.assign(s, d.init?.() || {});
  let out;
  if (!canvas) {
    host.innerHTML = `<canvas role="img" aria-label="${d.alt}"></canvas><div class="ctl">${(d.ctl || []).map(k => `<label for="s-${k.k}"><span>${k.n}<output id="o-${k.k}"></output></span>${k.o ? `<select id="s-${k.k}">${k.o.map(([v, n]) => `<option value="${v}">${n}</option>`).join('')}</select>` : `<input type="range" id="s-${k.k}" min="${k.a}" max="${k.b}" step="${k.s}" value="${k.v}">`}</label>`).join('')}</div><div class="out"></div>`;
    canvas = host.querySelector('canvas'); out = host.querySelector('.out');
    (d.ctl || []).forEach(k => { const el = host.querySelector('#s-' + k.k), o = host.querySelector('#o-' + k.k), show = () => { if (!k.o) o.textContent = k.f ? k.f(s[k.k]) : sig(s[k.k]) + (k.u || ''); }; if (k.o) el.value = k.v; show(); el.oninput = () => { s[k.k] = k.o && isNaN(el.value) ? el.value : +el.value; d.change?.(s, k.k); show(); paint(); }; });
  }
  const c = canvas.getContext('2d');
  const paint = () => {
    if (!W) return; const r = Math.min(devicePixelRatio || 1, 2); c.setTransform(r, 0, 0, r, 0, 0); c.clearRect(0, 0, W, H);
    const K = d.fixed || { ink: col('ink'), mute: col('mute'), line: col('line'), pos: col('pos'), neg: col('neg'), ok: col('ok'), y: col('y'), bg: col('bg'), soft: col('soft') };
    const o = d.draw(c, s, W, H, K);
    if (out && o) { if (out.children.length !== o.length) out.innerHTML = o.map(() => '<div><span></span><b></b></div>').join(''); o.forEach(([n, v], i) => { out.children[i].firstChild.textContent = n; out.children[i].lastChild.textContent = v; }); }
  };
  const size = () => { W = canvas.clientWidth; if (!W) return; if (!d.fixed) { H = d.h ? d.h(W) : Math.max(260, Math.min(400, W * .52)); canvas.style.height = H + 'px'; } else H = canvas.clientHeight; const r = Math.min(devicePixelRatio || 1, 2); canvas.width = W * r; canvas.height = H * r; paint(); };
  const ro = new ResizeObserver(size); ro.observe(canvas); size();
  if (d.pts) { // 끌 수 있는 점: 0~1 좌표
    canvas.tabIndex = 0;
    const at = e => { const b = canvas.getBoundingClientRect(); return [e.clientX - b.left, e.clientY - b.top]; };
    const hit = (x, y) => { let best = -1, m = d.grab || 34; d.pts(s, W, H).forEach((p, i) => { const h = Math.hypot(p.x * W - x, p.y * H - y); if (h < m) { m = h; best = i; } }); return best; };
    const move = (i, x, y) => { const p = d.pts(s, W, H)[i], cl = (v, a) => Math.max(a, Math.min(1 - a, v)); d.move ? d.move(s, i, cl(x, .03), cl(y, .05), W, H) : (p.x = cl(x, .03), p.y = cl(y, .05)); paint(); };
    canvas.addEventListener('touchstart', e => { if (hit(...at(e.touches[0])) >= 0) e.preventDefault(); }, { passive: false });
    canvas.onpointerdown = e => { drag = hit(...at(e)); if (drag >= 0) { act = drag; canvas.setPointerCapture(e.pointerId); s.held = true; } };
    canvas.onpointermove = e => { const [x, y] = at(e); if (drag >= 0) move(drag, x / W, y / H); else canvas.style.cursor = hit(x, y) >= 0 ? 'grab' : 'default'; };
    canvas.onpointerup = canvas.onpointercancel = () => { drag = -1; s.held = false; };
    canvas.onkeydown = e => { const k = { ArrowLeft: [-1, 0], ArrowRight: [1, 0], ArrowUp: [0, -1], ArrowDown: [0, 1] }[e.key], P = d.pts(s, W, H); if (k) { e.preventDefault(); const st = d.kstep?.(W, H) || [.02, .03]; move(act, P[act].x + k[0] * st[0], P[act].y + k[1] * st[1]); } else if (e.key === ' ') { e.preventDefault(); act = (act + 1) % P.length; } };
  }
  const me = { paint, alive: true, stop() { me.alive = false; ro.disconnect(); } };
  if (d.tick) { const loop = t => { if (!me.alive) return; const dt = Math.min(.05, (t - (t0 || t)) / 1000); t0 = t; if (W && !document.hidden) { d.tick(s, dt, W, H); paint(); } requestAnimationFrame(loop); }; requestAnimationFrame(loop); }
  live.push(me); return me;
}
const repaint = () => live.forEach(m => m.paint());
const themeWatch = new MutationObserver(repaint); themeWatch.observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
matchMedia('(prefers-color-scheme:dark)').addEventListener('change', repaint); document.fonts?.ready.then(repaint);

const pair = () => ({ P: [{ x: .3, y: .5, q: 1 }, { x: .7, y: .5, q: -1 }, { x: .5, y: .28 }] });
const pairSel = { k: 'm', n: '두 전하', v: 'd', o: [['d', '(+)와 (−)'], ['p', '같은 부호 (+)(+)'], ['b', '(+2)와 (−1)']] };
const setPair = s => { [s.P[0].q, s.P[1].q] = { d: [1, -1], p: [1, 1], b: [2, -1] }[s.m]; };
const M = 0.4; // 화면 너비 = 0.4 m

const HERO = {
  fixed: true, init: () => ({ P: [{ x: .3, y: .56, q: 1 }, { x: .72, y: .44, q: -1 }] }), pts: s => s.P, grab: 60,
  draw(c, s, W, H) { const Q = s.P.map(p => ({ x: p.x * W, y: p.y * H, q: p.q })); fieldLines(c, Q, W, H, '#151515', 20, 2); Q.forEach(q => T.charge(c, q.x, q.y, q.q, Math.max(26, W * .055), '#cc1f2b', '#1450c8')); },
};

const SIM = {
  vec: {
    alt: '모눈 위의 두 벡터 A와 B. 화살표 끝을 끌어 옮길 수 있습니다.', init: () => ({ A: [4, 1], B: [1, 3] }),
    u: (W, H) => Math.min(W / 16, H / 10), kstep(W, H) { const u = this.u(W, H); return [u / W, u / H]; },
    pts(s, W, H) { const u = this.u(W, H); return [s.A, s.B].map(v => ({ x: .5 + v[0] * u / W, y: .5 - v[1] * u / H })); },
    move(s, i, x, y, W, H) { const u = this.u(W, H), v = [Math.round((x - .5) * W / u), Math.round((.5 - y) * H / u)]; if (v[0] || v[1]) s[i ? 'B' : 'A'] = v; },
    draw(c, s, W, H, K) {
      const u = this.u(W, H), X = v => W / 2 + v * u, Y = v => H / 2 - v * u, [a, b] = [s.A, s.B];
      for (let i = -20; i <= 20; i++) { T.line(c, X(i), 0, X(i), H, K.line, i ? .6 : 2); T.line(c, 0, Y(i), W, Y(i), K.line, i ? .6 : 2); }
      const S = [a[0] + b[0], a[1] + b[1]];
      c.globalAlpha = .28; c.fillStyle = K.y; c.beginPath(); c.moveTo(X(0), Y(0)); c.lineTo(X(a[0]), Y(a[1])); c.lineTo(X(S[0]), Y(S[1])); c.lineTo(X(b[0]), Y(b[1])); c.fill(); c.globalAlpha = 1;
      T.arrow(c, X(0), Y(0), X(S[0]), Y(S[1]), K.mute, 2.5); T.arrow(c, X(0), Y(0), X(a[0]), Y(a[1]), K.pos, 4); T.arrow(c, X(0), Y(0), X(b[0]), Y(b[1]), K.neg, 4);
      const lb = (v, t, k) => { const l = Math.hypot(...v) || 1; T.text(c, t, X(v[0]) + v[0] / l * 18, Y(v[1]) - v[1] / l * 18, k, 18); }; lb(a, 'A', K.pos); lb(b, 'B', K.neg); if (S[0] || S[1]) lb(S, 'A+B', K.ink);
      const dot = a[0] * b[0] + a[1] * b[1], cr = a[0] * b[1] - a[1] * b[0];
      return [['A', `(${a})`], ['B', `(${b})`], ['내적 A·B', dot], ['외적 A×B (z 성분)', cr + (cr > 0 ? ' ⊙' : cr < 0 ? ' ⊗' : '')], ['사이의 각', Math.round(Math.abs(Math.atan2(cr, dot)) * 180 / Math.PI) + '°']];
    },
  },
  coul: {
    alt: '두 점전하와 각각이 받는 힘의 화살표', h: W => Math.max(200, W * .32),
    ctl: [{ k: 'a', n: '전하 1', a: -5, b: 5, s: 1, v: 2, u: ' μC' }, { k: 'b', n: '전하 2', a: -5, b: 5, s: 1, v: -3, u: ' μC' }, { k: 'r', n: '거리', a: 10, b: 60, s: 5, v: 30, u: ' cm' }],
    draw(c, s, W, H, K) {
      const F = 8.99e9 * Math.abs(s.a * s.b) * 1e-12 / (s.r / 100) ** 2, half = W * .30 * s.r / 60, x1 = W / 2 - half, x2 = W / 2 + half, y = H * .45, at = s.a * s.b < 0 ? 1 : -1;
      const L = F ? Math.min(at > 0 ? half * .9 : W * .17, 14 + 34 * Math.log10(1 + F * 12)) : 0, R = q => 13 + Math.abs(q) * 2;
      T.line(c, x1, H * .8, x2, H * .8, K.mute, 1.5); T.line(c, x1, H * .77, x1, H * .83, K.mute, 1.5); T.line(c, x2, H * .77, x2, H * .83, K.mute, 1.5); T.text(c, s.r + ' cm', W / 2, H * .8 + 16, K.ink, 14);
      if (L) { T.arrow(c, x1, y, x1 + at * (L + R(s.a)), y, K.ink, 5); T.arrow(c, x2, y, x2 - at * (L + R(s.b)), y, K.ink, 5); }
      T.charge(c, x1, y, s.a, R(s.a), K.pos, K.neg); T.charge(c, x2, y, s.b, R(s.b), K.pos, K.neg);
      T.text(c, `${s.a} μC`, x1, y - 40, K.ink); T.text(c, `${s.b} μC`, x2, y - 40, K.ink);
      return [['힘의 크기', sig(F) + ' N'], ['종류', !F ? '힘 없음' : at > 0 ? '인력 (당김)' : '척력 (밂)']];
    },
  },
  field: {
    alt: '두 전하의 전기력선과 측정점의 전기장 화살표', ctl: [pairSel], init: pair, change: setPair, pts: s => s.P,
    draw(c, s, W, H, K) {
      const Q = s.P.slice(0, 2).map(p => ({ x: p.x * W, y: p.y * H, q: p.q })), p = s.P[2], px = p.x * W, py = p.y * H; fieldLines(c, Q, W, H, K.mute, 16, 1.4);
      Q.forEach(q => T.charge(c, q.x, q.y, q.q, q.q > 1 ? 23 : 18, K.pos, K.neg));
      const [ex, ey] = fieldAt(Q, px, py), m = Math.hypot(ex, ey), sc = W / M, E = 8.99 * m * sc * sc, L = m && E > 20 ? Math.min(110, 18 * Math.log2(1 + E / 60)) : 0;
      if (L) T.arrow(c, px, py, px + ex / m * L, py + ey / m * L, K.ink, 5); T.dot(c, px, py, 9, K.ink); T.dot(c, px, py, 5, K.y); T.text(c, 'E', px - 18, py - 12, K.ink, 17);
      return [['측정점의 전기장', E < 20 ? '거의 0' : sig(E) + ' N/C'], ['설정', 'q = 1 nC, 화면 너비 40 cm']];
    },
  },
  gauss: {
    alt: '전하 세 개와 옮길 수 있는 닫힌 면. 면 위의 막대는 나가고 들어오는 전기장입니다.', ctl: [{ k: 'r', n: '닫힌 면의 반지름', a: 40, b: 150, s: 5, v: 75, f: v => v + ' (화면 단위)' }], grab: 80,
    init: () => ({ C: { x: .3, y: .5 }, Q: [{ x: .25, y: .42, q: 2 }, { x: .58, y: .7, q: -1 }, { x: .78, y: .3, q: 1 }] }), pts: s => [s.C],
    draw(c, s, W, H, K) {
      const Q = s.Q.map(q => ({ x: q.x * W, y: q.y * H, q: q.q })), x = s.C.x * W, y = s.C.y * H, r = s.r; let sum = 0;
      c.globalAlpha = .12; T.dot(c, x, y, r, K.ok); c.globalAlpha = 1;
      for (let i = 0; i < 48; i++) { const a = i / 48 * 2 * Math.PI, nx = Math.cos(a), ny = Math.sin(a), [ex, ey] = fieldAt(Q, x + r * nx, y + r * ny, 2), n = ex * nx + ey * ny, l = Math.sign(n) * Math.min(46, Math.abs(n) * 1500 / 1.2); T.line(c, x + r * nx, y + r * ny, x + (r + l) * nx, y + (r + l) * ny, n > 0 ? K.pos : K.neg, 3); }
      c.strokeStyle = K.ok; c.lineWidth = 3; c.setLineDash([8, 6]); c.beginPath(); c.arc(x, y, r, 0, 7); c.stroke(); c.setLineDash([]);
      Q.forEach(q => { const inn = Math.hypot(q.x - x, q.y - y) < r; if (inn) sum += q.q; T.charge(c, q.x, q.y, q.q, 17, K.pos, K.neg); T.text(c, `${q.q > 0 ? '+' : '−'}${Math.abs(q.q)} nC`, q.x, q.y + 29, K.ink, 14); });
      return [['안에 든 전하', sum + ' nC'], ['총 전기선속 Q/ε₀', sig(sum * 1e-9 / 8.854e-12) + ' N·m²/C'], ['막대', '빨강 = 나감, 파랑 = 들어옴']];
    },
  },
  pot: {
    alt: '두 전하의 전위를 색 띠로 나타낸 지도', ctl: [pairSel], init: pair, change: setPair, pts: s => s.P,
    draw(c, s, W, H, K) {
      const sc = W / M, Q = s.P.slice(0, 2).map(p => ({ x: p.x * W, y: p.y * H, q: p.q })), V = (x, y) => Q.reduce((a, q) => a + 8.99 * q.q * sc / Math.max(8, Math.hypot(x - q.x, y - q.y)), 0);
      const g = 5; for (let x = 0; x < W; x += g) for (let y = 0; y < H; y += g) { const v = V(x + g / 2, y + g / 2), b = Math.floor(Math.log2(1 + Math.abs(v) / 14) * 2); c.globalAlpha = Math.min(.85, b * .1); c.fillStyle = v > 0 ? K.pos : K.neg; c.fillRect(x, y, g, g); } c.globalAlpha = 1;
      Q.forEach(q => { T.dot(c, q.x, q.y, 21, K.bg); T.charge(c, q.x, q.y, q.q, 18, K.pos, K.neg); });
      const x = s.P[2].x * W, y = s.P[2].y * H, v = V(x, y), [ex, ey] = fieldAt(Q, x, y), m = Math.hypot(ex, ey), E = 8.99 * m * sc * sc; if (E > 20) { const L = Math.min(70, 12 * Math.log2(1 + E / 60)); T.arrow(c, x, y, x + ex / m * L, y + ey / m * L, K.ink, 4); } T.dot(c, x, y, 9, K.ink); T.dot(c, x, y, 5, K.y);
      return [['측정점의 전위', (Math.abs(v) < .5 ? '0' : sig(v)) + ' V'], ['측정점의 전기장', (E < 20 ? '거의 0' : sig(E)) + ' V/m'], ['화살표', '전위가 내려가는 방향']];
    },
  },
  cap: {
    alt: '평행판 축전기의 단면', h: W => Math.max(250, W * .42),
    ctl: [{ k: 'A', n: '판의 넓이', a: 50, b: 200, s: 10, v: 100, u: ' cm²' }, { k: 'd', n: '간격', a: 1, b: 5, s: .5, v: 2, u: ' mm' }, { k: 'V', n: '전압', a: 1, b: 24, s: 1, v: 12, u: ' V' }, { k: 'k', n: '사이를 채운 물질', v: 1, o: [[1, '진공 (κ = 1)'], [3.5, '종이 (κ ≈ 3.5)'], [5, '유리 (κ ≈ 5)']] }],
    draw(c, s, W, H, K) {
      const C = s.k * 8.854e-12 * s.A * 1e-4 / (s.d * 1e-3), q = C * s.V, w = W * .3 + W * .38 * s.A / 200, g = 28 + s.d * 22, x = W / 2 - w / 2 + 14, y1 = H / 2 - g / 2, y2 = H / 2 + g / 2;
      if (s.k > 1) { c.globalAlpha = .35; c.fillStyle = K.y; c.fillRect(x, y1, w, g); c.globalAlpha = 1; }
      const ne = Math.max(3, Math.min(14, Math.round(s.V / s.d * 1.1))); for (let i = 0; i < ne; i++) T.arrow(c, x + w * (i + .5) / ne, y1 + 8, x + w * (i + .5) / ne, y2 - 6, K.mute, 2);
      c.fillStyle = K.pos; c.fillRect(x, y1 - 12, w, 12); c.fillStyle = K.neg; c.fillRect(x, y2, w, 12);
      const nq = Math.max(1, Math.min(26, Math.round(q * 1e9 * 4))); for (let i = 0; i < nq; i++) { const X = x + w * (i + .5) / nq; T.text(c, '+', X, y1 - 23, K.pos, 17); T.text(c, '−', X, y2 + 23, K.neg, 17); }
      const bx = Math.max(22, x - 40); c.strokeStyle = K.ink; c.lineWidth = 2; c.beginPath(); c.moveTo(x, y1 - 6); c.lineTo(bx, y1 - 6); c.lineTo(bx, H / 2 - 6); c.moveTo(bx, H / 2 + 6); c.lineTo(bx, y2 + 6); c.lineTo(x, y2 + 6); c.stroke(); T.line(c, bx - 15, H / 2 - 6, bx + 15, H / 2 - 6, K.ink, 3); T.line(c, bx - 8, H / 2 + 6, bx + 8, H / 2 + 6, K.ink, 5);
      return [['용량 C', sig(C * 1e12) + ' pF'], ['전하 Q', sig(q * 1e9) + ' nC'], ['전기장 E', sig(s.V / (s.d * 1e-3)) + ' V/m'], ['에너지 U', sig(.5 * q * s.V * 1e9) + ' nJ']];
    },
  },
  circ: {
    alt: '저항 두 개가 연결된 회로에 전류가 흐르는 모습', h: W => Math.max(250, W * .44),
    ctl: [{ k: 'm', n: '연결 방법', v: 's', o: [['s', '직렬'], ['p', '병렬']] }, { k: 'V', n: '전지', a: 1, b: 24, s: 1, v: 12, u: ' V' }, { k: 'a', n: 'R₁', a: 1, b: 12, s: 1, v: 4, u: ' Ω' }, { k: 'b', n: 'R₂', a: 1, b: 12, s: 1, v: 4, u: ' Ω' }],
    init: () => ({ ph: [0, 0, 0] }), I(s) { const t = s.m === 's' ? s.V / (s.a + s.b) : s.V / s.a + s.V / s.b; return s.m === 's' ? [t, t, t] : [t, s.V / s.a, s.V / s.b]; },
    tick(s, dt) { if (!calm) this.I(s).forEach((i, k) => s.ph[k] += dt * 26 * Math.sqrt(i)); },
    draw(c, s, W, H, K) {
      const [I, I1, I2] = this.I(s), l = W * .12, r = W * .86, t = H * .2, b = H * .85, mid = H * .52, xa = W * .36, xb = W * .7;
      const path = P => { c.strokeStyle = K.ink; c.lineWidth = 3; c.setLineDash([]); c.beginPath(); P.forEach((p, i) => i ? c.lineTo(...p) : c.moveTo(...p)); c.stroke(); };
      const dots = (P, ph) => { let d = 26 - (ph % 26); d = 26 - d; for (let i = 1; i < P.length; i++) { const [x1, y1] = P[i - 1], [x2, y2] = P[i], L = Math.hypot(x2 - x1, y2 - y1); while (d < L) { T.dot(c, x1 + (x2 - x1) * d / L, y1 + (y2 - y1) * d / L, 5, K.pos); d += 26; } d -= L; } };
      const res = (x, y, n, v) => { c.fillStyle = K.y; c.strokeStyle = K.ink; c.lineWidth = 2; c.fillRect(x - 38, y - 14, 76, 28); c.strokeRect(x - 38, y - 14, 76, 28); T.text(c, `${n} ${v}Ω`, x, y, '#151515', 14); };
      if (s.m === 's') { const P = [[l, H / 2], [l, t], [r, t], [r, b], [l, b], [l, H / 2]]; path(P); dots(P, s.ph[0]); res(xa, t, 'R₁', s.a); res(xb, t, 'R₂', s.b); T.text(c, sig(I * s.a) + ' V', xa, t + 32, K.ink, 14); T.text(c, sig(I * s.b) + ' V', xb, t + 32, K.ink, 14); }
      else { const j1 = W * .36, j2 = W * .72, x = (j1 + j2) / 2, A = [[l, H / 2], [l, t], [j1, t]], B = [[j1, t], [j2, t]], C = [[j1, t], [j1, mid], [j2, mid], [j2, t]], D = [[j2, t], [r, t], [r, b], [l, b], [l, H / 2]]; [A, B, C, D].forEach(path); dots(A, s.ph[0]); dots(B, s.ph[1]); dots(C, s.ph[2]); dots(D, s.ph[0]); res(x, t, 'R₁', s.a); res(x, mid, 'R₂', s.b); T.text(c, sig(I1) + ' A', x, t + 28, K.ink, 14); T.text(c, sig(I2) + ' A', x, mid + 28, K.ink, 14); }
      c.fillStyle = K.bg; c.fillRect(l - 8, H / 2 - 7, 16, 14); T.line(c, l - 20, H / 2 - 7, l + 20, H / 2 - 7, K.ink, 3); T.line(c, l - 10, H / 2 + 7, l + 10, H / 2 + 7, K.ink, 6); T.text(c, s.V + ' V', l + 26, H / 2 + 6, K.ink, 15, 'left');
      return [['합성 저항', sig(s.V / I) + ' Ω'], ['전지의 전류', sig(I) + ' A'], ['전체 전력', sig(I * s.V) + ' W']];
    },
  },
  orbit: {
    alt: '종이로 들어가는 자기장 안에서 원운동하는 양성자 크기의 입자', h: W => Math.max(300, Math.min(420, W * .56)),
    ctl: [{ k: 'q', n: '전하의 부호', v: 1, o: [[1, '(+) 양성자'], [-1, '(−) 같은 질량의 입자']] }, { k: 'B', n: '자기장 (⊗ 들어감)', a: .1, b: .5, s: .05, v: .2, u: ' T' }, { k: 'v', n: '속력', a: 1, b: 5, s: .5, v: 3, f: v => v + '×10⁵ m/s' }],
    init: () => ({ a: -1 }), tick(s, dt) { if (!calm) s.a += s.q * s.B * 6 * dt; },
    draw(c, s, W, H, K) {
      const r = 1.67e-27 * s.v * 1e5 / (1.602e-19 * s.B), sc = H * .42 / .0525, R = Math.max(5, r * sc), cx = W / 2, cy = H / 2, x = cx + R * Math.cos(s.a), y = cy - R * Math.sin(s.a);
      for (let i = 0; i * 44 < W; i++) for (let j = 0; j * 44 < H; j++) { const X = 22 + i * 44, Y = 22 + j * 44, k = 3 + s.B * 5; T.line(c, X - k, Y - k, X + k, Y + k, K.neg, 1.4); T.line(c, X + k, Y - k, X - k, Y + k, K.neg, 1.4); }
      c.strokeStyle = K.mute; c.lineWidth = 2; c.setLineDash([5, 5]); c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke(); c.setLineDash([]);
      const vx = -Math.sin(s.a) * s.q, vy = -Math.cos(s.a) * s.q, L = 24 + s.v * 9, fl = 28 + s.v * s.B * 14; T.arrow(c, x, y, x + vx * L, y + vy * L, K.ok, 4); T.arrow(c, x, y, x + (cx - x) / R * fl, y + (cy - y) / R * fl, K.ink, 4); T.charge(c, x, y, s.q, 14, K.pos, K.neg);
      T.text(c, 'v', x + vx * (L + 14), y + vy * (L + 14), K.ok, 17); T.text(c, 'F', x + (cx - x) / R * (fl + 13), y + (cy - y) / R * (fl + 13), K.ink, 17);
      return [['반지름', sig(r * 100) + ' cm'], ['한 바퀴 시간', sig(2 * Math.PI * 1.67e-27 / (1.602e-19 * s.B) * 1e6) + ' μs'], ['자기력', sig(1.602e-19 * s.v * 1e5 * s.B) + ' N']];
    },
  },
  wire: {
    alt: '종이에 수직인 도선 둘레의 동심원 자기장', ctl: [{ k: 'I', n: '전류 ((+)는 ⊙, (−)는 ⊗)', a: -20, b: 20, s: 1, v: 10, u: ' A' }], init: () => ({ P: { x: .68, y: .35 } }), pts: s => [s.P],
    draw(c, s, W, H, K) {
      const cx = W / 2, cy = H / 2, sc = W / .2, x = s.P.x * W, y = s.P.y * H, r = Math.max(14, Math.hypot(x - cx, y - cy)), B = 2e-7 * Math.abs(s.I) / (r / sc), g = Math.sign(s.I);
      if (g) for (const f of [.07, .11, .16, .23, .32, .43, .56]) { const R = f * W * .9; c.strokeStyle = K.neg; c.globalAlpha = Math.min(1, .25 + .06 / f); c.lineWidth = 2; c.beginPath(); c.arc(cx, cy, R, 0, 7); c.stroke(); for (const a of [.7, 2.8, 4.9]) { const X = cx + R * Math.cos(a), Y = cy - R * Math.sin(a), ux = -Math.sin(a) * g, uy = -Math.cos(a) * g; T.arrow(c, X - ux * 7, Y - uy * 7, X + ux * 7, Y + uy * 7, K.neg, 2.5); } c.globalAlpha = 1; }
      T.line(c, cx, cy, x, y, K.mute, 1.5, [4, 4]); T.dot(c, cx, cy, 18, K.ink); if (g > 0) T.dot(c, cx, cy, 6, K.bg); else if (g < 0) { T.line(c, cx - 8, cy - 8, cx + 8, cy + 8, K.bg, 3); T.line(c, cx + 8, cy - 8, cx - 8, cy + 8, K.bg, 3); }
      const ux = (y - cy) / r * g, uy = -(x - cx) / r * g, L = 20 + 26 * Math.log10(1 + B * 1e5); if (g) { T.arrow(c, x, y, x + ux * L, y + uy * L, K.ink, 5); T.text(c, 'B', x + ux * (L + 15), y + uy * (L + 15), K.ink, 18); } T.dot(c, x, y, 9, K.ink); T.dot(c, x, y, 5, K.y);
      return [['거리', sig(r / sc * 100) + ' cm'], ['자기장', sig(B * 1e6) + ' μT'], ['지구 자기장(약 50 μT)과 비교', sig(B / 5e-5, 2) + '배']];
    },
  },
  induct: {
    alt: '코일 속으로 움직이는 자석과 선속, 유도 기전력 그래프', h: W => Math.max(380, Math.min(460, W * .62)), grab: 70,
    ctl: [{ k: 'm', n: '자석 움직이기', v: calm ? 'h' : 'a', o: [['a', '자동 왕복'], ['h', '손으로 끌기']] }, { k: 'w', n: '왕복 빠르기', a: .5, b: 2, s: .25, v: 1, u: '배' }, { k: 'N', n: '감은 수', a: 1, b: 5, s: 1, v: 3, u: '번' }],
    init: () => ({ x: .2, t: 0, h: [], e: 0, p: null }), pts: (s, W, H) => [{ x: s.x, y: .27 }], move(s, i, x) { s.m = 'h'; const q = document.getElementById('s-m'); if (q) q.value = 'h'; s.x = x; },
    phi: s => 1 / (1 + ((s.x - .5) / .11) ** 2) ** 1.5,
    tick(s, dt) { if (!dt) return; if (s.m === 'a') { s.t += dt * s.w; s.x = .5 - .32 * Math.cos(s.t * 1.7); } const f = this.phi(s); if (s.p === null) s.p = f; const e = -s.N * (f - s.p) / dt; s.e += (e - s.e) * .35; if (Math.abs(s.e) < .004) s.e = 0; s.p = f; s.h.push([f, s.e]); if (s.h.length > 260) s.h.shift(); },
    draw(c, s, W, H, K) {
      const y = H * .27, x = s.x * W, cx = W / 2, rx = 15, ry = H * .17, w = Math.min(120, W * .24), n = s.N, off = i => cx + (i - (n - 1) / 2) * 16;
      const half = f => { for (let i = 0; i < n; i++) { c.strokeStyle = '#b8652a'; c.lineWidth = 5; c.beginPath(); c.ellipse(off(i), y, rx, ry, 0, f ? -Math.PI / 2 : Math.PI / 2, f ? Math.PI / 2 : Math.PI * 1.5); c.stroke(); } };
      half(false); c.fillStyle = K.neg; c.fillRect(x - w / 2, y - 19, w / 2, 38); c.fillStyle = K.pos; c.fillRect(x, y - 19, w / 2, 38); T.text(c, 'S', x - w / 4, y, K.bg, 20); T.text(c, 'N', x + w / 4, y, K.bg, 20); half(true);
      const L = Math.min(80, Math.abs(s.e) * 9), up = Math.sign(s.e); if (L > 6) { T.arrow(c, cx, y - ry - 14, cx + up * L, y - ry - 14, K.ok, 4); }
      T.text(c, '초록 화살표: 유도 전류가 만드는 자기장', 12, H * .53, K.mute, 13, 'left', false);
      const plot = (k, y0, h, color, name, z) => { T.line(c, 12, y0, W - 12, y0, K.line, 1.5); c.strokeStyle = color; c.lineWidth = 3; c.beginPath(); s.h.forEach((p, i) => { const X = 12 + (W - 24) * i / 260, Y = y0 - Math.max(-1, Math.min(1, p[k] / z)) * h; i ? c.lineTo(X, Y) : c.moveTo(X, Y); }); c.stroke(); T.text(c, name, 12, y0 - h - 2, color, 14, 'left'); };
      plot(0, H * .73, H * .1, K.neg, '자기선속 Φ', 1.1); plot(1, H * .895, H * .075, K.pos, '유도 기전력', 14);
      return [['자기선속', this.phi(s).toFixed(2) + ' (상대값)'], ['유도 기전력', (Math.abs(s.e) < .05 ? '0.0' : s.e.toFixed(1)) + ' (상대값)'], ['상태', s.e === 0 || Math.abs(s.e) < .05 ? '변화 없음' : s.e < 0 ? '선속이 늘어나는 중' : '선속이 줄어드는 중']];
    },
  },
  nabla: {
    alt: '벡터장 위에 놓은 바람개비와 물감 방울', ctl: [{ k: 'm', n: '흐름의 종류', v: 'src', o: [['src', '샘 (x, y)'], ['rot', '소용돌이 (−y, x)'], ['uni', '균일한 흐름 (1, 0)'], ['shr', '층층이 다른 흐름 (y, 0)'], ['str', '늘이고 누르기 (x, −y)']] }], init: () => ({ P: { x: .66, y: .36 }, t: .4 }), pts: s => [s.P],
    F: { src: [(x, y) => [x, y], 2, 0], rot: [(x, y) => [-y, x], 0, 2], uni: [() => [1, 0], 0, 0], shr: [(x, y) => [y, 0], 0, -1], str: [(x, y) => [x, -y], 0, 0] },
    tick(s, dt) { if (!calm) s.t += dt; },
    draw(c, s, W, H, K) {
      const [f, dv, cu] = this.F[s.m], g = 46, u = H / 5, X = x => (x - W / 2) / u, Y = y => (H / 2 - y) / u;
      for (let x = (W / 2) % g; x < W; x += g) for (let y = (H / 2) % g; y < H; y += g) { const [a, b] = f(X(x), Y(y)), k = 12; T.arrow(c, x - a * k / 2, y + b * k / 2, x + a * k / 2, y - b * k / 2, K.mute, 1.8); }
      const px = s.P.x * W, py = s.P.y * H, p = (s.t % 2) / 2, R = 30; // 방울: 흐름을 따라 변형되는 원
      const jac = { src: [1, 1], rot: [0, 0], uni: [0, 0], shr: [0, 0], str: [1, -1] }[s.m], ax = R * Math.exp(jac[0] * p * .6), ay = R * Math.exp(jac[1] * p * .6);
      c.globalAlpha = .45; c.fillStyle = K.y; c.save(); c.translate(px, py); if (s.m === 'shr') c.transform(1, 0, -p, 1, 0, 0); c.beginPath(); c.ellipse(0, 0, ax, ay, 0, 0, 7); c.fill(); c.restore(); c.globalAlpha = 1;
      for (let i = 0; i < 4; i++) { const a = -s.t * cu / 2 * 1.6 + i * Math.PI / 2; T.line(c, px, py, px + 26 * Math.cos(a), py + 26 * Math.sin(a), i ? K.ink : K.pos, 5); } T.dot(c, px, py, 6, K.ink);
      return [['발산 ∇·F', dv], ['회전 (∇×F)의 z 성분', cu], ['바람개비', cu > 0 ? '시계 반대 방향' : cu < 0 ? '시계 방향' : '돌지 않음'], ['물감 방울의 넓이', dv ? '커진다' : '그대로']];
    },
  },
  wave: {
    alt: '서로 직각으로 진동하며 나아가는 전기장과 자기장', ctl: [{ k: 'L', n: '파장', a: -11, b: 3, s: .1, v: -6.3, f: v => { const l = 10 ** v; return l >= 1e3 ? sig(l / 1e3) + ' km' : l >= 1 ? sig(l) + ' m' : l >= 1e-2 ? sig(l * 100) + ' cm' : l >= 1e-3 ? sig(l * 1e3) + ' mm' : l >= 1e-6 ? sig(l * 1e6) + ' μm' : sig(l * 1e9) + ' nm'; } }],
    init: () => ({ t: 0 }), tick(s, dt) { if (!calm) s.t += dt; },
    draw(c, s, W, H, K) {
      const l = 10 ** s.L, wl = W * (.2 + .45 * (s.L + 11) / 14), y0 = H * .55, x0 = 24, x1 = W - 30, A = H * .32;
      T.arrow(c, x0, y0, x1 + 14, y0, K.ink, 2); const ph = x => Math.sin(2 * Math.PI * (x - x0) / wl - s.t * 2.4), dx = -.62, dy = .5;
      const wave = (f, k) => { c.strokeStyle = k; c.lineWidth = 3; c.beginPath(); for (let x = x0; x <= x1; x += 3) { const [X, Y] = f(x, ph(x)); x === x0 ? c.moveTo(X, Y) : c.lineTo(X, Y); } c.stroke(); };
      const b = (x, p) => [x + dx * p * A * .7, y0 + dy * p * A * .7], e = (x, p) => [x, y0 - p * A];
      for (let x = x0; x <= x1; x += 18) { const p = ph(x); T.arrow(c, x, y0, ...b(x, p), K.neg, 1.3); T.arrow(c, x, y0, ...e(x, p), K.pos, 1.3); } wave(b, K.neg); wave(e, K.pos);
      T.text(c, 'E 전기장', 14, 18, K.pos, 15, 'left'); T.text(c, 'B 자기장', 14, 40, K.neg, 15, 'left'); T.text(c, '진행 방향', W - 52, 18, K.ink, 14, 'right'); T.arrow(c, W - 44, 18, W - 14, 18, K.ink, 2);
      const name = l < 1e-11 ? '감마선' : l < 1e-8 ? 'X선 영역' : l < 3.8e-7 ? '자외선' : l < 7.6e-7 ? '가시광선' : l < 1e-3 ? '적외선' : l < 1 ? '마이크로파' : '라디오파';
      return [['진동수', sig(2.998e8 / l) + ' Hz'], ['종류', name], ['진공 속 속력', '3.00×10⁸ m/s']];
    },
  },
};
