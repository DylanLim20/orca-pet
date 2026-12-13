// The bunnies: one drawing in three coats, moved with the orca's own states (see flatPose() in app.js).
// Turning (`yaw`) slides each layer by its own amount, which gives them some depth.

const INK = '#2A2028', W = 4
const COATS = {
  'bunny-white': { fur: '#FBF7F2', dark: '#E6DCD6', ear: '#F7C6CC', nose: '#EE8FA0', eye: '#5B3A4A' },
  'bunny-brown': { fur: '#C99A6B', dark: '#A97A4E', ear: '#F0C3B0', nose: '#8A4B3C', eye: '#3A2418' },
  'bunny-grey': { fur: '#A9AFBC', dark: '#878E9E', ear: '#E9C2CC', nose: '#C9748A', eye: '#262A38' },
}

const n = (v) => Math.round(v * 100) / 100
const P = (d, fill = 'none', line = 'none', w = 0) => `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`
const E = (x, y, rx, ry, fill, line = 'none', w = 0) => `<ellipse cx="${n(x)}" cy="${n(y)}" rx="${n(rx)}" ry="${n(ry)}" fill="${fill}" stroke="${line}" stroke-width="${w}"/>`
const at = (t, what) => `<g transform="${t}">${what}</g>`
function spark(x, y, r) {
  let d = ''
  for (let i = 0; i < 8; i++) { const a = (i * Math.PI) / 4, q = i % 2 ? r * 0.4 : r; d += (i ? 'L' : 'M') + n(x + q * Math.cos(a)) + ' ' + n(y + q * Math.sin(a)) }
  return P(d + 'Z', '#F5CE60', INK, 2)
}

const REST = { yaw: 0, low: 0, eyes: 'open', sx: 1, sy: 1, up: 0, turn: 0, head: 0, headY: 0, earL: 0, earR: 0, feet: 0, hang: 0, open: 0, extra: '' }

const drawIn = (c) => (pose) => {
  const p = { ...REST, ...pose }, s = Math.sin(p.yaw), side = Math.abs(s)
  const onHead = (x, what) => { const a = Math.asin(x / 52) + p.yaw; if (Math.abs(a) > 1.1) return ''; return at(`translate(${n(100 + 52 * Math.sin(a))} 0) scale(${n(Math.max(0.3, Math.cos(a) / Math.cos(a - p.yaw)))} 1)`, what) }
  const ear = (left) => {
    const x = (left ? -22 : 22) * (1 - 0.35 * side) - 8 * s
    return at(`translate(${n(100 + x)} 70) rotate(${n((left ? -9 : 9) + (left ? p.earL : p.earR))})`, P('M-11 4C-17 -26 -12 -58 0 -60C12 -58 17 -26 11 4Z', c.fur, INK, W) + P('M-5 0C-8 -24 -6 -46 0 -48C6 -46 8 -24 5 0Z', c.ear))
  }
  const eye = (x) => p.eyes === 'shut' ? P('M-8 104Q0 111 8 104', 'none', INK, 3.6) : p.eyes === 'tight' ? P(x < 0 ? 'M-7 97L6 104L-7 111' : 'M7 97L-6 104L7 111', 'none', INK, 3.6)
    : E(0, 103, 8, 10, c.eye) + E(-2.5, 98.5, 3.2, 3.6, '#fff') + E(3, 108, 1.8, 1.8, '#fff') + (p.eyes === 'star' ? E(3.5, 99, 2, 2, '#fff') : '')
  const head = at(`translate(${n(14 * s)} ${n(p.headY)}) rotate(${n(p.head)} 100 130)`,
    ear(s > 0) + ear(s <= 0) + E(100, 100, 52, 42, c.fur, INK, W)
    + onHead(-34, E(0, 117, 8, 4.5, '#F6A9B4')) + onHead(34, E(0, 117, 8, 4.5, '#F6A9B4')) + onHead(-22, eye(-1)) + onHead(22, eye(1))
    + onHead(0, P('M-5 112H5L0 117Z', c.nose, c.nose, 2) + (p.open > 0.08 ? E(0, 123, 5.5, 2 + 6 * p.open, '#E9798A', INK, 2.4) : p.eyes === 'star' ? P('M-7 120Q0 132 7 120Z', '#E9798A', INK, 2.4) : P('M-7 120Q-3.5 125 0 120Q3.5 125 7 120', 'none', INK, 2.6))))
  const wide = 38 + 12 * side - 2 * p.low, mid = 100 - 10 * s, floor = 194
  const bodyY = floor - 34 + 8 * p.low
  const foot = (x, dy) => E(x, floor - 7 + dy, 16, 8, c.fur, INK, W)
  const tail = side > 0.1 ? E(mid - Math.sign(s) * (wide + 4), bodyY + 8, 12, 12, c.fur, INK, W) : ''
  const feet = p.low > 0.6 ? '' : foot(100 - 20 - 6 * s + p.feet, p.hang) + foot(100 + 20 - 6 * s - p.feet, p.hang)
  const body = E(mid, bodyY, wide, 34 - 8 * p.low, c.fur, INK, W) + E(mid + 14 * s, bodyY + 4, wide * 0.55, 20 - 6 * p.low, c.dark)
  const paws = p.low > 0.6 ? foot(100 + 14 * s - 15, 0) + foot(100 + 14 * s + 15, 0) : E(88 + 12 * s, bodyY - 8, 7, 10, c.fur, INK, 3) + E(112 + 12 * s, bodyY - 8, 7, 10, c.fur, INK, 3)
  return at(`translate(100 ${n(130 - p.up)}) rotate(${n(p.turn)}) translate(-100 -130) translate(100 196) scale(${n(p.sx)} ${n(p.sy)}) translate(-100 -196)`, tail + body + feet + paws + head) + p.extra
}

const TAU = Math.PI * 2, sin = (k) => Math.sin(k * TAU), SIDE = 0.5
// a hop: crouch, up, and down again
const hop = (k, high) => {
  const air = k > 0.2 && k < 0.85 ? Math.sin(((k - 0.2) / 0.65) * Math.PI) : 0, crouch = k <= 0.2 ? Math.sin((k / 0.2) * Math.PI) : k >= 0.85 ? Math.sin(((k - 0.85) / 0.15) * Math.PI) : 0
  return { yaw: SIDE, up: high * air, sy: 1 - 0.1 * crouch + 0.04 * air, sx: 1 + 0.07 * crouch - 0.02 * air, turn: air ? -8 * Math.cos(((k - 0.2) / 0.65) * Math.PI) : 0, earL: -22 * air + 6 * crouch, earR: -22 * air + 6 * crouch, feet: 7 * air }
}

export const TALL = 186, WIDE = 112;         // ears at 10, feet at 196
const TIRED = { low: 1, eyes: 'shut', headY: 36, earL: -62, earR: 62 };

// how it holds itself. f: kind, t (seconds), since (seconds in this state), prop, eyes
function poseFor(f) {
  const { kind, t } = f, k = (speed) => (t * speed) % 1, s = (speed) => Math.sin(t * speed);
  const twitch = t % 5.3 < 0.12 || (t % 5.3 > 0.24 && t % 5.3 < 0.36) ? -12 : 0;
  switch (kind) {
    case 'walk': return hop(k(1.25), 17);
    case 'float': return f.prop === 'bubble' ? { low: 1, headY: 22 + s(1.6), head: 3 * s(1.1), earL: -6 + 3 * s(2), earR: 6 + 3 * s(2) }
      : { yaw: SIDE, turn: 0, hang: 3, feet: 5 * s(3), earL: -18 + 5 * s(3.2), earR: -18 + 5 * s(3.2) };
    case 'sleep': return { ...TIRED, headY: 36 + 2 * s(1.5), sy: 1 + 0.015 * s(1.5) };
    case 'sit': return { low: 1, headY: 22 + s(1.6), head: 2 * s(0.9), earR: -twitch };
    case 'held': return { turn: 6 * s(5), sy: 1.04, sx: 0.96, hang: 4, feet: 4 * s(8), earL: -16 + 6 * s(6), earR: 16 + 6 * s(6) };
    case 'land': { const b = Math.exp(-5 * f.since) * Math.cos(f.since * 16); return { sy: 1 - 0.22 * b, sx: 1 + 0.14 * b, earL: -34 * Math.abs(b), earR: 34 * Math.abs(b) }; }
    case 'dizzy': return { low: 0.6, headY: 12 + 2 * s(6), head: 9 * s(5), eyes: 'tight', earL: -40 + 8 * s(5), earR: 40 + 8 * s(5) };
    case 'run': return hop(k(2.4), 22);
    case 'crouch': return { yaw: SIDE, low: 0.7, headY: 14, sx: 1.06, sy: 0.92, earL: -30, earR: -30 };
    case 'ball': return { low: 1, eyes: 'shut', headY: 34, earL: -50, earR: 50 };
    case 'glide': return { yaw: SIDE, turn: 48, earL: -40, earR: -40, feet: 9, eyes: 'star' };
    case 'twirl': return { eyes: 'shut', earL: -30, earR: 30, up: 4 };
    case 'cartwheel': return { feet: 9, hang: 3, earL: -14, earR: 14, eyes: 'star' };
    case 'handstand': return { turn: 180, up: 26, feet: 5 * s(4), hang: 3, earL: -66 + 8 * s(3), earR: 66 + 8 * s(3) };
    case 'stomp': return { up: 9 * Math.abs(s(9)), sy: 1 - 0.05 * Math.abs(Math.cos(t * 9)), earL: -8, earR: 8, eyes: 'tight' };
    case 'sneak': return { yaw: SIDE, low: 0.8, headY: 16 + 2 * s(5), earL: -50, earR: -50 };
    case 'look': return { yaw: SIDE, sy: 1.07, sx: 0.97, headY: -3, earL: 4 + twitch, earR: 4 };
    case 'reach': return { yaw: SIDE, turn: 9, sy: 1.05, up: 4 * Math.abs(s(5)), earL: -10, earR: -10, eyes: 'star' };
    case 'callout': return { yaw: 0.3, sy: 1.04, head: 3 * s(6), earL: -14, earR: 14, eyes: 'star' };
    case 'bow': { const b = Math.sin(Math.min(1, (f.since % 3.4) / 1.6) * Math.PI); return { headY: 20 * b, earL: -30 * b, earR: 30 * b, eyes: 'shut' }; }
    case 'calm': return { eyes: 'shut', sy: 1 + 0.035 * s(1.6), earL: -6, earR: 6 };
    case 'laugh': return { up: 5 * Math.abs(s(8)), head: 4 * s(8), eyes: 'tight', earL: -12, earR: 12 };
    case 'think': return { head: 9, yaw: 0.25, earL: -18 };
    case 'sulk': return { yaw: -SIDE, low: 0.4, headY: 8, earL: -52, earR: -40 };
    case 'proud': return { sy: 1.05, headY: -4, eyes: 'shut', earL: 3, earR: -3 };
    case 'yawn': return { eyes: 'shut', headY: -2, earL: -20, earR: 20, sy: 1 + 0.03 * s(1.5) };
    case 'wake': return { low: 0.8, headY: 18, head: 5 * s(2), eyes: 'shut', earL: -34, earR: 8 * s(6) };
    case 'happy': return { up: 14 * Math.abs(s(8)), earL: -10 * s(8), earR: 10 * s(8) };
    case 'dance': return { yaw: 0.35 * s(5.2), up: 9 * Math.abs(s(5.2)), head: 7 * s(5.2), earL: 16 * s(5.2), earR: 16 * s(5.2) };
    case 'jump': return { yaw: SIDE, sy: 1.04, earL: -32, earR: -32, feet: 8 };
    case 'wave': return { head: 5 * s(4), earR: 22 + 14 * s(10) };
    case 'sad': return { low: 0.5, headY: 10, earL: -58, earR: 58 };
    case 'shy': return { yaw: -SIDE, headY: 5, earL: -20, earR: 20 };
    case 'stretch': { const up = Math.abs(s(0.9)); return { sy: 1 + 0.08 * up, sx: 1 - 0.04 * up, earL: -6, earR: 6 }; }
    default: return { sy: 1 + 0.014 * s(2.2), earL: twitch, head: f.curious ? 4 * s(1.5) : 0 };
  }
}

export function createBunny(stage) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('viewBox', `0 10 200 ${TALL}`);
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;left:0;top:0;z-index:1;pointer-events:none;overflow:visible;display:none;visibility:hidden;will-change:transform';
  stage.appendChild(svg);
  let paint = null, yaw = 0, on = false;
  const now = {};
  return {
    tall: 138, wide: WIDE / TALL, props: ['bubble', 'balloon'], hand: [0.08, 0.26], svg,
    wear(name) { paint = drawIn(COATS[name]); },
    show(yes) { on = yes; svg.style.display = yes ? 'block' : 'none'; svg.style.visibility = 'hidden'; },
    hit: (up, side) => side < (up > 0.75 ? 0.22 : 0.31),
    draw(p) {
      if (!on || !paint) return;
      const go = { ...REST, ...poseFor(p) };
      if (p.dir < 0) { go.yaw = -go.yaw; go.turn = -go.turn; [go.earL, go.earR] = [-go.earR, -go.earL]; }
      // ease between poses, except the parts that already move by themselves
      for (const part of ['low', 'headY', 'earL', 'earR', 'head', 'hang']) now[part] = go[part] = (now[part] ?? go[part]) + (go[part] - (now[part] ?? go[part])) * 0.35;
      yaw = go.yaw = yaw + (go.yaw - yaw) * 0.22;
      go.eyes = go.eyes === 'tight' ? 'tight' : go.eyes === 'shut' || p.eyes === 'shut' ? 'shut' : p.eyes === 'star' ? 'star' : 'open';
      go.turn += p.turn;
      go.sx *= p.sx;
      go.open = p.open;
      const k = p.h / TALL;
      svg.style.width = (200 * k).toFixed(1) + 'px';
      svg.style.height = p.h.toFixed(1) + 'px';
      svg.style.transform = `translate(${(p.x - 100 * k).toFixed(1)}px, ${(p.y - p.h).toFixed(1)}px)`;
      svg.innerHTML = paint(go);
      svg.style.visibility = 'visible';
    }
  };
}
