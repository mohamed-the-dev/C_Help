'use client'

import { useEffect } from 'react'
import L from 'leaflet'
import { MapContainer, Marker, TileLayer, useMap } from 'react-leaflet'
import 'leaflet/dist/leaflet.css'
import type { BeachVM, Flag } from '@/lib/contracts'
import { FLAG_COLORS } from '@/lib/contracts/flags'

function iconFor(flag: Flag, selected: boolean, label: string) {
  return L.divIcon({
    className: '',
    html: `<div class="beach-pin${selected ? ' is-selected' : ''}" style="background:${FLAG_COLORS[flag]}"><span>${label}</span></div>`,
    iconSize: selected ? [38, 38] : [30, 30],
    iconAnchor: selected ? [19, 38] : [15, 30],
  })
}

function Focus({ beach }: { beach?: BeachVM }) {
  const map = useMap()
  useEffect(() => {
    if (beach) map.flyTo([beach.latitude, beach.longitude], 14, { duration: 0.7 })
  }, [beach?.id, map]) // eslint-disable-line react-hooks/exhaustive-deps
  return null
}

export default function LeafletMap({
  beaches,
  selectedId,
  onSelect,
}: {
  beaches: BeachVM[]
  selectedId: string | null
  onSelect: (id: string) => void
}) {
  const selected = beaches.find((b) => b.id === selectedId)
  const center: [number, number] = [31.245, 29.96]

  return (
    <MapContainer
      center={center}
      zoom={12}
      scrollWheelZoom
      className="h-full w-full"
      aria-label="Map of beaches and water safety flags"
    >
      <TileLayer
        attribution='&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a>'
        url="https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png"
      />
      <Focus beach={selected} />
      {beaches.map((beach, index) => (
        <Marker
          key={beach.id}
          position={[beach.latitude, beach.longitude]}
          icon={iconFor(beach.flag, beach.id === selectedId, String(index + 1))}
          eventHandlers={{ click: () => onSelect(beach.id) }}
          title={`${beach.name} — ${beach.flag}`}
        />
      ))}
    </MapContainer>
  )
}
