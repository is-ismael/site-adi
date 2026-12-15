# Especificação Completa - Site da Igreja (v2)

> v1 reconstruída em 15/12/2026 a partir das anotações originais e do site publicado na Vercel (https://site-adi-v1.vercel.app).
> **v2 (15/12/2026)**: hospedagem no **GitHub Pages**, dados e login no **Firebase**, página inicial animada com fotos e novo layout do calendário.
> Códigos usados pelos agentes: **§** = seção · **RN** = regra de negócio (§7) · **CA** = critério de aceite (§16).

## 1. Visão Geral

Criar um site institucional simples para uma igreja em português, com foco em facilitar o acesso a informações para membros da comunidade. O site deve funcionar perfeitamente em celular e computador.

**Público alvo**: pessoas com pouco conhecimento técnico.

- **Igreja**: Assembleia de Deus de Itajubá - Missão (Itajubá/MG).
- **Stack**: Next.js 16+ (App Router) com **exportação estática** (`output: "export"`), TypeScript, React, **Tailwind CSS v4**, **Firebase Authentication** (login) e **Cloud Firestore** (dados), SDK web `firebase` v13.
- **Hospedagem**: **GitHub Pages** (gratuito), publicado por GitHub Actions a cada push na branch `main` (§14).
- **Sem servidor próprio**: não existem rotas `app/api`, `proxy.ts`/middleware nem JWT próprio. O navegador fala direto com o Firebase, e a segurança fica nas **regras do Firestore** (§9).
- **Fontes**: Merriweather (títulos) e Nunito Sans (textos), via `next/font/google`.
- **Imagens**: `<img>` comum com o helper `asset()` (§14), porque o GitHub Pages serve o site numa subpasta.
- **Pacotes permitidos**: `next`, `react`, `react-dom`, `firebase`, `tailwindcss`, `@tailwindcss/postcss`, `typescript` e tipos. Nenhuma outra biblioteca (nem de animação nem de componentes).
- **Idioma**: português do Brasil, com acentuação correta em todos os textos (`<html lang="pt-BR">`).

---

## 2. Funcionalidades Principais

O site tem exatamente 4 funcionalidades principais, acessíveis por cards grandes na página inicial.

### 2.1 Calendário (`/calendario`, componente `CalendarView`)

Design limpo e moderno: fundo cinza muito claro (`#F8FAFC`), cards brancos com bordas sutis (`#E2E8F0`), cantos arredondados, totalmente responsivo.

**Regras de negócio e arquitetura**
- **Acesso**: frequentadores veem todos os eventos sem login. Líderes logados veem botões para adicionar, editar e remover eventos, **apenas do seu departamento** (RN04). O Administrador gerencia todos.
- **Carregamento e filtro no cliente**: o `CalendarView` busca no Firestore os eventos do ano escolhido (consulta por faixa de `date`: `"AAAA-01-01"` a `"AAAA-12-31"`) e guarda em memória por ano. O filtro de departamento é instantâneo, no navegador. Trocar o ano busca o ano novo (se ainda não estiver em memória), sem recarregar a página.
- **Datas**: sempre texto `"AAAA-MM-DD"`, comparadas como texto. **Nunca** usar `new Date("AAAA-MM-DD")` (o fuso faz o evento cair no dia anterior). Para montar a grade, usar `new Date(ano, mes, 1).getDay()` e `new Date(ano, mes + 1, 0).getDate()` (números, sem texto). No painel de detalhes, mostrar `dd/mm/aaaa` (converter com `split("-")`).
- **Ordenação**: dentro de cada dia, eventos em ordem de horário (`HH:mm`). O horário **não aparece na grade**, só no painel de detalhes.

**Cabeçalho e card de filtros**
- Título **Calendário de Eventos** (negrito, destaque principal).
- Subtítulo: "Consulte os eventos por departamento e veja o que acontece em cada dia."
- Card de filtros branco, arredondado, borda leve, com o título interno **Filtrar por Ano & Departamento**:
  - **Ano**: `<input type="number" min="2020" max="2100">`, começa no ano atual, com o texto auxiliar "2020 a 2100". Valor fora da faixa não troca a grade.
  - **Departamento**: botões em pílula (`rounded-full`): Todos, UFADI, UVADI, UMADI, UCADI, CAMPO. Ativo (Todos por padrão): fundo `#2563EB`, texto branco. Inativos: fundo branco, borda cinza clara, texto escuro. No celular, as pílulas quebram linha (`flex-wrap`), sem rolagem horizontal.
  - Eventos **LOCAL** aparecem só no filtro "Todos".
  - Para Líder/Administrador logado: botão **"+ Adicionar evento"** no card de filtros.

**Layout dos 12 meses (Janeiro a Dezembro)**
- Desktop (≥ 1024 px): `grid-cols-1 lg:grid-cols-2 gap-6`, 2 meses por linha (Janeiro e Fevereiro, Março e Abril…).
- Celular (< 1024 px): 1 coluna, `gap-4`, cada mês ocupando toda a largura.

**Card de mês**
- Cabeçalho: nome do mês e ano em negrito (ex.: "Janeiro 2026").
- Dias da semana: `grid-cols-7` com Dom, Seg, Ter, Qua, Qui, Sex, Sáb (semana começa no domingo).
- Dias vazios (antes do dia 1 e depois do último dia): `border-dashed border-slate-200`, fundo levemente acinzentado, sem número.
- Dias válidos: borda sólida `border-slate-200`, cantos arredondados, número do dia em negrito no canto superior esquerdo e, abaixo, a lista vertical de eventos.
- **Contenção rigorosa**: toda célula de dia tem `min-w-0 overflow-hidden`. Os cards de evento nunca passam da largura da célula nem invadem o dia vizinho.

**Card de evento (dentro do dia)**
Botão clicável com `border`, `rounded`, `p-1.5`, fundo pastel por departamento e **exatamente 3 linhas** (sem horário):
1. Departamento em caixa alta e negrito (UMADI, UFADI, UVADI, UCADI, CAMPO) ou **LOCAL** (evento geral da igreja/congregação).
2. Congregação/local, em fonte menor e cor secundária (ex.: Templo Central, Sede, Cong. Betel).
3. Título do evento, em fonte legível e cor escura, com quebra de linha controlada dentro da célula.

| Departamento | Fundo | Borda |
|---|---|---|
| UMADI | azul claro `#DBEAFE` | `#93C5FD` |
| UFADI | lilás `#EDE9FE` | `#C4B5FD` |
| UVADI | pêssego `#FFEDD5` | `#FDBA74` |
| UCADI | rosa claro `#FCE7F3` | `#F9A8D4` |
| CAMPO | verde claro `#DCFCE7` | `#86EFAC` |
| LOCAL | amarelo suave `#FEF9C3` | `#FDE047` |

(A cor da UVADI não estava na descrição original: pêssego foi escolhido para não repetir.)

**Painel "Detalhes do Evento"** (abre ao clicar/tocar num card de evento)
- Desktop: modal centralizado com fundo escurecido, botão **X** no canto superior direito, botão **Fechar** no rodapé e o texto "Pressione ESC para fechar".
- Celular (< 1024 px): bottom sheet fixo na parte de baixo (`rounded-t-2xl`), com **X** no canto superior direito e **Fechar** em largura total (`w-full`).
- Fecha no Fechar, no X, ao clicar fora do painel ou com Esc.
- Mostra 6 campos: **Título** (em destaque), **Departamento**, **Local**, **Data** (dd/mm/aaaa), **Horário** (HH:mm) e **Descrição** completa.
- Para quem pode gerenciar o evento: botões **Editar** e **Remover** (com confirmação, RN12).

**Formulário de evento** (no mesmo modal/bottom sheet, título "Novo evento" ou "Editar evento")
- Campos: Título, Departamento (`<select>`; para Líder, fixo no seu departamento e desabilitado), Data (`type="date"`, que já dá `AAAA-MM-DD`), Horário (`type="time"`), Local (com sugestões das congregações cadastradas via `<datalist>`), Descrição (opcional).
- Botões: Salvar ("Salvando...") e Cancelar. Erro de permissão: "Você não tem permissão para alterar eventos deste departamento."

### 2.2 Congregações (`/congregacoes`)

- Título "Congregações". Texto: "Veja abaixo as congregações, com endereço e pastor local."
- Um card por congregação, em ordem alfabética (`localeCompare("pt-BR")`), com o **nome**, "Endereço: …" e "Pastor local: …".
- Visitantes veem sem login. Só o Administrador cadastra, edita e remove (RN05), no painel.

### 2.3 Pedidos de oração (`/pedidos`)

- Título "Pedido de Oração Anônimo". Texto: "Escreva seu pedido com liberdade. Não pedimos nome nem dados pessoais."
- Um único campo, "Seu pedido" (área de texto com 6 linhas), e o botão "Enviar pedido" ("Enviando..." durante o envio).
- Sucesso: "Pedido enviado com sucesso. Vamos orar por você." e o campo é limpo.
- Menos de 5 caracteres: "Escreva pelo menos 5 caracteres." Falha: "Não foi possível enviar. Tente novamente."
- Grava só `{ message, createdAt }` na coleção `prayers` (RN06, RN07). Só o Administrador lê.

### 2.4 Dízimos e ofertas (`/ofertas`)

- Título "Dízimos e Ofertas". Texto: "Contribua com praticidade usando PIX ou dados bancários."
- Card **PIX**: a chave com o botão "Copiar chave" (mostra "Chave copiada!" por 2 segundos) e o favorecido.
- Card **Dados bancários**: banco, agência e conta corrente.
- Dados fixos em `lib/site-config.ts`. Valores de exemplo, a substituir: chave 00.000.000/0001-00; favorecido Assembleia de Deus de Itajubá - Missão; Banco 001 - Banco do Brasil; Agência 1234-5; Conta corrente 12345-6.

---

## 3. Página inicial e cabeçalho

**Cabeçalho** (todas as páginas, fixo no topo, degradê azul-marinho com leve desfoque):
- Logo `public/logoADI.png` (56×56 px; 48×48 no celular), o nome "Assembleia de Deus de Itajubá - Missão" e o slogan "Desde 1933 pregando que Jesus Salva, Cura, Batiza e Voltará". O bloco leva à página inicial.
- Menu (`aria-label="Navegação principal"`): Início · Calendário · Congregações · Pedidos de oração · Dízimos e ofertas. Link da página atual destacado.
- À direita: "Login". Com sessão ativa: "Painel" (vai para /admin) e "Sair".
- Abaixo de 900 px, o menu ocupa uma linha própria abaixo da marca e quebra em várias linhas se precisar.

**Página inicial** (`/`), com animações e fotos de forma impactante:

1. **Hero de tela cheia com fotos** (`HeroSlideshow`):
   - Altura `min(92vh, 820px)`. Fotos da igreja e de eventos passando sozinhas a cada 6 s, com **transição em fade cruzado** e **efeito Ken Burns** (zoom lento de 1 → 1,12 com leve deslocamento, alternando a direção a cada foto).
   - Camada escura em degradê azul-marinho por cima das fotos, para o texto ficar legível.
   - Por cima: selo dourado "Desde 1933", o título "Assembleia de Deus - Missão em Itajubá/MG" entrando **palavra por palavra** (subida + fade, em sequência), o slogan e dois botões: "Ver calendário" (dourado) e "Enviar pedido de oração" (contorno claro).
   - Legenda da foto atual no canto inferior esquerdo. Indicadores (bolinhas) clicáveis, a ativa com uma barra que se preenche em 6 s. No celular, deslizar o dedo troca a foto.
   - Seta "role para baixo" com animação de pulo suave.
2. **Apresentação**: o texto "Nosso desejo é ser uma bênção em sua vida e na de sua família. Com mais de 80 congregações na região, sempre há um lugar perto de você para nos visitar." e a linha "Pastor Presidente: Levi Faria | Instagram: @adi.missao | Facebook: Assembleia de Deus de Itajubá-Missão" (Instagram e Facebook como links).
3. **Números animados** (contam de 0 até o valor quando aparecem na tela): "80+ congregações", "{anoAtual − 1933} anos de história", "5 departamentos".
4. **Os 4 cards grandes** numerados (tabela abaixo), entrando em sequência ao rolar a página, com leve elevação e brilho dourado ao passar o mouse. Cada um com título, descrição e o botão "Acessar".
5. **Faixa "Momentos da nossa igreja"**: as fotos passando em loop horizontal contínuo (marquee), pausando ao passar o mouse.

| # | Card | Descrição | Destino |
|---|---|---|---|
| 1 | Calendário | Veja os eventos de cada dia do ano e filtre por departamento. | /calendario |
| 2 | Congregações | Encontre o endereço de cada congregação e o nome do pastor local. | /congregacoes |
| 3 | Pedidos de oração | Envie seu pedido anônimo de forma simples e segura. | /pedidos |
| 4 | Dízimos e ofertas | Copie a chave PIX e consulte os dados bancários para contribuição. | /ofertas |

**Fotos** (sem configuração):
- Ficam em `public/fotos/` (jpg, jpeg, png, webp ou svg). A página inicial lista a pasta **na hora do build** (`fs.readdirSync` no componente de servidor) e passa a lista ao `HeroSlideshow` e à faixa de momentos.
- A legenda vem do nome do arquivo: `03-culto-de-jovens.jpg` → "Culto de jovens" (tira números iniciais, troca `-`/`_` por espaço, primeira letra maiúscula).
- Enquanto não houver fotos reais, usar as imagens de exemplo `exemplo-*.svg` (legenda "Foto de exemplo"). Havendo qualquer foto real, as de exemplo são ignoradas.
- Recomendação: fotos com 1600 px de largura e até 400 KB cada.

**Animações**: só CSS (`@keyframes`, `transition`) e `IntersectionObserver`, sem bibliotecas. Com `prefers-reduced-motion: reduce`, desligar Ken Burns, marquee, contadores e entradas animadas (o conteúdo aparece direto).

**Metadados**: título "Assembleia de Deus de Itajubá - Missão"; descrição "Site institucional da Assembleia de Deus de Itajubá - Missão".

---

## 4. Perfis de acesso

| Perfil | Login | O que pode fazer |
|---|---|---|
| Visitante | não | Ver calendário, congregações e ofertas; enviar pedido de oração |
| Líder | sim | O mesmo do visitante, mais gerenciar os eventos do **seu** departamento |
| Administrador | sim | Tudo: eventos de todos os departamentos, congregações, usuários e leitura dos pedidos de oração |

---

## 5. Login e sessão (Firebase Authentication)

- Provedor: **E-mail/senha**. A sessão é mantida pelo próprio Firebase no navegador.
- `/login`: título "Login", campos "E-mail" e "Senha", botão "Entrar" ("Entrando..."). Sucesso: vai para `/admin`.
- Erros: `auth/invalid-credential` (e semelhantes) → "E-mail ou senha inválidos."; `auth/too-many-requests` → "Muitas tentativas. Aguarde alguns minutos."; outros → "Erro inesperado. Tente novamente."
- Link **"Esqueci minha senha"** abre duas opções (RN15):
  1. **"Receber link por e-mail"**: campo E-mail; envia o e-mail de redefinição do Firebase (`sendPasswordResetEmail`) e mostra "Se o e-mail estiver cadastrado, você receberá um link para criar uma nova senha."
  2. **"Pedir ajuda ao administrador"**: campos E-mail e Mensagem (opcional, até 300); grava em `passwordHelp` e mostra "Pedido enviado. O administrador vai entrar em contato."
- **Verificação de e-mail** (RN14): toda conta nova recebe o e-mail de verificação do Firebase (`sendEmailVerification`, com `auth.languageCode = "pt-BR"`). Enquanto `user.emailVerified` for falso, o painel mostra "Confirme seu e-mail" com os botões "Reenviar e-mail" e "Já confirmei" (que faz `user.reload()` e `getIdToken(true)`). As regras do Firestore exigem `request.auth.token.email_verified == true` para qualquer permissão de Líder/Admin.
- **Página de ações de e-mail** (`/acao/`): pronta para receber os links dos e-mails do Firebase. Hoje o Firebase recusa trocar a URL de ação em projetos novos (`EMAIL_TEMPLATE_UPDATE_NOT_ALLOWED`), então os e-mails usam a página padrão do Firebase (`adi-missao-site.firebaseapp.com/__/auth/action`), que exige o **Firebase Hosting** ativo (§14). Quando o Firebase liberar, apontar a URL de ação para `/acao/` em Authentication → Modelos. Lê `mode` e `oobCode` da URL (`useSearchParams` dentro de `<Suspense>`):
  - `verifyEmail` → `applyActionCode`; sucesso: "E-mail confirmado! Agora você já pode entrar no painel." com botão "Ir para o painel"; se a pessoa estiver logada, `reload()` + `getIdToken(true)`.
  - `resetPassword` → `verifyPasswordResetCode` (mostra o e-mail), campos "Nova senha" e "Confirmar senha" (mínimo 8, iguais), `confirmPasswordReset`; sucesso: "Senha alterada! Entre com a nova senha." com botão "Ir para o login".
  - Código inválido, vencido ou já usado: "Este link não é mais válido. Peça um novo." Outro `mode`: "Link não reconhecido."
- **Cadastro por convite** (`/cadastro/?convite=ID`, RN13): mostra "Cadastro de {Líder do departamento X | Administrador}" e os campos Nome, E-mail, Senha e Confirmar senha. Ao enviar: cria a conta, grava `users/{uid}` e marca o convite como usado no mesmo lote, envia o e-mail de verificação e mostra "Conta criada! Enviamos um link para {e-mail}. Clique nele para ativar seu acesso." Convite inválido, usado ou vencido: "Este link de cadastro não é válido. Peça um novo ao administrador."
- O perfil (papel e departamento) fica em `users/{uid}` no Firestore. Conta sem esse documento, ou com `active: false`, não tem acesso ao painel: "Sua conta não tem acesso ao painel."
- "Sair": `signOut` e volta para `/`.
- Não há cadastro público (RN02). **Primeiro acesso** (`/primeiro-acesso`, fora do menu): enquanto `config/bootstrap` não existir, permite criar o primeiro Administrador (nome, e-mail, senha). Depois disso mostra "O site já foi configurado. Use a página de Login."
- `AuthProvider` (contexto React) expõe `{ user, profile, loading }` para todo o site.

---

## 6. Painel administrativo (`/admin`)

Páginas protegidas no navegador pelo `AdminGuard` (sem login → `/login`; Líder em página só de Administrador → `/admin`). A proteção real são as regras do Firestore (§9).

| Rota | Quem | Conteúdo |
|---|---|---|
| `/admin` | Líder e Administrador | "Olá, {nome}", perfil e departamento, cards das áreas permitidas e o botão "Alterar minha senha" (envia o e-mail de redefinição) |
| Eventos | Líder e Administrador | Feitos no próprio `/calendario` (§2.1). O card do painel leva para lá |
| `/admin/congregacoes` | Administrador | Formulário (nome, endereço, pastor local) e lista com Editar/Excluir |
| `/admin/pedidos` | Administrador | Pedidos de oração, mais recentes primeiro, com data (dd/mm/aaaa HH:mm) e texto; botão Excluir |
| `/admin/usuarios` | Administrador | (1) **Gerar link de cadastro**: perfil, departamento (se Líder) e validade (1, 3 ou 7 dias); mostra o link com "Copiar link" e "Enviar pelo WhatsApp" (`https://wa.me/?text=`); lista de convites pendentes com "Cancelar". (2) **Pedidos de ajuda com senha**: e-mail, mensagem e data, com "Enviar link de nova senha" e "Concluir" (exclui o pedido). (3) **Usuários**: lista com Editar (nome, perfil, departamento), "Remover acesso"/"Reativar" e "Enviar link de nova senha" |

- Novos usuários entram **só por convite** (§5): cada pessoa cria a própria senha. O Administrador não cria contas com senha.
- Não é possível apagar a conta de login de outra pessoa sem servidor: "Remover acesso" grava `active: false` (a pessoa perde todas as permissões).
- Senha de outra pessoa não é trocada pelo Administrador (exigiria servidor, plano pago): ele usa "Enviar link de nova senha". Se a pessoa perdeu o acesso ao e-mail, o Administrador remove o acesso da conta antiga e envia um novo link de cadastro para outro e-mail.
- Toda exclusão/remoção pede confirmação (RN12). Mensagens de sucesso em verde e de erro em vermelho.

---

## 7. Regras de negócio

| ID | Regra |
|---|---|
| RN01 | O visitante (sem login) só visualiza calendário, congregações e ofertas, e pode enviar pedido de oração. |
| RN02 | Há dois perfis com login: Administrador e Líder. Não há cadastro aberto: só entra quem recebe um link de convite do Administrador (exceto o primeiro, em `/primeiro-acesso`). |
| RN03 | Todo Líder pertence a exatamente um departamento: UFADI, UVADI, UMADI, UCADI, CAMPO ou LOCAL. O Administrador não tem departamento (`null`). |
| RN04 | O Líder cria, edita e exclui apenas eventos do seu departamento. As regras do Firestore recusam qualquer outra tentativa, mesmo fora do site. |
| RN05 | O Administrador gerencia eventos de todos os departamentos, congregações e usuários, e é o único que lê e exclui pedidos de oração. |
| RN06 | O pedido de oração é anônimo: grava só o texto e a data do servidor. Nada de nome, e-mail, telefone ou IP. |
| RN07 | O pedido de oração tem de 5 a 2.000 caracteres (sem contar espaços nas pontas). |
| RN08 | O evento exige título (até 80), departamento, data (`AAAA-MM-DD`), horário (`HH:mm`, 24 h) e local (até 120). Descrição opcional (até 500). |
| RN09 | A congregação exige nome (até 80), endereço (até 160) e pastor local (até 80). |
| RN10 | A senha tem no mínimo 8 caracteres (o Firebase guarda só o hash). |
| RN11 | O Administrador não remove o próprio acesso nem tira de si o papel de Administrador. |
| RN12 | Toda exclusão pede confirmação na tela ("Tem certeza que deseja excluir?"). |
| RN13 | Convite: criado só pelo Administrador; id aleatório (20+ caracteres) que é o próprio segredo do link; define perfil e departamento; vale de 1 a 7 dias; usa-se uma única vez; pode ser cancelado. Quem se cadastra recebe exatamente o perfil e o departamento do convite. |
| RN14 | Só contas com e-mail verificado têm permissões de Líder ou Administrador. |
| RN15 | Recuperação de senha por dois caminhos: link por e-mail (automático) ou pedido ao Administrador (que envia o link ou, sem acesso ao e-mail, gera novo convite). |

---

## 8. Modelo de dados (Firestore)

```ts
type Department = "UFADI" | "UVADI" | "UMADI" | "UCADI" | "CAMPO" | "LOCAL";

// events/{id}
interface EventItem {
  id: string;            // id do documento
  title: string;
  department: Department;
  date: string;          // "AAAA-MM-DD"
  time: string;          // "HH:mm"
  location: string;      // congregação ou espaço
  description: string;   // "" se vazia
  updatedBy: string;     // uid de quem gravou
  updatedAt: Timestamp;  // serverTimestamp()
}

// congregations/{id}
interface Congregation { id: string; name: string; location: string; pastorName: string; updatedAt: Timestamp }

// prayers/{id}
interface PrayerRequest { id: string; message: string; createdAt: Timestamp }

// users/{uid}
interface Profile {
  uid: string;
  name: string;
  email: string;
  role: "admin" | "leader";
  department: Department | null;
  active: boolean;
  createdAt: Timestamp;
}

// config/bootstrap  → existe depois que o primeiro Administrador é criado

// invites/{id}   (id aleatório = segredo do link)
interface Invite { id: string; role: "admin" | "leader"; department: Department | null; expiresAt: Timestamp; createdBy: string; createdAt: Timestamp; used: boolean; usedBy: string | null; usedAt: Timestamp | null }

// passwordHelp/{id}
interface PasswordHelp { id: string; email: string; message: string; createdAt: Timestamp }

// users/{uid} ganha o campo opcional invite: string (id do convite usado)
```

- Todo acesso ao Firestore passa por `lib/data.ts` (funções `listEventsByYear`, `saveEvent`, `deleteEvent`, `listCongregations`, `saveCongregation`, `deleteCongregation`, `sendPrayer`, `listPrayers`, `deletePrayer`, `listUsers`, `createUser`, `updateUser`).
- Firebase inicializado **sob demanda** em `lib/firebase.ts` (`getDb()`, `getAuthClient()`), nunca no topo do módulo, para o build estático não quebrar.
- Nenhum dado de exemplo é gravado automaticamente. O Administrador cadastra os dados reais.

---

## 9. Regras de segurança do Firestore (`firestore.rules`)

| Coleção | Ler | Criar | Alterar | Excluir |
|---|---|---|---|---|
| `events` | todos | Líder do departamento do evento ou Admin | Líder do departamento (antigo **e** novo) ou Admin | Líder do departamento ou Admin |
| `congregations` | todos | Admin | Admin | Admin |
| `prayers` | Admin | todos (só `message` 5–2000 e `createdAt == request.time`) | ninguém | Admin |
| `users` | o próprio usuário ou Admin | Admin, ou o primeiro Administrador enquanto `config/bootstrap` não existe | Admin (sem rebaixar/desativar a si mesmo, RN11) | ninguém |
| `config/bootstrap` | todos | o primeiro Administrador, uma única vez | ninguém | ninguém |
| `invites` | `get` (um por id): todos; `list`: Admin | Admin | quem se cadastra: só `used/usedBy/usedAt`, uma vez, antes de vencer, no mesmo lote do `users/{uid}` com `invite` = id | Admin |
| `passwordHelp` | Admin | todos (só `email` até 160, `message` até 300, `createdAt == request.time`) | ninguém | Admin |

- `users` create pelo convite: `request.auth.uid == uid`, perfil e departamento iguais aos do convite, convite não usado e não vencido, e `getAfter(invites/id).data.usedBy == uid`.
- "Líder"/"Admin" também exige `request.auth.token.email_verified == true` (RN14).

- "Líder"/"Admin" = documento `users/{request.auth.uid}` existe, tem `active == true` e o `role` certo.
- Toda gravação valida campos permitidos (`keys().hasOnly`), tipos, tamanhos e formatos (RN07 a RN09), e `updatedBy == request.auth.uid`, `updatedAt == request.time`.
- Qualquer coleção não listada: tudo negado.

---

## 10. Estrutura de pastas

```
app/
  layout.tsx  globals.css  page.tsx  not-found.tsx
  calendario/page.tsx  congregacoes/page.tsx  pedidos/page.tsx  ofertas/page.tsx
  login/page.tsx  primeiro-acesso/page.tsx
  admin/page.tsx  admin/congregacoes/page.tsx  admin/pedidos/page.tsx  admin/usuarios/page.tsx
components/
  Header.tsx  AuthProvider.tsx  AdminGuard.tsx  Modal.tsx
  HeroSlideshow.tsx  PhotoMarquee.tsx  RevealOnScroll.tsx  CountUp.tsx
  CalendarView.tsx  EventCard.tsx  EventDetails.tsx  EventForm.tsx
  PrayerForm.tsx  CopyButton.tsx  LoginForm.tsx
lib/
  firebase.ts  data.ts  types.ts  departments.ts  dates.ts  permissions.ts  photos.ts  site-config.ts  asset.ts
public/
  logoADI.png  .nojekyll  fotos/
.github/workflows/deploy.yml
firebase.json  .firebaserc  firestore.rules  firestore.indexes.json
next.config.ts  postcss.config.mjs  .env.example
```

---

## 11. Identidade visual

```css
:root {
  --bg: #fffefb; --bg-soft: #f4f7fa; --surface: #fffefb; --surface-strong: #edf3f8;
  --text: #14202c; --text-soft: #112838; --line: #c5d5e3;
  --brand-blue: #4576a1; --brand-navy-a: #112838; --brand-navy-b: #14202c;
  --brand-gold: #dc9b14; --brand-copper: #b9621d;
  --accent: #4576a1; --accent-strong: #2f5f88; --danger: #8c1f1f;
  --radius: 16px; --shadow: 0 10px 30px #11283826;
}
```

- Tailwind v4 com `@import "tailwindcss";` em `app/globals.css` e as cores da marca no `@theme` (`--color-navy`, `--color-gold`, `--color-copper`, `--color-brand`).
- **Fundo geral**: degradês radiais suaves (azul no canto superior direito, cobre no inferior esquerdo) sobre `--bg`. **Exceção**: `/calendario` usa fundo `#F8FAFC` e a paleta slate/azul `#2563EB` do §2.1.
- **Botões**: altura mínima de 44 px, cantos de 10 px, texto em negrito. Principal com degradê dourado-cobre; secundário azul; perigo com fundo rosado e texto vermelho.
- **Cards**: fundo claro, borda `--line`, cantos de 16 px, sombra suave.
- **Layout**: container de até 1120 px (o calendário pode ir até 1280 px).

---

## 12. Usabilidade e acessibilidade

- Botões e campos com no mínimo 44 px de altura (exceto os cards de evento dentro do calendário). Campos com fonte de 16 px.
- Todo campo tem `<label>`. Foco sempre visível.
- Modal: `role="dialog"`, `aria-modal="true"`, título ligado por `aria-labelledby`, foco vai para o painel ao abrir e o fundo não rola.
- Nenhuma página tem rolagem horizontal em 360 px.
- Respeitar `prefers-reduced-motion` (§3).

---

## 13. Segurança

- A configuração web do Firebase (apiKey etc.) é pública por natureza; a proteção está nas regras do Firestore (§9) e no Firebase Authentication.
- Senhas: só o Firebase Authentication guarda (com hash). Nunca gravar senha no Firestore nem em log.
- Pedido de oração: não gravar nada além do texto e da data.
- Validar tamanho de todos os campos no formulário **e** nas regras.
- `.env*` fora do git; os valores de produção ficam nas **variáveis do repositório** no GitHub (`Settings > Secrets and variables > Actions > Variables`).

---

## 14. Hospedagem e publicação

- **GitHub Pages** só serve arquivos estáticos: o site é gerado com `next build` (`output: "export"`, `trailingSlash: true`, `images.unoptimized: true`) na pasta `out/`.
- O endereço é `https://<usuario>.github.io/<repositorio>/`. Por isso `basePath` = `NEXT_PUBLIC_BASE_PATH` (ex.: `/site-adi`). `next/link` e `router.push` já usam o basePath; caminhos de imagens usam `asset("/fotos/x.jpg")`.
- Sem rotas dinâmicas (`[id]`): edição em modal ou na mesma página.
- **Workflow** `.github/workflows/deploy.yml`: em push na `main`, `npm ci`, `npm run build` com as variáveis `FIREBASE_*` e `NEXT_PUBLIC_BASE_PATH=/${{ github.event.repository.name }}`, publica `out/` com `actions/upload-pages-artifact` e `actions/deploy-pages`.
- Repositório **público** (exigência do GitHub Pages no plano gratuito).
- **Firebase** no plano gratuito **Spark**: Firestore na região `nam5` (EUA), escolhida automaticamente na criação; projeto `adi-missao-site`. Cotas gratuitas: 50 mil leituras e 20 mil gravações por dia; por isso o calendário busca só o ano escolhido.
- Regras do Firestore publicadas com `firebase deploy --only firestore`.
- **Firebase Hosting** (gratuito) serve só `firebase-hosting/index.html`, que redireciona para o GitHub Pages. Ele precisa existir para a página padrão dos links de e-mail funcionar (`/__/firebase/init.json`). Publicar com `firebase deploy --only hosting`.

---

## 15. Configuração

| Variável (build) | Origem |
|---|---|
| `NEXT_PUBLIC_FIREBASE_API_KEY`, `NEXT_PUBLIC_FIREBASE_AUTH_DOMAIN`, `NEXT_PUBLIC_FIREBASE_PROJECT_ID`, `NEXT_PUBLIC_FIREBASE_APP_ID` | `firebase apps:sdkconfig web`. Local: `.env.local`. GitHub: variáveis `FIREBASE_API_KEY`, `FIREBASE_AUTH_DOMAIN`, `FIREBASE_PROJECT_ID`, `FIREBASE_APP_ID` |
| `NEXT_PUBLIC_BASE_PATH` | Vazio local; `/<repositorio>` no workflow |

Criar `.env.example` só com os nomes.

---

## 16. Critérios de aceite

| ID | Critério |
|---|---|
| CA01 | A página inicial mostra o hero com fotos trocando sozinhas (fade + zoom lento), o título animado, os números animados, os 4 cards e a faixa de momentos. O "Acessar" de cada card leva à página certa. |
| CA02 | Com 360 px de largura, nenhuma página tem rolagem horizontal, e o menu quebra em linhas. |
| CA03 | O calendário abre no ano atual com os 12 meses: 2 colunas a partir de 1024 px, 1 coluna abaixo disso. Mudar ano ou departamento atualiza a grade sem recarregar a página. |
| CA04 | Cada evento aparece no dia certo como card pastel de 3 linhas (departamento, local, título), sem horário, em ordem de horário, sem sair da célula. |
| CA05 | Tocar num evento abre "Detalhes do Evento" com título, departamento, local, data dd/mm/aaaa, horário e descrição: modal no desktop, bottom sheet no celular. Fecha com Fechar, X, clique fora e Esc. |
| CA06 | Sem login é possível ver calendário, congregações e ofertas e enviar pedido de oração. |
| CA07 | Pedido com menos de 5 caracteres é recusado com mensagem clara. Pedido válido mostra sucesso e limpa o campo. No Firestore só há `message` e `createdAt`. |
| CA08 | "Copiar chave" copia a chave PIX e mostra "Chave copiada!". |
| CA09 | Acessar /admin sem login leva a /login. Login errado mostra "E-mail ou senha inválidos."; certo leva a /admin. |
| CA10 | O Líder da UMADI cria, edita e exclui eventos da UMADI pelo calendário; não vê Editar/Remover em eventos de outros departamentos; e o Firestore recusa a alteração mesmo se tentada fora da tela. |
| CA11 | No formulário do Líder, o departamento aparece fixo. |
| CA12 | O Administrador gerencia eventos de todos os departamentos, congregações e usuários e lê os pedidos. O Líder não acessa essas áreas. |
| CA13 | Toda exclusão pede confirmação. |
| CA14 | Dados cadastrados continuam lá depois de um novo deploy. |
| CA15 | Todos os textos estão em português com acentuação correta. |
| CA16 | `npm run lint` e `npm run build` terminam sem erros, e o push na `main` publica o site no GitHub Pages. |
| CA17 | "Sair" encerra a sessão: voltar a /admin pede login de novo. |
| CA18 | Nenhuma senha aparece no código, no git ou no Firestore. |
| CA19 | Com `prefers-reduced-motion`, a página inicial aparece sem animações. |
| CA20 | O Administrador gera um link de cadastro de Líder da UMADI; a pessoa abre o link, cria a conta com a própria senha, recebe o e-mail de verificação e, depois de confirmar, gerencia só eventos da UMADI. O mesmo link não funciona de novo. |
| CA21 | Antes de confirmar o e-mail, o painel mostra "Confirme seu e-mail" e o Firestore recusa gravações dessa conta. |
| CA22 | "Esqueci minha senha" oferece "Receber link por e-mail" e "Pedir ajuda ao administrador"; o pedido aparece em /admin/usuarios. |

---

## 17. Fora do escopo

- Cadastro aberto de usuários (só por convite).
- Código numérico de verificação por e-mail e senha definida pelo Administrador: exigem servidor (Cloud Functions, plano pago Blaze). No plano gratuito, a verificação e a troca de senha são por **link** enviado pelo Firebase.
- Pagamento on-line, notícias ou blog, transmissão ao vivo.
- Envio de fotos pelo painel (exigiria o Firebase Storage, que pede plano pago): as fotos entram pela pasta `public/fotos/` no repositório.
- Notificações (e-mail, WhatsApp) e outros idiomas.
- Servidor próprio, rotas de API, bibliotecas de componentes ou de animação.
- Testes automatizados extensos: a verificação é feita com lint, build e os critérios de aceite.

---

## 18. Melhorias futuras (decida antes de pedir)

1. Congregações: campo de busca (são mais de 80) e link "Ver no mapa".
2. Botões ◀ ▶ para trocar o ano e rolar até o mês atual.
3. Nome completo das siglas no filtro, a confirmar com a igreja.
4. Proteção anti-robô no pedido de oração (Firebase App Check).
5. Domínio próprio (ex.: adimissao.com.br) apontando para o GitHub Pages.

---

## 19. Notas

- **v1 (Vercel)**: os dados ficavam em arquivos JSON no disco temporário da Vercel e se perdiam a cada reinício da instância (confirmado em 15/12/2026: em cerca de 20 minutos tudo foi recriado com IDs novos). Também faltavam acentos, o calendário escondia departamento, local e descrição, e não havia botão de copiar a chave PIX. A v2 resolve tudo isso com o Firestore e o novo layout.
- **Inferido na v1, mantido na v2**: perfil Administrador, telas do painel e leitura dos pedidos só pelo Administrador.
- **Confirmar com a igreja**: chave PIX e dados bancários reais; lista de congregações; nome completo das siglas; quem pode ler os pedidos de oração; quantos Administradores haverá; fotos para `public/fotos/`.
