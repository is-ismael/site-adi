"use client";

import { forwardRef, useEffect, useImperativeHandle, useRef } from "react";
import type { Map as LMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";
import type { Congregation } from "../lib/types";

const ITAJUBA: [number, number] = [-22.4256, -45.4528];

const PIN_HTML =
  '<div style="width:28px;height:28px;background:#dc9b14;border:3px solid #112838;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 2px 6px rgba(0,0,0,.4)"></div>';
const USER_HTML =
  '<div style="width:18px;height:18px;background:#2563eb;border:3px solid #fff;border-radius:50%;box-shadow:0 0 0 4px rgba(37,99,235,.3)"></div>';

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
        icon: L.divIcon({ html: PIN_HTML, className: "", iconSize: [28, 28], iconAnchor: [14, 28], popupAnchor: [0, -28] }),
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
        icon: L.divIcon({ html: USER_HTML, className: "", iconSize: [18, 18], iconAnchor: [9, 9] }),
      })
        .addTo(map)
        .bindTooltip("Você está aqui");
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
