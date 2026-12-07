// v1 Analytics: the 20 v1 metrics in three tabs by stage of the revenue cycle (Front, Middle, Back).
// Each tab has the KPI cards for its metrics, then one trend and one hospital breakdown for each
// group of related metrics, with a switch between the metrics in the group.

import { useState } from 'react';
import { STAGES, V1_ANALYTICS, type AnalyticsGroup, type Stage } from '../config/v1';
import { METRIC_BY_ID } from '../engine/metrics';
import { CanvasHeader } from '../ui/Shell';
import { Band, TabBox, useTab, type TabDef } from '../ui/TabBox';
import { BreakdownVisual, KpiStrip, TrendVisual } from '../ui/widgets';

const TABS: TabDef[] = STAGES.map((s, i) => ({ id: s, label: V1_ANALYTICS[s].label, num: i + 1 }));

export function AnalyticsStages() {
  const [tab, open] = useTab(TABS);
  const stage = tab as Stage;
  const { question, groups } = V1_ANALYTICS[stage];
  const ids = groups.flatMap((g) => g.metrics);
  // KPI cards: up to four to a row.
  const rows: string[][] = [];
  for (let i = 0; i < ids.length; i += 4) rows.push(ids.slice(i, i + 4));
  return (
    <div className="page">
      <CanvasHeader />
      <TabBox id="stage" tabs={TABS} current={tab} onOpen={open} label="Analytics by stage of the revenue cycle">
        <div className="stage-panel">
          <p className="muted small" style={{ margin: 0 }}>{question}</p>
          <Band type="kpi" />
          {rows.map((r, i) => <KpiStrip key={i} ids={r} />)}
          {groups.map((g) => <GroupView key={`${stage}-${g.name}`} group={g} />)}
        </div>
      </TabBox>
    </div>
  );
}

/** One group of related metrics: a metric switch, then its trend and its breakdown by hospital. */
function GroupView({ group }: { group: AnalyticsGroup }) {
  const [id, setId] = useState(group.metrics[0]);
  const m = METRIC_BY_ID[id];
  return (
    <>
      <div className="band band-trend">
        <h2>{group.name}</h2>
        <span className="band-q">Trend and hospitals</span>
        {group.metrics.length > 1 && (
          <span className="band-actions seg seg-xs" role="radiogroup" aria-label={`${group.name} metric`}>
            {group.metrics.map((x) => (
              <button key={x} type="button" role="radio" aria-checked={x === id} className={x === id ? 'on' : ''}
                onClick={() => setId(x)} title={METRIC_BY_ID[x].name}>{METRIC_BY_ID[x].short ?? METRIC_BY_ID[x].name}</button>
            ))}
          </span>
        )}
      </div>
      <div className="row cols-2">
        <TrendVisual id={id} months={18} title={`${m.name} trend`} />
        <BreakdownVisual id={id} dim="facility" title={`${m.short ?? m.name} by hospital`} />
      </div>
    </>
  );
}
