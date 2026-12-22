/** Rola até o elemento depois que a tela for redesenhada (ex.: formulário que acabou de abrir). */
export function scrollToId(id: string) {
  setTimeout(() => document.getElementById(id)?.scrollIntoView({ block: "start" }), 0);
}
