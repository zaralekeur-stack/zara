import React from 'react';
import { ArrowRight } from 'lucide-react';
import {
  ClimateZoneId,
  ComputedSiteResult,
  OccupancyId,
  RestrictionTierId,
  SiteEntry,
  WorkbookState,
} from '../types/waterModel';
import {
  formatNumber,
  formatSignedPercent,
  getGradeBadgeStyle,
} from '../utils/waterCalculations';

interface StepInspectorViewProps {
  workbook: WorkbookState;
  results: ComputedSiteResult[];
  selectedSiteId: string;
  onSelectSiteId: (siteId: string) => void;
  onUpdateSite: (updated: SiteEntry) => void;
}

export const StepInspectorView: React.FC<StepInspectorViewProps> = ({
  workbook,
  results,
  selectedSiteId,
  onSelectSiteId,
  onUpdateSite,
}) => {
  const current =
    results.find((r) => r.site.id === selectedSiteId) || results[0];

  if (!current) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
        Add a site in the Grading Workbench to inspect its step-by-step calculations.
      </div>
    );
  }

  const { site, occupancy, zone, restriction } = current;
  const gStyle = getGradeBadgeStyle(current.step6Grade);

  const steps = [
    {
      stepNumber: 'Step 1',
      title: 'Climate-Adjusted Target',
      formula: 'Base Standard × F_zone',
      math: `${formatNumber(current.baseWei, 1)} × ${current.fZone.toFixed(4)}`,
      output: `${formatNumber(current.step1ClimateTarget, 1)} ${occupancy.activityUnit}`,
      note: 'Scales the national SANS 10400 benchmark by the regional rainfall zone factor.',
    },
    {
      stepNumber: 'Step 2',
      title: 'Restriction Multiplier',
      formula: '1 - R_rest',
      math: `1 - (${current.cutPercent}% = ${(current.cutPercent / 100).toFixed(2)})`,
      output: `${formatNumber(current.step2Multiplier, 2)}`,
      note: `Applies ${restriction.name} (${restriction.regulatoryBasis}).`,
    },
    {
      stepNumber: 'Step 3',
      title: 'Final Reference Target (WEI_ref)',
      formula: 'Step 1 × Step 2',
      math: `${formatNumber(current.step1ClimateTarget, 1)} × ${formatNumber(current.step2Multiplier, 2)}`,
      output: `${formatNumber(current.step3FinalWeiRef, 1)} ${occupancy.activityUnit}`,
      note: 'Final allowable water intensity target after climate and curtailment adjustments.',
    },
    {
      stepNumber: 'Step 4',
      title: 'Efficiency Ratio (R)',
      formula: 'Actual WEI ÷ Step 3 (WEI_ref)',
      math: `${formatNumber(current.actualWei, 1)} ÷ ${formatNumber(current.step3FinalWeiRef, 1)}`,
      output: `${formatNumber(current.step4Ratio, 2)}`,
      note: 'Ratio below 1.00 means the site consumes less water than its adjusted target.',
    },
    {
      stepNumber: 'Step 5',
      title: 'Variance from Target (% Diff)',
      formula: 'Step 4 (Ratio) - 1',
      math: `${formatNumber(current.step4Ratio, 2)} - 1.00`,
      output: formatSignedPercent(current.step5PercentDiff, 1),
      note: 'Percentage under (-) or over (+) the final reference target.',
    },
    {
      stepNumber: 'Step 6',
      title: 'Final Grade (A–G Rating)',
      formula: 'GRADE_LOOKUP(Step 4 Ratio)',
      math: `Ratio ${formatNumber(current.step4Ratio, 2)} → ${current.gradeMeta.description}`,
      output: `Grade ${current.step6Grade}`,
      note: current.gradeMeta.label,
    },
  ];

  return (
    <div className="space-y-6">
      {/* Site Selector & Summary Header */}
      <div className="flex flex-col gap-4 rounded-xl border border-slate-200 bg-white p-5 lg:flex-row lg:items-center lg:justify-between">
        <div className="min-w-0 flex-1">
          <label
            htmlFor="inspector-site-select"
            className="block text-xs font-medium text-slate-500"
          >
            Inspecting Site Workbook Row
          </label>
          <select
            id="inspector-site-select"
            value={site.id}
            onChange={(e) => onSelectSiteId(e.target.value)}
            className="mt-1.5 w-full max-w-xl rounded-lg border border-slate-200 bg-slate-50 px-3 py-2 text-sm font-semibold text-slate-900 focus:border-sky-600 focus:bg-white focus:outline-none"
          >
            {results.map((r) => (
              <option key={r.site.id} value={r.site.id}>
                {r.site.name} — Grade {r.step6Grade} (R = {formatNumber(r.step4Ratio, 2)})
              </option>
            ))}
          </select>
        </div>

        <div
          className={`flex items-center gap-3 self-start rounded-lg border px-4 py-2.5 lg:self-center ${gStyle.bg} ${gStyle.text} ${gStyle.border}`}
        >
          <span className="font-mono text-2xl font-bold">{current.step6Grade}</span>
          <div className="text-xs">
            <p className="font-semibold">{current.gradeMeta.label}</p>
            <p className="font-mono tabular-nums">
              Ratio {formatNumber(current.step4Ratio, 2)} ·{' '}
              {formatSignedPercent(current.step5PercentDiff, 1)}
            </p>
          </div>
        </div>
      </div>

      {/* Interactive Inputs Panel (Columns A-E Yellow Inputs) */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-slate-100 pb-3">
          <div>
            <h3 className="text-sm font-semibold text-slate-900">
              Workbook Inputs (Part B / Linked Controls)
            </h3>
            <p className="text-xs text-slate-500">
              Adjust any input below to watch every step in the calculation pipeline update live.
            </p>
          </div>
          <label className="flex cursor-pointer items-center gap-2 text-xs font-medium text-slate-700">
            <input
              type="checkbox"
              checked={site.useManualOverrides}
              onChange={(e) =>
                onUpdateSite({
                  ...site,
                  useManualOverrides: e.target.checked,
                  manualBaseWei: site.manualBaseWei ?? occupancy.baseWei,
                  manualFZone: site.manualFZone ?? Number(zone.boundedFZone.toFixed(2)),
                  manualCutPercent: site.manualCutPercent ?? restriction.cutPercent,
                  manualActualWei:
                    site.manualActualWei ?? Number(current.actualWei.toFixed(1)),
                })
              }
              className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
            />
            Manual Part B Overrides
          </label>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-lg border border-amber-200/80 bg-amber-50/40 p-3">
            <label className="block text-[11px] font-medium text-slate-600">
              Occupancy Class (Base)
            </label>
            <select
              value={site.occupancyId}
              onChange={(e) =>
                onUpdateSite({
                  ...site,
                  occupancyId: e.target.value as OccupancyId,
                })
              }
              className="mt-1.5 w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
            >
              {workbook.occupancyStandards.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.shortLabel} ({o.baseWei})
                </option>
              ))}
            </select>
            {site.useManualOverrides && (
              <input
                type="number"
                step="any"
                value={site.manualBaseWei ?? current.baseWei}
                onChange={(e) =>
                  onUpdateSite({
                    ...site,
                    manualBaseWei: parseFloat(e.target.value) || 0,
                  })
                }
                aria-label="Manual base WEI"
                className="mt-2 w-full rounded border border-amber-300 bg-white px-2.5 py-1 font-mono text-xs tabular-nums"
              />
            )}
          </div>

          <div className="rounded-lg border border-amber-200/80 bg-amber-50/40 p-3">
            <label className="block text-[11px] font-medium text-slate-600">
              DWS Climate Zone (F_zone)
            </label>
            <select
              value={site.zoneId}
              onChange={(e) =>
                onUpdateSite({
                  ...site,
                  zoneId: e.target.value as ClimateZoneId,
                })
              }
              className="mt-1.5 w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
            >
              {workbook.climateZones.map((z) => (
                <option key={z.id} value={z.id}>
                  {z.name} · {z.hub}
                </option>
              ))}
            </select>
            {site.useManualOverrides && (
              <input
                type="number"
                step="0.01"
                value={site.manualFZone ?? current.fZone}
                onChange={(e) =>
                  onUpdateSite({
                    ...site,
                    manualFZone: parseFloat(e.target.value) || 0,
                  })
                }
                aria-label="Manual zone factor"
                className="mt-2 w-full rounded border border-amber-300 bg-white px-2.5 py-1 font-mono text-xs tabular-nums"
              />
            )}
          </div>

          <div className="rounded-lg border border-amber-200/80 bg-amber-50/40 p-3">
            <label className="block text-[11px] font-medium text-slate-600">
              Restriction Tier (R_rest)
            </label>
            <select
              value={site.restrictionId}
              onChange={(e) =>
                onUpdateSite({
                  ...site,
                  restrictionId: e.target.value as RestrictionTierId,
                })
              }
              className="mt-1.5 w-full rounded border border-slate-200 bg-white px-2.5 py-1.5 text-xs text-slate-900"
            >
              {workbook.restrictionTiers.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.shortName}
                </option>
              ))}
            </select>
            {site.useManualOverrides && (
              <input
                type="number"
                step="any"
                value={site.manualCutPercent ?? current.cutPercent}
                onChange={(e) =>
                  onUpdateSite({
                    ...site,
                    manualCutPercent: parseFloat(e.target.value) || 0,
                  })
                }
                aria-label="Manual restriction cut percent"
                className="mt-2 w-full rounded border border-amber-300 bg-white px-2.5 py-1 font-mono text-xs tabular-nums"
              />
            )}
          </div>

          <div className="rounded-lg border border-amber-200/80 bg-amber-50/40 p-3">
            <label className="block text-[11px] font-medium text-slate-600">
              {site.useManualOverrides
                ? `Direct Actual WEI (${occupancy.activityUnit})`
                : `Usage (L/day) ÷ ${occupancy.driverLabel}`}
            </label>
            {site.useManualOverrides ? (
              <input
                type="number"
                step="any"
                value={site.manualActualWei ?? current.actualWei}
                onChange={(e) =>
                  onUpdateSite({
                    ...site,
                    manualActualWei: parseFloat(e.target.value) || 0,
                  })
                }
                className="mt-1.5 w-full rounded border border-amber-300 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
              />
            ) : (
              <div className="mt-1.5 grid grid-cols-2 gap-2">
                <input
                  type="number"
                  step="any"
                  min="0"
                  value={site.actualTotalUsageLiters}
                  onChange={(e) =>
                    onUpdateSite({
                      ...site,
                      actualTotalUsageLiters: parseFloat(e.target.value) || 0,
                    })
                  }
                  aria-label="Total usage liters per day"
                  className="w-full rounded border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs tabular-nums"
                />
                <input
                  type="number"
                  step="any"
                  min="1"
                  value={site.activityDriverCount}
                  onChange={(e) =>
                    onUpdateSite({
                      ...site,
                      activityDriverCount: Math.max(1, parseFloat(e.target.value) || 1),
                    })
                  }
                  aria-label="Activity driver count"
                  className="w-full rounded border border-slate-200 bg-white px-2 py-1.5 font-mono text-xs tabular-nums"
                />
              </div>
            )}
            <p className="mt-1.5 font-mono text-[11px] tabular-nums text-slate-600">
              Actual WEI = {formatNumber(current.actualWei, 1)} {occupancy.activityUnit}
            </p>
          </div>
        </div>
      </div>

      {/* 6-Step Calculation Pipeline */}
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 xl:grid-cols-3">
        {steps.map((step, index) => (
          <div
            key={step.stepNumber}
            className="flex flex-col justify-between rounded-xl border border-slate-200 bg-white p-5"
          >
            <div>
              <div className="flex items-center justify-between text-xs">
                <span className="font-mono font-semibold text-sky-700">
                  {step.stepNumber}
                </span>
                {index < steps.length - 1 && (
                  <ArrowRight className="h-3.5 w-3.5 text-slate-300" />
                )}
              </div>
              <h4 className="mt-1 text-sm font-semibold text-slate-900">
                {step.title}
              </h4>
              <div className="mt-3 rounded-lg border border-slate-100 bg-slate-50 px-3 py-2 font-mono text-xs tabular-nums">
                <div className="text-slate-500">= {step.formula}</div>
                <div className="mt-1 font-medium text-slate-800">= {step.math}</div>
              </div>
            </div>

            <div className="mt-4 border-t border-slate-100 pt-3">
              <p className="font-mono text-lg font-semibold tabular-nums text-slate-900">
                {step.output}
              </p>
              <p className="mt-1 text-xs text-slate-500">{step.note}</p>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
