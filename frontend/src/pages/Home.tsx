import { useState } from 'react'
import { Layout, Typography, Space, Card, Button, Input, Tag } from 'antd'
import { ThunderboltOutlined } from '@ant-design/icons'
import HighlightCard from '../components/HighlightCard'
import { requestCode } from '../utils/client'

const { Header, Content, Footer } = Layout

const Home = () => {
  const [prompt, setPrompt] = useState('生成一个简单的计数器组件，包含加减按钮')
  const [loading, setLoading] = useState(false)
  const [result, setResult] = useState('')
  const [error, setError] = useState('')

  const handleGenerate = async () => {
    setLoading(true)
    setError('')
    try {
      const data = await requestCode(prompt)
      setResult(typeof data === 'string' ? data : JSON.stringify(data, null, 2))
    } catch (err) {
      const message = err instanceof Error ? err.message : '生成失败'
      setError(message)
    } finally {
      setLoading(false)
    }
  }

  return (
    <Layout className="min-h-screen bg-slate-50">
      <Header className="bg-white shadow-sm flex items-center px-4">
        <div className="max-w-6xl w-full desktop:mx-auto flex justify-between text-slate-900">
          <Typography.Title level={4} style={{ margin: 0 }}>
            V0 国内版 Demo
          </Typography.Title>
          <Tag color="blue" className='mr-0 inline-flex justify-center items-center'>
            <span>LLM 后端代理</span>
          </Tag>
        </div>
      </Header>
      <Content className="p-4 desktop:p-8">
        <div className="max-w-6xl mx-auto">
          <Space direction="vertical" size="large" className="w-full">
            <Card className="shadow-sm">
              <Space direction="vertical" size="middle" className="w-full">
                <div className="">
                  <div>
                    <Typography.Title level={3} style={{ margin: 0 }}>
                      智能生成代码
                    </Typography.Title>
                    <Typography.Text type="secondary">
                      通过后端代理调用 LLM，避免在前端暴露密钥。
                    </Typography.Text>
                  </div>
                </div>
                <Input.TextArea
                  autoSize={{ minRows: 3, maxRows: 6 }}
                  value={prompt}
                  onChange={(e) => setPrompt(e.target.value)}
                  placeholder="描述你想要生成的界面或组件"
                />
                <Space wrap>
                  <Button
                    type="primary"
                    icon={<ThunderboltOutlined />}
                    loading={loading}
                    onClick={handleGenerate}
                  >
                    生成
                  </Button>
                  <Typography.Text type="secondary">
                    请求经由后端 /api/gen-code 转发
                  </Typography.Text>
                </Space>
              </Space>
            </Card>

            {error && (
              <Card className="shadow-sm">
                <Typography.Text type="danger">{error}</Typography.Text>
              </Card>
            )}

            <HighlightCard title="生成结果">
              <pre className="whitespace-pre-wrap text-sm leading-relaxed">
                {result || "等待生成..."}
              </pre>
            </HighlightCard>
          </Space>
        </div>
      </Content>
      <Footer className="text-center text-gray-500">
        前后端分离 · Tailwind 响应式 · Ant Design 组件自动样式引入
      </Footer>
    </Layout>
  );
}

export default Home
