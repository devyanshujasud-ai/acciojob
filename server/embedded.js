import { fork } from 'node:child_process'

// A single bounded queue prevents native requests from accumulating when the CPU is saturated.
export function embedded(config) {
  let ready = false,
    closed = false,
    running
  const pending = []
  const worker = fork(new URL('../inference/worker.js', import.meta.url), [], {
    env: {
      PATH: process.env.PATH,
      SystemRoot: process.env.SystemRoot || '',
      GGUF_PATH: config.GGUF_PATH,
      TEMP: process.env.TEMP || '/tmp',
      HOME: process.env.HOME || '/tmp',
      NODE_LLAMA_CPP_SKIP_DOWNLOAD: 'true',
    },
    execArgv: [],
  })
  function shutdown() {
    ready = false
    closed = true
    for (const entry of [running, ...pending]) entry?.finish(null)
    pending.length = 0
    running = null
    if (!worker.killed) worker.kill()
  }
  function dispatch() {
    if (running || !ready || closed) return
    while (pending.length) {
      const next = pending.shift()
      if (next.done) continue
      running = next
      worker.send(next.request)
      return
    }
  }
  worker.on('error', shutdown)
  worker.on('exit', shutdown)
  worker.on('message', (msg) => {
    if (msg.ready) {
      ready = true
      console.log('Local CPU model ready')
    } else if (running) {
      const { choice } = msg
      const valid = Object.hasOwn(running.request.options, choice)
      running.finish(valid ? choice : null)
      running = null
    }
    dispatch()
  })
  return {
    kind: 'SmolLM2',
    get enabled() {
      return ready
    },
    close: shutdown,
    choose(task, data, options) {
      if (closed || pending.length >= 4) return Promise.resolve(null)
      return new Promise((resolve) => {
        const entry = {
          request: { task, data, options },
          finish(value) {
            if (!entry.done) {
              entry.done = true
              clearTimeout(timer)
              resolve(value)
            }
          },
        }
        const timer = setTimeout(() => entry.finish(null), Number(config.LLM_TIMEOUT_MS) || 4900)
        if (Object.hasOwn(options, 'block')) pending.unshift(entry)
        else pending.push(entry)
        dispatch()
      })
    },
  }
}
