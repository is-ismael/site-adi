// Atualiza lib/albums.json com as fotos dos álbuns públicos do Google Fotos.
// Uso: node scripts/albuns.mjs (também roda em toda publicação, em .github/workflows/deploy.yml)
// A lista de álbuns vem do banco (coleção `albums`, editada no painel); sem o banco, vale a do arquivo.
// Não é uma API oficial: se o Google mudar a página, as fotos já salvas são mantidas.
import { readFileSync, writeFileSync } from "node:fs";

const FILE = new URL("../lib/albums.json", import.meta.url);
const MAX = 10; // fotos que passam em cada cartão, espalhadas pelo álbum
const FOTO = /\["(https:\/\/lh3\.googleusercontent\.com\/pw\/[A-Za-z0-9_-]+)",\d+,\d+/g;

const PROJETO = process.env.NEXT_PUBLIC_FIREBASE_PROJECT_ID || "adi-missao-site";
const LINK = /^https:\/\/(photos\.app\.goo\.gl|photos\.google\.com\/share)\//; // não buscar outros endereços

let albums = JSON.parse(readFileSync(FILE, "utf8"));
try {
  const r = await fetch(`https://firestore.googleapis.com/v1/projects/${PROJETO}/databases/(default)/documents/albums?pageSize=100`);
  if (!r.ok) throw new Error(`resposta ${r.status}`);
  const docs = (await r.json()).documents ?? [];
  albums = docs
    .filter((d) => !d.fields.state?.stringValue) // oculto ou excluído não entra
    .map((d) => ({ title: d.fields.title.stringValue, url: d.fields.url.stringValue, order: Number(d.fields.order.integerValue ?? d.fields.order.doubleValue ?? 0) }))
    .sort((a, b) => a.order - b.order)
    .map(({ title, url }) => ({ title, url, photos: albums.find((a) => a.url === url)?.photos ?? [] }));
} catch (e) {
  console.error(`Banco indisponível (${e.message}). Usando a lista do arquivo.`);
}

for (const album of albums.filter((a) => LINK.test(a.url))) {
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
