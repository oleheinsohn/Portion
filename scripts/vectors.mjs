import { foods } from '../src/food.js'
import { Tokenizer } from '@huggingface/tokenizers'
import * as ort from 'onnxruntime-web/wasm'
import fs from 'node:fs'
const path = process.argv[2] || '../tmp'
const read = (n) => fs.readFileSync(path + '/' + n)
const tokenizer = new Tokenizer(
  JSON.parse(read('tokenizer.json')),
  JSON.parse(read('tokenizer_config.json')),
)
ort.env.wasm.numThreads = 1
const model = await ort.InferenceSession.create(
  read('text_model_quantized.onnx'),
)
const labels = foods
  .map((x) => x.label)
  .concat([
    'an object that is not food',
    'a person',
    'a landscape',
    'a computer screen',
    'an empty plate',
    'food packaging',
    'a blurry photo',
  ])
const vectors = new Float32Array(512 * labels.length)
for (const prompt of ['a photo of ', 'a close up photo of ']) {
  for (let i = 0; i < labels.length; i += 8) {
    const ids = labels
      .slice(i, i + 8)
      .map((x) => tokenizer.encode(prompt + x + '.').ids)
    const n = Math.max(...ids.map((a) => a.length))
    const data = BigInt64Array.from(
      ids.flatMap((a) => a.concat(Array(n - a.length).fill(49407))),
      BigInt,
    )
    const outputs = await model.run({
      input_ids: new ort.Tensor('int64', data, [ids.length, n]),
    })
    const x = outputs.text_embeds.data
    for (let j = 0; j < x.length; j += 512) {
      const norm = Math.hypot(...x.slice(j, j + 512))
      for (let k = 0; k < 512; k++) vectors[i * 512 + j + k] += x[j + k] / norm
    }
  }
}
for (let j = 0; j < vectors.length; j += 512) {
  const norm = Math.hypot(...vectors.slice(j, j + 512))
  for (let k = 0; k < 512; k++) vectors[j + k] /= norm
}
fs.writeFileSync('public/labels-v1.bin', Buffer.from(vectors.buffer))
console.log('Generated', labels.length, 'vectors')
