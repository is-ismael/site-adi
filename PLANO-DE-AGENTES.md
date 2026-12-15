# Plano de Agentes - Site ADI (v2: GitHub Pages + Firebase)

> Objetivo: construir o site da [ESPECIFICACAO.md](ESPECIFICACAO.md) gastando o mínimo de tokens (assinatura básica).
> Princípio: **modelo barato por padrão, modelo caro só onde erra muito**; mensagens curtas entre agentes; uma fonte da verdade (a especificação) citada por código (§, RN, CA).

## 1. Resumo

| Agente | Modelo | Esforço | Faz |
|---|---|---|---|
| **orquestrador** (sessão principal) | Sonnet (`/model sonnet`) | medium | Divide tarefas, chama agentes, integra, cuida do GitHub e do Firebase pela linha de comando e chama você para os logins |
| **dev-backend** | Sonnet | medium | Firebase (login, dados, regras do Firestore), painel `/admin`, login e primeiro acesso |
| **dev-frontend** | Haiku (Sonnet nas tarefas marcadas ★) | medium | Layout, cabeçalho, página inicial animada, calendário, páginas públicas |
| **revisor** | Haiku | low | Confere a tarefa contra os CAs, roda lint e build, responde APROVADO ou a lista de ajustes |
| **Explore** (substitui o nativo) | Haiku | low | Buscas no código (o nativo roda em Opus na assinatura, que é caro) |

Os arquivos já estão no projeto: [.claude/agents/](.claude/agents/), [.claude/skills/](.claude/skills/), [CLAUDE.md](CLAUDE.md), [PROGRESSO.md](PROGRESSO.md) e [.claude/settings.json](.claude/settings.json).

> Agentes criados como arquivo só são reconhecidos depois de reiniciar o Claude Code (ou abrir `/agents`). Até lá, o orquestrador chama um agente genérico com o mesmo modelo e manda ele seguir o arquivo do agente e a skill.

## 2. Modelos e custo

| Modelo | Entrada / saída por 1M tokens | Custo relativo | Uso aqui |
|---|---|---|---|
| Haiku 5.5 | US$ 0,10 / 0,50 | 1× | Telas simples, revisão, buscas |
| Sonnet 5.5 | US$ 2 / 10 | 20× | Firebase, regras de segurança, calendário, página inicial |
| Opus 5.5 | US$ 4 / 20 | 40× | Só se o Sonnet falhar 2 vezes na mesma tarefa |
| Fable 5.2 | US$ 8 / 40 | 80× | Não usar |

Na assinatura o custo vira consumo de limite, mas a proporção é a mesma: uma tarefa no Haiku gasta cerca de 1/20 do Sonnet.

## 3. Fichas dos agentes

### 3.1 orquestrador (sessão principal)
- **Modelo**: Sonnet, esforço medium.
- **Função**: ler o `PROGRESSO.md`, mandar um PEDIDO por tarefa ao agente certo, juntar as RESPOSTAS, marcar o progresso. Faz sozinho as tarefas de infraestrutura (T01, T10, T11, T12), porque elas dependem de você para login.
- **Permissões**: todas as ferramentas. `git push`, criação de repositório e de projeto Firebase só nas tarefas T10/T11, que você já autorizou.
- **Regras de negócio**: não escreve código de tela nem regras do Firestore (delega). Nunca digita senha: quando um comando pedir login (`gh auth login`, `firebase login`), para e pede que **você** rode o comando no terminal.
- **Skills**: nenhuma (lê só o `CLAUDE.md`).

### 3.2 dev-backend
- **Modelo**: Sonnet, medium. **Arquivo**: [.claude/agents/dev-backend.md](.claude/agents/dev-backend.md).
- **Função**: `lib/firebase.ts`, `lib/data.ts`, `lib/types.ts`, `lib/permissions.ts`, `AuthProvider`, `AdminGuard`, `firestore.rules`, `/login`, `/primeiro-acesso`, `/admin/*`.
- **Permissões**: Read, Edit, Write, Glob, Grep, Bash (só `npm run lint` e `npm run build`). Sem git, sem `firebase deploy`.
- **Regras de negócio**: RN02 a RN11 e §9. Toda permissão vale **nas regras do Firestore**; a tela só esconde botões.
- **Skill**: `padrao-firebase`.

### 3.3 dev-frontend
- **Modelo**: Haiku, medium. Tarefas ★ (T05 página inicial, T06 calendário) são chamadas com `model: sonnet`. **Arquivo**: [.claude/agents/dev-frontend.md](.claude/agents/dev-frontend.md).
- **Função**: `app/layout.tsx`, `globals.css`, `Header`, `Modal`, página inicial animada, calendário, congregações, pedidos, ofertas.
- **Permissões**: Read, Edit, Write, Glob, Grep, Bash (só lint e build). Não mexe em `lib/firebase.ts`, `lib/data.ts` nem `firestore.rules`.
- **Regras de negócio**: §2, §3, §11, §12; dados só pelas funções de `lib/data.ts`; datas como texto `AAAA-MM-DD`.
- **Skill**: `padrao-tela`.

### 3.4 revisor
- **Modelo**: Haiku, low. **Arquivo**: [.claude/agents/revisor.md](.claude/agents/revisor.md).
- **Função**: conferir uma tarefa contra os CAs citados, rodar `npm run lint` e `npm run build`.
- **Permissões**: Read, Glob, Grep, Bash (lint e build). Não edita arquivos.
- **Skill**: `checklist-revisao`.

### 3.5 Explore (substituto)
- **Modelo**: Haiku, low. Só leitura (Read, Glob, Grep). Responde em até 10 linhas com caminhos de arquivo.

## 4. Regras de ouro (para todos)

1. A especificação manda. Cite § / RN / CA em vez de copiar texto.
2. Uma tarefa por PEDIDO. Só os arquivos da tarefa.
3. Leia só o que precisa (nada de `node_modules`, `.next`, `out`, `package-lock.json`).
4. Nada de bibliotecas novas fora do §1.
5. Antes de responder: `npm run lint` (e `npm run build` se mexeu em página).
6. Resposta em no máximo 6 linhas, no formato do §5.
7. Dúvida de negócio: não invente; escreva `DÚVIDA:` na resposta.
8. Escalada: 2 falhas na mesma tarefa → repetir com o modelo acima (Haiku → Sonnet → Opus).

## 5. Formato das mensagens

**PEDIDO** (orquestrador → agente, até 4 linhas):
```
TAREFA: T06 Calendário
LER: ESPECIFICACAO §2.1, §11, §12; lib/data.ts; lib/types.ts
FAZER: components/CalendarView.tsx, EventCard.tsx, EventDetails.tsx, EventForm.tsx, app/calendario/page.tsx
ACEITE: CA03, CA04, CA05, CA10, CA11
```

**RESPOSTA** (agente → orquestrador, até 6 linhas):
```
STATUS: PRONTO | BLOQUEADO
ARQUIVOS: ...
LINT/BUILD: ok | erro (resumo)
NOTAS: (1 linha)
DÚVIDA: (opcional)
```

**REVISÃO**: `APROVADO` ou `AJUSTES:` com até 5 itens `arquivo:linha - problema - CA`.

## 6. Tarefas e ondas

As tarefas ficam no [PROGRESSO.md](PROGRESSO.md). Agentes da mesma onda rodam em paralelo, cada um nos seus arquivos.

| Onda | Tarefas | Quem |
|---|---|---|
| 0 | T01 esqueleto do projeto (configs, logo, fotos de exemplo) | orquestrador |
| 1 | T02 base Firebase e dados · T03 regras e sessão | dev-backend |
| 1 | T04 layout, cabeçalho, estilos, modal | dev-frontend |
| 2 | T05 ★ página inicial animada · T06 ★ calendário · T07 páginas públicas | dev-frontend |
| 2 | T08 login, primeiro acesso e painel | dev-backend |
| 3 | T09 revisão geral (lint, build, CAs) | revisor |
| 4 | T10 GitHub · T11 Firebase · T12 primeiro administrador e teste no ar | orquestrador + você |

## 7. GitHub e Firebase (T10 a T12)

Ferramentas: GitHub CLI (`gh`, em `%LOCALAPPDATA%\gh-cli\bin\gh.exe`) e Firebase CLI (`firebase`, instalado pelo npm).

1. **Você faz o login** no terminal do VS Code (o orquestrador nunca vê a senha):
   - `& "$env:LOCALAPPDATA\gh-cli\bin\gh.exe" auth login --web --git-protocol https`
   - `firebase login`
2. **Orquestrador, GitHub**: `git init`, commit, `gh repo create site-adi --public --source . --push`, variáveis `FIREBASE_*` (`gh variable set`), Pages com origem "GitHub Actions" (`gh api -X POST repos/{dono}/site-adi/pages -f build_type=workflow`).
3. **Orquestrador, Firebase**: `firebase projects:create`, `firebase firestore:databases:create "(default)" --location southamerica-east1`, `firebase apps:create web`, `firebase apps:sdkconfig web` (gera o `.env.local`), `firebase deploy --only firestore`.
4. **Você, no console do Firebase** (1 minuto, se a linha de comando não conseguir): Authentication → Começar → E-mail/senha → Ativar.
5. **Você**: abre `/primeiro-acesso` no seu computador (`npm run dev`) **antes** de publicar e cria o Administrador com a sua senha. Depois o orquestrador faz o push que publica o site.

## 8. Dicas para economizar

- `/model sonnet` e `/effort medium` na sessão principal; `/clear` ao terminar cada onda.
- Agentes em segundo plano: o resultado volta resumido, sem encher a conversa principal.
- `/usage` para ver o consumo; se apertar, rode as tarefas sem ★ e deixe as ★ para o dia seguinte.
- Desative servidores MCP que não usa (`/mcp`).
- Fotos: coloque os arquivos em `public/fotos/`; nenhum agente precisa ser chamado para isso.
