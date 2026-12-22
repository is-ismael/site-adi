import fs from "node:fs";
import path from "node:path";

export type Photo = { src: string; caption: string; thumb: string };

const EXT = /\.(jpe?g|png|webp|svg)$/i;

function toCaption(file: string): string {
  const base = file.replace(EXT, "");
  const text = base
    .replace(/^[\d\s\-_.]+/, "")
    .replace(/[-_]+/g, " ")
    .trim();
  if (!text) return "Foto da igreja";
  return text.charAt(0).toUpperCase() + text.slice(1);
}

/** Lista public/fotos no build (só servidor). Ignora exemplo-* se houver fotos reais. */
export function listPhotos(): Photo[] {
  const dir = path.join(process.cwd(), "public", "fotos");
  let files: string[] = [];
  try {
    files = fs.readdirSync(dir).filter((f) => EXT.test(f));
  } catch {
    return [];
  }
  files.sort((a, b) => a.localeCompare(b, "pt-BR"));
  const real = files.filter((f) => !f.toLowerCase().startsWith("exemplo"));
  const chosen = real.length > 0 ? real : files;
  return chosen.map((f) => ({
    src: `/fotos/${f}`,
    // Miniatura gerada por scripts/miniaturas.ps1; sem ela, vai a foto original.
    thumb: fs.existsSync(path.join(dir, "mini", f)) ? `/fotos/mini/${f}` : `/fotos/${f}`,
    caption: f.toLowerCase().startsWith("exemplo") ? "Foto de exemplo" : toCaption(f),
  }));
}
