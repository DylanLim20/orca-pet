// The actions of those who have legs: the bunnies. They stay on the ground, where the orca would swim.
// Same shape as actions.js: step() moves them and names a pose (a.frame), drawn in bunny.js by way of
// KIND_OF below. `own` tells app.js that being in the air here needs no balloon.
const smooth = (v) => { const c = Math.max(0, Math.min(1, v)); return c * c * (3 - 2 * c); };
const TAU = Math.PI * 2, sin = Math.sin;
const ground = (o) => o.H() - o.halfH();
const face = (o, dir) => { o.pose.heading = dir > 0 ? 0 : Math.PI; };
function start(a, o) {
  a.dir = o.pose.x < o.W() * 0.5 ? 1 : -1;
  a.x0 = o.pose.x;
  face(o, a.dir);
}
// along the ground, turning round at the edges
function go(a, o, speed) {
  const edge = o.halfLen() + 20;
  if (o.pose.x < edge) a.dir = 1; else if (o.pose.x > o.W() - edge) a.dir = -1;
  face(o, a.dir);
  o.pose.x += a.dir * speed * a.dt;
}
const steps = (name, t, speed) => name + Math.floor(t * speed) % 4;
// crouch, up and down again: 0 on the ground, 1 at the top
function leap(a, o, t, { crouch = 0.45, air = 1.1, high = 0.4, frame = 'jump', along = 60 } = {}) {
  const k = (t - crouch) / air;
  if (k < 0) { a.frame = 'crouch'; o.pose.y = ground(o); return 0; }
  if (k >= 1) { a.frame = 'land'; o.pose.y = ground(o); return 1; }
  a.frame = frame;
  o.pose.y = ground(o) - 4 * k * (1 - k) * o.H() * high;
  go(a, o, along);
  return k;
}
const still = (dur, pick, more = {}) => ({ dur, own: true, begin: start, step(a, o, t) { o.pose.y = ground(o); o.pose.speed = 0; a.frame = typeof pick === 'string' ? pick : pick(t, a, o); }, ...more });
const move = (dur, step, more = {}) => ({ dur, own: true, begin: start, step(a, o, t) { o.pose.y = ground(o); o.pose.speed = 0; step(a, o, t); }, ...more });
const flip = (way) => move(2.1, (a, o, t) => { const k = leap(a, o, t, { high: 0.3, frame: 'ball', along: 50 }); a.flip = k > 0 && k < 1 ? way * smooth(k) * TAU : 0; });

export const PEOPLE_ACTIONS = {
  // getting about (walking needs nothing here)
  sprint: move(4, (a, o, t) => { go(a, o, 300); a.frame = steps('run', t, 11); }),
  glide: move(3.4, (a, o, t) => {
    const k = leap(a, o, t, { crouch: 0.4, air: 2.3, high: 0.22, frame: 'glide', along: 190 });
    if (k > 0 && k < 1) a.flip = 0.22 * Math.cos(k * Math.PI);
  }),
  figure8: move(9, (a, o, t) => {
    const mid = Math.max(260 + o.halfLen(), Math.min(o.W() - 260 - o.halfLen(), a.x0)), q = (t / 9) * TAU * 2;
    const x = a.x0 + (mid + sin(q) * 240 - a.x0) * smooth(t);
    face(o, x >= o.pose.x ? 1 : -1);
    o.pose.x = x;
    a.frame = Math.abs(Math.cos(q)) < 0.22 ? 'twirl' : steps('run', t, 9);
  }),
  dive: move(2.4, (a, o, t) => { const k = leap(a, o, t, { high: 0.34, frame: 'glide', along: 150 }); if (k > 0 && k < 1) a.flip = -1.1 * smooth((k - 0.35) / 0.5); }),
  porpoise: move(4.8, (a, o, t) => leap(a, o, t % 1.2, { crouch: 0.2, air: 0.85, high: 0.14, frame: Math.floor(t / 1.2) % 2 ? 'star' : 'jump', along: 170 })),
  breathe: still(5, 'calm'),
  echolocate: still(3.6, (t, a, o) => {
    const beat = Math.floor(t * 3);
    if (t > 0.6 && t < 3 && beat !== a.beat) { a.beat = beat; const at = o.point(0.1, 0.45); o.fx.sonar(at.x, at.y, a.dir, o.size() * 0.8); }
    return 'call';
  }),
  fish: {
    dur: 14, own: true,
    begin(a, o) {
      start(a, o);
      a.fish = { x: Math.max(80, Math.min(o.W() - 80, o.pose.x + a.dir * o.W() * 0.35)), y: ground(o) - 30, dir: a.dir, t: 0 };
      o.fx.setFish(a.fish);
    },
    step(a, o, t) {
      o.pose.y = ground(o);
      o.pose.speed = 0;
      if (a.caught !== undefined) { a.frame = 'cheer'; if (t - a.caught > 1.8) a.done = true; return; }
      const f = a.fish;
      f.t = t;
      f.x += f.dir * 130 * a.dt;
      f.y = ground(o) - 40 - 50 * Math.abs(sin(t * 2.2));
      if (f.x > o.W() - 60) f.dir = -1;
      if (f.x < 60) f.dir = 1;
      const gap = f.x - o.pose.x;
      face(o, gap);
      o.pose.x += Math.sign(gap) * Math.min(Math.abs(gap), 210 * a.dt);
      a.frame = Math.abs(gap) < 150 ? 'reach' : steps('run', t, 10);
      if (Math.abs(gap) < 60 || t > 11.5) { a.caught = t; o.fx.setFish(null); }
    },
    end(a, o) { o.fx.setFish(null); }
  },
  // tricks
  roll: move(2.2, (a, o, t) => { go(a, o, t < 1.9 ? 150 : 0); a.frame = t < 1.9 ? 'ball' : 'land'; a.flip = t < 1.9 ? -smooth(t / 1.9) * TAU * 2 : 0; }),
  doubleroll: move(3.2, (a, o, t) => { a.frame = 'twirl'; o.state.spin = -smooth(t / 3) * TAU * 3; go(a, o, 30); }, { spins: true }),
  corkscrew: move(3, (a, o, t) => { a.frame = t < 2.5 ? 'cartwheel' : 'cheer'; go(a, o, t < 2.5 ? 170 : 0); a.flip = t < 2.5 ? -smooth(t / 2.5) * TAU * 2 : 0; }),
  backflip: flip(1),
  frontflip: flip(-1),
  breach: move(2.5, (a, o, t) => leap(a, o, t, { crouch: 0.5, air: 1.4, high: 0.55, frame: 'star', along: 70 })),
  tailslap: still(3.4, (t) => (t % 0.7 < 0.4 ? 'stomp' : 'sulk')),
  stalk: move(7, (a, o, t) => { if (t < 5.4) { go(a, o, t % 1.2 < 0.8 ? 55 : 0); a.frame = 'sneak'; } else a.frame = 'laugh'; }),
  bellyup: move(5, (a, o, t) => { a.frame = t < 4.5 ? 'handstand' : 'cheer'; a.flip = t < 4.5 ? 0.07 * sin(t * 4) : 0; if (t < 4.5) go(a, o, 16); }),
  dance: still(8, (t, a, o) => { o.pose.x = a.x0 + 14 * sin(t * 3.2); o.pose.y -= 10 * Math.abs(sin(t * 5.3)); return steps('dance', t, 3.4); }),
  // feelings
  greet: still(3.4, (t) => (t < 2.3 ? (t % 0.6 < 0.3 ? 'wave0' : 'wave1') : 'bow')),
  happy: still(4, (t, a, o) => { o.pose.y -= 16 * Math.abs(sin(t * 5)); return t % 2 < 1.2 ? 'cheer' : 'laugh'; }),
  wave: still(3, (t) => (t % 0.6 < 0.3 ? 'wave0' : 'wave1')),
  bow: still(2.4, 'bow'),
  cheer: still(3, 'cheer'),
  sad: still(4, 'sad'),
  shy: still(5, 'shy'),
  yawn: still(4, 'yawn'),
  proud: still(4, 'proud'),
  sulk: still(5, (t) => (t < 3.6 ? 'sulk' : 'sad')),
  // rest
  nap: still(40, (t, a, o) => { if (t % 2.2 < a.dt) { const at = o.point(0.14, 0.34); o.fx.snore(at.x, at.y); } return 'sleep'; }, { rest: true }),
  stretch: still(4, (t) => (t < 3.2 ? 'stretch' : 'calm'), { rest: true }),
  wake: still(6, (t) => (t < 2 ? 'wake' : t < 3.6 ? 'yawn' : t < 5.2 ? 'stretch' : 'stand')),
  // the rest has no orca version
  spyhop: still(5, (t, a, o) => { face(o, t % 2.8 < 1.4 ? a.dir : -a.dir); return 'look'; }),
  look: still(5, (t, a, o) => { face(o, t % 2.8 < 1.4 ? a.dir : -a.dir); return 'look'; }),
  think: still(5, 'think'),
  laugh: still(3, 'laugh'),
  reach: still(2.6, 'reach', { begin(a, o) { a.dir = Math.cos(o.pose.heading) >= 0 ? 1 : -1; } }),
  callout: still(3, 'call')
};

// what they do on their own, by mood of the moment
export const PEOPLE_OWN = {
  calm: ['breathe', 'look', 'think', 'stretch', 'float', 'float', 'dance', 'roll', 'laugh', 'stalk', 'wave', 'nap'],
  sleepy: ['nap', 'nap', 'nap', 'yawn', 'breathe', 'stretch'],
  playful: ['dance', 'dance', 'dance', 'happy', 'doubleroll', 'corkscrew']
};

// the name poseFor() in bunny.js knows a pose by
const KINDS = { walk: 'walk', run: 'run', wave: 'wave', dance: 'dance', cheer: 'happy', star: 'jump', call: 'callout' };
export const KIND_OF = (frame) => KINDS[String(frame).replace(/\d$/, '')] || frame || 'stand';
