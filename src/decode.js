import { BrowserMultiFormatOneDReader } from '@zxing/browser'
import { BarcodeFormat, DecodeHintType } from '@zxing/library'
const hints = new Map([
  [
    DecodeHintType.POSSIBLE_FORMATS,
    [BarcodeFormat.EAN_13, BarcodeFormat.EAN_8, BarcodeFormat.UPC_A],
  ],
  [DecodeHintType.TRY_HARDER, true],
])
const reader = new BrowserMultiFormatOneDReader(hints)
const canvas = document.createElement('canvas')
export function decode(frame) {
  const w = frame.videoWidth || frame.naturalWidth,
    h = frame.videoHeight || frame.naturalHeight
  if (!w || !h) return null
  const scale = Math.min(1, 1350 / Math.max(w, h))
  if (canvas.width !== Math.floor(w * scale)) canvas.width = w * scale
  if (canvas.height !== Math.floor(h * scale)) canvas.height = h * scale
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  ctx.drawImage(frame, 0, 0, canvas.width, canvas.height)
  try {
    return reader.decodeFromCanvas(canvas).getText()
  } catch {
    return null
  }
}
