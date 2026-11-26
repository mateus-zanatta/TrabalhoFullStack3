import { toast } from 'sonner'
import { useAuth } from '../stores/authStore'

export const URL_API = (import.meta.env.VITE_API_URL ?? 'http://localhost:3000').replace(/\/$/, '')

export class ErroApi extends Error {
  status: number
  detalhes?: string[]

  constructor(mensagem: string, status: number, detalhes?: string[]) {
    super(mensagem)
    this.status = status
    this.detalhes = detalhes
  }
}

type Metodo = 'GET' | 'POST' | 'PUT' | 'PATCH' | 'DELETE'

/**
 * Chamada à API com o token JWT do usuário logado.
 * Se a API responder 401 (token vencido ou usuário desativado), faz logout:
 * como o Zustand é reativo, as rotas protegidas redirecionam para o login sozinhas.
 */
export async function api<T>(caminho: string, metodo: Metodo = 'GET', corpo?: unknown): Promise<T> {
  const { usuario, deslogar } = useAuth.getState()

  let resposta: Response
  try {
    resposta = await fetch(`${URL_API}${caminho}`, {
      method: metodo,
      headers: {
        'Content-Type': 'application/json',
        ...(usuario && { Authorization: `Bearer ${usuario.token}` }),
      },
      body: corpo === undefined ? undefined : JSON.stringify(corpo),
    })
  } catch {
    throw new ErroApi(
      'Não foi possível conectar à API. Confira se o back-end está no ar, se VITE_API_URL aponta para ele e se o endereço deste site está em FRONTEND_URL.',
      0,
    )
  }

  const dados = await resposta.json().catch(() => null)

  if (!resposta.ok) {
    if (resposta.status === 401 && usuario) {
      deslogar()
      toast.error('Sua sessão expirou. Entre novamente.')
    }
    throw new ErroApi(dados?.erro ?? `Erro ${resposta.status}`, resposta.status, dados?.detalhes)
  }

  return dados as T
}

export const mensagemErro = (erro: unknown) =>
  erro instanceof Error ? erro.message : 'Ocorreu um erro inesperado'
