/* Writes down what was said, on this device. The speech model is downloaded once from huggingface.co and kept by the
   browser; the recording is only ever passed from the page to this worker, and never leaves the device.
   Runs with Transformers.js (Apache-2.0). Models: Ohùn by apabiekun (CC BY-SA 4.0) and Whisper by OpenAI (MIT). */
const base = new URL('.', import.meta.url).href;
let lib, pipe, name;

self.onmessage = async ({data:{id, model, sound, tongue}}) => {
  const tell = (kind, more) => self.postMessage({id, kind, ...more});
  try {
    if (!lib) { lib = await import(base + 'transformers.web.min.js'); lib.env.allowLocalModels = false; if (self.localModels) { lib.env.allowLocalModels = true; lib.env.localModelPath = self.localModels } lib.env.backends.onnx.wasm.wasmPaths = base }
    if (name !== model.id) {
      await pipe?.dispose(); pipe = name = null; const files = {};
      const progress_callback = p => { if (p.status === 'progress' && p.total > 1e6) { files[p.file] = p.loaded; tell('loading', {done: Object.values(files).reduce((a, b) => a + b, 0)}) } };
      pipe = await lib.pipeline('automatic-speech-recognition', model.id, {revision: model.at, device: model.gpu ? 'webgpu' : 'wasm', dtype: model.gpu ? 'q4' : 'q8', progress_callback});
      name = model.id;
    }
    tell('hearing');
    const out = await pipe(sound, {language: tongue, task: 'transcribe', chunk_length_s: 30, stride_length_s: 4});
    tell('done', {text: out.text.trim()});
  } catch (e) { tell('failed', {why: String(e?.message || e)}) }
};
