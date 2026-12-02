// v1 scope: the metrics and pages the version selector shows in v1 (A) and v1 (B).

import { describe, expect, it } from 'vitest';
import {
  availableAt, CADENCES, kpiMetrics, V1B_CARD_ONLY, V1B_FREQUENCY, V1_DENIAL_KPIS, V1_DRILL, V1_ELT_GROUPS, V1_ELT_KPIS, V1_METRICS, V1_PAGES, V1_SCOPE,
  V1B_ELT_CADENCES, V1B_ELT_GROUPS, V1B_ELT_TABS, V1B_METRICS, V1B_PAGES, type KpiSpec,
} from '../src/config/v1';
import { notInDataset } from '../src/config/datasetGaps';
import { METRIC_BY_ID } from '../src/engine/metrics';

const codes = (ids: string[]) => ids.map((id) => METRIC_BY_ID[id]?.code);

describe('v1 (A) scope', () => {
  it('shows the six ELT KPIs in revenue-cycle order', () => {
    expect(codes(V1_ELT_KPIS)).toEqual(['PA-22', 'PA-02', 'CO-04', 'BL-01', 'BL-08', 'DN-04']);
  });

  it('puts the same six metrics in Performance vs. Target, once each', () => {
    const ids = V1_ELT_GROUPS.flatMap((g) => g.metrics);
    expect([...ids].sort()).toEqual([...V1_ELT_KPIS].sort());
    expect(new Set(ids).size).toBe(ids.length);
  });

  it('opens only the Denials page from the ELT Summary', () => {
    expect(V1_DRILL).toEqual({ denial_dollar_rate: 'denials' });
  });

  it('shows the seven Denials KPIs', () => {
    expect(codes(V1_DENIAL_KPIS)).toEqual(['DN-05', 'DN-04', 'PA-02', 'CO-04', 'CD-02', 'DN-15', 'DN-16']);
  });

  it('has only the ELT Summary, Denials and the Metric Dictionary', () => {
    expect(V1_PAGES).toEqual(['executive', 'denials', 'dictionary']);
    expect(V1_METRICS).toHaveLength(10);
  });

  it('uses only metrics the current dataset holds (v1 shows no asterisk legend)', () => {
    for (const id of V1_METRICS) expect(notInDataset(id), id).toBe(false);
  });
});

/** A card as a short code: the metric code(s), or the card kind. */
const card = (k: KpiSpec) => (typeof k === 'string' ? METRIC_BY_ID[k]?.code : k.kind === 'pair' ? `${METRIC_BY_ID[k.id]?.code}/${METRIC_BY_ID[k.secondary]?.code}` : k.kind);

describe('v1 (B) scope', () => {
  it('has Daily, Weekly and Monthly tabs, each with six KPI cards', () => {
    expect(CADENCES).toEqual(['day', 'week', 'month']);
    expect(CADENCES.map((c) => V1B_ELT_CADENCES[c].label)).toEqual(['Daily', 'Weekly', 'Monthly']);
    for (const c of CADENCES) expect(V1B_ELT_CADENCES[c].kpis, c).toHaveLength(6);
  });

  it('shows the agreed KPIs in each tab, in order', () => {
    expect(V1B_ELT_CADENCES.day.kpis.map(card)).toEqual(['DN-04/DN-05', 'CA-01', 'dnfb-split', 'denial-worklist', 'placeholder', 'placeholder']);
    expect(V1B_ELT_CADENCES.week.kpis.map(card)).toEqual(['DN-04', 'CA-01', 'dnfb-split', 'FN-02', 'BL-01', 'AR-07']);
    expect(V1B_ELT_CADENCES.month.kpis.map(card)).toEqual(['DN-04', 'CA-01', 'FN-02', 'CA-13', 'AR-06/AR-03', 'AR-07']);
  });

  it('has the 16 metrics in Performance vs. Target once each, gross in place of net where a gross version exists', () => {
    const ids = V1B_ELT_GROUPS.flatMap((g) => g.metrics);
    expect(ids).toHaveLength(16);
    expect(new Set(ids).size).toBe(ids.length);
    expect(V1_SCOPE.v1b.metrics).toBe(V1B_METRICS);
    expect(codes(ids)).toEqual(['FN-02', 'CA-01', 'CA-13', 'AR-06', 'AR-07', 'DN-04', 'DN-05', 'DN-16', 'BL-01', 'BL-08', 'CD-02', 'CO-04', 'PA-02', 'PA-08', 'PA-22', 'PA-58']);
    for (const net of ['npsr', 'cash_pct_npsr', 'net_ar_days', 'net_ar']) expect(ids, net).not.toContain(net);
  });

  it('puts every KPI card headline metric in the table; only second values are card-only', () => {
    for (const c of CADENCES) for (const k of V1B_ELT_CADENCES[c].kpis) {
      if (typeof k === 'string') expect(V1B_METRICS, k).toContain(k);
      else if (k.kind === 'pair') expect(V1B_METRICS, k.id).toContain(k.id);
    }
    expect([...V1B_CARD_ONLY].sort()).toEqual(['dnfb_dollars', 'dnsp_days', 'dnsp_dollars', 'gross_ar']);
  });

  it('has the four Performance vs. Target tabs, with Denials on its own, and every group in one tab', () => {
    expect(V1B_ELT_TABS.map((t) => t.label)).toEqual(['Financial / Cash / AR', 'Denials', 'Billing / Mid-Cycle', 'Patient Access']);
    expect(V1B_ELT_TABS[1].groups).toEqual(['Denials']);
    const tabbed = V1B_ELT_TABS.flatMap((t) => t.groups);
    expect(new Set(tabbed).size).toBe(tabbed.length);
    expect([...tabbed].sort()).toEqual(V1B_ELT_GROUPS.map((g) => g.name).sort());
  });

  it('gives every Performance vs. Target metric its reporting periods, within what the data can calculate', () => {
    expect(Object.keys(V1B_FREQUENCY).sort()).toEqual([...V1B_METRICS].sort());
    for (const id of V1B_METRICS) {
      const f = V1B_FREQUENCY[id];
      expect(f.length, id).toBeGreaterThan(0);
      expect(f, id).toContain('month');
      const finest = METRIC_BY_ID[id].finest;
      if (finest === 'month') expect(f, id).toEqual(['month']);
      if (finest === 'week') expect(f, id).not.toContain('day');
    }
  });

  it('shows the frequency-specific table: monthly-only metrics hidden by day, others kept by month', () => {
    const at = (c: 'day' | 'week' | 'month') => V1B_METRICS.filter((id) => availableAt(id, c));
    expect(at('day')).not.toContain('cash_pct_gross');
    expect(at('day')).not.toContain('dnfb_days');
    expect(at('week')).toContain('dnfb_days');
    expect(at('week')).not.toContain('gross_ar_days');
    expect(at('month')).toEqual(V1B_METRICS);
    // A metric can be in the table without being one of the period's six KPIs (e.g. DNFB days by month).
    expect(V1B_ELT_CADENCES.month.kpis.flatMap(kpiMetrics)).not.toContain('dnfb_days');
  });

  it('has the ELT Summary and the Metric Dictionary only (no analytics views), with no drill-through', () => {
    expect(V1B_PAGES).toEqual(['executive', 'dictionary']);
    expect(V1_SCOPE.v1b.drill).toEqual({});
  });

  it('uses only catalog metrics that the current dataset holds', () => {
    for (const id of [...V1B_METRICS, ...V1B_CARD_ONLY]) {
      expect(METRIC_BY_ID[id], id).toBeDefined();
      expect(notInDataset(id), id).toBe(false);
    }
  });
});
