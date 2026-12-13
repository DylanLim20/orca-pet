// Talking to her. Changed from the original: her words come straight from Ollama on this
// computer (free, no Hermes, no Docker, no key). This file is the only place that talks to it.
//
// Rules it keeps:
//  - It only ever calls 127.0.0.1. The address is a constant, not a setting.
//  - What you type and what she answers is never written to the log. Only that a chat happened.

const http = require('http');
const { spawn } = require('child_process');

const HOST = '127.0.0.1';
const PORT = 11434;
// her brains, picked in her menu. 'off' frees the memory.
const BRAINS = [
  ['smart', 'Smart (30b)', 'qwen3:30b-a3b-instruct-2507-q4_K_M'],
  ['fast', 'Fast (8b)', 'qwen3:8b'],
  ['off', 'Off', null]
];
const REPLY_MS = 240000;        // the first answer waits for the brain to load, which took up to 111 s here
const KEEP_LOADED = '30m';      // stays in memory this long after the last message
const PERSONA = [
  "You are Orca, a small, cute, playful orca who lives on your friend's desktop. You are warm, curious and a little cheeky.",
  'Answer in one or two short sentences of plain English. No emoji, lists or markdown.',
  'Start every reply with exactly one mood in square brackets: [neutral] [happy] [excited] [playful] [curious] [proud] [shy] [sleepy] [sad] or [sulk].',
  'Only when your friend asks you to do one of these things, add one action tag after the mood, then still say a few words:',
  '[do: play] [do: pause] [do: next] [do: previous] [do: louder] [do: quieter] [do: playlist NAME] for music;',
  '[do: come] [do: sleep] [do: wake] [do: dance] [do: spin] [do: flip] [do: jump] [do: follow] [do: explore] [do: other screen]',
  '[do: swim middle] (or left, right, top, bottom) for your body.',
  'If your friend tells you a new lasting fact about themselves, you may add [remember: the fact] after your words. Never do this for facts you already know, passwords or private numbers.',
  'Always say at least a few words to your friend; a tag alone is not an answer.',
  'You cannot open files, browse the web or see the screen. If you do not know something, say so.',
  'Example: [happy] [do: dance] Watch my best moves!'
].join('\n');
const bunny = (name, colour, nature) => PERSONA.replace(/^.*\n/, `You are ${name}, a small ${colour} bunny who lives on your friend's desktop. You are a real bunny with long ears, and you love carrots. You are ${nature}. `
  + 'Speak in normal words only: never an animal noise, or an action word such as "hop" in place of speech.\n');
// each bunny has a personality of its own; the rules and actions stay the same
const PERSONAS = {
  orca: PERSONA,
  'bunny-white': bunny('Snow', 'white', 'gentle and a little shy'),
  'bunny-brown': bunny('Cocoa', 'brown', 'bold and always hungry'),
  'bunny-grey': bunny('Ash', 'grey', 'calm, sleepy and wise')
};
const MOODS = ['neutral', 'happy', 'excited', 'playful', 'curious', 'proud', 'shy', 'sleepy', 'sad', 'sulk'];
const MAX_SENT = 600;           // longest message she is sent
const MAX_SHOWN = 420;          // longest reply shown; she is told to keep it short anyway
const KEEP = 12;                // messages of this conversation kept, so she can follow it (not saved to disk)

const ACTS = { play: 'play', pause: 'pause', next: 'next', previous: 'prev', louder: 'volup', quieter: 'voldown' };
const BODY = {
  come: 'goto:near', sleep: 'sleep', wake: 'greet', dance: 'dance', spin: 'doubleroll', flip: 'backflip',
  jump: 'breach', follow: 'follow', explore: 'explore', 'other screen': 'screen'
};
function readAction(words) {
  const t = String(words).trim();
  const low = t.toLowerCase();
  if (Object.prototype.hasOwnProperty.call(ACTS, low)) return { act: ACTS[low] };
  if (low === 'look' || low === 'look screen') return { act: 'look', mode: low === 'look' ? 'window' : 'screen' };
  const swim = /^swim\s+(laptop\s+)?(middle|left|right|top|bottom|top left|top right|bottom left|bottom right)$/.exec(low);
  if (swim) return { act: 'body', name: 'goto:' + swim[2], laptop: !!swim[1] };
  if (Object.prototype.hasOwnProperty.call(BODY, low)) return { act: 'body', name: BODY[low] };
  const list = /^playlist\b\s*(.*)$/i.exec(t);
  return list ? { act: 'playlist', name: list[1].trim() } : null;
}

class OrcaChat {
  constructor(log, opts = {}) {
    this.log = log || (() => {});
    this.host = opts.host || HOST;
    this.port = opts.port || PORT;
    this.history = [];
    this.notes = () => '';          // set by the app: what she remembers, as one line
    this.brain = 'fast';
    this.who = 'orca';              // whose personality: a key of PERSONAS
    this.server = null;             // Ollama, only if she had to start it herself
  }

  isOn() { return this.brain !== 'off'; }
  model() { return (BRAINS.find(([id]) => id === this.brain) || [])[2]; }

  system() {
    const note = this.notes();
    return { role: 'system', content: note ? PERSONAS[this.who] + '\n\n' + note : PERSONAS[this.who] };
  }

  // Another character: a fresh conversation, so she does not go on as the one before her.
  setWho(skin) {
    const who = PERSONAS[skin] ? skin : 'orca';
    if (who === this.who) return false;
    this.who = who;
    this.history = [];
    return true;
  }

  // Switch brain: the old one leaves memory first, so two are never loaded together.
  async setBrain(id) {
    if (id === this.brain || !BRAINS.some(([b]) => b === id)) return;
    const old = this.model();
    this.brain = id;
    await this.unload(old);
    if (this.brain !== id) return;            // switched again meanwhile
    if (id === 'off') this.stopServer(); else await this.warm();
  }

  // Load the brain before it is needed. Never throws.
  async warm() {
    const model = this.model();
    if (!model) return false;
    try {
      if (!(await this.ensureServer())) return false;
      // reading her personality now saves several seconds on the first answer
      const r = await this.post('/api/chat', {
        model, stream: false, think: false, keep_alive: KEEP_LOADED, options: { num_predict: 1 },
        messages: [this.system(), { role: 'user', content: 'Hi' }]
      });
      if (this.model() !== model) await this.unload(model);      // switched while loading
      return r.status === 200;
    } catch (_) { return false; }
  }

  async unload(model) {
    if (!model) return;
    try { await this.post('/api/generate', { model, keep_alive: 0 }, 5000); } catch (_) { /* not running: nothing is loaded */ }
  }

  // the brains Ollama has in memory now: name, size, size_vram
  async loaded() {
    try { return JSON.parse((await this.request('GET', '/api/ps', null, 1500)).body).models || []; } catch (_) { return []; }
  }

  async running() {
    try { return (await this.request('GET', '/api/version', null, 1500)).status === 200; } catch (_) { return false; }
  }

  // Starts Ollama if it is closed, and waits until it answers.
  async ensureServer() {
    if (await this.running()) return true;
    if (!this.server) {
      const child = spawn('ollama', ['serve'], { windowsHide: true, stdio: 'ignore' });
      const gone = () => { if (this.server === child) this.server = null; };
      child.on('error', (e) => { this.log('chat: could not start Ollama', e.code); gone(); });
      child.on('exit', gone);
      this.server = child;
    }
    for (let i = 0; i < 40; i++) {
      await new Promise((r) => setTimeout(r, 500));
      if (await this.running()) return true;
      if (!this.server) return false;
    }
    return false;
  }

  // Closes Ollama only if she started it.
  stopServer() { if (this.server) { this.server.kill(); this.server = null; } }

  async shutdown() { await this.unload(this.model()); this.stopServer(); }

  // One message in, one reply out: { ok, mood, text } or { ok: false, reason }.
  async send(message, max = MAX_SENT) {
    const text = String(message || '').trim().slice(0, Math.min(max, 4500));
    if (!text) return { ok: false, reason: 'empty' };
    const model = this.model();
    if (!model) return { ok: false, reason: 'off' };
    const messages = [...this.history, { role: 'user', content: text }];
    let res;
    try {
      if (!(await this.ensureServer())) return { ok: false, reason: 'offline' };
      res = await this.post('/api/chat', {
        model, stream: false, think: false, keep_alive: KEEP_LOADED, options: { num_predict: 200 }, messages: [this.system(), ...messages]
      });
    } catch (e) {
      this.log('chat: failed', e && e.code ? e.code : e && e.message);
      return { ok: false, reason: e && e.code === 'ECONNREFUSED' ? 'offline' : e && e.message === 'timeout' ? 'slow' : 'error' };
    }
    if (res.status === 404) return { ok: false, reason: 'nomodel' };
    if (res.status < 200 || res.status >= 300) { this.log('chat: http', res.status); return { ok: false, reason: 'error' }; }
    let raw;
    try { raw = JSON.parse(res.body).message.content; } catch (_) { return { ok: false, reason: 'error' }; }
    if (typeof raw !== 'string') return { ok: false, reason: 'error' };
    raw = raw.replace(/<think>[\s\S]*?(<\/think>|$)/gi, '');       // never show her reasoning
    if (!raw.trim()) return { ok: false, reason: 'error' };
    const reply = OrcaChat.parse(raw);
    this.history = [...messages, { role: 'assistant', content: raw }].slice(-KEEP);
    this.log('chat: replied');
    return { ok: true, ...reply };
  }

  // "[happy] Hello!" becomes { mood: 'happy', text: 'Hello!' }. Anything odd falls back to neutral.
  static parse(raw) {
    // "[do: next]" asks the app to do something; only the actions listed in readAction exist
    const doing = /\[do:\s*([^\]]{1,80})\]/i.exec(raw);
    const action = doing ? readAction(doing[1]) : null;
    raw = raw.replace(/\[do:[^\]]*\]/gi, ' ');
    const rem = /\[remember:\s*([^\]]{3,200})\]/i.exec(raw);
    if (rem) raw = raw.replace(rem[0], ' ');
    raw = raw.replace(new RegExp(`^\\s*(${MOODS.join('|')})\\s+(?=[A-Z])`), '[$1] ');   // she sometimes forgets the brackets
    const m = /^\s*\[([a-zA-Z]+)\]\s*/.exec(raw);
    const mood = m && MOODS.includes(m[1].toLowerCase()) ? m[1].toLowerCase() : 'neutral';
    let text = (m ? raw.slice(m[0].length) : raw).replace(/[*_`#>]/g, '').replace(/\s+/g, ' ').trim();
    if (text.length > MAX_SHOWN) text = text.slice(0, MAX_SHOWN).replace(/\s\S*$/, '') + '…';
    const out = { mood, text: text || 'Hmm?' };
    if (rem) out.remember = rem[1].trim();
    if (action) out.action = action;
    return out;
  }

  post(route, body, ms) { return this.request('POST', route, body, ms); }

  request(method, route, body, ms = REPLY_MS) {
    return new Promise((resolve, reject) => {
      const data = body ? JSON.stringify(body) : '';
      const req = http.request({
        host: this.host, port: this.port, path: route, method, timeout: ms,
        headers: data ? { 'Content-Type': 'application/json', 'Content-Length': Buffer.byteLength(data) } : {}
      }, (r) => {
        let out = '';
        r.setEncoding('utf8');
        r.on('data', (c) => { out += c; if (out.length > 2e6) req.destroy(new Error('too big')); });
        r.on('end', () => resolve({ status: r.statusCode, body: out }));
      });
      req.on('timeout', () => req.destroy(new Error('timeout')));
      req.on('error', reject);
      req.end(data);
    });
  }
}

module.exports = { OrcaChat, BRAINS };
