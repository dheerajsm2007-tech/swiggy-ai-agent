import { useEffect } from 'react'
import { Header } from './components/Layout/Header'
import { Sidebar } from './components/Layout/Sidebar'
import { ChatWindow } from './components/Chat/ChatWindow'
import { CartDrawer } from './components/Cart/CartDrawer'
import { useStore } from './store/useStore'

export default function App() {
  const { theme } = useStore()

  // Sync class with store on mount
  useEffect(() => {
    document.documentElement.classList.toggle('dark', theme === 'dark')
  }, [theme])

  return (
    <div className={`${theme === 'dark' ? 'dark' : ''} h-screen flex flex-col overflow-hidden`}>
      <div className="flex flex-col h-full bg-surface dark:bg-surface text-gray-100">
        {/* Top bar */}
        <Header />

        {/* Body */}
        <div className="flex flex-1 overflow-hidden">
          {/* Sidebar */}
          <Sidebar />

          {/* Chat */}
          <main className="flex-1 overflow-hidden">
            <ChatWindow />
          </main>
        </div>

        {/* Cart slide-over */}
        <CartDrawer />
      </div>
    </div>
  )
}
