// v1 scope: the metrics and pages the version selector shows in v1.

import { describe, expect, it } from 'vitest';
import {
  availableAt, CADENCES, V1_CARD_ONLY, V1_ELT_CADENCES, V1_ELT_GROUPS, V1_ELT_TABS, V1_FREQUENCY, V1_METRICS, V1_PAGES,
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

  it('has the 16 metrics in Performance vs. Target once each, gross in place of net where a gross version exists', () => {
    const ids = V1_ELT_GROUPS.flatMap((g) => g.metrics);
    expect(ids).toHaveLength(16);
    expect(new Set(ids).size).toBe(ids.length);
    expect(V1_TABLE_METRICS).toEqual(ids);
    expect(ids).toContain('gross_charges');
    expect(ids).toContain('cash_pct_gross');
    expect(ids).toContain('gross_ar_days');
    for (const id of ids) {
      expect(METRIC_BY_ID[id], id).toBeDefined();
      expect(notInDataset(id), id).toBe(false);
    }
  });

  it('lists the KPI card metrics that are not table rows', () => {
    expect([...V1_CARD_ONLY].sort()).toEqual(['denial_writeoffs', 'dnfb_dollars', 'late_charge_pct', 'net_collection_rate']);
    expect(V1_METRICS).toHaveLength(20);
    for (const id of V1_METRICS) expect(v1Views(id), id).toEqual(['ELT Summary']);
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
      if (finest === 'week') expect(f, id).not.toContain('day');
    }
  });

  it('shows the frequency-specific table: monthly-only metrics hidden by day, others kept by month', () => {
    const at = (c: 'day' | 'week' | 'month') => V1_TABLE_METRICS.filter((id) => availableAt(id, c));
    expect(at('day')).not.toContain('cash_pct_gross');
    expect(at('day')).not.toContain('dnfb_days');
    expect(at('week')).toContain('dnfb_days');
    expect(at('week')).not.toContain('gross_ar_days');
    expect(at('month')).toEqual(V1_TABLE_METRICS);
  });

  it('has the ELT Summary and the Metric Dictionary only (no analytics views)', () => {
    expect(V1_PAGES).toEqual(['executive', 'dictionary']);
  });
});
