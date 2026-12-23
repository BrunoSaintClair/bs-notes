import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { GoogleOAuthProvider } from '@react-oauth/google';
import { BrowserRouter } from 'react-router-dom';
import { ThemeProvider } from '@/components/Theme/ThemeProvider';
import { Analytics } from '@vercel/analytics/react';
import '@/index.css'
import App from '@/App'

// Após um deploy, uma aba antiga pode pedir um chunk que não existe mais: recarrega para
// obter a versão nova (no máximo uma vez a cada 10s, para nunca entrar em loop)
window.addEventListener('vite:preloadError', (event) => {
  const lastReload = Number(sessionStorage.getItem('chunk_reload_at'))
  if (Date.now() - lastReload < 10_000) return
  event.preventDefault()
  sessionStorage.setItem('chunk_reload_at', String(Date.now()))
  window.location.reload()
})

const GOOGLE_CLIENT_ID = import.meta.env.VITE_GOOGLE_CLIENT_ID

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <GoogleOAuthProvider clientId={GOOGLE_CLIENT_ID}>
      <ThemeProvider>
        <BrowserRouter>
          <App />
          <Analytics />
        </BrowserRouter>
      </ThemeProvider>
    </GoogleOAuthProvider>
  </StrictMode>,
)
