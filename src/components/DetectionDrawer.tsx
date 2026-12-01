import { useMemo, useState } from 'react';
import { ChevronDown, Download, FileUp, Search, ShieldCheck, UploadCloud, Radio } from 'lucide-react';
import type { Detection, DetectionClass } from '@/types';
import { detections as seedDetections } from '@/data/seed';
import { StatusChip } from './shared';

const classColors: Record<DetectionClass, string> = { person: '#f472b6', vehicle: '#60a5fa', building: '#a78bfa', road: '#94a3b8', flooded_area: '#38bdf8' };

export function DetectionDrawer({ detections, selectedClass, setSelectedClass, onSelect }: { detections: Detection[]; selectedClass: DetectionClass | 'all'; setSelectedClass: (value: DetectionClass | 'all') => void; onSelect: (detection: Detection) => void }) {
  const [open, setOpen] = useState(true);
  const [query, setQuery] = useState('');
  const filtered = useMemo(() => detections
    .filter((detection) => (selectedClass === 'all' || detection.class === selectedClass)
      && (detection.id.toLowerCase().includes(query.toLowerCase()) || detection.class.includes(query.toLowerCase())))
    .slice(0, 8), [detections, selectedClass, query]);

  const download = (format: 'csv' | 'geojson') => {
    const content = format === 'csv'
      ? `id,class,confidence,lat,lon,timestamp,damage\n${detections.map((d) => `${d.id},${d.class},${d.confidence},${d.lat},${d.lon},${d.timestamp},${d.damage ?? ''}`).join('\n')}`
      : JSON.stringify({ type: 'FeatureCollection', features: detections.map((d) => ({ type: 'Feature', geometry: { type: 'Point', coordinates: [d.lon, d.lat] }, properties: d })) });
    const blob = new Blob([content], { type: format === 'csv' ? 'text/csv' : 'application/geo+json' });
    const link = document.createElement('a');
    link.href = URL.createObjectURL(blob);
    link.download = `mission-drishhti-detections.${format}`;
    link.click();
    URL.revokeObjectURL(link.href);
  };

  return <section className={`detection-drawer ${open ? 'drawer-open' : 'drawer-closed'}`}>
    <div className="drawer-header">
      <button className="drawer-title" onClick={() => setOpen(!open)}>
        <ChevronDown size={16} className={!open ? 'rotate-neg' : ''} />
        <div><strong>DETECTIONS</strong><span>{detections.length} observations · click a row to locate on map</span></div>
      </button>
      <div className="drawer-actions">
        <div className="search-box"><Search size={14} /><input placeholder="Search ID or class" value={query} onChange={(event) => setQuery(event.target.value)} /></div>
        <select value={selectedClass} onChange={(event) => setSelectedClass(event.target.value as DetectionClass | 'all')}>
          <option value="all">All classes</option>
          {Object.keys(classColors).map((key) => <option value={key} key={key}>{key.replace('_', ' ')}</option>)}
        </select>
        <button className="outline-button" onClick={() => download('geojson')}><Download size={13} />GeoJSON</button>
        <button className="outline-button" onClick={() => download('csv')}><Download size={13} />CSV</button>
      </div>
    </div>
    {open && <div className="table-wrap">
      <table>
        <thead><tr><th>ID</th><th>CLASS</th><th>CONF.</th><th>LAT / LON</th><th>FRAME</th><th>DAMAGE</th><th>SOURCE</th></tr></thead>
        <tbody>
          {filtered.map((detection) => <tr key={detection.id} onClick={() => onSelect(detection)}>
            <td><span className="table-id">{detection.id}</span></td>
            <td><span className="table-class"><i style={{ background: classColors[detection.class] }} />{detection.class.replace('_', ' ')}</span></td>
            <td><b>{Math.round(detection.confidence * 100)}%</b></td>
            <td>{detection.lat.toFixed(4)}, {detection.lon.toFixed(4)}</td>
            <td>{detection.frame_id}</td>
            <td>{detection.damage ?? '—'}</td>
            <td><span className="source-tag">{detection.source}</span></td>
          </tr>)}
        </tbody>
      </table>
    </div>}
  </section>;
}

export { classColors, seedDetections };
