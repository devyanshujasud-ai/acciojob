// Optional, CPU-only Railway profile. Verify the exact published model before use.
import { createHash } from 'node:crypto'
import { createReadStream, createWriteStream } from 'node:fs'
import { mkdir, rename, stat } from 'node:fs/promises'
import { pipeline } from 'node:stream/promises'
import { dirname } from 'node:path'
const revision = '09816acd5d99df7be770d85ea30822623dab342c'
const digest = '2e8040ceae7815abe0dcb3540b9995eaa1fa0d2ca9e797d0a635ae4433c68c2d'
const url =
  'https://huggingface.co/bartowski/SmolLM2-135M-Instruct-GGUF/resolve/' +
  revision +
  '/SmolLM2-135M-Instruct-Q4_K_M.gguf'
const file = process.env.GGUF_PATH || 'data/smollm.gguf'
await mkdir(dirname(file), { recursive: true })
async function valid(path) {
  if ((await stat(path).catch(() => null))?.size !== 105454432) return false
  const hash = createHash('sha256')
  for await (const chunk of createReadStream(path)) hash.update(chunk)
  return hash.digest('hex') === digest
}
if (!(await valid(file))) {
  const response = await fetch(url, { signal: AbortSignal.timeout(100000) })
  if (!response.ok) throw Error('Model download failed with HTTP ' + response.status)
  const tmp = file + '.part'
  await pipeline(response.body, createWriteStream(tmp))
  if (!(await valid(tmp))) throw Error('Model size or signature mismatch')
  await rename(tmp, file)
}
console.log('Verified SmolLM2-135M-Instruct Q4_K_M')
