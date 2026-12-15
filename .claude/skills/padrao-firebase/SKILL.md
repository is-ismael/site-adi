---
name: padrao-firebase
description: Padrões de Firebase (Auth + Firestore) do site ADI. Use ao mexer em lib/firebase.ts, lib/data.ts, firestore.rules, login e painel.
---
1. Firebase só sob demanda: `getDb()` e `getAuthClient()` de lib/firebase.ts, chamadas dentro de efeitos ou eventos, nunca no topo de um módulo (o build estático roda sem navegador).
2. Todo acesso ao Firestore passa por lib/data.ts. Telas nunca importam `firebase/firestore` direto.
3. Datas de evento são texto "AAAA-MM-DD"; horário "HH:mm". Nunca `new Date("AAAA-MM-DD")`.
4. Gravações levam `updatedBy: uid` e `updatedAt: serverTimestamp()` (eventos e congregações); pedidos só `{ message, createdAt: serverTimestamp() }`.
5. firestore.rules: `keys().hasOnly`, tipos, tamanhos e formatos (RN07 a RN09); perfil lido de users/{request.auth.uid} com `active == true`; regra padrão nega tudo.
6. Novos usuários só por convite (invites/{id}, §5 e §9): createUserWithEmailAndPassword na instância normal, writeBatch com users/{uid} (campo invite) + invite used, depois sendEmailVerification. Permissões exigem email_verified (RN14).
7. Erros do Firebase viram mensagens em português (§5, §2.1). `permission-denied` → "Você não tem permissão para esta ação."
8. Sem rotas de API, sem rotas dinâmicas `[id]`, sem cookies próprios.
9. `"use client"` em todo componente que usa Firebase ou estado.
