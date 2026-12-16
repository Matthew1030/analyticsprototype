// Release scope (prototype only). The version selector in the prototype bar shows v1 (the default)
// or the full concept with every planned page.
// - v1: the simple, lovable, complete (SLC) release: the ELT Summary only, with Daily, Weekly and
//   Monthly tabs. The tab is one global period filter: it sets the headline KPIs and the metrics in
//   Performance vs. Target (only the metrics available at that period). Every KPI card metric is
//   also a Performance vs. Target row on the same tab. Performance vs. Target is
//   in four tabs (Financial / Cash / AR, Denials, Billing / Mid-Cycle, Patient Access). No
//   analytics views.
// This file is the one place that says what v1 holds.

import type { PageId } from '../state/AppState';

export type Version = 'v1' | 'full';

export const VERSION_LABEL: Record<Version, string> = { v1: 'v1', full: 'Full concept' };
/** Value of the "?v=" URL query for each version (v1 is the default, so it has none). */
export const VERSION_QUERY: Record<Version, string | null> = { v1: null, full: 'full' };

export const isV1 = (v: Version): v is 'v1' => v === 'v1';

export type Cadence = 'day' | 'week' | 'month';

/**
 * ELT Summary reporting-period tabs (Daily, Weekly, Monthly), each with its headline KPI cards (one
 * catalog metric a card). The tab is the one period filter for the page: it sets the KPI cards and
 * the metrics in Performance vs. Target (see V1_FREQUENCY). A card metric that is calculated only by
 * week (DNFB) shows its latest weekly snapshot on the Daily tab, labeled "As of <date>".
 */
export const V1_ELT_CADENCES: Record<Cadence, { label: string; kpis: string[] }> = {
  day: {
    label: 'Daily',
    kpis: [
      'denial_dollars', // DN-05 Gross initial denials ($)
      'cash', // CA-01
      'dnfb_dollars', // BL-07
      'dnfb_days', // BL-08
      'pos_collections', // PA-22
      'late_charge_pct', // CC-02 (not in the current dataset)
    ],
  },
  week: {
    label: 'Weekly',
    kpis: [
      'denial_dollar_rate', // DN-04 Gross initial denial rate (%)
      'cash', // CA-01
      'dnfb_dollars', // BL-07
      'dnfb_days', // BL-08
      'gross_ar_days', // AR-06
      'denial_writeoffs', // DN-15 Write-offs ($)
    ],
  },
  month: {
    label: 'Monthly',
    kpis: [
      'denial_dollar_rate', // DN-04
      'cash', // CA-01
      'clean_claim_rate', // BL-01
      'net_collection_rate', // CA-04 (not in the current dataset)
      'gross_ar_days', // AR-06
      'denial_writeoffs', // DN-15 Write-offs ($)
      'gross_charges', // FN-02 Gross revenue
    ],
  },
};
export const CADENCES: Cadence[] = ['day', 'week', 'month'];

/**
 * Performance vs. Target: the 20 v1 metrics by RCM area. Gross replaces net where the catalog has a
 * gross version (FN-02, CA-13, AR-06); DN-16 stays on NPSR. Every KPI card metric is a row of the
 * table, on each tab where it is a card (rule checked in tests/v1.test.ts).
 */
export const V1_ELT_GROUPS: { name: string; metrics: string[] }[] = [
  { name: 'Financial', metrics: ['gross_charges'] },
  { name: 'Cash', metrics: ['cash', 'cash_pct_gross', 'net_collection_rate'] },
  { name: 'A/R', metrics: ['gross_ar_days', 'ar_gt90_pct'] },
  { name: 'Denials', metrics: ['denial_dollar_rate', 'denial_dollars', 'denial_writeoffs', 'denial_wo_pct_npsr'] },
  { name: 'Billing', metrics: ['clean_claim_rate', 'dnfb_dollars', 'dnfb_days'] },
  { name: 'Mid-cycle', metrics: ['documentation_denial_rate', 'coding_denial_rate', 'late_charge_pct'] },
  { name: 'Patient Access', metrics: ['front_end_denial_rate', 'fin_clearance_rate', 'pos_collections', 'pos_pct_sp_cash'] },
];

const D: Cadence[] = ['day', 'week', 'month'];
const W: Cadence[] = ['week', 'month'];
const M: Cadence[] = ['month'];

/**
 * Reporting periods at which each Performance vs. Target metric is shown. At a period not listed,
 * the metric is hidden from the table (no blank row). Agreed with the client:
 * - Gross A/R days, A/R > 90 days and DNFB are calculated from weekly snapshots (week and month).
 *   On the Daily tab they show the latest weekly snapshot, labeled "as of <date>", as on the KPI card.
 * - Weekly and monthly only: clean claim rate, initial denials % of gross revenue, documentation and
 *   coding denial rates, front-end denial rate.
 * - Monthly only: ratios of cash or write-offs to revenue, net collection rate.
 * - Daily, weekly and monthly: the others (calculated from daily data).
 */
export const V1_FREQUENCY: Record<string, Cadence[]> = {
  gross_charges: D,
  cash: D, cash_pct_gross: M, net_collection_rate: M,
  gross_ar_days: D, ar_gt90_pct: D,
  denial_dollar_rate: W, denial_dollars: D, denial_writeoffs: D, denial_wo_pct_npsr: M,
  clean_claim_rate: W, dnfb_dollars: D, dnfb_days: D,
  documentation_denial_rate: W, coding_denial_rate: W, late_charge_pct: D,
  front_end_denial_rate: W, fin_clearance_rate: D, pos_collections: D, pos_pct_sp_cash: D,
};

/** True when the metric is shown in Performance vs. Target for the reporting period. */
export const availableAt = (id: string, c: Cadence) => (V1_FREQUENCY[id] ?? D).includes(c);

/** Performance vs. Target tabs: the group names in each tab. Denials has a tab of its own. */
export const V1_ELT_TABS: { id: string; label: string; groups: string[] }[] = [
  { id: 'cash-ar', label: 'Financial / Cash / AR', groups: ['Financial', 'Cash', 'A/R'] },
  { id: 'denials', label: 'Denials', groups: ['Denials'] },
  { id: 'billing-mid', label: 'Billing / Mid-Cycle', groups: ['Billing', 'Mid-cycle'] },
  { id: 'access', label: 'Patient Access', groups: ['Patient Access'] },
];

/** The 20 v1 metrics: the Performance vs. Target rows. */
export const V1_TABLE_METRICS = V1_ELT_GROUPS.flatMap((g) => g.metrics);

/** Every metric that v1 shows (the Metric Dictionary lists only these in v1). The KPI card metrics are all table rows. */
export const V1_METRICS = V1_TABLE_METRICS;

/**
 * Analytics tabs: the 20 v1 metrics by stage of the revenue cycle, as on the client KPI inventory.
 * Front = Patient Access. Middle = charge capture, coding, documentation and unbilled (DNFB).
 * Back = billing, denials, A/R, cash and enterprise financials. Each group is one trend and one
 * hospital breakdown with a metric switch. On the Middle and Back tabs the groups
 * (Middle: Charge, coding, documentation and DNFB; Back: Billing, Denials, A/R, Cash) are sub tabs, to keep scrolling to a minimum.
 */
export type Stage = 'front' | 'middle' | 'back';
export interface AnalyticsGroup { name: string; metrics: string[] }
export const V1_ANALYTICS: Record<Stage, { label: string; question: string; groups: AnalyticsGroup[]; /** Groups are sub tabs of the stage (less scrolling) instead of sections. */ subtabs?: boolean }> = {
  front: {
    label: 'Front',
    question: 'Are we getting registration, clearance and point-of-service collections right before service?',
    groups: [
      { name: 'Patient Access', metrics: ['front_end_denial_rate', 'fin_clearance_rate', 'pos_collections', 'pos_pct_sp_cash'] },
    ],
  },
  middle: {
    label: 'Middle',
    question: 'Are charges, coding and documentation complete, and how much is waiting to be billed?',
    subtabs: true,
    groups: [
      { name: 'Charge, coding, documentation', metrics: ['coding_denial_rate', 'documentation_denial_rate', 'late_charge_pct'] },
      { name: 'DNFB', metrics: ['dnfb_days', 'dnfb_dollars'] },
    ],
  },
  back: {
    label: 'Back',
    question: 'Are claims going out clean, and are we getting paid and collecting what we are owed?',
    subtabs: true,
    groups: [
      { name: 'Billing', metrics: ['clean_claim_rate'] },
      { name: 'Denials', metrics: ['denial_dollar_rate', 'denial_dollars', 'denial_writeoffs', 'denial_wo_pct_npsr'] },
      { name: 'A/R', metrics: ['gross_ar_days', 'ar_gt90_pct'] },
      { name: 'Cash', metrics: ['cash', 'cash_pct_gross', 'net_collection_rate', 'gross_charges'] },
    ],
  },
};
export const STAGES: Stage[] = ['front', 'middle', 'back'];

/** Every metric on the Analytics tabs (each of the 20 v1 metrics sits on exactly one tab). */
export const V1_ANALYTICS_METRICS = STAGES.flatMap((s) => V1_ANALYTICS[s].groups.flatMap((g) => g.metrics));

/** v1 has the ELT Summary, Analytics (Front, Middle, Back) and the prototype Metric Dictionary. */
export const V1_PAGES: PageId[] = ['executive', 'analytics', 'dictionary'];

/** Views (by name) that show each v1 metric, for the Metric Dictionary. */
export const v1Views = (id: string) => (V1_METRICS.includes(id) ? ['ELT Summary', 'Analytics'] : []);
