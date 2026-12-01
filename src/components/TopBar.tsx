import { Bell, Building2, ChevronDown, Clock3, Download, Radio, Route, Truck, Users, Video, Layers3, Gauge, UploadCloud, Map as MapIcon } from 'lucide-react';
import { StatusChip } from './shared';
import { useClock } from '@/hooks/useClock';
import type { OperatorAuditEntry } from '@/hooks/useOperationsState';

type Screen = 'operations' | 'video' | 'change' | 'accuracy' | 'upload';

interface TopBarProps {
  screen: Screen;
  setScreen: (screen: Screen) => void;
  onExport: () => void;
  connected: boolean;
  latestEvents: OperatorAuditEntry[];
  peopleCount: number;
  vehicleCount: number;
  damagedCount: number;
  blockedCount: number;
}

function Metric({ icon: Icon, label, value, accent }: { icon: typeof Users; label: string; value: string; accent: string }) {
  return <div className="metric"><div className="metric-icon" style={{ color: accent, background: `${accent}14` }}><Icon size={15} /></div><div><span>{label}</span><strong>{value}</strong></div></div>;
}

export function TopBar({ screen, setScreen, onExport, connected, latestEvents, peopleCount, vehicleCount, damagedCount, blockedCount }: TopBarProps) {
  const now = useClock();
  const timeLabel = now.toLocaleTimeString('en-GB', { hour12: false });
  const dateLabel = now.toLocaleDateString('en-GB', { day: '2-digit', month: 'short', year: 'numeric' }).toUpperCase();
  const unread = latestEvents.filter((event) => event.action === 'plan_proposed').length;

  return <header className="topbar">
    <div className="brand-lockup">
      <div className="logo-wrap"><img src="/Evo_(2).png" alt="Evo" /></div>
      <div><div className="brand-name">MISSION <span>DRISHTI</span></div><div className="brand-sub">EMERGENCY OPERATIONS CENTRE</div></div>
    </div>
    <div className="scenario-block">
      <div className="scenario-title"><span className="live-pulse" />Velachery Urban Flood <StatusChip tone={connected ? 'red' : 'orange'}>{connected ? 'LIVE SYNC' : 'LOCAL MODE'}</StatusChip></div>
      <div className="scenario-meta"><Clock3 size={13} />{dateLabel} <span>·</span> {timeLabel} IST <span className="muted">Scene replay 04 / 40</span></div>
    </div>
    <div className="top-actions">
      <div className="top-metrics">
        <Metric icon={Users} label="PEOPLE" value={String(peopleCount)} accent="#f472b6" />
        <Metric icon={Truck} label="VEHICLES" value={String(vehicleCount)} accent="#60a5fa" />
        <Metric icon={Building2} label="DAMAGED" value={String(damagedCount)} accent="#a78bfa" />
        <Metric icon={Route} label="BLOCKED" value={String(blockedCount).padStart(2, '0')} accent="#ef4444" />
      </div>
      <button className="icon-button" aria-label="Notifications"><Bell size={17} />{unread > 0 && <span className="notification-dot" />}</button>
      <button className="export-button" onClick={onExport}><Download size={15} />Export<ChevronDown size={14} /></button>
    </div>
    <nav className="view-nav">
      <button className={screen === 'operations' ? 'active' : ''} onClick={() => setScreen('operations')}><MapIcon size={15} />Operations</button>
      <button className={screen === 'video' ? 'active' : ''} onClick={() => setScreen('video')}><Video size={15} />Video review</button>
      <button className={screen === 'change' ? 'active' : ''} onClick={() => setScreen('change')}><Layers3 size={15} />Change detection</button>
      <button className={screen === 'accuracy' ? 'active' : ''} onClick={() => setScreen('accuracy')}><Gauge size={15} />Geo accuracy</button>
      <button className={screen === 'upload' ? 'active' : ''} onClick={() => setScreen('upload')}><UploadCloud size={15} />Upload / connect</button>
    </nav>
  </header>;
}
