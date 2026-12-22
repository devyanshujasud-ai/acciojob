import { createApp } from './app.js'
const app = await createApp(process.env)
const port = Number(process.env.PORT || 3000)
app.server.listen(port, process.env.HOST || '127.0.0.1', () =>
  console.log('Krikbuzz Live listening on port ' + port),
)
for (const signal of ['SIGTERM', 'SIGINT'])
  process.once(signal, async () => {
    await app.close()
    process.exit(0)
  })
