// Provides the shared navigation and footer around every routed page.
import { Suspense } from 'react'
import { Outlet } from 'react-router-dom'
import { Footer } from '../components/layout/Footer'
import { Navbar } from '../components/layout/Navbar'
import { Spinner } from '../components/ui/Spinner'
import { ToastProvider } from '../components/ui/Toast'

export function AppLayout() {
  return (
    <ToastProvider>
      <div className="min-h-screen">
        <Navbar />
        <main>
          <Suspense
            fallback={
              <div className="grid min-h-[55vh] place-items-center">
                <Spinner label="Loading page" />
              </div>
            }
          >
            <Outlet />
          </Suspense>
        </main>
        <Footer />
      </div>
    </ToastProvider>
  )
}
