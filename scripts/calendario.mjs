// Refaz calendar/{ano} a partir da coleção events (é o que a tela do calendário lê).
// Rode depois de gravar eventos direto no banco, fora do site.
// Uso (PowerShell): $env:GTOKEN = gcloud auth print-access-token; node scripts/calendario.mjs
const P = "adi-missao-site";
const DB = `https://firestore.googleapis.com/v1/projects/${P}/databases/(default)/documents`;
const H = { Authorization: `Bearer ${process.env.GTOKEN}`, "Content-Type": "application/json", "x-goog-user-project": P };

async function call(url, options) {
  const r = await fetch(url, { headers: H, ...options });
  const j = await r.json();
  if (!r.ok) throw new Error(j.error?.message ?? r.status);
  return j;
}

async function list(collection) {
  const docs = [];
  let token = "";
  do {
    const j = await call(`${DB}/${collection}?pageSize=300${token ? `&pageToken=${token}` : ""}`);
    docs.push(...(j.documents ?? []));
    token = j.nextPageToken ?? "";
  } while (token);
  return docs;
}

const years = new Map((await list("calendar")).map((d) => [d.name.split("/").pop(), {}]));
for (const d of await list("events")) {
  if (d.fields.state?.stringValue) continue; // oculto ou excluído não aparece no calendário
  const semResumo = ["updatedBy", "updatedAt", "state", "stateByName", "stateAt"];
  const fields = Object.fromEntries(Object.entries(d.fields).filter(([k]) => !semResumo.includes(k)));
  const year = fields.date.stringValue.slice(0, 4);
  if (!years.has(year)) years.set(year, {});
  years.get(year)[d.name.split("/").pop()] = { mapValue: { fields } };
}

for (const [year, events] of [...years].sort()) {
  const body = JSON.stringify({ fields: { events: { mapValue: { fields: events } }, last: { stringValue: "" } } });
  await call(`${DB}/calendar/${year}`, { method: "PATCH", body });
  console.log(`calendar/${year}: ${Object.keys(events).length} eventos (${Math.round(body.length / 1024)} KB)`);
}
