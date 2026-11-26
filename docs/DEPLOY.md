# Deploy (publicação na internet)

Caminho recomendado, igual ao da aula de Deploy: **banco no Neon**, **API no Render** e **front-end na Vercel**, todos com plano gratuito.
No fim há uma **alternativa na Azure**, explicada passo a passo.

```mermaid
flowchart LR
  V[Vercel<br/>front-end React] --> R[Render<br/>API Express]
  R --> N[(Neon<br/>PostgreSQL)]
  R --> GEM[Google Gemini]
```

Como o repositório tem as duas partes (`backend/` e `frontend/`), em cada serviço você informa a **pasta raiz** (*Root Directory*) da parte que ele vai publicar.

## 1. Banco de dados no Neon

1. Crie uma conta em [neon.tech](https://neon.tech) e um projeto (região mais próxima: `AWS São Paulo`, se houver).
2. Em **Connection string**, copie a conexão **direta** (desmarque *Connection pooling*; o host **não** deve ter `-pooler`).
   As migrations do Prisma funcionam melhor com a conexão direta. Ela tem este formato:
   `postgresql://usuario:senha@ep-xxxx.sa-east-1.aws.neon.tech/neondb?sslmode=require`
3. Crie as tabelas e os dados de exemplo **a partir do seu computador**: coloque essa URL no `DATABASE_URL` do `backend/.env` e rode:

```bash
cd backend
```

```bash
npx prisma migrate deploy
```

```bash
npm run db:seed
```

> Depois, volte o `DATABASE_URL` do seu `.env` para o banco local, para não mexer no banco de produção sem querer.

## 2. API no Render

No [dashboard do Render](https://dashboard.render.com): **New → Web Service** → escolha o repositório no GitHub.

| Campo | Valor |
|---|---|
| Name | `projetati-api` (vira parte da URL) |
| Language | Node |
| Branch | a branch com o código (ex.: `main`) |
| **Root Directory** | `backend` |
| **Build Command** | `npm install && npx prisma migrate deploy` |
| **Start Command** | `npm start` |
| Instance Type | Free |

**Environment Variables** (iguais às do `.env`):

| Variável | Valor |
|---|---|
| `DATABASE_URL` | a URL do Neon |
| `JWT_KEY` | um texto longo e aleatório (diferente do usado em desenvolvimento) |
| `GEMINI_API_KEY` | sua chave do Google AI Studio |
| `GOOGLE_CLIENT_ID` | o Client ID do Google Cloud |
| `FRONTEND_URL` | a URL da Vercel (preencha depois do passo 3) |

Clique em **Deploy web service** e teste a URL (ex.: `https://projetati-api.onrender.com/`): deve aparecer `"status": "online"`.

Observações:

- O `postinstall` do `package.json` já roda o `prisma generate` (igual ao exemplo da aula).
- `tsx` e `prisma` estão em `dependencies` (e não em `devDependencies`) para funcionarem no servidor.
- No plano gratuito a API "dorme" após um tempo sem uso. O primeiro acesso depois disso pode levar uns 50 segundos, e o
  front-end mostra uma mensagem explicando isso se a conexão falhar.

## 3. Front-end na Vercel

Em [vercel.com](https://vercel.com): **Add New → Project** → importe o repositório.

| Campo | Valor |
|---|---|
| **Root Directory** | `frontend` (clique em *Edit*) |
| Application Preset | Vite (detectado sozinho) |

**Environment Variables**:

| Variável | Valor |
|---|---|
| `VITE_API_URL` | a URL do Render, **sem barra no final** |
| `VITE_GOOGLE_CLIENT_ID` | o mesmo Client ID do Google |
| `VITE_MODO_DEMO` | `true` (mostra as contas de demonstração; use `false` para esconder) |

Clique em **Deploy**.

> Variáveis `VITE_*` são gravadas no código **na hora do build**. Se você mudar alguma depois, faça um novo deploy (*Redeploy*).

O arquivo `frontend/vercel.json` redireciona todas as rotas para o `index.html`. Sem ele, apertar F5 em `/projetos` daria erro 404.

## 4. Ligar tudo

1. **CORS**: no Render, preencha `FRONTEND_URL` com a URL da Vercel (ex.: `https://projetati.vercel.app`). O Render reinicia a API sozinho.
2. **Login com Google**: no [Google Cloud](https://console.cloud.google.com) → *Google Auth Platform* → *Clientes* → seu cliente Web →
   **Origens JavaScript autorizadas**: adicione a URL da Vercel (e mantenha `http://localhost:5173` para desenvolvimento).
   A alteração pode levar alguns minutos para valer.
3. Enquanto o app estiver em modo **Teste** no Google (*Público-alvo*), só os **usuários de teste** cadastrados lá conseguem entrar com o Google.

### Erros comuns

| Sintoma | Causa provável | Solução |
|---|---|---|
| Front mostra "Não foi possível conectar à API" | API dormindo (Render free) ou `VITE_API_URL` errada | Aguarde ~1 minuto; confira a variável e faça *Redeploy* |
| Erro de CORS no console do navegador | `FRONTEND_URL` diferente da URL da Vercel | Copie a URL exata da Vercel para o `FRONTEND_URL` |
| 404 ao recarregar uma página | Falta o `vercel.json` | Confirme que a pasta raiz na Vercel é `frontend` |
| Botão do Google não aparece | `VITE_GOOGLE_CLIENT_ID` vazio no build | Preencha e faça *Redeploy* |
| "Análise feita por regras locais" | `GEMINI_API_KEY` ausente/inválida ou limite de uso atingido | Confira a chave no Render; a mensagem diz o motivo |

---

## Alternativa: publicar na Azure (explicado com calma)

A Azure é a nuvem da Microsoft. Ela faz o mesmo que Render + Vercel + Neon, mas com mais opções e, por isso, **mais conceitos**.
Antes de clicar em qualquer coisa, vale entender o vocabulário.

### Conceitos

| Termo | O que é | Comparando com o caminho acima |
|---|---|---|
| **Assinatura** (*Subscription*) | A "conta de cobrança". Todo recurso pertence a uma assinatura | — |
| **Grupo de recursos** (*Resource Group*) | Uma "pasta" que junta os recursos de um projeto. Apagar o grupo apaga tudo dentro dele (útil para não pagar por esquecimento) | — |
| **Região** | Onde ficam os servidores. Para o Brasil: *Brazil South* (São Paulo) | Região do Neon/Render |
| **Plano do App Service** (*App Service Plan*) | A "máquina" que você aluga (CPU/memória). Define o preço | O "Instance Type" do Render |
| **App Service / Aplicativo Web** | Onde a API Node roda | O Web Service do Render |
| **Static Web Apps** | Hospedagem de sites estáticos (o build do React), publicada via GitHub Actions | A Vercel |
| **Azure Database for PostgreSQL – Servidor flexível** | PostgreSQL gerenciado pela Azure | O Neon |
| **Configurações do aplicativo** (*App settings* / *Environment variables*) | As variáveis de ambiente da API | As Environment Variables do Render |
| **GitHub Actions** | Automação do GitHub que faz o build e a publicação a cada `git push` | O deploy automático do Render/Vercel |

Você também pode **misturar**: por exemplo, API na Azure e banco no Neon. Cada parte só precisa da URL da outra.

### Custos (confira sempre as condições atuais nos sites da Microsoft)

- **Azure for Students**: para estudantes com e-mail da instituição, a Microsoft costuma oferecer crédito anual sem exigir cartão de crédito.
- **PostgreSQL – Servidor flexível**: na conta gratuita (contas novas), 12 meses grátis com até 750 horas/mês da instância
  *Burstable B1MS*, 32 GB de armazenamento e 32 GB de backup
  ([documentação](https://learn.microsoft.com/azure/postgresql/flexible-server/how-to-deploy-on-azure-free-account)).
  A tela de criação mostra um "custo estimado" mesmo assim: dentro desses limites ele não é cobrado.
- **App Service**: existe o plano gratuito **F1**, com limite diário de uso de CPU e sem "Always On" (a API também "dorme").
  O plano B1 é pago.
- **Static Web Apps**: existe o plano **Free** para projetos pessoais.
- Dica de segurança financeira: em *Gerenciamento de Custos* (*Cost Management*) → **Orçamentos** (*Budgets*), crie um alerta
  de gasto. Quando terminar o trabalho, apague o **grupo de recursos** inteiro.

### Passo 1: grupo de recursos

Portal da Azure → **Grupos de recursos** → **Criar** → nome `rg-projetati`, região *Brazil South*.

### Passo 2: banco PostgreSQL (servidor flexível)

1. **Criar um recurso** → *Azure Database for PostgreSQL* → **Servidor flexível**.
2. Grupo de recursos `rg-projetati`; tipo de carga de trabalho **Desenvolvimento**; computação **Burstable, B1ms** (a da oferta gratuita).
3. Autenticação: **PostgreSQL** → defina usuário e senha do administrador.
4. Rede: **acesso público** e marque **"Permitir acesso público de qualquer serviço do Azure..."** (para a API, que também está na
   Azure, conseguir conectar). Clique em **adicionar o endereço IP do cliente atual** para o seu computador poder rodar as migrations.
5. Depois de criado, a URL de conexão fica assim (a Azure **exige SSL**, por isso o `sslmode=require`):

```text
postgresql://USUARIO:SENHA@NOME-DO-SERVIDOR.postgres.database.azure.com:5432/postgres?sslmode=require
```

6. Com essa URL no `backend/.env`, rode `npx prisma migrate deploy` e `npm run db:seed` (como no passo 1 do Neon).

### Passo 3: API no App Service

1. **Criar um recurso** → **Aplicativo Web** (*Web App*).
2. Publicar: **Código**; pilha de runtime: **Node 22 LTS**; sistema operacional: **Linux**; região *Brazil South*;
   plano de preços **F1 (gratuito)** ou B1.
3. Depois de criado, abra o aplicativo → **Variáveis de ambiente** (ou *Configuração → Configurações do aplicativo*) e cadastre:
   `DATABASE_URL`, `JWT_KEY`, `GEMINI_API_KEY`, `GOOGLE_CLIENT_ID`, `FRONTEND_URL` e também
   `SCM_DO_BUILD_DURING_DEPLOYMENT` = `true` (faz a Azure rodar o `npm install` durante o deploy, o que dispara o `prisma generate`).
4. **Comando de inicialização** (*Configuração → Configurações gerais → Startup Command*): `npm start`.
   A porta é definida pela própria Azure na variável `PORT`, que o `server.ts` já lê.
5. **Publicar o código**: o jeito mais simples para começar é a extensão **Azure App Service** do VS Code. Clique com o botão direito
   na pasta `backend` → *Deploy to Web App...* → escolha o aplicativo criado.
   Para deploy automático a cada `git push`, use o **Centro de Implantação** (*Deployment Center*) → GitHub. A Azure cria um
   arquivo em `.github/workflows/`. Como a API está na subpasta `backend`, é preciso editar esse arquivo para rodar os comandos
   dentro dela (`working-directory: backend`) e publicar só essa pasta.
6. Teste `https://SEU-APP.azurewebsites.net/`. Se der erro, abra **Fluxo de log** (*Log stream*) no portal para ver a mensagem.

### Passo 4: front-end no Static Web Apps

1. **Criar um recurso** → **Static Web App** → plano **Free** → origem **GitHub** → repositório e branch.
2. Detalhes do build: predefinição **React** (ou *Custom*), **App location** `/frontend`, **Api location** vazio,
   **Output location** `dist`.
3. A Azure grava um workflow do GitHub Actions no seu repositório. **Atenção, o ponto que mais confunde:** as variáveis `VITE_*`
   precisam existir **durante o build no GitHub Actions**. Configurá-las só no portal da Azure não basta. Faça assim:
   - no GitHub: *Settings → Secrets and variables → Actions* → crie os secrets `VITE_API_URL` e `VITE_GOOGLE_CLIENT_ID`;
   - no arquivo do workflow (`.github/workflows/azure-static-web-apps-....yml`), acrescente um bloco `env:` no passo de build:

```yaml
      - name: Build And Deploy
        uses: Azure/static-web-apps-deploy@v1
        with:
          # ...linhas geradas pela Azure...
          app_location: "/frontend"
          output_location: "dist"
        env:
          VITE_API_URL: ${{ secrets.VITE_API_URL }}
          VITE_GOOGLE_CLIENT_ID: ${{ secrets.VITE_GOOGLE_CLIENT_ID }}
```

4. O arquivo `frontend/public/staticwebapp.config.json` já está pronto: faz o F5 nas rotas do React funcionar e **não** redireciona
   os arquivos de `/assets`. Sem essa exclusão, aparece um erro comum: o JavaScript chega como `text/html` e a tela fica em branco.

### Passo 5: ligar tudo

1. No App Service, ajuste `FRONTEND_URL` para a URL do Static Web Apps (ex.: `https://nome-aleatorio.azurestaticapps.net`).
2. No Google Cloud, adicione essa URL nas **Origens JavaScript autorizadas**.

### Erros comuns na Azure

| Sintoma | Causa provável | Solução |
|---|---|---|
| API não conecta no banco | Firewall do PostgreSQL ou falta de `sslmode=require` | Marque "permitir serviços do Azure" e confira a URL |
| "Application Error" ao abrir a API | Falhou ao iniciar | Veja o **Fluxo de log**; confira o comando `npm start` e a versão do Node |
| Front-end chama `localhost:3000` | `VITE_API_URL` não existia no build | Secrets + bloco `env:` no workflow e novo build |
| Tela branca e erro de "MIME type" | Falta o `staticwebapp.config.json` | Confirme que ele está em `frontend/public` |
| API lenta no primeiro acesso | Plano F1 "dorme" | Normal no plano gratuito |
