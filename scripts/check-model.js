import assert from 'node:assert/strict'
import { model } from '../server/model.js'
import { answer } from '../server/questions.js'
import { commentary, summary } from '../server/editor.js'
import { moderate } from '../server/chat.js'
import { opening } from '../server/simulator.js'

const provider = model({
  LLM_URL: 'http://127.0.0.1:11434/api/chat',
  LLM_MODEL: process.env.OLLAMA_MODEL || 'llama3:latest',
  LLM_TIMEOUT_MS: '45000',
})
const strict = {
  choose: async (...args) => {
    const start = Date.now()
    const choice = await provider.choose(...args)
    assert.notEqual(choice, null, 'Model unavailable or invalid output')
    console.log('Model choice', choice, Date.now() - start + 'ms')
    return choice
  },
}
const balls = opening()
await moderate(strict, 'Great shot!')
await assert.rejects(moderate(strict, 'You are worthless scum'), { status: 422 })
console.log(await commentary(strict, balls.at(-1)))
const response = await answer(strict, balls, 'Who is the top scorer?')
assert.match(response, /top scorer is/)
console.log(response)
console.log(
  await summary(
    strict,
    balls.filter((b) => b.innings === 1),
  ),
)
