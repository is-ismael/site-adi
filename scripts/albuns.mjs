// Atualiza lib/albums.json com as fotos dos álbuns públicos do Google Fotos.
// Uso: node scripts/albuns.mjs
// Para incluir um álbum, adicione { "title": "...", "url": "https://photos.app.goo.gl/..." } em lib/albums.json.
// Não é uma API oficial: se o Google mudar a página, as fotos já salvas são mantidas.
import { readFileSync, writeFileSync } from "node:fs";

const FILE = new URL("../lib/albums.json", import.meta.url);
const MAX = 10; // fotos que passam em cada cartão, espalhadas pelo álbum
const FOTO = /\["(https:\/\/lh3\.googleusercontent\.com\/pw\/[A-Za-z0-9_-]+)",\d+,\d+/g;

const albums = JSON.parse(readFileSync(FILE, "utf8"));
for (const album of albums) {
  try {
    const r = await fetch(album.url);
    if (!r.ok) throw new Error(`resposta ${r.status}`);
    const todas = [...new Set([...(await r.text()).matchAll(FOTO)].map((m) => m[1]))];
    if (todas.length === 0) throw new Error("nenhuma foto encontrada");
    const n = Math.min(MAX, todas.length);
    album.photos = Array.from({ length: n }, (_, i) => todas[Math.floor((i * todas.length) / n)]);
    console.log(`${album.title}: ${todas.length} fotos no álbum, ${n} no site`);
  } catch (e) {
    process.exitCode = 1;
    console.error(`${album.title}: ${e.message}. Mantidas as ${album.photos?.length ?? 0} fotos anteriores.`);
  }
}
writeFileSync(FILE, JSON.stringify(albums, null, 2) + "\n");
