---
name: checklist-revisao
description: Checklist de revisão do site ADI. Use ao revisar uma tarefa.
---
1. `npm run lint` e `npm run build` sem erros.
2. Cada CA citado no PEDIDO está atendido (aponte arquivo:linha se não).
3. Textos em português com acentos (CA15).
4. Nenhum `new Date("AAAA-MM-DD")` (grep `new Date("` e `new Date(e.date`).
5. Firebase só via lib/firebase.ts e lib/data.ts; nada de Firebase no topo de módulo.
6. Permissões também em firestore.rules (RN04, RN05, RN11).
7. Sem bibliotecas fora do §1 em package.json.
8. Sem senha, chave privada ou .env no código.
