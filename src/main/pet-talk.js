// Short chats between two pets that are out together, now and then. The brain in Ollama writes them.
// It is told only which pets are talking and what they are: nothing about you. When the brain is off,
// or loading it would fill the memory, they use the written chats below.

const os = require('os');

const KINDS = {
  orca: { name: 'Orca', nature: 'an orca, a real sea animal that is swimming through the air. Playful and a little cheeky. Talks about the sea, fish and waves' },
  'bunny-white': { name: 'Snow', nature: 'a white bunny, a small furry animal with long ears. Gentle and a bit shy. Loves carrots' },
  'bunny-brown': { name: 'Cocoa', nature: 'a brown bunny, a small furry animal with long ears. Bold and always hungry' },
  'bunny-grey': { name: 'Ash', nature: 'a grey bunny, a small furry animal with long ears. Calm, sleepy and wise' }
};
const kindOf = (skin) => KINDS[skin] || KINDS.orca;

const TOPICS = ['what is hiding behind the windows', 'who is the fastest', 'a snack they want to share', 'a funny dream', 'the taskbar they are standing on',
  'the mouse pointer', 'a tiny mystery', 'a silly plan', 'floating up high', 'a game to play', 'the weather', 'what makes the other one special'];
const pickOne = (list) => list[Math.floor(Math.random() * list.length)];

const WRITTEN = [
  ['Do you ever wonder what is behind the windows?', 'More windows, I think.', 'That is a lot of windows.'],
  ['I saw the mouse pointer again today.', 'Did you catch it?', 'It is very fast.'],
  ['Want to share a snack?', 'You have snacks?', 'No. I hoped you did.'],
  ['I had a dream that I was huge.', 'How huge?', 'Two taskbars tall!'],
  ['You look nice today.', 'You say that every day.', 'It is true every day!'],
  ['Race you to the other side?', 'Right after my nap.', 'So, tomorrow then.']
];

const FORMAT = { type: 'object', properties: { lines: { type: 'array', minItems: 3, maxItems: 4, items: { type: 'string' } } }, required: ['lines'] };

function messages(a, b) {
  const [A, B] = [kindOf(a), kindOf(b)];
  return [
    { role: 'system', content: 'You write short, cute, kind chats between two tiny pets living on a computer screen. Plain simple English, no emoji, no narration. '
      + 'Each line is one full sentence of 4 to 12 words that answers the line before it. They know what kind of creature they are and it shows in what they talk about. '
      + 'They speak in normal words only: never an animal noise, a sound effect or an action word such as hop, click or sniff in place of speech.' },
    { role: 'user', content: `A is ${A.name}, ${A.nature}. B is ${B.name}, ${B.nature}. They talk about ${pickOne(TOPICS)}. Write 3 or 4 lines, taking turns, A first. The last line is funny or sweet.` }
  ];
}

// made-up noises at the start of a line, in case the brain writes one anyway
const SOUND = /^(?:(?:click|hop|boing|sniff|squeak|thump|binky|e?hehe|splash|hmm+|meow)(?![a-z'])(?:[\s,.!~-]+|$))+/i;

// The brain's answer as lines for the speech, or null if it is not a usable chat.
function read(raw) {
  let list;
  try { list = JSON.parse(raw).lines; } catch (_) { return null; }
  if (!Array.isArray(list)) return null;
  const lines = list.filter((l) => typeof l === 'string').map((l) => {
    let text = l.replace(/^\s*(?:A|B|Orca|Snow|Cocoa|Ash)\s*:\s*/, '').replace(/[*_`"[\]]/g, '').replace(/\s+/g, ' ').trim();
    const sound = SOUND.exec(text);
    if (sound && /[!.~,]\s*$/.test(sound[0])) text = text.slice(sound[0].length);         // "Hop! Hello", but not "Hop on, let's go"
    return text && text[0].toUpperCase() + text.slice(1);
  }).filter((l) => l.split(' ').length > 1).slice(0, 4);
  return lines.length >= 2 && lines.every((l) => l.length <= 110) ? lines : null;
}

const FULL = 0.72;              // the laptop's memory is this full: do not load a brain just for a chat

// chat: the OrcaChat, the only one that talks to Ollama
async function write(chat, a, b) {
  const model = chat.model();
  if (!model) return null;
  try {
    const loaded = (await chat.loaded()).some((m) => m.name === model);
    if (!loaded && 1 - os.freemem() / os.totalmem() > FULL) return null;
    if (!(await chat.ensureServer())) return null;
    const r = await chat.post('/api/chat', {
      model, stream: false, think: false, format: FORMAT, messages: messages(a, b),
      keep_alive: loaded ? '30m' : 0,                 // only for this chat if it was not in use already
      options: { num_predict: 200, temperature: 0.9 }
    }, 120000);
    return r.status === 200 ? read(JSON.parse(r.body).message.content) : null;
  } catch (_) { return null; }
}

module.exports = { write, read, messages, written: () => pickOne(WRITTEN) };
