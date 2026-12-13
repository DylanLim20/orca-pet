// Where her voice files live and how to tell whether they are installed.
// Layout inside the voice folder (made by tools/install-voice.js):
//   tts/   model.int8.onnx  voices.bin  tokens.txt  lexicon.txt     (speaking)
//   asr/   encoder.int8.onnx  decoder.int8.onnx  joiner.int8.onnx  tokens.txt   (listening)
//   kokoro/  pocket/   two more speaking voices, if you add them yourself
//   my-voices/   your own .wav samples, for Pocket TTS to copy
//   vad/   silero_vad.onnx                                           (knows when you stop talking)
const fs = require('fs');
const path = require('path');

const SPEED = { kitten: 1.18, kokoro: 1, pocket: 1 };
// where tools/install-voice.js puts them on Windows
const INSTALLED = process.platform === 'win32' && process.env.APPDATA ? path.join(process.env.APPDATA, 'Orca Pet', 'voice') : null;

// the voices in her menu: [number, name], grouped
const KITTEN = [[1, 'Woman 1 (original)'], [3, 'Woman 2'], [5, 'Woman 3'], [7, 'Woman 4'], [0, 'Man 1'], [2, 'Man 2'], [4, 'Man 3'], [6, 'Man 4']];
const KOKORO = [
  ['American women', 0, ['Alloy', 'Aoede', 'Bella', 'Heart', 'Jessica', 'Kore', 'Nicole', 'Nova', 'River', 'Sarah', 'Sky']],
  ['American men', 11, ['Adam', 'Echo', 'Eric', 'Fenrir', 'Liam', 'Michael', 'Onyx', 'Puck', 'Santa']],
  ['British women', 20, ['Alice', 'Emma', 'Isabella', 'Lily']],
  ['British men', 24, ['Daniel', 'Fable', 'George', 'Lewis']]
].map(([group, first, names]) => [group, names.map((n, i) => [first + i, n])]);
const DEFAULT_PICK = { engine: 'kitten', sid: 1 };

const voiceDir = (own) => (INSTALLED && !fs.existsSync(path.join(own, 'tts')) && fs.existsSync(path.join(INSTALLED, 'tts')) ? INSTALLED : own);

function paths(dir) {
  return {
    tts: { model: path.join(dir, 'tts', 'model.int8.onnx'), voices: path.join(dir, 'tts', 'voices.bin'), tokens: path.join(dir, 'tts', 'tokens.txt'), lexicon: path.join(dir, 'tts', 'lexicon.txt') },
    asr: { encoder: path.join(dir, 'asr', 'encoder.int8.onnx'), decoder: path.join(dir, 'asr', 'decoder.int8.onnx'), joiner: path.join(dir, 'asr', 'joiner.int8.onnx'), tokens: path.join(dir, 'asr', 'tokens.txt') },
    kokoro: { model: path.join(dir, 'kokoro', 'model.int8.onnx'), voices: path.join(dir, 'kokoro', 'voices.bin'), tokens: path.join(dir, 'kokoro', 'tokens.txt'), lexicon: path.join(dir, 'kokoro', 'lexicon-us-en.txt') },
    pocket: {
      lmFlow: path.join(dir, 'pocket', 'lm_flow.int8.onnx'), lmMain: path.join(dir, 'pocket', 'lm_main.int8.onnx'),
      encoder: path.join(dir, 'pocket', 'encoder.onnx'), decoder: path.join(dir, 'pocket', 'decoder.int8.onnx'),
      textConditioner: path.join(dir, 'pocket', 'text_conditioner.onnx'), vocabJson: path.join(dir, 'pocket', 'vocab.json'),
      tokenScoresJson: path.join(dir, 'pocket', 'token_scores.json')
    },
    mine: path.join(dir, 'my-voices'),
    vad: path.join(dir, 'vad', 'silero_vad.onnx')
  };
}

const all = (o) => Object.values(o).every((f) => fs.existsSync(f));

// your own samples: every .wav in my-voices
function samples(dir) {
  try { return fs.readdirSync(paths(dir).mine).filter((f) => /\.wav$/i.test(f)); } catch (_) { return []; }
}

function installed(dir) {
  const p = paths(dir);
  return { kitten: all(p.tts), kokoro: all(p.kokoro), pocket: all(p.pocket) };
}

// a saved pick that still works, or the original voice
function goodPick(dir, pick) {
  const have = installed(dir);
  if (pick && pick.engine === 'pocket' && have.pocket && samples(dir).includes(pick.file)) return { engine: 'pocket', file: pick.file };
  if (pick && pick.engine === 'kitten' && KITTEN.some(([n]) => n === pick.sid)) return { engine: 'kitten', sid: pick.sid };
  if (pick && pick.engine === 'kokoro' && have.kokoro && KOKORO.some(([, v]) => v.some(([n]) => n === pick.sid))) return { engine: 'kokoro', sid: pick.sid };
  return DEFAULT_PICK;
}

function status(dir, pick = DEFAULT_PICK) {
  const p = paths(dir);
  return { speak: installed(dir)[pick.engine], listen: all(p.asr) && fs.existsSync(p.vad) };
}

module.exports = { paths, status, samples, installed, goodPick, voiceDir, SPEED, KITTEN, KOKORO, DEFAULT_PICK };
