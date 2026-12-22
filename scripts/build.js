import { build } from 'esbuild'
import { cp, mkdir, readFile, writeFile, readdir } from 'node:fs/promises'
import { createHash } from 'node:crypto'
import sharp from 'sharp'
await mkdir('dist', { recursive: true })
await cp('public', 'dist', { recursive: true })
for (const size of [192, 512])
  await sharp('public/mark.svg', { density: 1200 })
    .resize(size, size)
    .flatten({ background: '#0e131b' })
    .png()
    .toFile('dist/icon-' + size + '.png')
await build({
  entryPoints: ['client/main.jsx'],
  bundle: true,
  external: ['/stadium.webp'],
  minify: true,
  jsx: 'automatic',
  outfile: 'dist/app.js',
  loader: { '.woff2': 'file', '.svg': 'file' },
  define: { 'process.env.NODE_ENV': '"production"' },
})
const files = (await readdir('dist')).filter((f) => f !== 'sw.js' && !f.endsWith('.txt'))
const hash = createHash('sha256')
for (const file of files) hash.update(await readFile('dist/' + file))
const worker = await readFile('public/sw.js', 'utf8')
await writeFile(
  'dist/sw.js',
  worker
    .replace('__HASH__', hash.digest('hex').slice(0, 12))
    .replace('__FILES__', JSON.stringify(['/', ...files.map((f) => '/' + f)])),
)
