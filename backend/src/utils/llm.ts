import axios from 'axios'

interface ForwardOptions {
  [key: string]: unknown
}

export async function forwardLLMRequest(prompt: string, options: ForwardOptions = {}) {
  const apiUrl = process.env.LLM_API_URL
  const apiKey = process.env.LLM_API_KEY

  const isPlaceholder = !apiUrl || apiUrl.includes('api.example.com')
  if (isPlaceholder) {
    return {
      mock: true,
      prompt,
      code: '// mock 响应：请配置 LLM_API_URL 指向真实的模型服务\\nexport default function Demo() { return <div>Counter</div> }'
    }
  }

  const headers: Record<string, string> = {
    'Content-Type': 'application/json'
  }

  if (apiKey) {
    headers.Authorization = `Bearer ${apiKey}`
  }

  const payload = {
    prompt,
    ...options
  }

  const response = await axios.post(apiUrl, payload, { headers })
  return response.data
}
