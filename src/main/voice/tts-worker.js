// Runs her voice off the main thread: making speech takes a moment and must never freeze her.
const path = require('path');
const { parentPort, workerData } = require('worker_threads');
const sherpa = require('sherpa-onnx-node');

const { paths, pick, speed } = workerData;
const MODEL = {
  kitten: () => ({ kitten: paths.tts, numThreads: 3 }),
  kokoro: () => ({ kokoro: paths.kokoro, numThreads: 4 }),
  pocket: () => ({ pocket: { ...paths.pocket, voiceEmbeddingCacheCapacity: 4 }, numThreads: 2 })      // remembers the copied voice
};
const tts = new sherpa.OfflineTts({ model: { ...MODEL[pick.engine](), debug: false, provider: 'cpu' }, maxNumSentences: 1 });

// Pocket TTS copies the voice in your sample; only the first 20 seconds are used
let copy = null;
if (pick.engine === 'pocket') {
  const w = sherpa.readWave(path.join(paths.mine, pick.file), false);
  copy = { speed, numSteps: 5, referenceAudio: w.samples.slice(0, 20 * w.sampleRate), referenceSampleRate: w.sampleRate };
}

parentPort.on('message', ({ id, text }) => {
  try {
    const a = tts.generate({ text, enableExternalBuffer: false, ...(copy ? { generationConfig: copy } : { sid: pick.sid, speed }) });   // Electron does not allow native buffers
    parentPort.postMessage({ id, samples: a.samples, rate: a.sampleRate }, [a.samples.buffer]);
  } catch (e) {
    parentPort.postMessage({ id, error: String(e && e.message || e) });
  }
});
parentPort.postMessage({ ready: true });
