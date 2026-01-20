import type { Metadata } from 'next'

export const metadata: Metadata = {
  title: 'VisualGrader Pro | AI оценка на рекламни визии',
  description: 'AI-powered инструмент за оценка и подобрение на рекламни визии за мебели',
}

export default function RootLayout({
  children,
}: {
  children: React.ReactNode
}) {
  return (
    <html lang="bg">
      <body style={{ margin: 0, padding: 0 }}>{children}</body>
    </html>
  )
}
