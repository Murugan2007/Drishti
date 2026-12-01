import { useCallback, useEffect, useRef, useState } from 'react';
import { isBackendConfigured, supabase, type AuditEventRow, type PlanDecisionRow } from '@/lib/supabase';

export interface OperatorAuditEntry {
  id: string;
  time: string;
  actor: string;
  detail: string;
  action: string;
}

export interface PlanState {
  status: 'pending' | 'accepted' | 'overridden';
  commander: string;
  acceptedAt: string | null;
}

export function useOperationsState(incidentId: string) {
  const [audit, setAudit] = useState<OperatorAuditEntry[]>([]);
  const [plan, setPlan] = useState<PlanState>({ status: 'pending', commander: '', acceptedAt: null });
  const [connected, setConnected] = useState(isBackendConfigured);
  const [loading, setLoading] = useState(isBackendConfigured);
  const channelRef = useRef<ReturnType<typeof supabase!.channel> | null>(null);

  const load = useCallback(async () => {
    if (!supabase) return;
    setLoading(true);
    try {
      const [auditResult, planResult] = await Promise.all([
        supabase.from('audit_events').select('*').order('created_at', { ascending: false }).limit(50),
        supabase.from('plan_decisions').select('*').order('created_at', { ascending: false }).limit(1).maybeSingle(),
      ]);
      if (auditResult.error) throw auditResult.error;
      if (planResult.error && planResult.error.code !== 'PGRST116') throw planResult.error;
      setAudit(mapAudit(auditResult.data ?? []));
      if (planResult.data) {
        setPlan({
          status: planResult.data.status,
          commander: planResult.data.commander,
          acceptedAt: planResult.data.created_at,
        });
      }
      setConnected(true);
    } catch {
      setConnected(false);
    } finally {
      setLoading(false);
    }
  }, [incidentId]);

  useEffect(() => {
    load();
    if (!supabase) return;
    const channel = supabase
      .channel('operations-state')
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'audit_events' }, (payload) => {
        const row = payload.new as AuditEventRow;
        if (row.incident_id !== incidentId) return;
        setAudit((current) => {
          if (current.some((entry) => entry.id === row.id)) return current;
          return [toEntry(row), ...current].slice(0, 50);
        });
      })
      .on('postgres_changes', { event: 'INSERT', schema: 'public', table: 'plan_decisions' }, (payload) => {
        const row = payload.new as PlanDecisionRow;
        if (row.incident_id !== incidentId) return;
        setPlan({ status: row.status, commander: row.commander, acceptedAt: row.created_at });
      })
      .subscribe((status) => setConnected(status === 'SUBSCRIBED' || status === 'CHANNEL_JOINED'));
    channelRef.current = channel;
    return () => { channelRef.current?.unsubscribe(); };
  }, [load, incidentId]);

  const recordAudit = useCallback(async (actor: string, action: string, detail: string) => {
    const localEntry: OperatorAuditEntry = {
      id: `local-${Date.now()}`,
      time: new Date().toISOString(),
      actor,
      detail,
      action,
    };
    setAudit((current) => [localEntry, ...current].slice(0, 50));
    if (!supabase) return;
    const { error } = await supabase.from('audit_events').insert({ incident_id: incidentId, actor, action, detail });
    if (!error) return;
    setConnected(false);
  }, [incidentId]);

  const recordPlanDecision = useCallback(async (
    status: 'accepted' | 'overridden',
    commander: string,
    zoneAssignments: { team_id: string; zone_id: string; eta_min: number }[],
  ) => {
    setPlan({ status, commander, acceptedAt: new Date().toISOString() });
    if (!supabase) return;
    const { error } = await supabase.from('plan_decisions').insert({
      incident_id: incidentId,
      status,
      commander: commander || 'Commander',
      zone_assignments: zoneAssignments,
    });
    if (!error) {
      await supabase.from('audit_events').insert({
        incident_id: incidentId,
        actor: `Commander${commander ? ` · ${commander}` : ''}`,
        action: status === 'accepted' ? 'plan_accepted' : 'plan_overridden',
        detail: status === 'accepted'
          ? `Deployment plan accepted covering ${zoneAssignments.length} zone assignments.`
          : 'Deployment plan overridden by commander; planner must revise.',
      });
      setConnected(true);
    } else {
      setConnected(false);
    }
  }, [incidentId]);

  return { audit, plan, connected, loading, recordAudit, recordPlanDecision, reload: load };
}

function mapAudit(rows: AuditEventRow[]): OperatorAuditEntry[] {
  return rows.map(toEntry).slice(0, 50);
}

function toEntry(row: AuditEventRow): OperatorAuditEntry {
  return {
    id: row.id,
    time: formatTime(row.created_at),
    actor: row.actor,
    detail: row.detail,
    action: row.action,
  };
}

function formatTime(iso: string): string {
  return new Date(iso).toLocaleTimeString('en-GB', { hour12: false, timeZone: 'Asia/Kolkata' });
}
