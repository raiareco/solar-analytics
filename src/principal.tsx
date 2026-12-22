import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { HashRouter } from 'react-router-dom'
import { App } from './App'
import { criarApi } from './dados'
import { ProvedorSessao } from './sessao'
import './design-system/tokens.css'
import './design-system/base.css'

const api = criarApi()

createRoot(document.getElementById('raiz')!).render(
  <StrictMode>
    <HashRouter>
      <ProvedorSessao api={api}>
        <App />
      </ProvedorSessao>
    </HashRouter>
  </StrictMode>,
)
