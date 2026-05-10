import express from 'express'
import cors from 'cors'
import dotenv from 'dotenv'
import { forwardLLMRequest } from './utils/llm.js'

dotenv.config()

const app = express()

app.use(cors({ origin: true, credentials: true }))
app.use(express.json({ limit: '1mb' }))

app.get('/health', (_req, res) => {
  res.json({ status: 'ok' })
})

app.post('/api/gen-code', async (req, res) => {
  const { prompt, options } = req.body ?? {}

  if (!prompt) {
    return res.status(400).json({ error: 'prompt 不能为空' })
  }

  try {
    const data = await forwardLLMRequest(prompt, options)
    res.json(data)
  } catch (error) {
    console.error('LLM proxy error', error)
    res.status(500).json({ error: '生成失败，请稍后重试' })
  }
})

const port = Number(process.env.PORT) || 4000
app.listen(port, () => {
  console.log(`Backend listening on http://localhost:${port}`)
})
