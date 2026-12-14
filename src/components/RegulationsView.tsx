import React from 'react';
import {
  GradeThreshold,
  OccupancyStandard,
  RestrictionTier,
} from '../types/waterModel';
import { getGradeBadgeStyle } from '../utils/waterCalculations';

interface RegulationsViewProps {
  occupancyStandards: OccupancyStandard[];
  restrictionTiers: RestrictionTier[];
  gradeThresholds: GradeThreshold[];
  onUpdateOccupancy: (updated: OccupancyStandard) => void;
  onUpdateRestriction: (updated: RestrictionTier) => void;
  onUpdateGradeThreshold: (updated: GradeThreshold) => void;
}

export const RegulationsView: React.FC<RegulationsViewProps> = ({
  occupancyStandards,
  restrictionTiers,
  gradeThresholds,
  onUpdateOccupancy,
  onUpdateRestriction,
  onUpdateGradeThreshold,
}) => {
  return (
    <div className="space-y-6">
      {/* Occupancy Standards Control Table */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Regulations & Standards Control Table (SANS 10400)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Change any Base Standard (WEI_base) or Activity Unit below—every linked site grade recalculates automatically.
          </p>
        </div>

        <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-700">
                <th className="min-w-[240px] px-4 py-3">SANS 10400 Occupancy Class</th>
                <th className="min-w-[130px] px-4 py-3">Activity Unit</th>
                <th className="min-w-[150px] bg-amber-50/70 px-4 py-3 text-right">
                  Base Standard (WEI_base)
                </th>
                <th className="min-w-[200px] px-4 py-3">
                  Standard Reference / Regulation Source
                </th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {occupancyStandards.map((occ) => (
                <tr key={occ.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5 font-medium text-slate-900">
                    {occ.code}
                  </td>
                  <td className="px-4 py-2.5">
                    <input
                      type="text"
                      value={occ.activityUnit}
                      onChange={(e) =>
                        onUpdateOccupancy({ ...occ, activityUnit: e.target.value })
                      }
                      aria-label={`Activity unit for ${occ.code}`}
                      className="w-full rounded border border-transparent bg-transparent px-2 py-1 text-xs text-slate-700 hover:border-slate-200 focus:border-sky-600 focus:bg-white focus:outline-none"
                    />
                  </td>
                  <td className="bg-amber-50/30 px-4 py-2 text-right">
                    <input
                      type="number"
                      min="0.1"
                      step="0.5"
                      value={occ.baseWei}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (Number.isFinite(val) && val > 0) {
                          onUpdateOccupancy({ ...occ, baseWei: val });
                        }
                      }}
                      aria-label={`Base WEI for ${occ.code}`}
                      className="w-24 rounded border border-amber-200 bg-white px-2.5 py-1 text-right font-mono font-semibold tabular-nums text-slate-900 focus:border-sky-600 focus:outline-none"
                    />
                  </td>
                  <td className="px-4 py-2.5">
                    <input
                      type="text"
                      value={occ.source}
                      onChange={(e) =>
                        onUpdateOccupancy({ ...occ, source: e.target.value })
                      }
                      aria-label={`Regulation source for ${occ.code}`}
                      className="w-full rounded border border-transparent bg-transparent px-2 py-1 text-xs text-slate-600 hover:border-slate-200 focus:border-sky-600 focus:bg-white focus:outline-none"
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Municipal Restriction Tiers & Grade Scale */}
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              Municipal Restriction Tiers (R_rest)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Adjust drought curtailment percentages to update Step 2 multipliers across all sites.
            </p>
          </div>

          <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-700">
                  <th className="px-4 py-2.5">Municipal Restriction Tier</th>
                  <th className="bg-amber-50/70 px-3 py-2.5 text-right">
                    Cut (%)
                  </th>
                  <th className="px-4 py-2.5">Regulatory Basis</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {restrictionTiers.map((tier) => (
                  <tr key={tier.id} className="hover:bg-slate-50/70">
                    <td className="px-4 py-2.5 font-medium text-slate-900">
                      {tier.name}
                    </td>
                    <td className="bg-amber-50/30 px-3 py-2 text-right">
                      <input
                        type="number"
                        min="0"
                        max="95"
                        step="1"
                        value={tier.cutPercent}
                        onChange={(e) => {
                          const val = parseFloat(e.target.value);
                          if (Number.isFinite(val) && val >= 0 && val <= 95) {
                            onUpdateRestriction({ ...tier, cutPercent: val });
                          }
                        }}
                        aria-label={`Restriction cut percent for ${tier.name}`}
                        className="w-16 rounded border border-amber-200 bg-white px-2 py-1 text-right font-mono font-semibold tabular-nums text-slate-900 focus:border-sky-600 focus:outline-none"
                      />
                    </td>
                    <td className="px-4 py-2.5 text-slate-600">
                      {tier.regulatoryBasis}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* Grade Scale Thresholds */}
        <div className="rounded-xl border border-slate-200 bg-white p-5">
          <div className="border-b border-slate-100 pb-3">
            <h3 className="text-sm font-semibold text-slate-900">
              A–G Grade Rating Scale (Step 6 Thresholds)
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Upper Ratio (R = Actual ÷ WEI_ref) limits used to assign A–G efficiency grades.
            </p>
          </div>

          <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-700">
                  <th className="px-4 py-2.5">Grade</th>
                  <th className="px-4 py-2.5">Classification</th>
                  <th className="bg-amber-50/70 px-3 py-2.5 text-right">
                    Max Ratio (R)
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {gradeThresholds.map((gt) => {
                  const gStyle = getGradeBadgeStyle(gt.grade);
                  return (
                    <tr key={gt.grade} className="hover:bg-slate-50/70">
                      <td className="px-4 py-2">
                        <span
                          className={`inline-flex h-6 w-6 items-center justify-center rounded border font-mono font-semibold ${gStyle.bg} ${gStyle.text} ${gStyle.border}`}
                        >
                          {gt.grade}
                        </span>
                      </td>
                      <td className="px-4 py-2">
                        <p className="font-medium text-slate-900">{gt.label}</p>
                        <p className="text-[11px] text-slate-500">
                          {gt.description}
                        </p>
                      </td>
                      <td className="bg-amber-50/30 px-3 py-2 text-right">
                        {gt.maxRatio === null ? (
                          <span className="font-mono text-xs text-slate-500">
                            &gt; Prev
                          </span>
                        ) : (
                          <input
                            type="number"
                            min="0.1"
                            step="0.05"
                            value={gt.maxRatio}
                            onChange={(e) => {
                              const val = parseFloat(e.target.value);
                              if (Number.isFinite(val) && val > 0) {
                                onUpdateGradeThreshold({ ...gt, maxRatio: val });
                              }
                            }}
                            aria-label={`Max ratio for Grade ${gt.grade}`}
                            className="w-20 rounded border border-amber-200 bg-white px-2 py-1 text-right font-mono font-semibold tabular-nums text-slate-900 focus:border-sky-600 focus:outline-none"
                          />
                        )}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </div>
      </div>
    </div>
  );
};
