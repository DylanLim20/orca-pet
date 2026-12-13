// What keeps a bunny up in the air: an umbrella, a balloon or a bubble.
// Drawn in two layers, behind and in front of the pet, in units of 262 to the pet's height.

const INK = '#241A26';
const p = (d, fill = 'none', line = INK, w = 5) => `<path d="${d}" fill="${fill}" stroke="${line}" stroke-width="${w}" stroke-linecap="round" stroke-linejoin="round"/>`;

// 0,0 is the hand that holds it
const CANOPY = 'M-118 -208C-112 -282 -62 -314 0 -314C62 -314 112 -282 118 -208Q98 -226 78 -210Q58 -228 39 -210Q20 -228 0 -210Q-20 -228 -39 -210Q-58 -228 -78 -210Q-98 -226 -118 -208Z';
const PICTURES = {
  umbrella: {
    back: p('M0 12V-312', 'none', INK, 10) + p('M0 12V-312', 'none', '#C98B5B', 4) + '<g data-canopy>' + p(CANOPY, '#8CB8F0')
      + p('M-78 -210C-72 -262 -44 -298 0 -314C-22 -288 -38 -252 -39 -210Q-58 -228 -78 -210ZM39 -210C38 -252 22 -288 0 -314C44 -298 72 -262 78 -210Q58 -228 39 -210Z', '#FFF8EC', INK, 3) + p('M0 -314V-326') + '</g>',
    front: p('M0 -14V26q0 13 -11 13q-10 0 -10 -10', 'none', INK, 10) + p('M0 -14V26q0 13 -11 13q-10 0 -10 -10', 'none', '#C98B5B', 4)
  },
  balloon: {
    back: p('M0 0C22 -60 -20 -120 0 -196', 'none', INK, 3.5) + p('M0 -206L-10 -192H10Z', '#F0718C', INK, 4) + `<ellipse cx="0" cy="-268" rx="54" ry="64" fill="#F58FA4" stroke="${INK}" stroke-width="5"/>` + p('M-28 -296C-24 -310 -16 -316 -6 -318', 'none', '#FFE3E9', 8),
    front: ''
  },
  bubble: {
    back: '',
    front: '<circle cx="0" cy="-118" r="158" fill="rgba(168,216,255,.2)" stroke="rgba(120,170,215,.75)" stroke-width="7"/><circle cx="0" cy="-118" r="158" fill="none" stroke="rgba(236,249,255,.95)" stroke-width="3.5"/>'
      + p('M-112 -168C-98 -208 -72 -232 -38 -244', 'none', 'rgba(255,255,255,.95)', 11) + '<circle cx="92" cy="-34" r="9" fill="rgba(255,255,255,.85)"/>'
  },
  // a balloon or bubble that has just burst, around its own middle
  pop: {
    back: '',
    front: [0, 45, 90, 135, 180, 225, 270, 315].map((a) => `<g transform="rotate(${a})">${p('M0 -46V-82', 'none', INK, 13)}${p('M0 -46V-82', 'none', '#FFD66B', 7)}</g>`).join('')
  }
};

const SIZE = 262;                // the units of one pet's height
const handOf = (f) => (f.kind === 'bubble' ? [0, 0] : f.hand);
// a spot on the screen, in the drawing's own units (0,0 is the hand)
function inside(f, x, y) {
  const a = -f.turn * Math.PI / 180, dx = x - f.x, dy = y - f.y + f.h / 2, [hx, hy] = handOf(f);
  return [(dx * Math.cos(a) - dy * Math.sin(a) - hx * f.h) * SIZE / f.h, (dx * Math.sin(a) + dy * Math.cos(a) - f.h / 2 + hy * f.h) * SIZE / f.h];
}
// the other way: where a spot of the drawing is on the screen
export function propSpot(f, u, v) {
  const a = f.turn * Math.PI / 180, [hx, hy] = handOf(f), x = hx * f.h + u * f.h / SIZE, y = f.h / 2 - hy * f.h + v * f.h / SIZE;
  return { x: f.x + x * Math.cos(a) - y * Math.sin(a), y: f.y - f.h / 2 + x * Math.sin(a) + y * Math.cos(a) };
}
export function onProp(f, x, y) {
  const [u, v] = inside(f, x, y);
  if (f.kind === 'umbrella') return (Math.abs(u) < 122 && v > -330 && v < -200) || (Math.abs(u) < 16 && v > -205 && v < -40);
  if (f.kind === 'balloon') return Math.hypot(u / 62, (v + 264) / 74) < 1;
  return Math.hypot(u, v + 118) < 162;
}
export const PROP_MIDDLE = { umbrella: -250, balloon: -268, bubble: -118 };
// how much room it takes on the screen, for the click-through check
export function propBox(f) {
  const c = propSpot(f, 0, PROP_MIDDLE[f.kind]), r = (f.kind === 'umbrella' ? 130 : f.kind === 'balloon' ? 76 : 164) * f.h / SIZE;
  return { x: c.x - r, y: c.y - r, w: 2 * r, h: 2 * r };
}

export function createProps(stage) {
  const layer = (z) => {
    const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svg.setAttribute('aria-hidden', 'true');
    svg.style.cssText = `position:absolute;left:0;top:0;width:1px;height:1px;z-index:${z};pointer-events:none;overflow:visible;display:none`;
    const g = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    svg.appendChild(g);
    stage.appendChild(svg);
    return { svg, g };
  };
  const back = layer(0), front = layer(2);
  let kind = null, canopy = null;

  // f: kind, x, y (the pet's feet, in pixels), h (its height), hand (from the feet, in heights), turn, open (0 to 1)
  return function draw(f) {
    if ((f ? f.kind : null) !== kind) {
      kind = f ? f.kind : null;
      back.g.innerHTML = kind ? PICTURES[kind].back : '';
      front.g.innerHTML = kind ? PICTURES[kind].front : '';
      canopy = back.g.querySelector('[data-canopy]');
      back.svg.style.display = front.svg.style.display = kind ? 'block' : 'none';
    }
    if (!f) return;
    const k = f.h / SIZE, grow = Math.max(0.01, Math.min(1, f.open * 1.6));
    const [hx, hy] = handOf(f);
    back.svg.style.opacity = front.svg.style.opacity = f.fade ?? 1;
    const t = `translate(${f.x.toFixed(1)} ${f.y.toFixed(1)}) rotate(${f.turn.toFixed(2)} 0 ${(-f.h / 2).toFixed(1)}) translate(${(hx * f.h).toFixed(1)} ${(-hy * f.h).toFixed(1)}) scale(${(k * grow).toFixed(3)})`;
    back.g.setAttribute('transform', t);
    front.g.setAttribute('transform', t);
    // the umbrella comes out shut and then opens
    if (canopy) canopy.setAttribute('transform', `translate(0 -314) scale(${Math.max(0.14, Math.min(1, (f.open - 0.4) / 0.5)).toFixed(3)} 1) translate(0 314)`);
  };
}

// stars going round the head of one that fell from high up. f: x, y (feet), h, t (seconds since it landed), fade
export function createStars(stage) {
  const svg = document.createElementNS('http://www.w3.org/2000/svg', 'svg');
  svg.setAttribute('aria-hidden', 'true');
  svg.style.cssText = 'position:absolute;left:0;top:0;width:1px;height:1px;z-index:2;pointer-events:none;overflow:visible;display:none';
  let d = '';
  for (let i = 0; i < 10; i++) { const a = i * Math.PI / 5 - Math.PI / 2, r = i % 2 ? 6 : 14; d += (i ? 'L' : 'M') + (r * Math.cos(a)).toFixed(1) + ' ' + (r * Math.sin(a)).toFixed(1); }
  svg.innerHTML = [0, 1, 2, 3].map(() => `<g>${p(d + 'Z', '#FFD66B', INK, 3)}</g>`).join('');
  stage.appendChild(svg);
  const stars = [...svg.children];
  return function draw(f) {
    svg.style.display = f ? 'block' : 'none';
    if (!f) return;
    stars.forEach((s, i) => {
      const a = f.t * 5 + i * Math.PI / 2, near = Math.sin(a), k = f.h / SIZE * (1 + 0.25 * near);
      s.setAttribute('transform', `translate(${(f.x + Math.cos(a) * f.h * 0.36).toFixed(1)} ${(f.y - f.h * 0.9 + near * f.h * 0.07).toFixed(1)}) rotate(${(f.t * 90).toFixed(0)}) scale(${k.toFixed(3)})`);
      s.setAttribute('opacity', ((near < -0.3 ? 0.45 : 1) * f.fade).toFixed(2));
    });
  };
}
