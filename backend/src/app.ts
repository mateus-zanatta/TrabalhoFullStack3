import express from 'express'
import cors from 'cors'

import routesLogin from './routes/login'
import routesAuth from './routes/auth'
import routesUsuarios from './routes/usuarios'
import routesClientes from './routes/clientes'
import routesProjetos from './routes/projetos'
import routesTarefas from './routes/tarefas'
import routesDashboard from './routes/dashboard'
import { tratarErros } from './middlewares/tratarErros'
import { geminiConfigurado } from './services/iaService'
import { loginGoogleConfigurado } from './services/googleAuth'

export const app = express()

// CORS: libera apenas o(s) endereço(s) do front-end informados em FRONTEND_URL.
// A barra final é removida porque o navegador envia a origem sem ela.
const origens = (process.env.FRONTEND_URL ?? '')
  .split(',')
  .map((origem) => origem.trim().replace(/\/$/, ''))
  .filter(Boolean)

app.use(cors({ origin: origens.length ? origens : true }))
app.use(express.json({ limit: '1mb' }))

app.get('/', (_req, res) => {
  res.json({
    api: 'ProjetaTI - Gestão Empresarial de Projetos de TI',
    status: 'online',
    ia: geminiConfigurado() ? 'gemini' : 'heuristica',
    loginGoogle: loginGoogleConfigurado(),
  })
})

app.use('/login', routesLogin)
app.use('/auth', routesAuth)
app.use('/usuarios', routesUsuarios)
app.use('/clientes', routesClientes)
app.use('/projetos', routesProjetos)
app.use('/tarefas', routesTarefas)
app.use('/dashboard', routesDashboard)

app.use((_req, res) => {
  res.status(404).json({ erro: 'Rota não encontrada' })
})

app.use(tratarErros)
