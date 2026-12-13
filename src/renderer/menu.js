// The Skins pop-up: a picture of everyone. Click one to switch, + to bring it out as well, − to put it away.
// Hold one and drag it to change the order.
const $ = (id) => document.getElementById(id);
const size = (mb) => (mb >= 1000 ? (mb / 1024).toFixed(1) + ' GB' : Math.round(mb) + ' MB');
const tiles = new Map();

function make({ id, name }) {
  const tile = document.createElement('div');
  tile.className = 'tile';
  const pick = document.createElement('button');
  const img = document.createElement('img');
  const label = document.createElement('span');
  const ram = document.createElement('small');
  const more = document.createElement('button');
  img.alt = '';
  img.draggable = false;
  label.textContent = name;
  pick.className = 'pick';
  pick.onclick = () => window.skins.choose(id);
  more.className = 'more';
  more.onclick = () => (tile.classList.contains('out') ? window.skins.remove(id) : window.skins.add(id));
  pick.append(img, label, ram);
  tile.append(pick, more);
  tile.dataset.id = id;
  tile.addEventListener('pointerdown', (e) => { if (e.button === 0 && e.target !== more) lift = { tile, id: e.pointerId, x: e.clientX, y: e.clientY, startX: e.clientX, startY: e.clientY, moving: false }; });
  $('tiles').append(tile);
  const t = { tile, img, ram, more, name };
  tiles.set(id, t);
  return t;
}

// ---------------------------------------------------------------- changing the order
const START = 6;                // px before a press becomes a drag, so a shaky click still works
const EDGE = 44;                // this close to the top or bottom the list scrolls
const box = $('tiles');
let lift = null;                // the tile being held
const calm = matchMedia('(prefers-reduced-motion: reduce)');

// the pointer in the list's own coordinates, which do not change while tiles slide about
const spot = () => { const r = box.getBoundingClientRect(); return { x: lift.x - r.left, y: lift.y - r.top + box.scrollTop }; };

function moveTo(next) {                    // puts the held tile before `next`, and the others slide over
  const { tile } = lift;
  if (next === tile || next === tile.nextSibling) return;
  const was = [...box.children].map((t) => [t, t.offsetLeft, t.offsetTop]);
  box.insertBefore(tile, next);
  for (const [t, x, y] of was) {
    const dx = x - t.offsetLeft, dy = y - t.offsetTop;
    if (t !== tile && (dx || dy) && !calm.matches) t.animate([{ transform: `translate(${dx}px, ${dy}px)` }, { transform: 'none' }], { duration: 150, easing: 'ease-out' });
  }
}

function place() {
  const { tile } = lift, p = spot(), all = [...box.children];
  const under = all.find((t) => t !== tile && p.x >= t.offsetLeft && p.x < t.offsetLeft + t.offsetWidth && p.y >= t.offsetTop && p.y < t.offsetTop + t.offsetHeight);
  const last = all[all.length - 1];
  if (under) moveTo(all.indexOf(under) > all.indexOf(tile) ? under.nextSibling : under);
  else if (last !== tile && (p.y > last.offsetTop + last.offsetHeight || (p.y > last.offsetTop && p.x > last.offsetLeft + last.offsetWidth))) moveTo(null);
  tile.style.transform = `translate(${p.x - lift.gx - tile.offsetLeft}px, ${p.y - lift.gy - tile.offsetTop}px)`;
}

function scrollNearEdge() {
  if (!lift || !lift.moving) return;
  const r = box.getBoundingClientRect(), up = EDGE - (lift.y - r.top), down = EDGE - (r.bottom - lift.y);
  const by = up > 0 ? -Math.min(up, EDGE) : down > 0 ? Math.min(down, EDGE) : 0;
  if (by) {
    const was = box.scrollTop;
    box.scrollTop += Math.sign(by) * Math.ceil(Math.abs(by) / 6);
    if (box.scrollTop !== was) place();
  }
  requestAnimationFrame(scrollNearEdge);
}

window.addEventListener('pointermove', (e) => {
  if (!lift || e.pointerId !== lift.id) return;
  lift.x = e.clientX;
  lift.y = e.clientY;
  if (!lift.moving) {
    if (Math.hypot(lift.x - lift.startX, lift.y - lift.startY) < START) return;
    const r = lift.tile.getBoundingClientRect();
    Object.assign(lift, { moving: true, gx: lift.startX - r.left, gy: lift.startY - r.top });
    lift.tile.setPointerCapture(lift.id);
    lift.tile.classList.add('lifted');
    requestAnimationFrame(scrollNearEdge);
  }
  place();
});

let dropped = 0;                // when a drag ended: the click that comes with it must not choose the skin
function letGo() {
  if (!lift) return;
  const { tile, moving } = lift;
  lift = null;
  if (!moving) return;
  dropped = performance.now();
  tile.classList.remove('lifted');
  tile.style.transform = '';
  window.skins.order([...box.children].map((t) => t.dataset.id));
}
window.addEventListener('pointerup', letGo);
window.addEventListener('pointercancel', letGo);
window.addEventListener('click', (e) => { if (performance.now() - dropped < 80) { e.stopPropagation(); e.preventDefault(); } }, true);

window.skins.onState((s) => {
  for (const skin of s.skins) {
    const t = tiles.get(skin.id) || make(skin);
    const main = skin.id === s.main, out = s.extras.includes(skin.id);
    t.tile.classList.toggle('main', main);
    t.tile.classList.toggle('out', out);
    t.more.hidden = main;
    t.more.disabled = !out && s.full;
    t.more.textContent = out ? '−' : '+';
    t.more.setAttribute('aria-label', (out ? 'Put away ' : 'Bring out ') + t.name);
    t.ram.textContent = s.ram[skin.id] ? size(s.ram[skin.id]) : '';
    const picture = s.pictures[skin.id];
    if (picture && t.img.src !== picture) t.img.src = picture;
    t.img.style.visibility = picture ? '' : 'hidden';
  }
  $('count').textContent = `${1 + s.extras.length} / ${s.max}`;
  $('brainUse').textContent = s.brain ? `${size(s.brain.ram)} + ${size(s.brain.graphics)} graphics` : 'Off';
});
$('close').onclick = () => window.skins.close();
window.addEventListener('keydown', (e) => { if (e.key === 'Escape') window.skins.close(); });
