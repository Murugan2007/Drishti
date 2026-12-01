import { useEffect, useMemo, useState } from 'react';
import { CircleMarker, MapContainer, Polygon, Polyline, Popup, TileLayer, Tooltip } from 'react-leaflet';
import { Map as MapIcon, Navigation, Radio, SlidersHorizontal, Target, Flame, Waves, Building2, Siren, Route, Truck } from 'lucide-react';
import type { Detection, DetectionClass, PriorityZone } from '@/types';
import { CENTER, blockedRoads, facilities, teams } from '@/data/seed';
import type { PlanAssignment } from '@/types';
import { MapCamera } from './shared';

const classColors: Record<DetectionClass, string> = { person: '#f472b6', vehicle: '#60a5fa', building: '#a78bfa', road: '#94a3b8', flooded_area: '#38bdf8' };

export const layerItems = [
  { key: 'detections', label: 'Detections', icon: Target, color: '#f472b6' },
  { key: 'damage', label: 'Damage polygons', icon: Building2, color: '#a78bfa' },
  { key: 'flood', label: 'Flood extent', icon: Waves, color: '#38bdf8' },
  { key: 'priority', label: 'Priority heatmap', icon: Flame, color: '#f97316' },
  { key: 'facilities', label: 'Facilities', icon: Siren, color: '#047857' },
  { key: 'roads', label: 'Road network', icon: Route, color: '#94a3b8' },
  { key: 'teams', label: 'Response teams', icon: Truck, color: '#6d28d9' },
  { key: 'routes', label: 'Planned routes', icon: Navigation, color: '#b45309' },
  { key: 'vectors', label: 'Error vectors', icon: Target, color: '#be123c' },
];

interface MapViewProps {
  activeLayers: Record<string, boolean>;
  setActiveLayers: React.Dispatch<React.SetStateAction<Record<string, boolean>>>;
  selectedClass: DetectionClass | 'all';
  setSelectedClass: (value: DetectionClass | 'all') => void;
  detections: Detection[];
  zones: PriorityZone[];
  assignments: PlanAssignment[];
  selectedDetection: Detection | null;
  setSelectedDetection: (detection: Detection | null) => void;
}

export function LeftRail({ activeLayers, setActiveLayers, selectedClass, setSelectedClass, layerCounts }: { activeLayers: Record<string, boolean>; setActiveLayers: React.Dispatch<React.SetStateAction<Record<string, boolean>>>; selectedClass: DetectionClass | 'all'; setSelectedClass: (value: DetectionClass | 'all') => void; layerCounts: Record<string, string> }) {
  return <aside className="left-rail">
    <div className="rail-section rail-header"><div className="eyebrow">CONTROL LAYERS</div><button className="small-icon"><SlidersHorizontal size={15} /></button></div>
    <div className="layer-list">
      {layerItems.map(({ key, label, icon: Icon, color }) => (
        <button className={`layer-row ${activeLayers[key] ? 'layer-on' : ''}`} key={key} onClick={() => setActiveLayers((current) => ({ ...current, [key]: !current[key] }))}>
          <span className="layer-check" style={activeLayers[key] ? { background: color, borderColor: color } : {}}>{activeLayers[key] && '✓'}</span>
          <Icon size={15} style={{ color }} /><span className="layer-label">{label}</span><span className="layer-count">{layerCounts[key] ?? ''}</span>
        </button>
      ))}
    </div>
    <div className="rail-divider" />
    <div className="rail-section">
      <div className="eyebrow">DETECTION CLASSES</div>
      <div className="class-filters">
        <button className={selectedClass === 'all' ? 'selected' : ''} onClick={() => setSelectedClass('all')}><span className="legend-dot" style={{ background: '#2b1244' }} />All classes</button>
        {(Object.keys(classColors) as DetectionClass[]).map((key) => (
          <button className={selectedClass === key ? 'selected' : ''} key={key} onClick={() => setSelectedClass(key)}>
            <span className="legend-dot" style={{ background: classColors[key] }} />{key.replace('_', ' ')}
          </button>
        ))}
      </div>
    </div>
    <div className="rail-footer">
      <div className="sync-line"><Radio size={13} />OSM live sync <span>ONLINE</span></div>
      <div className="map-source">OpenStreetMap + CARTO</div>
    </div>
  </aside>;
}

export function MapView({ activeLayers, selectedClass, detections, zones, assignments, selectedDetection, setSelectedDetection }: MapViewProps) {
  const [basemap, setBasemap] = useState<'osm' | 'carto' | 'simulated'>('osm');
  const [target, setTarget] = useState<[number, number] | null>(null);
  const visibleDetections = useMemo(
    () => detections.filter((detection) => selectedClass === 'all' || detection.class === selectedClass).slice(0, 60),
    [detections, selectedClass],
  );
  useEffect(() => { if (selectedDetection) setTarget([selectedDetection.lat, selectedDetection.lon]); }, [selectedDetection]);

  return <section className="map-panel">
    <div className="map-toolbar">
      <div className="map-title"><MapIcon size={15} />LIVE INCIDENT MAP <span>12.9815° N, 80.2180° E</span></div>
      <div className="basemap-toggle">
        {(['osm', 'carto', 'simulated'] as const).map((item) => (
          <button key={item} className={basemap === item ? 'active' : ''} onClick={() => setBasemap(item)}>
            {item === 'osm' ? 'OSM' : item === 'carto' ? 'CARTO LIGHT' : 'SATELLITE · SIM'}
          </button>
        ))}
      </div>
    </div>
    <div className="map-stage">
      <MapContainer center={CENTER} zoom={14} minZoom={13} maxZoom={17} zoomControl={false} className="leaflet-map">
        <TileLayer attribution="© OpenStreetMap contributors" url={basemap === 'carto' ? 'https://{s}.basemaps.cartocdn.com/light_all/{z}/{x}/{y}{r}.png' : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'} opacity={basemap === 'simulated' ? 0.28 : 1} />
        <MapCamera target={target} />
        {activeLayers.priority && zones.map((zone) => (
          <Polygon key={zone.id} positions={zone.polygon} pathOptions={{ color: zone.rank <= 2 ? '#ef4444' : zone.rank <= 5 ? '#f97316' : '#eab308', weight: zone.rank <= 2 ? 2 : 1, fillColor: zone.rank <= 2 ? '#ef4444' : zone.rank <= 5 ? '#f97316' : '#eab308', fillOpacity: 0.09 }}>
            <Tooltip sticky><strong>#{zone.rank} {zone.name}</strong><br />Priority score {zone.score}</Tooltip>
          </Polygon>
        ))}
        {activeLayers.roads && blockedRoads.map((road, index) => (
          <Polyline key={`blocked-${index}`} positions={road} pathOptions={{ color: '#ef4444', weight: 5, dashArray: '7 8', opacity: 0.95 }} />
        ))}
        {activeLayers.routes && assignments.map((assignment) => {
          const zone = zones.find((item) => item.id === assignment.zone_id);
          const team = teams.find((item) => item.id === assignment.team_id);
          return zone && team ? <Polyline key={assignment.team_id} positions={[[team.lat, team.lon], zone.polygon[0]]} pathOptions={{ color: '#b45309', weight: 3, dashArray: '4 6' }} /> : null;
        })}
        {activeLayers.facilities && facilities.map((facility) => (
          <CircleMarker key={facility.id} center={[facility.lat, facility.lon]} radius={5} pathOptions={{ color: '#ffffff', weight: 2, fillColor: '#047857', fillOpacity: 1 }}>
            <Tooltip direction="top" offset={[0, -4]}>{facility.name} · {facility.type}</Tooltip>
          </CircleMarker>
        ))}
        {activeLayers.teams && teams.map((team) => (
          <CircleMarker key={team.id} center={[team.lat, team.lon]} radius={8} pathOptions={{ color: '#ffffff', weight: 2, fillColor: team.color, fillOpacity: 1 }}>
            <Tooltip direction="top" offset={[0, -7]}><strong>{team.callsign}</strong><br />{team.type} · {team.status}</Tooltip>
          </CircleMarker>
        ))}
        {activeLayers.detections && visibleDetections.map((detection) => (
          <CircleMarker key={detection.id} center={[detection.lat, detection.lon]} radius={detection.id === selectedDetection?.id ? 8 : 4} pathOptions={{ color: '#ffffff', weight: 1.5, fillColor: classColors[detection.class], fillOpacity: 0.88 }} eventHandlers={{ click: () => setSelectedDetection(detection) }}>
            <Tooltip direction="top" offset={[0, -4]}>{detection.id} · {detection.class.replace('_', ' ')}</Tooltip>
            {selectedDetection?.id === detection.id && <Popup closeButton={false} autoPan={false}>
              <div className="detection-popup">
                <div className="popup-head"><span style={{ color: classColors[detection.class] }}>{detection.class.replace('_', ' ')}</span><b>{Math.round(detection.confidence * 100)}%</b></div>
                <strong>{detection.id}</strong>
                <div className="popup-grid">
                  <span>LAT / LON</span><b>{detection.lat.toFixed(4)}, {detection.lon.toFixed(4)}</b>
                  <span>FRAME</span><b>{detection.frame_id} · {detection.frame_time_s}s</b>
                  <span>DAMAGE</span><b>{detection.damage ?? 'not applicable'}</b>
                </div>
                <div className="frame-thumb"><span>Video frame</span><small>{detection.bbox.w} × {detection.bbox.h}px bbox</small></div>
              </div>
            </Popup>}
          </CircleMarker>
        ))}
      </MapContainer>
      {basemap === 'simulated' && <div className="simulated-tint"><span>SATELLITE LAYER · SIMULATED</span></div>}
      <div className="map-overlay-left">
        <div><span className="map-key-dot" style={{ background: '#ef4444' }} />CRITICAL ZONE</div>
        <div><span className="map-key-line blocked" />BLOCKED ROAD</div>
        <div><span className="map-key-line route" />RECOMMENDED ROUTE</div>
      </div>
      <div className="map-overlay-right"><button><span className="compass">N</span></button><button>＋</button><button>−</button></div>
    </div>
    <div className="map-statusbar">
      <span><span className="green-dot" />Live OSM data available</span>
      <span>OSRM routing · Updated 38 sec ago</span>
      <span>Map scale 500 m</span>
    </div>
  </section>;
}
