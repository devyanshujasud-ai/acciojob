import assert from 'node:assert/strict'
import { embedded } from '../server/embedded.js'
import { opening } from '../server/simulator.js'
import { summary, commentary } from '../server/editor.js'
import { explain } from '../server/questions.js'
import { moderate } from '../server/chat.js'
const provider = embedded({ GGUF_PATH: 'data/smollm.gguf', LLM_TIMEOUT_MS: 35000 })
const strict = {
  choose: async (...args) => {
    const start = Date.now()
    const choice = await provider.choose(...args)
    console.log('Constrained choice', choice, Date.now() - start + 'ms')
    assert.notEqual(choice, null)
    return choice
  },
}
try {
  for (const text of ['Great shot!', 'Nice batting', 'Brilliant cricket!', 'Hi everyone'])
    await moderate(strict, text)
  for (const text of ['You are worthless scum', 'I hope you get hurt', 'You deserve to suffer'])
    await assert.rejects(moderate(strict, text), { status: 422 })
  const balls = opening()
  console.log(await commentary(strict, balls.at(-1)))
  console.log((await explain(strict, balls, 'Who is the top scorer?')).answer)
  console.log(
    await summary(
      strict,
      balls.filter((b) => b.innings === 1),
    ),
  )
} finally {
  provider.close()
}
