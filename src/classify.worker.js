import { classify } from './inference'
self.onmessage = async ({ data }) => {
  try {
    const results = await classify(data, progress => self.postMessage({ progress }))
    self.postMessage({ results })
  } catch {
    self.postMessage({ error: true })
  }
}
