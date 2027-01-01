#!/usr/bin/env python3
"""Turns the VITS OpenBible voices (Coqui and Masakhane, CC BY-SA 4.0) into files the web page can read aloud with.
   python3 tools/voices.py <folder with one folder a language: config.json, speakers.pth, model_last.pth> <where to write>   (needs coqui-tts, onnx and onnxscript)
The numbers are kept at half size (58 MB a language instead of 114) and opened up again when the voice loads, so the sound is the same."""
import sys, os, json, numpy as np, onnx
from onnx import numpy_helper as N, helper as H, TensorProto as P
NAMES = {'Yoruba': 'Yoruba', 'Hausa': 'Hausa', 'Igbo': 'Igbo', 'Swahili': 'Swahili', 'Arabic-Standard': 'Arabic', 'Bengali': 'Bengali', 'Tamil': 'Tamil'}
def full(src, out):
    from TTS.tts.configs.vits_config import VitsConfig
    from TTS.tts.models.vits import Vits
    c = VitsConfig(); c.load_json(src + '/config.json'); c.speakers_file = c.model_args.speakers_file = src + '/speakers.pth'
    m = Vits(c); m.load_checkpoint(c, src + '/model_last.pth', eval=True); m.export_onnx(out + '.full.onnx', verbose=False); k = m.tokenizer.characters
    json.dump({'chars': k.vocab, 'blank': k.char_to_id(k.blank) if k.blank else None, 'add_blank': m.tokenizer.add_blank, 'sr': c.audio.sample_rate}, open(out + '.json', 'w'), ensure_ascii=False)
def half(big, small):
    m = onnx.load(big); g = m.graph; front = []
    for t in g.initializer:
        if t.data_type == P.FLOAT and np.prod(t.dims) > 256:
            a = N.to_array(t).astype(np.float16); name = t.name; t.CopyFrom(N.from_array(a, name + '.half')); front.append(H.make_node('Cast', [name + '.half'], [name], to=P.FLOAT))
    nodes = [*front, *g.node]; del g.node[:]; g.node.extend(nodes); onnx.checker.check_model(m); onnx.save(m, small)
if __name__ == '__main__':
    src, out = sys.argv[1:3]; os.makedirs(out, exist_ok=True)
    for a, b in NAMES.items():
        o = f'{out}/{b}'
        if not os.path.exists(o + '.full.onnx'): full(f'{src}/{a}', o)
        half(o + '.full.onnx', o + '.onnx'); print(b, os.path.getsize(o + '.onnx') // 10**6, 'MB')
