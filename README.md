# Site da Assembleia de Deus de Itajubá - Missão

Site estático (Next.js) publicado no **GitHub Pages**, com dados e login no **Firebase** (plano gratuito).

- Site: https://is-ismael.github.io/site-adi/
- Firebase: projeto `adi-missao-site`

## Estrutura

| Pasta / arquivo | O que tem |
|---|---|
| `app/` | Páginas (cada pasta é um endereço: `app/calendario` → `/calendario/`) |
| `components/` | Partes das telas (cabeçalho, calendário, mapa, mural...) |
| `lib/` | Regras do site: acesso ao Firebase (`data.ts`), datas, departamentos, **dados fixos** (`site-config.ts`) |
| `public/fotos/` | Fotos da página inicial |
| `firestore.rules` | Regras de segurança do banco de dados |
| `firebase-hosting/` | Página mínima do Firebase Hosting (necessária para os links dos e-mails) |
| `.github/workflows/deploy.yml` | Publicação automática no GitHub Pages |

## Atualizações comuns

- **Fotos**: coloque arquivos `.jpg` (até ~1600 px de largura) em `public/fotos/`. O nome vira a legenda: `01-culto-de-jovens.jpg` → "Culto de jovens".
- **PIX, dados bancários, redes sociais, horários da transmissão**: `lib/site-config.ts`.
- **Eventos, congregações, avisos, usuários**: pelo próprio site, em `/admin` (não precisa mexer no código).

## Rodar no computador

```bash
npm install
npm run dev      # http://localhost:3000
npm run lint     # confere os tipos
npm run build    # gera o site em out/
```

Crie um `.env.local` a partir do `.env.example` (valores em `firebase apps:sdkconfig web`).

## Publicar

- **Site**: todo `git push` na branch `main` publica sozinho (GitHub Actions).
- **Regras do banco**: `firebase deploy --only firestore:rules`
- **Firebase Hosting / provedores de login**: `firebase deploy --only hosting` / `firebase deploy --only auth`
