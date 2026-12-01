import { useEffect, useState } from 'react';
import { Bot, ChevronDown, ChevronRight, CircleAlert, Clock3, Download, Filter, ListFilter, MessageSquare, MoreHorizontal, Navigation, RefreshCw, Route, ShieldCheck, Sparkles, Truck, Users, Building2 } from 'lucide-react';
import type { AgentRun, Facility, PlanAssignment, PriorityZone } from '@/types';
import { agents as agentSeed, detections, facilities as facilitySeed } from '@/data/seed';
import { StatusChip } from './shared';
import { nearestFacility } from '@/lib/algorithms';
import type { OperatorAuditEntry, PlanState } from '@/hooks/useOperationsState';
import type { Toast } from '@/hooks/useToasts';

interface AssessPanelProps {
  zones: PriorityZone[];
  selectedZone: string;
  setSelectedZone: (id: string) => void;
}

export function AssessPanel({ zones, selectedZone, setSelectedZone }: AssessPanelProps) {
  const peopleTotal = zones.reduce((sum, zone) => sum + zone.people_estimate, 0);
  return <div className="panel-content assess-panel">
    <div className="panel-intro"><div><div className="eyebrow">PRIORITY QUEUE · {zones.length} ZONES</div><h2>Where should we look first?</h2></div><button className="small-icon"><ListFilter size={15} /></button></div>
    <div className="queue-summary">
      <div><strong>{peopleTotal}</strong><span>people in assessed zones</span></div>
      <div><strong>4.6 km²</strong><span>flood extent</span></div>
      <div><strong>10 m</strong><span>georef target</span></div>
    </div>
    <div className="zone-list">
      {zones.map((zone) => <ZoneCard key={zone.id} zone={zone} expanded={selectedZone === zone.id} onToggle={() => setSelectedZone(selectedZone === zone.id ? '' : zone.id)} />)}
    </div>
  </div>;
}

function ZoneCard({ zone, expanded, onToggle }: { zone: PriorityZone; expanded: boolean; onToggle: () => void }) {
  const tone = zone.rank <= 2 ? 'critical' : zone.rank <= 5 ? 'high' : 'medium';
  const facility: Facility & { distance_m: number } = nearestFacility(zone, facilitySeed);
  return <div className={`zone-card ${expanded ? 'expanded' : ''}`}>
    <button className="zone-card-main" onClick={onToggle}>
      <div className={`rank-badge ${tone}`}>#{zone.rank}</div>
      <div className="zone-info">
        <div className="zone-name">{zone.name}<span className={`access access-${zone.accessibility.toLowerCase().replace(' ', '-')}`}>{zone.accessibility}</span></div>
        <div className="zone-details">
          <span><Users size={12} />{zone.people_estimate} people</span>
          <span><Building2 size={12} />{zone.damage_level} damage</span>
          <span><Navigation size={12} />{facility.distance_m}m to {facility.name}</span>
        </div>
      </div>
      <div className="score"><strong>{zone.score}</strong><span>SCORE</span></div>
      <ChevronDown size={15} className={expanded ? 'rotate' : ''} />
    </button>
    {expanded && <div className="zone-explanation">
      <div className="explanation-title"><Sparkles size={13} />WHY THIS RANK?</div>
      <p>{zone.explanation}</p>
      <div className="factor-list">
        {zone.factors.map((factor) => <div key={factor.name}><span>{factor.name}<em>{Math.round(factor.weight * 100)}%</em></span><div className="factor-bar"><i style={{ width: `${factor.value}%` }} /></div></div>)}
      </div>
    </div>}
  </div>;
}

interface AgentPanelProps {
  runId: number;
  setRunId: (id: number) => void;
  agents?: AgentRun[];
}

export function AgentPanel({ runId, setRunId }: AgentPanelProps) {
  const [assistant, setAssistant] = useState('');
  const [message, setMessage] = useState('');
  const [step, setStep] = useState(agentSeed.length);
  const isRerunning = runId > 0;

  useEffect(() => {
    if (!isRerunning) return;
    setStep(0);
    const interval = window.setInterval(() => setStep((value) => {
      if (value >= agentSeed.length) { window.clearInterval(interval); return value; }
      return value + 1;
    }), 520);
    const timeout = window.setTimeout(() => setRunId(0), 3000);
    return () => { window.clearInterval(interval); window.clearTimeout(timeout); };
  }, [isRerunning, setRunId]);

  return <div className="panel-content agents-panel">
    <div className="panel-intro"><div><div className="eyebrow">AGENTIC PIPELINE · GEMINI FLASH</div><h2>Assessment trace</h2></div><StatusChip tone={isRerunning ? 'orange' : 'green'}>{isRerunning ? 'Running' : 'Scripted mode'}</StatusChip></div>
    <div className="pipeline">
      {agentSeed.map((agent, index) => <div className="pipeline-node" key={agent.agent}>
        <div className={`pipeline-icon ${index >= step ? 'waiting' : ''}`}><Bot size={15} /></div>
        <span>{agent.agent.split(' ')[0]}</span>
        {index < agentSeed.length - 1 && <div className="pipeline-link" />}
      </div>)}
    </div>
    <div className="agent-list">
      {agentSeed.map((agent, index) => <div className={`agent-card ${isRerunning && index === step ? 'agent-running' : ''}`} key={agent.agent}>
        <div className="agent-card-top">
          <div className="agent-avatar"><Bot size={15} /></div>
          <div><strong>{agent.agent}</strong><span>{agent.inputs}</span></div>
          <StatusChip tone={index < step ? 'green' : 'orange'}>{index < step ? 'Complete' : 'Waiting'}</StatusChip>
        </div>
        <div className="agent-output"><span>OUTPUT</span><b>{agent.outputs}</b><small>{agent.lastRun} · 1.8s latency</small></div>
        <div className="agent-log">{agent.log.map((line, lineIndex) => <div key={line}><span>{lineIndex === agent.log.length - 1 ? '›' : '✓'}</span>{line}</div>)}</div>
      </div>)}
    </div>
    <div className="assistant-box">
      <div className="assistant-top"><div><MessageSquare size={15} /><strong>Ask the commander assistant</strong></div><span>GROUNDING: SCENARIO DATA ONLY</span></div>
      <div className="assistant-suggestions">
        <button onClick={() => { setAssistant('Which zones can ambulances not reach?'); setMessage('Based on the current scenario, ambulances cannot reach ZONE-01 and ZONE-05 without a water rescue hand-off.'); }}>Ambulance access?</button>
        <button onClick={() => { setAssistant('Why is Zone 01 critical?'); setMessage('ZONE-01 ranks first because 186 people sit inside the active flood extent with all road access cut off — the scoring weights people density at 40% and access penalty at 20%.'); }}>Why Zone 01?</button>
      </div>
      <div className="assistant-input">
        <input value={assistant} onChange={(event) => setAssistant(event.target.value)} placeholder="Ask about zones, routes or resources…" onKeyDown={(event) => { if (event.key === 'Enter' && assistant.trim()) setMessage(`Scenario-grounded answer for “${assistant.trim()}”: the highest scoring unassigned zone is ZONE-01; ambulances require a water rescue hand-off there.`); }} />
        <button onClick={() => { if (assistant.trim()) setMessage(`Scenario-grounded answer for “${assistant.trim()}”: the highest scoring unassigned zone is ZONE-01; ambulances require a water rescue hand-off there.`); }}><ChevronRight size={16} /></button>
      </div>
      {message && <div className="assistant-answer"><Sparkles size={13} />{message}</div>}
    </div>
    <button className="rerun-button" onClick={() => setRunId(Date.now())}><RefreshCw size={15} />Re-run analysis</button>
  </div>;
}

interface DeployPanelProps {
  assignments: PlanAssignment[];
  teams: import('@/types').Team[];
  zones: PriorityZone[];
  plan: PlanState;
  onAccept: () => void;
  onOverride: () => void;
  busy: boolean;
}

export function DeployPanel({ assignments, teams, zones, plan, onAccept, onOverride, busy }: DeployPanelProps) {
  const boats = assignments.filter((assignment) => teams.find((team) => team.id === assignment.team_id)?.type === 'Rescue boat').length;
  const ambulances = assignments.filter((assignment) => teams.find((team) => team.id === assignment.team_id)?.type === 'Ambulance').length;
  const medical = assignments.filter((assignment) => teams.find((team) => team.id === assignment.team_id)?.type === 'Medical').length;
  return <div className="panel-content deploy-panel">
    <div className="panel-intro"><div><div className="eyebrow">DEPLOYMENT BOARD · HUMAN REVIEW</div><h2>Recommended response</h2></div><StatusChip tone={plan.status === 'accepted' ? 'green' : plan.status === 'overridden' ? 'red' : 'orange'}>{plan.status === 'accepted' ? `Accepted${plan.commander ? ` · ${plan.commander}` : ''}` : plan.status === 'overridden' ? 'Overridden' : 'Awaiting approval'}</StatusChip></div>
    <div className="resource-grid">
      {[['Rescue boats', String(boats).padStart(2, '0'), '#6d28d9'], ['Ambulances', String(ambulances).padStart(2, '0'), '#be123c'], ['Medical teams', String(medical).padStart(2, '0'), '#a78bfa'], ['Food + water', '280', '#b45309']].map(([label, count, color]) => (
        <div className="resource-card" key={label}><span style={{ color }}><Truck size={15} /></span><strong>{count}</strong><small>{label}</small></div>
      ))}
    </div>
    <div className="assignment-list">
      {assignments.map((assignment) => {
        const team = teams.find((item) => item.id === assignment.team_id);
        const zone = zones.find((item) => item.id === assignment.zone_id);
        if (!team || !zone) return null;
        return <div className="assignment-card" key={assignment.team_id}>
          <div className="assignment-head">
            <div className="team-symbol" style={{ color: team.color }}><Truck size={15} /></div>
            <div><strong>{team.callsign}</strong><span>{team.type} · cap {team.capacity}</span></div>
            <span className="assignment-arrow">→</span>
            <div><strong>{zone.name}</strong><span>Priority #{zone.rank}</span></div>
            <button className="more-button"><MoreHorizontal size={15} /></button>
          </div>
          <div className="assignment-stats">
            <span><Route size={12} />{(assignment.distance_m / 1000).toFixed(1)} km</span>
            <span><Clock3 size={12} />{assignment.eta_min} min ETA</span>
            {assignment.blocked_segments > 0 ? <span className="warning-text"><CircleAlert size={12} />{assignment.blocked_segments} blocked segment{assignment.blocked_segments > 1 ? 's' : ''}</span> : <span className="clear-text"><ShieldCheck size={12} />Route clear</span>}
          </div>
          <p>{assignment.rationale}</p>
        </div>;
      })}
    </div>
    <div className="deploy-actions">
      <button className="secondary-button" onClick={onOverride} disabled={busy}><RefreshCw size={15} />Override plan</button>
      <button className="primary-button" onClick={onAccept} disabled={busy || plan.status === 'accepted'}><ShieldCheck size={15} />{plan.status === 'accepted' ? 'Plan accepted' : 'Accept plan'}</button>
    </div>
    <div className="human-note"><ShieldCheck size={13} />No team will move until a commander confirms the recommendation.</div>
  </div>;
}

export function LogPanel({ audit, loading, toasts }: { audit: OperatorAuditEntry[]; loading: boolean; toasts?: Toast[] }) {
  return <div className="panel-content log-panel">
    <div className="panel-intro"><div><div className="eyebrow">APPEND-ONLY AUDIT TRAIL</div><h2>Decision log</h2></div><button className="small-icon"><Download size={15} /></button></div>
    <div className="log-filter"><span><Filter size={13} /> All events</span><span>{loading ? 'Syncing…' : `Today · ${audit.length} events`}</span></div>
    <div className="audit-list">
      {audit.map((entry) => <div className="audit-row" key={entry.id}>
        <div className="audit-time">{entry.time}<span>IST</span></div>
        <div className="audit-marker" />
        <div className="audit-detail"><strong>{entry.actor}</strong><p>{entry.detail}</p></div>
      </div>)}
      {!loading && audit.length === 0 && <p className="audit-empty">No events recorded yet.</p>}
    </div>
    <div className="log-privacy"><ShieldCheck size={14} />Protected audit trail · personal data excluded</div>
  </div>;
}
