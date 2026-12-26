import { copyFileSync, existsSync, readFileSync, writeFileSync } from 'node:fs'
import { createHash } from 'node:crypto'
for (const ext of ['wasm', 'mjs']) {
  const file = 'ort-wasm-simd-threaded.' + ext
  copyFileSync('node_modules/onnxruntime-web/dist/' + file, 'public/' + file)
}
const dest = 'public/vision-v1.onnx'
const url =
  'https://huggingface.co/Xenova/clip-vit-base-patch32/resolve/main/onnx/vision_model_quantized.onnx'
const bytes = existsSync(dest)
  ? readFileSync(dest)
  : Buffer.from(await (await fetch(url)).arrayBuffer())
if (
  createHash('sha256').update(bytes).digest('hex') !==
  '583fd1110a514667812fee7d684952aaf82a99b959760c8d7dca7e0ab9839299'
)
  throw Error('Unerwartete Version des CLIP-Modells')
if (!existsSync(dest)) writeFileSync(dest, bytes)
