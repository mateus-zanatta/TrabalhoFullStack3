import express from 'express'
import cors from 'cors'
import { Prisma } from '@prisma/client'

import { prisma } from './lib/prisma.js'
import routesLogin from './routes/login.js'
import routesAuth from './routes/auth.js'
import routesUsuarios from './routes/usuarios.js'
import routesClientes from './routes/clientes.js'
import routesProjetos from './routes/projetos.js'
import routesTarefas from './routes/tarefas.js'
import routesDashboard from './routes/dashboard.js'
import { tratarErros } from './middlewares/tratarErros.js'
import { geminiConfigurado } from './services/iaService.js'
import { loginGoogleConfigurado } from './services/googleAuth.js'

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

// Diagnóstico do deploy: diz se o banco responde e quais configurações existem.
// Mostra só "configurado" ou o que falta, nunca o valor das chaves.
app.get('/saude', async (_req, res) => {
  let banco: string
  let usuarios = 0
  try {
    usuarios = await prisma.usuario.count()
    banco = usuarios ? 'conectado' : 'conectado, mas vazio (rode o seed)'
  } catch (erro) {
    banco =
      erro instanceof Prisma.PrismaClientKnownRequestError && erro.code === 'P2021'
        ? 'conectado, mas sem tabelas (as migrations não rodaram)'
        : 'sem conexão (confira a variável DATABASE_URL)'
  }
  const jwtConfigurado = Boolean(process.env.JWT_KEY?.trim())
  const tudoCerto = banco === 'conectado' && jwtConfigurado

  res.status(tudoCerto ? 200 : 503).json({
    status: tudoCerto ? 'ok' : 'atenção',
    banco,
    usuarios,
    jwt: jwtConfigurado ? 'configurado' : 'faltando a variável JWT_KEY',
    ia: geminiConfigurado() ? 'gemini' : 'regras locais (sem GEMINI_API_KEY)',
    loginGoogle: loginGoogleConfigurado() ? 'configurado' : 'desligado (sem GOOGLE_CLIENT_ID)',
    frontEndsLiberados: origens.length ? origens : 'todos (FRONTEND_URL vazia)',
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

// A Vercel procura um arquivo como src/app.ts com "export default" do app e
// transforma a API em uma função serverless (não usa app.listen).
// No computador, quem liga o servidor é o src/server.ts.
export default app
