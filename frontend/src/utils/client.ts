const API_BASE = import.meta.env.VITE_API_BASE_URL ?? 'http://localhost:4000'

type GenCodeResponse = unknown

export async function requestCode(prompt: string, options: Record<string, unknown> = {}): Promise<GenCodeResponse> {
  const response = await fetch(`${API_BASE}/api/gen-code`, {
    method: 'POST',
    headers: {
      'Content-Type': 'application/json'
    },
    body: JSON.stringify({ prompt, options })
  })

  if (!response.ok) {
    const message = await response.text()
    throw new Error(message || '请求失败')
  }

  return response.json()
}
