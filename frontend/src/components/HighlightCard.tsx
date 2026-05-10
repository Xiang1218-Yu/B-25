import { Card, Typography } from 'antd'
import type { ReactNode } from 'react'

interface HighlightCardProps {
  title: string
  children: ReactNode
}

const HighlightCard = ({ title, children }: HighlightCardProps) => {
  return (
    <Card bordered className="shadow-sm">
      <Typography.Title level={5}>{title}</Typography.Title>
      <div className="mt-2 text-gray-600">{children}</div>
    </Card>
  )
}

export default HighlightCard
