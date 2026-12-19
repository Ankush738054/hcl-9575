// Mounts the application router for public, authenticated, and showcase routes.
import { RouterProvider } from 'react-router-dom'
import { router } from './routes/router'

function App() {
  return <RouterProvider router={router} />
}

export default App
