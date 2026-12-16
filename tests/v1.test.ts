// v1 scope: the metrics and pages the version selector shows in v1.

import { describe, expect, it } from 'vitest';
import {
  availableAt, CADENCES, V1_ANALYTICS, V1_ANALYTICS_METRICS, STAGES, V1_ELT_CADENCES, V1_ELT_GROUPS, V1_ELT_TABS, V1_FREQUENCY, V1_METRICS, V1_PAGES,
  V1_TABLE_METRICS, VERSION_LABEL, VERSION_QUERY, v1Views,
} from '../src/config/v1';
import { notInDataset } from '../src/config/datasetGaps';
import { METRIC_BY_ID } from '../src/engine/metrics';

const codes = (ids: string[]) => ids.map((id) => METRIC_BY_ID[id]?.code);

describe('versions', () => {
  it('has v1 (the default, no URL query) and the full concept only', () => {
    expect(VERSION_LABEL).toEqual({ v1: 'v1', full: 'Full concept' });
    expect(VERSION_QUERY).toEqual({ v1: null, full: 'full' });
  });
});

describe('v1 scope', () => {
  it('has Daily, Weekly and Monthly tabs', () => {
    expect(CADENCES).toEqual(['day', 'week', 'month']);
    expect(CADENCES.map((c) => V1_ELT_CADENCES[c].label)).toEqual(['Daily', 'Weekly', 'Monthly']);
  });

  it('shows the agreed KPI cards for each tab, in order', () => {
    // Daily: gross initial denials $, cash, DNFB $, DNFB days, POS collections, late charges %.
    expect(codes(V1_ELT_CADENCES.day.kpis)).toEqual(['DN-05', 'CA-01', 'BL-07', 'BL-08', 'PA-22', 'CC-02']);
    // Weekly: gross initial denial rate, cash, DNFB $, DNFB days, gross days in A/R, write-offs $.
    expect(codes(V1_ELT_CADENCES.week.kpis)).toEqual(['DN-04', 'CA-01', 'BL-07', 'BL-08', 'AR-06', 'DN-15']);
    // Monthly: gross initial denial rate, cash, clean claim rate, net collection rate, gross days in A/R, write-offs $, gross revenue.
    expect(codes(V1_ELT_CADENCES.month.kpis)).toEqual(['DN-04', 'CA-01', 'BL-01', 'CA-04', 'AR-06', 'DN-15', 'FN-02']);
  });

  it('marks the KPI card metrics that are not in the current dataset (late charges, net collection rate)', () => {
    const all = [...new Set(CADENCES.flatMap((c) => V1_ELT_CADENCES[c].kpis))];
    expect(all.filter(notInDataset).sort()).toEqual(['late_charge_pct', 'net_collection_rate']);
  });

  it('names DN-15 "Write-offs $" on the cards', () => {
    expect(METRIC_BY_ID.denial_writeoffs.short).toBe('Write-offs $');
  });

  it('has the 20 metrics in Performance vs. Target once each, gross in place of net where a gross version exists', () => {
    const ids = V1_ELT_GROUPS.flatMap((g) => g.metrics);
    expect(ids).toHaveLength(20);
    expect(new Set(ids).size).toBe(ids.length);
    expect(V1_TABLE_METRICS).toEqual(ids);
    expect(ids).toContain('gross_charges');
    expect(ids).toContain('cash_pct_gross');
    expect(ids).toContain('gross_ar_days');
    for (const id of ids) expect(METRIC_BY_ID[id], id).toBeDefined();
    // Modeled sample data (not in the current dataset): only the two KPI card metrics.
    expect(ids.filter(notInDataset).sort()).toEqual(['late_charge_pct', 'net_collection_rate']);
  });

  it('shows every KPI card metric as a Performance vs. Target row on the same tab', () => {
    for (const c of CADENCES) {
      for (const id of V1_ELT_CADENCES[c].kpis) {
        expect(V1_TABLE_METRICS, `${c}: ${id}`).toContain(id);
        expect(availableAt(id, c), `${c}: ${id}`).toBe(true);
      }
    }
  });

  it('has the same 20 metrics in v1 as in Performance vs. Target', () => {
    expect(V1_METRICS).toEqual(V1_TABLE_METRICS);
    expect(V1_METRICS).toHaveLength(20);
    for (const id of V1_METRICS) expect(v1Views(id), id).toEqual(['ELT Summary', 'Analytics']);
  });

  it('puts Performance vs. Target in four tabs, Denials in a tab of its own', () => {
    expect(V1_ELT_TABS.map((t) => t.label)).toEqual(['Financial / Cash / AR', 'Denials', 'Billing / Mid-Cycle', 'Patient Access']);
    expect(V1_ELT_TABS[1].groups).toEqual(['Denials']);
    const tabbed = V1_ELT_TABS.flatMap((t) => t.groups);
    expect(new Set(tabbed).size).toBe(tabbed.length);
    expect([...tabbed].sort()).toEqual(V1_ELT_GROUPS.map((g) => g.name).sort());
  });

  it('gives every Performance vs. Target metric its reporting periods, within what the data can calculate', () => {
    expect(Object.keys(V1_FREQUENCY).sort()).toEqual([...V1_TABLE_METRICS].sort());
    for (const id of V1_TABLE_METRICS) {
      const f = V1_FREQUENCY[id];
      expect(f.length, id).toBeGreaterThan(0);
      expect(f, id).toContain('month');
      const finest = METRIC_BY_ID[id].finest;
      if (finest === 'month') expect(f, id).toEqual(['month']);
      // A weekly-snapshot metric is shown by day only as a KPI card metric of the Daily tab ("as of" the latest week),
      // or as an A/R metric (agreed: Gross A/R days and A/R > 90 days daily, weekly and monthly, "as of" on the Daily tab).
      if (finest === 'week' && f.includes('day')) expect(V1_ELT_CADENCES.day.kpis.includes(id) || ['gross_ar_days', 'ar_gt90_pct'].includes(id), id).toBe(true);
    }
  });

  it('calculates Gross A/R days and A/R > 90 days by week (weekly A/R snapshots)', () => {
    expect(METRIC_BY_ID.gross_ar_days.finest).toBe('week');
    expect(METRIC_BY_ID.ar_gt90_pct.finest).toBe('week');
  });

  it('gives the agreed reporting periods (client review of the v1 metric table)', () => {
    const D = ['day', 'week', 'month'], W = ['week', 'month'], M = ['month'];
    expect(V1_FREQUENCY).toEqual({
      gross_charges: D,
      cash: D, cash_pct_gross: M, net_collection_rate: M,
      gross_ar_days: D, ar_gt90_pct: D,
      denial_dollar_rate: W, denial_dollars: D, denial_writeoffs: D, denial_wo_pct_npsr: M,
      clean_claim_rate: W, dnfb_dollars: D, dnfb_days: D,
      documentation_denial_rate: W, coding_denial_rate: W, late_charge_pct: D,
      front_end_denial_rate: W, fin_clearance_rate: D, pos_collections: D, pos_pct_sp_cash: D,
    });
  });

  it('shows the frequency-specific table: monthly-only metrics hidden by day, others kept by month', () => {
    const at = (c: 'day' | 'week' | 'month') => V1_TABLE_METRICS.filter((id) => availableAt(id, c));
    expect(at('day')).not.toContain('cash_pct_gross');
    expect(at('day')).not.toContain('clean_claim_rate');
    expect(at('week')).toContain('clean_claim_rate');
    expect(at('day')).toContain('dnfb_days');
    expect(at('week')).toContain('dnfb_days');
    expect(at('week')).toContain('gross_ar_days');
    expect(at('day')).toContain('ar_gt90_pct');
    expect(at('week')).toContain('ar_gt90_pct');
    for (const id of ['denial_dollar_rate', 'documentation_denial_rate', 'coding_denial_rate', 'front_end_denial_rate']) {
      expect(at('day'), id).not.toContain(id);
      expect(at('week'), id).toContain(id);
    }
    expect(at('week')).not.toContain('net_collection_rate');
    expect(at('month')).toEqual(V1_TABLE_METRICS);
  });

  it('has the ELT Summary, Analytics and the Metric Dictionary', () => {
    expect(V1_PAGES).toEqual(['executive', 'analytics', 'dictionary']);
  });

  it('has Analytics tabs Front, Middle and Back, with the 20 v1 metrics once each', () => {
    expect(STAGES.map((s) => V1_ANALYTICS[s].label)).toEqual(['Front', 'Middle', 'Back']);
    expect(V1_ANALYTICS_METRICS).toHaveLength(20);
    expect(new Set(V1_ANALYTICS_METRICS).size).toBe(20);
    expect([...V1_ANALYTICS_METRICS].sort()).toEqual([...V1_METRICS].sort());
  });

  it('has the Middle groups as sub tabs: Charge, coding, documentation and DNFB', () => {
    expect(V1_ANALYTICS.middle.subtabs).toBe(true);
    expect(V1_ANALYTICS.middle.groups.map((g) => g.name)).toEqual(['Charge, coding, documentation', 'DNFB']);
  });

  it('has the Back groups as sub tabs: Billing, Denials, A/R, Cash', () => {
    expect(V1_ANALYTICS.back.subtabs).toBe(true);
    expect(V1_ANALYTICS.back.groups.map((g) => g.name)).toEqual(['Billing', 'Denials', 'A/R', 'Cash']);
  });

  it('puts each metric on the tab of its revenue cycle stage', () => {
    const area = (s: 'front' | 'middle' | 'back') => [...new Set(V1_ANALYTICS[s].groups.flatMap((g) => g.metrics).map((id) => METRIC_BY_ID[id].area))].sort();
    expect(area('front')).toEqual(['Patient Access']);
    expect(area('middle')).toEqual(['Billing', 'Charge Capture', 'Clinical Documentation', 'Coding']);
    expect(V1_ANALYTICS.middle.groups.flatMap((g) => g.metrics).filter((id) => METRIC_BY_ID[id].area === 'Billing')).toEqual(['dnfb_days', 'dnfb_dollars']);
    expect(area('back')).toEqual(['A/R', 'Billing', 'Cash', 'Denials', 'Financial']);
  });
});
