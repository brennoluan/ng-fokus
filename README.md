![ng-fokus](thumbnail.png)

# ng-fokus

A **ng-fokus** é uma aplicação do método Pomodoro (gestão de tarefas e períodos de foco/descanso) transformada em PWA com Angular, suporte offline via Service Worker, persistência criptografada no IndexedDB e notificações Push com Web Push.

## 🎓 Sobre o curso

Este projeto foi desenvolvido durante o curso da Alura: [Angular: transformando uma aplicação web em uma PWA](https://cursos.alura.com.br/app/course/angular-transformando-aplicacao-web-pwa).

Faça esse curso de Angular e:

- Transforme uma aplicação web em uma PWA com Angular
- Implemente o método Pomodoro em uma aplicação
- Aprenda técnicas para otimizar o desempenho em dispositivos móveis
- Aprenda a utilizar ferramentas do ecossistema Angular
- Crie experiências de usuário semelhantes a aplicativos nativos
- Realize estruturação de períodos de foco e descanso na aplicação
- Aprenda melhores práticas para desenvolvimento de PWAs

## 🔨 Funcionalidades do projeto

O aplicativo permite que os usuários gerenciem suas tarefas utilizando a técnica Pomodoro, com suporte offline, alertas de conectividade, armazenamento local criptografado no IndexedDB e notificações do navegador / Web Push.

## ✔️ Técnicas e tecnologias utilizadas

- `Angular 17` + `Angular SSR`: framework para construção da aplicação web e renderização no servidor
- `Angular Service Worker (PWA)`: cache de assets, suporte offline e verificação de atualizações
- `IndexedDB` + `CryptoJS`: persistência local criptografada de tarefas
- `Web Push` + `Express`: backend para registro de subscriptions e envio de notificações push
- `RxJS` & `Signals`: programação reativa e gerenciamento de estado
- `TypeScript`: tipagem estática

## 🔑 Gerando chaves VAPID (Web Push)

Para utilizar as notificações Push localmente, gere um par de chaves pública e privada com o pacote `web-push`:

```bash
npx web-push generate-vapid-keys
```

O comando retornará uma **Public Key** e uma **Private Key** no terminal.

### Configurando o backend

1. Navegue até o diretório `backend` e instale as dependências:
   ```bash
   cd backend
   npm install
   ```
2. Copie o arquivo de exemplo de variáveis de ambiente:
   ```bash
   cp .env.example .env
   ```
3. Preencha o arquivo `backend/.env` com as chaves geradas (o arquivo `.env` está no `.gitignore` e não é versionado):
   ```env
   PORT=3000
   VAPID_SUBJECT=mailto:seu-email@exemplo.com
   VAPID_PUBLIC_KEY=SUA_CHAVE_PUBLICA
   VAPID_PRIVATE_KEY=SUA_CHAVE_PRIVADA
   ```
4. Inicie o servidor backend:
   ```bash
   npm start
   ```

### Configurando o frontend

Nos arquivos `src/environments/environment.development.ts` (desenvolvimento) e `src/environments/environment.ts` (produção), configure a chave pública VAPID, a URL da API e a chave de criptografia local do IndexedDB:

```ts
export const environment = {
  production: false,
  apiUrl: 'http://localhost:3000',
  vapidPublicKey: 'SUA_CHAVE_PUBLICA',
  encryptionKey: 'SUA_CHAVE_DE_CRIPTOGRAFIA',
};
```

> [!IMPORTANT]
> Nunca commite suas chaves reais (`VAPID_PRIVATE_KEY`, `backend/.env` ou chaves de produção) em repositórios públicos.

## 🛠️ Abrir e rodar o projeto

1. Clone o repositório:
   ```bash
   git clone <url-do-repositorio>
   cd ng-fokus
   ```
2. Instale as dependências do frontend:
   ```bash
   npm install
   ```
3. Execute o projeto em desenvolvimento:
   ```bash
   npm start
   ```
4. Acesse `http://localhost:4200/` no navegador.

> [!NOTE]
> O Service Worker fica habilitado apenas no build de produção (`environment.production === true`). Para testar recursos de PWA/Push localmente, gere o build com `npm run build` e sirva a pasta `dist/ng-fokus/browser` ou execute o SSR com `npm run serve:ssr:ng-fokus`.

## 🧪 Testes

- **Frontend (Karma + Jasmine + Code Coverage):**
  ```bash
  npx ng test --watch=false --code-coverage --browsers=ChromeHeadless
  ```
- **Backend (Node Test Runner + Coverage):**
  ```bash
  cd backend
  npm test
  ```
