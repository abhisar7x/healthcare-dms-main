import { StrictMode } from 'react'
import ReactDOM from 'react-dom/client'
import { useAuthStore } from '@/stores/authStore'
import { FontProvider } from './context/font-context'
import { ThemeProvider } from './context/theme-context'
import './index.css'
import App from './App'

// Load stored auth data
useAuthStore.getState().auth.loadStoredAuth()

// Render the app
const rootElement = document.getElementById('root')!
if (!rootElement.innerHTML) {
  const root = ReactDOM.createRoot(rootElement)
  root.render(
    <StrictMode>
      <ThemeProvider defaultTheme='light' storageKey='vite-ui-theme'>
        <FontProvider>
          <App />
        </FontProvider>
      </ThemeProvider>
    </StrictMode>
  )
}
