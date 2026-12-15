---
name: padrao-tela
description: Padrões de tela do site ADI (Next.js export estático + Tailwind v4). Use ao criar ou alterar páginas e componentes visuais.
---
1. Tailwind v4 nas classes; cores da marca pelo @theme de app/globals.css (navy, gold, copper, brand). CSS próprio só para @keyframes e efeitos que o Tailwind não cobre.
2. Imagens: `<img src={asset("/fotos/x.jpg")} alt="...">` (lib/asset.ts). Links: `next/link`. Navegação: `useRouter` de `next/navigation`.
3. Textos exatos da ESPECIFICACAO, em português com acentos.
4. Mobile primeiro; sem rolagem horizontal em 360 px; botões e campos com min-h-11 (44 px) e text-base nos campos.
5. Todo campo com `<label htmlFor>`; foco visível (`focus-visible:outline`).
6. Animações só com CSS e IntersectionObserver; desligar com `motion-reduce:` / `@media (prefers-reduced-motion: reduce)`.
7. Dados só por lib/data.ts; sessão por `useAuth()` de components/AuthProvider.tsx; permissão por lib/permissions.ts.
8. Modal: usar components/Modal.tsx (Esc, clique fora, X; bottom sheet abaixo de 1024 px).
9. `"use client"` só onde há estado, efeito ou evento.
