// Provides the shared navigation and footer around every routed page.
import { Outlet } from 'react-router-dom'
import { Footer } from '../components/layout/Footer'
import { Navbar } from '../components/layout/Navbar'
import { ToastProvider } from '../components/ui/Toast'

export function AppLayout() {
  return (
    <ToastProvider>
      <div className="min-h-screen">
        <Navbar />
        <main>
          <Outlet />
        </main>
        <Footer />
      </div>
    </ToastProvider>
  )
}
