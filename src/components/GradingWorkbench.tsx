import React, { useMemo, useState } from 'react';
import {
  FunctionSquare,
  Pencil,
  Search,
  Trash2,
} from 'lucide-react';
import {
  ActiveFormulaCell,
  ClimateZoneId,
  ComputedSiteResult,
  OccupancyId,
  RestrictionTierId,
  SiteEntry,
  WorkbookState,
} from '../types/waterModel';
import {
  explainFormulaCell,
  formatNumber,
  formatSignedPercent,
  getGradeBadgeStyle,
} from '../utils/waterCalculations';

interface GradingWorkbenchProps {
  workbook: WorkbookState;
  results: ComputedSiteResult[];
  activeCell: ActiveFormulaCell;
  onSelectCell: (cell: ActiveFormulaCell) => void;
  onUpdateSite: (updated: SiteEntry) => void;
  onEditSiteModal: (site: SiteEntry) => void;
  onDeleteSite: (siteId: string) => void;
  onInspectSite: (siteId: string) => void;
  onAddSiteClick: () => void;
}

export const GradingWorkbench: React.FC<GradingWorkbenchProps> = ({
  workbook,
  results,
  activeCell,
  onSelectCell,
  onUpdateSite,
  onEditSiteModal,
  onDeleteSite,
  onInspectSite,
  onAddSiteClick,
}) => {
  const [sectionFilter, setSectionFilter] = useState<'all' | 'linked' | 'benchmark'>(
    'all'
  );
  const [occupancyFilter, setOccupancyFilter] = useState<'all' | OccupancyId>('all');
  const [searchQuery, setSearchQuery] = useState('');

  const filteredResults = useMemo(() => {
    return results.filter((r) => {
      if (sectionFilter !== 'all' && r.site.category !== sectionFilter) {
        return false;
      }
      if (occupancyFilter !== 'all' && r.site.occupancyId !== occupancyFilter) {
        return false;
      }
      if (searchQuery.trim()) {
        const q = searchQuery.toLowerCase();
        return (
          r.site.name.toLowerCase().includes(q) ||
          r.occupancy.code.toLowerCase().includes(q) ||
          r.zone.hub.toLowerCase().includes(q)
        );
      }
      return true;
    });
  }, [results, sectionFilter, occupancyFilter, searchQuery]);

  // Portfolio summary metrics
  const kpis = useMemo(() => {
    const total = results.length;
    const compliant = results.filter((r) =>
      ['A', 'B', 'C', 'D'].includes(r.step6Grade)
    ).length;
    const exceeding = results.filter((r) => r.step4Ratio > 1.0).length;
    const avgRatio =
      total > 0
        ? results.reduce((acc, r) => acc + r.step4Ratio, 0) / total
        : 0;
    const bestSite =
      total > 0
        ? results.reduce((best, r) =>
            r.step4Ratio < best.step4Ratio ? r : best
          )
        : null;
    return { total, compliant, exceeding, avgRatio, bestSite };
  }, [results]);

  // Active formula explanation
  const activeResult =
    results.find((r) => r.site.id === activeCell.siteId) || results[0];
  const formulaInfo = activeResult
    ? explainFormulaCell(activeResult, activeCell.columnKey)
    : null;

  const gradeDistribution = useMemo(() => {
    const counts: Record<string, number> = {
      A: 0,
      B: 0,
      C: 0,
      D: 0,
      E: 0,
      F: 0,
      G: 0,
    };
    for (const r of filteredResults) {
      counts[r.step6Grade] = (counts[r.step6Grade] || 0) + 1;
    }
    return counts;
  }, [filteredResults]);

  const cellHighlight = (
    siteId: string,
    columnKey: ActiveFormulaCell['columnKey']
  ) => {
    const isActive =
      activeCell.siteId === siteId && activeCell.columnKey === columnKey;
    return isActive
      ? 'bg-sky-100/80 ring-1 ring-inset ring-sky-600 text-sky-950 font-semibold'
      : 'hover:bg-sky-50/60';
  };

  return (
    <div className="space-y-6">
      {/* 4-Column KPI Strip */}
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Sites Graded</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {kpis.total}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {results.filter((r) => r.site.category === 'linked').length} linked ·{' '}
            {results.filter((r) => r.site.category === 'benchmark').length} benchmarks
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Portfolio Mean Ratio (R)</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-slate-900">
            {formatNumber(kpis.avgRatio, 2)}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            Target baseline R = 1.00 (Grade D)
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Compliant (Grades A–D)</p>
          <p className="mt-1 font-mono text-2xl font-semibold tabular-nums text-emerald-700">
            {kpis.compliant} / {kpis.total}
          </p>
          <p className="mt-1 text-xs text-slate-500">
            {kpis.exceeding} sites above 1.00 target
          </p>
        </div>

        <div className="rounded-xl border border-slate-200 bg-white px-5 py-4">
          <p className="text-xs font-medium text-slate-500">Top Efficiency Performer</p>
          <p className="mt-1 truncate font-mono text-2xl font-semibold tabular-nums text-sky-700">
            {kpis.bestSite ? `Grade ${kpis.bestSite.step6Grade}` : '—'}
          </p>
          <p className="mt-1 truncate text-xs text-slate-500">
            {kpis.bestSite
              ? `${kpis.bestSite.site.name} (${formatNumber(kpis.bestSite.step4Ratio, 2)})`
              : 'No sites available'}
          </p>
        </div>
      </div>

      {/* Excel Formula Bar (fx) */}
      {formulaInfo && activeResult && (
        <div className="rounded-xl border border-slate-200 bg-white px-4 py-3">
          <div className="flex flex-col gap-2 lg:flex-row lg:items-center lg:justify-between">
            <div className="flex items-start gap-3 sm:items-center">
              <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg border border-sky-200 bg-sky-50 text-sky-700">
                <FunctionSquare className="h-4 w-4" />
              </div>
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs">
                  <span className="font-semibold text-slate-900">
                    {activeResult.site.name}
                  </span>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="font-medium text-sky-700">{formulaInfo.title}</span>
                  <span className="text-slate-300" aria-hidden="true">
                    ·
                  </span>
                  <span className="text-slate-500">{formulaInfo.sourceNote}</span>
                </div>
                <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 font-mono text-xs tabular-nums">
                  <span className="text-slate-600">{formulaInfo.formulaTemplate}</span>
                  <span className="text-slate-400">→</span>
                  <span className="text-slate-900">{formulaInfo.substitution}</span>
                  <span className="text-slate-400">=</span>
                  <span className="font-semibold text-sky-800">
                    {formulaInfo.resultText}
                  </span>
                </div>
              </div>
            </div>

            <button
              type="button"
              onClick={() => onInspectSite(activeResult.site.id)}
              className="self-start rounded-lg border border-slate-200 bg-slate-50 px-3 py-1.5 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-100 whitespace-nowrap shrink-0 lg:self-center"
            >
              Open Step-by-Step Breakdown
            </button>
          </div>
        </div>
      )}

      {/* Filter & Search Bar */}
      <div className="flex flex-col gap-3 rounded-xl border border-slate-200 bg-white p-4 lg:flex-row lg:items-center lg:justify-between">
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1 rounded-lg bg-slate-100 p-1">
            <button
              type="button"
              onClick={() => setSectionFilter('all')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                sectionFilter === 'all'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              All Sites ({results.length})
            </button>
            <button
              type="button"
              onClick={() => setSectionFilter('linked')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                sectionFilter === 'linked'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Linked Portfolio (Part C)
            </button>
            <button
              type="button"
              onClick={() => setSectionFilter('benchmark')}
              className={`rounded-md px-3 py-1.5 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                sectionFilter === 'benchmark'
                  ? 'bg-white text-slate-900 shadow-xs'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              Benchmarks (Part B)
            </button>
          </div>

          <select
            value={occupancyFilter}
            onChange={(e) =>
              setOccupancyFilter(e.target.value as 'all' | OccupancyId)
            }
            aria-label="Filter by SANS 10400 occupancy class"
            className="rounded-lg border border-slate-200 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 focus:border-sky-600 focus:outline-none"
          >
            <option value="all">All Occupancy Classes</option>
            {workbook.occupancyStandards.map((o) => (
              <option key={o.id} value={o.id}>
                {o.shortLabel}
              </option>
            ))}
          </select>
        </div>

        <div className="relative w-full lg:w-72">
          <Search className="pointer-events-none absolute left-3 top-1/2 h-3.5 w-3.5 -translate-y-1/2 text-slate-400" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search site, occupancy, or hub..."
            className="w-full rounded-lg border border-slate-200 bg-slate-50 py-1.5 pl-8 pr-3 text-xs text-slate-900 placeholder:text-slate-400 focus:border-sky-600 focus:bg-white focus:outline-none"
          />
        </div>
      </div>

      {/* Main Excel-Style Step-by-Step Grid */}
      <div className="overflow-hidden rounded-xl border border-slate-200 bg-white">
        <div className="flex items-center justify-between border-b border-slate-200 px-5 py-3">
          <div>
            <h2 className="text-sm font-semibold text-slate-900">
              Step-by-Step Site Calculation & Automated A–G Grading
            </h2>
            <p className="text-xs text-slate-500">
              Edit yellow-tinted input cells directly or click any calculated step cell to inspect its formula above.
            </p>
          </div>
          <span className="hidden text-xs text-slate-500 sm:inline">
            Showing {filteredResults.length} of {results.length} sites
          </span>
        </div>

        {filteredResults.length === 0 ? (
          <div className="px-6 py-12 text-center">
            <p className="text-sm font-medium text-slate-900">
              No matching sites found
            </p>
            <p className="mt-1 text-xs text-slate-500">
              Adjust your search filter or add a new site to calculate its water efficiency grade.
            </p>
            <button
              type="button"
              onClick={onAddSiteClick}
              className="mt-4 rounded-lg bg-sky-700 px-4 py-2 text-xs font-medium text-white hover:bg-sky-800 whitespace-nowrap shrink-0"
            >
              Add First Site
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full border-collapse text-left text-xs">
              <thead>
                <tr className="border-b border-slate-200 bg-slate-50 text-[11px] font-semibold text-slate-600">
                  <th className="sticky left-0 z-10 min-w-[230px] border-r border-slate-200 bg-slate-50 px-4 py-2.5">
                    Site Name & Class
                  </th>
                  <th className="min-w-[105px] bg-amber-50/70 px-3 py-2.5 text-right">
                    Driver Count
                  </th>
                  <th className="min-w-[115px] bg-amber-50/70 px-3 py-2.5 text-right">
                    Usage (L/day)
                  </th>
                  <th className="min-w-[115px] bg-amber-50/70 px-3 py-2.5">
                    Climate Zone
                  </th>
                  <th className="min-w-[130px] bg-amber-50/70 px-3 py-2.5">
                    Restriction Tier
                  </th>
                  <th className="border-l border-slate-200 px-3 py-2.5 text-right">
                    Base
                  </th>
                  <th className="px-3 py-2.5 text-right">F_zone</th>
                  <th className="px-3 py-2.5 text-right">R_rest</th>
                  <th className="px-3 py-2.5 text-right">Actual WEI</th>
                  <th className="border-l border-slate-200 px-3 py-2.5 text-right">
                    Step 1 Target
                  </th>
                  <th className="px-3 py-2.5 text-right">Step 2 Mult.</th>
                  <th className="px-3 py-2.5 text-right">Step 3 WEI_ref</th>
                  <th className="px-3 py-2.5 text-right">Step 4 Ratio</th>
                  <th className="px-3 py-2.5 text-right">Step 5 % Diff</th>
                  <th className="px-3 py-2.5 text-center">Step 6 Grade</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200">
                {filteredResults.map((row) => {
                  const gStyle = getGradeBadgeStyle(row.step6Grade);
                  const isManual = row.site.useManualOverrides;

                  return (
                    <tr
                      key={row.site.id}
                      className="group transition-colors hover:bg-slate-50/80"
                    >
                      {/* Site Name & Occupancy */}
                      <td className="sticky left-0 z-10 border-r border-slate-200 bg-white px-4 py-2.5 group-hover:bg-slate-50">
                        <div className="max-w-[240px]">
                          <button
                            type="button"
                            onClick={() => onInspectSite(row.site.id)}
                            className="block truncate text-left font-medium text-slate-900 hover:text-sky-700 hover:underline"
                            title={row.site.name}
                          >
                            {row.site.name}
                          </button>
                          <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-slate-500">
                            <span className="truncate">{row.occupancy.shortLabel}</span>
                            <span aria-hidden="true">·</span>
                            <span>{row.occupancy.activityUnit}</span>
                            {isManual && (
                              <>
                                <span aria-hidden="true">·</span>
                                <span className="font-medium text-amber-700">
                                  Direct Override
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      </td>

                      {/* Editable Yellow Input Cells */}
                      <td className="bg-amber-50/30 px-2 py-1.5 text-right">
                        <input
                          type="number"
                          step="any"
                          min="1"
                          value={row.site.activityDriverCount}
                          disabled={isManual && row.site.manualActualWei !== undefined}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            if (Number.isFinite(val) && val > 0) {
                              onUpdateSite({
                                ...row.site,
                                activityDriverCount: val,
                              });
                            }
                          }}
                          aria-label={`Driver count for ${row.site.name}`}
                          className="w-20 rounded border border-transparent bg-transparent px-1.5 py-1 text-right font-mono tabular-nums text-slate-900 hover:border-amber-300 focus:border-sky-600 focus:bg-white focus:outline-none disabled:opacity-50"
                        />
                      </td>

                      <td className="bg-amber-50/30 px-2 py-1.5 text-right">
                        <input
                          type="number"
                          step="any"
                          min="0"
                          value={row.site.actualTotalUsageLiters}
                          disabled={isManual && row.site.manualActualWei !== undefined}
                          onChange={(e) => {
                            const val = parseFloat(e.target.value);
                            if (Number.isFinite(val) && val >= 0) {
                              onUpdateSite({
                                ...row.site,
                                actualTotalUsageLiters: val,
                              });
                            }
                          }}
                          aria-label={`Total usage for ${row.site.name}`}
                          className="w-24 rounded border border-transparent bg-transparent px-1.5 py-1 text-right font-mono tabular-nums text-slate-900 hover:border-amber-300 focus:border-sky-600 focus:bg-white focus:outline-none disabled:opacity-50"
                        />
                      </td>

                      <td className="bg-amber-50/30 px-2 py-1.5">
                        <select
                          value={row.site.zoneId}
                          disabled={isManual && row.site.manualFZone !== undefined}
                          onChange={(e) =>
                            onUpdateSite({
                              ...row.site,
                              zoneId: e.target.value as ClimateZoneId,
                            })
                          }
                          aria-label={`Climate zone for ${row.site.name}`}
                          className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-800 hover:border-amber-300 focus:border-sky-600 focus:bg-white focus:outline-none disabled:opacity-50"
                        >
                          {workbook.climateZones.map((z) => (
                            <option key={z.id} value={z.id}>
                              {z.name}
                            </option>
                          ))}
                        </select>
                      </td>

                      <td className="bg-amber-50/30 px-2 py-1.5">
                        <select
                          value={row.site.restrictionId}
                          disabled={isManual && row.site.manualCutPercent !== undefined}
                          onChange={(e) =>
                            onUpdateSite({
                              ...row.site,
                              restrictionId: e.target.value as RestrictionTierId,
                            })
                          }
                          aria-label={`Restriction tier for ${row.site.name}`}
                          className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-xs text-slate-800 hover:border-amber-300 focus:border-sky-600 focus:bg-white focus:outline-none disabled:opacity-50"
                        >
                          {workbook.restrictionTiers.map((t) => (
                            <option key={t.id} value={t.id}>
                              {t.shortName}
                            </option>
                          ))}
                        </select>
                      </td>

                      {/* Resolved Inputs & Steps 1-6 (Clickable Formula Cells) */}
                      <td
                        onClick={() =>
                          onSelectCell({ siteId: row.site.id, columnKey: 'baseWei' })
                        }
                        className={`cursor-pointer border-l border-slate-200 px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 transition-colors ${cellHighlight(
                          row.site.id,
                          'baseWei'
                        )}`}
                      >
                        {formatNumber(row.baseWei, 1)}
                      </td>

                      <td
                        onClick={() =>
                          onSelectCell({ siteId: row.site.id, columnKey: 'fZone' })
                        }
                        className={`cursor-pointer px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 transition-colors ${cellHighlight(
                          row.site.id,
                          'fZone'
                        )}`}
                      >
                        {formatNumber(row.fZone, 2)}
                      </td>

                      <td
                        onClick={() =>
                          onSelectCell({ siteId: row.site.id, columnKey: 'cutPercent' })
                        }
                        className={`cursor-pointer px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 transition-colors ${cellHighlight(
                          row.site.id,
                          'cutPercent'
                        )}`}
                      >
                        {row.cutPercent}%
                      </td>

                      <td
                        onClick={() =>
                          onSelectCell({ siteId: row.site.id, columnKey: 'actualWei' })
                        }
                        className={`cursor-pointer px-3 py-2.5 text-right font-mono font-medium tabular-nums text-slate-900 transition-colors ${cellHighlight(
                          row.site.id,
                          'actualWei'
                        )}`}
                      >
                        {formatNumber(row.actualWei, 1)}
                      </td>

                      <td
                        onClick={() =>
                          onSelectCell({ siteId: row.site.id, columnKey: 'step1' })
                        }
                        className={`cursor-pointer border-l border-slate-200 px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 transition-colors ${cellHighlight(
                          row.site.id,
                          'step1'
                        )}`}
                      >
                        {formatNumber(row.step1ClimateTarget, 1)}
                      </td>

                      <td
                        onClick={() =>
                          onSelectCell({ siteId: row.site.id, columnKey: 'step2' })
                        }
                        className={`cursor-pointer px-3 py-2.5 text-right font-mono tabular-nums text-slate-700 transition-colors ${cellHighlight(
                          row.site.id,
                          'step2'
                        )}`}
                      >
                        {formatNumber(row.step2Multiplier, 2)}
                      </td>

                      <td
                        onClick={() =>
                          onSelectCell({ siteId: row.site.id, columnKey: 'step3' })
                        }
                        className={`cursor-pointer px-3 py-2.5 text-right font-mono font-medium tabular-nums text-slate-900 transition-colors ${cellHighlight(
                          row.site.id,
                          'step3'
                        )}`}
                      >
                        {formatNumber(row.step3FinalWeiRef, 1)}
                      </td>

                      <td
                        onClick={() =>
                          onSelectCell({ siteId: row.site.id, columnKey: 'step4' })
                        }
                        className={`cursor-pointer px-3 py-2.5 text-right font-mono font-medium tabular-nums text-slate-900 transition-colors ${cellHighlight(
                          row.site.id,
                          'step4'
                        )}`}
                      >
                        {formatNumber(row.step4Ratio, 2)}
                      </td>

                      <td
                        onClick={() =>
                          onSelectCell({ siteId: row.site.id, columnKey: 'step5' })
                        }
                        className={`cursor-pointer px-3 py-2.5 text-right font-mono tabular-nums transition-colors ${
                          row.step5PercentDiff <= 0
                            ? 'text-emerald-700'
                            : 'text-red-700'
                        } ${cellHighlight(row.site.id, 'step5')}`}
                      >
                        {formatSignedPercent(row.step5PercentDiff, 1)}
                      </td>

                      <td
                        onClick={() =>
                          onSelectCell({ siteId: row.site.id, columnKey: 'step6' })
                        }
                        className={`cursor-pointer px-3 py-2.5 text-center transition-colors ${cellHighlight(
                          row.site.id,
                          'step6'
                        )}`}
                      >
                        <span
                          className={`inline-flex w-7 items-center justify-center rounded border py-0.5 font-mono text-xs font-semibold ${gStyle.bg} ${gStyle.text} ${gStyle.border}`}
                        >
                          {row.step6Grade}
                        </span>
                      </td>

                      <td className="px-3 py-2.5 text-right">
                        <div className="flex items-center justify-end gap-1">
                          <button
                            type="button"
                            onClick={() => onEditSiteModal(row.site)}
                            className="rounded p-1.5 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
                            title="Edit site settings"
                            aria-label={`Edit ${row.site.name}`}
                          >
                            <Pencil className="h-3.5 w-3.5" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteSite(row.site.id)}
                            className="rounded p-1.5 text-slate-400 transition-colors hover:bg-red-50 hover:text-red-700"
                            title="Remove site"
                            aria-label={`Remove ${row.site.name}`}
                          >
                            <Trash2 className="h-3.5 w-3.5" />
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Benchmark Comparison Chart & Grade Distribution */}
      {filteredResults.length > 0 && (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
          <div className="rounded-xl border border-slate-200 bg-white p-5 lg:col-span-2">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-sm font-semibold text-slate-900">
                  Actual WEI vs. Final Target (Ratio R)
                </h3>
                <p className="text-xs text-slate-500">
                  Dashed line marks R = 1.00 benchmark compliance threshold.
                </p>
              </div>
              <span className="text-xs font-mono tabular-nums text-slate-500">
                R = Actual ÷ WEI_ref
              </span>
            </div>

            <div className="mt-4 space-y-3">
              {filteredResults.map((r) => {
                const gStyle = getGradeBadgeStyle(r.step6Grade);
                const cappedRatio = Math.min(r.step4Ratio, 2.0);
                const widthPercent = Math.max(4, (cappedRatio / 2.0) * 100);
                return (
                  <div key={r.site.id} className="space-y-1">
                    <div className="flex items-center justify-between gap-3 text-xs">
                      <span className="truncate font-medium text-slate-800">
                        {r.site.name}
                      </span>
                      <span className="shrink-0 font-mono tabular-nums text-slate-600">
                        {formatNumber(r.actualWei, 1)} / {formatNumber(r.step3FinalWeiRef, 1)}{' '}
                        {r.occupancy.activityUnit} · R={formatNumber(r.step4Ratio, 2)} ·{' '}
                        <span className={`font-semibold ${gStyle.text}`}>
                          Grade {r.step6Grade}
                        </span>
                      </span>
                    </div>
                    <div className="relative h-2.5 w-full overflow-hidden rounded-sm bg-slate-100">
                      {/* 1.00 Benchmark line at 50% (since scale is 0 to 2.0) */}
                      <div
                        className="absolute inset-y-0 left-1/2 z-10 w-px border-l border-dashed border-slate-400"
                        aria-hidden="true"
                      />
                      <div
                        className={`h-full rounded-sm transition-all duration-200 ${gStyle.bar}`}
                        style={{ width: `${widthPercent}%` }}
                      />
                    </div>
                  </div>
                );
              })}
            </div>
          </div>

          <div className="rounded-xl border border-slate-200 bg-white p-5">
            <h3 className="text-sm font-semibold text-slate-900">
              A–G Grade Distribution
            </h3>
            <p className="mt-0.5 text-xs text-slate-500">
              Rating breakdown across current view.
            </p>

            <div className="mt-4 divide-y divide-slate-100">
              {workbook.gradeThresholds.map((t) => {
                const count = gradeDistribution[t.grade] || 0;
                const gStyle = getGradeBadgeStyle(t.grade);
                return (
                  <div
                    key={t.grade}
                    className="flex items-center justify-between py-2.5 text-xs"
                  >
                    <div className="flex items-center gap-3 min-w-0">
                      <span
                        className={`inline-flex h-6 w-6 shrink-0 items-center justify-center rounded border font-mono font-semibold ${gStyle.bg} ${gStyle.text} ${gStyle.border}`}
                      >
                        {t.grade}
                      </span>
                      <div className="min-w-0">
                        <p className="truncate font-medium text-slate-800">{t.label}</p>
                        <p className="truncate text-[11px] text-slate-500">
                          {t.description}
                        </p>
                      </div>
                    </div>
                    <span className="ml-2 shrink-0 font-mono text-sm font-semibold tabular-nums text-slate-900">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
    </div>
  );
};
