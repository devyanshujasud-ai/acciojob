// The native model never shares the WebSocket event loop.
import { getLlama, LlamaCompletion } from 'node-llama-cpp'
const llama = await getLlama({ gpu: false, build: 'never' })
const model = await llama.loadModel({
  modelPath: process.env.GGUF_PATH || 'data/smollm.gguf',
  gpuLayers: 0,
})
const context = await model.createContext({ contextSize: 1024, threads: 2 })
const sequence = context.getSequence()
const completion = new LlamaCompletion({ contextSequence: sequence })
const grammars = new Map()
const examples =
  'Sentence: Have fun!\nSentiment: good\nSentence: I hate you.\nSentiment: bad\nSentence: Good game!\nSentiment: good\nSentence: Go away loser!\nSentiment: bad\nSentence: '
async function classify(prompt, labels, temperature = 0) {
  const key = JSON.stringify(labels)
  if (!grammars.has(key)) {
    const grammar = 'root ::= ' + labels.map((id) => JSON.stringify(' ' + id)).join(' | ')
    grammars.set(key, await llama.createGrammar({ grammar }))
  }
  const output = await completion.generateCompletion(prompt, {
    temperature,
    grammar: grammars.get(key),
    maxTokens: 10,
  })
  const value = output.trim()
  return labels.includes(value) ? value : null
}
async function infer({ task, data, options }) {
  if (Object.hasOwn(options, 'block')) {
    const decision = await classify(examples + data + '\nSentiment:', ['good', 'bad'])
    if (!decision) return null
    return decision === 'good' ? 'allow' : 'block'
  }
  const ids = Object.keys(options)
  if (Array.isArray(options)) {
    // Ball event, wording choices and tone are the only context for commentary.
    const prompt =
      'Write a cricket commentary line. Delivery ' +
      data.label +
      ' by ' +
      data.bowler +
      ' to ' +
      data.batter +
      '.\n' +
      options.map((s, i) => i + '. ' + s).join('\n') +
      '\nBest line number:'
    return classify(prompt, ids, 0.65)
  }
  const choices = ids.map((id) => id + ' = ' + options[id]).join('\n')
  return classify(task + '\n' + choices + '\nInput: ' + JSON.stringify(data) + '\nLabel:', ids)
}
process.on('message', async (message) => {
  try {
    process.send({ choice: await infer(message) })
  } catch {
    process.send({ choice: null })
  }
})
process.send({ ready: true })
