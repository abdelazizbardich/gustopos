import Sidebar from './Sidebar'
import Header from './Header'

interface Props {
  children: React.ReactNode
  title: string
  subtitle?: string
}

export default function Layout({ children, title, subtitle }: Props) {
  return (
    <div className="flex min-h-screen">
      <Sidebar />
      <div className="flex-1 flex flex-col min-w-0">
        <Header title={title} subtitle={subtitle} />
        <main className="flex-1 p-6 overflow-auto bg-gray-50">
          {children}
        </main>
      </div>
    </div>
  )
}
