"use client";

import { useEffect, useRef } from "react";
import type { Map as LMap, Marker } from "leaflet";
import "leaflet/dist/leaflet.css";

const ITAJUBA: [number, number] = [-22.4256, -45.4528];

const PIN_HTML =
  '<div style="width:28px;height:28px;background:#dc9b14;border:3px solid #112838;border-radius:50% 50% 50% 0;transform:rotate(-45deg);box-shadow:0 2px 6px rgba(0,0,0,.4)"></div>';

interface Props {
  lat: number | null;
  lng: number | null;
  onChange: (lat: number, lng: number) => void;
}

export default function LocationPicker({ lat, lng, onChange }: Props) {
  const boxRef = useRef<HTMLDivElement>(null);
  const mapRef = useRef<LMap | null>(null);
  const markerRef = useRef<Marker | null>(null);
  const libRef = useRef<typeof import("leaflet") | null>(null);
  const onChangeRef = useRef(onChange);
  const posRef = useRef({ lat, lng });

  useEffect(() => {
    onChangeRef.current = onChange;
    posRef.current = { lat, lng };
  });

  // Cria o mapa uma única vez (leaflet só existe no navegador).
  useEffect(() => {
    let cancelled = false;
    (async () => {
      const mod = await import("leaflet");
      const L = ((mod as unknown as { default?: typeof import("leaflet") }).default ?? mod) as typeof import("leaflet");
      if (cancelled || !boxRef.current || mapRef.current) return;
      libRef.current = L;
      const p = posRef.current;
      const has = p.lat !== null && p.lng !== null;
      const map = L.map(boxRef.current).setView(has ? [p.lat as number, p.lng as number] : ITAJUBA, has ? 16 : 13);
      L.tileLayer("https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png", {
        attribution: "© OpenStreetMap",
        maxZoom: 19,
      }).addTo(map);
      map.on("click", (ev) => onChangeRef.current(ev.latlng.lat, ev.latlng.lng));
      mapRef.current = map;
      syncMarker();
    })();
    return () => {
      cancelled = true;
      mapRef.current?.remove();
      mapRef.current = null;
      markerRef.current = null;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  function syncMarker() {
    const L = libRef.current;
    const map = mapRef.current;
    if (!L || !map) return;
    const p = posRef.current;
    if (p.lat === null || p.lng === null) {
      markerRef.current?.remove();
      markerRef.current = null;
      return;
    }
    const pos: [number, number] = [p.lat, p.lng];
    if (!markerRef.current) {
      const m = L.marker(pos, {
        draggable: true,
        icon: L.divIcon({ html: PIN_HTML, className: "", iconSize: [28, 28], iconAnchor: [14, 28] }),
      }).addTo(map);
      m.on("dragend", () => {
        const ll = m.getLatLng();
        onChangeRef.current(ll.lat, ll.lng);
      });
      markerRef.current = m;
    } else {
      markerRef.current.setLatLng(pos);
    }
    map.setView(pos, Math.max(map.getZoom(), 16));
  }

  // Acompanha mudanças de lat/lng (busca de endereço, edição).
  useEffect(() => {
    syncMarker();
  }, [lat, lng]);

  return (
    <div
      ref={boxRef}
      role="application"
      aria-label="Mapa para marcar a localização"
      className="h-72 w-full overflow-hidden rounded-[10px] border border-line"
    />
  );
}
