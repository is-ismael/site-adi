/** Prefixa caminhos de /public com o basePath do GitHub Pages (ESPECIFICACAO §14). */
export function asset(path: string): string {
  return `${process.env.NEXT_PUBLIC_BASE_PATH ?? ""}${path}`;
}
