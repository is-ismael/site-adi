"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type { Map as LMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Congregation } from "../lib/types";

const ITAJUBA: [number, number] = [-22.4256, -45.4528];

// Pino das igrejas: chama e "ADI" (a ponta marca o local).
const PIN_HTML =
  '<svg width="36" height="48" viewBox="44 22 52 70" aria-hidden="true" style="filter:drop-shadow(0 2px 3px rgba(0,0,0,.4))">' +
  '<path d="M70 90C60 74 46 66 46 48a24 24 0 1 1 48 0c0 18-14 26-24 42z" fill="#112838" stroke="#dc9b14" stroke-width="3"/>' +
  '<path d="M71 29c1 5 7 7 7 12a8 8 0 0 1-16 0c0-3 1-5 3-6 0 2 1 3 2 4-1-4 1-8 4-10z" fill="#dc9b14"/>' +
  '<text x="70" y="62" text-anchor="middle" font-size="14" font-weight="800" font-family="sans-serif" fill="#fff">ADI</text></svg>';
// "Você está aqui": pino azul com uma pessoa (a ponta do pino marca o local).
const USER_HTML =
  '<svg width="40" height="55" viewBox="50 25 40 55" aria-hidden="true" style="filter:drop-shadow(0 2px 3px rgba(0,0,0,.4))">' +
  '<path d="M70 78C62 66 52 58 52 45a18 18 0 1 1 36 0c0 13-10 21-18 33z" fill="#2563eb" stroke="#fff" stroke-width="3"/>' +
  '<circle cx="70" cy="39" r="4.5" fill="#fff"/><path d="M62 53c0-12 16-12 16 0z" fill="#fff"/></svg>';

function escapeHtml(s: string): string {
  return String(s)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function popupHtml(c: Congregation): string {
  const horarios =
    c.services.length > 0
      ? `<ul style="margin:6px 0 0;padding-left:16px">${c.services
          .map((s) => `<li>${escapeHtml(s.day)} · ${escapeHtml(s.time)}${s.label ? " · " + escapeHtml(s.label) : ""}</li>`)
          .join("")}</ul>`
      : '<p style="margin:6px 0 0">Horários não informados</p>';
  // Rota sempre pelo endereço escrito, nunca pelas coordenadas (§2.2).
  const url = escapeHtml(`https://www.google.com/maps/dir/?api=1&destination=${encodeURIComponent(c.location)}`);
  const icone =
    '<svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" style="flex:none"><polygon points="3 11 22 2 13 21 11 13 3 11"/></svg>';
  const botao =
    `<a href="${url}" target="_blank" rel="noopener noreferrer" ` +
    'style="display:inline-flex;align-items:center;justify-content:center;gap:6px;min-height:44px;padding:0 16px;border-radius:10px;background:linear-gradient(90deg,#dc9b14,#b9621d);color:#fff;font-weight:700;font-size:15px;text-decoration:none">' +
    `${icone}Traçar rota</a>`;
  return (
    `<div style="font-size:14px;line-height:1.4">` +
    `<strong>${escapeHtml(c.name)}</strong>` +
    `<p style="margin:4px 0 0">${escapeHtml(c.location)}</p>` +
    `<p style="margin:4px 0 0">Pastor local: ${escapeHtml(c.pastorName)}</p>` +
    horarios +
    `<p style="margin:8px 0 0">${botao}</p>` +
    `</div>`
  );
}

export interface CongregationMapHandle {
  focusCongregation: (id: string) => void;
}

interface Props {
  congregations: Congregation[];
  userPos: { lat: number; lng: number } | null;
}

const CongregationMap = forwardRef<CongregationMapHandle, Props>(function CongregationMap(
  { congregations, userPos },
  ref,
) {
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LMap | null>(null);
  const libRef = useRef<typeof import("leaflet") | null>(null);
  const markersRef = useRef<Map<string, Marker>>(new Map());
  const userRef = useRef<Marker | null>(null);
  const dataRef = useRef({ congregations, userPos });
  const readyRef = useRef(false);

  useEffect(() => {
    dataRef.current = { congregations, userPos };
  });

  function syncPins(fit: boolean) {
    const L = libRef.current;
    const map = mapRef.current;
    if (!L || !map) return;
    markersRef.current.forEach((m) => m.remove());
    markersRef.current.clear();
    const pts: [number, number][] = [];
    for (const c of dataRef.current.congregations) {
      if (c.lat === null || c.lng === null) continue;
      const m = L.marker([c.lat, c.lng], {
        title: c.name,
        icon: L.divIcon({ html: PIN_HTML, className: "", iconSize: [36, 48], iconAnchor: [18, 47], popupAnchor: [0, -44] }),
      }).addTo(map);
      m.bindPopup(popupHtml(c));
      markersRef.current.set(c.id, m);
      pts.push([c.lat, c.lng]);
    }
    if (fit && pts.length > 0) {
      map.fitBounds(pts, { padding: [40, 40], maxZoom: 15 });
    }
  }

  function syncUser(center: boolean) {
    const L = libRef.current;
    const map = mapRef.current;
    if (!L || !map) return;
    const u = dataRef.current.userPos;
    if (!u) {
      userRef.current?.remove();
      userRef.current = null;
      return;
    }
    const pos: [number, number] = [u.lat, u.lng];
    if (!userRef.current) {
      userRef.current = L.marker(pos, {
        title: "Você está aqui",
        zIndexOffset: 1000,
        icon: L.divIcon({ html: USER_HTML, className: "", iconSize: [40, 55], iconAnchor: [20, 53] }),
      })
        .addTo(map)
        .bindTooltip("Você está aqui", { direction: "top", offset: [0, -52] });
    } else {
      userRef.current.setLatLng(pos);
    }
    if (center) map.setView(pos, Math.max(map.getZoom(), 13));
  }

  useEffect(() => {
    let cancelled = false;
    (async () => {
      const mod = await import("leaflet");
      const L = ((mod as unknown as { default?: typeof import("leaflet") }).default ?? mod) as typeof import("leaflet");
      if (cancelled || !boxRef.current || mapRef.current) return;
      libRef.current = L;
      const map = L.map(boxRef.current).setView(ITAJUBA, 12);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap",
        maxZoom: 19,
      }).addTo(map);
      mapRef.current = map;
      readyRef.current = true;
      syncPins(true);
      syncUser(true);
    })();
    const markers = markersRef.current;
    return () => {
      cancelled = true;
      readyRef.current = false;
      mapRef.current?.remove();
      mapRef.current = null;
      userRef.current = null;
      markers.clear();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (readyRef.current) syncPins(false);
  }, [congregations]);

  useEffect(() => {
    if (readyRef.current) syncUser(true);
  }, [userPos]);

  useImperativeHandle(ref, () => ({
    focusCongregation(id: string) {
      const m = markersRef.current.get(id);
      const map = mapRef.current;
      if (!m || !map) return;
      map.setView(m.getLatLng(), Math.max(map.getZoom(), 15));
      m.openPopup();
    },
  }));

  return (
    <div
      ref={boxRef}
      role="application"
      aria-label="Mapa das congregações"
      className="relative z-0 h-[320px] w-full overflow-hidden rounded-[10px] border border-line md:h-[420px]"
    />
  );
});

export default CongregationMap;
