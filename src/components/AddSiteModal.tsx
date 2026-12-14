import React, { useMemo, useState } from 'react';
import { X } from 'lucide-react';
import {
  ClimateZoneId,
  OccupancyId,
  RestrictionTierId,
  SiteEntry,
  WorkbookState,
} from '../types/waterModel';
import {
  computeClimateZone,
  computeSiteResult,
  formatNumber,
  formatSignedPercent,
  getGradeBadgeStyle,
} from '../utils/waterCalculations';

interface AddSiteModalProps {
  isOpen: boolean;
  onClose: () => void;
  onSave: (site: SiteEntry) => void;
  workbook: WorkbookState;
  editingSite?: SiteEntry | null;
}

export const AddSiteModal: React.FC<AddSiteModalProps> = ({
  isOpen,
  onClose,
  onSave,
  workbook,
  editingSite,
}) => {
  const [name, setName] = useState(editingSite?.name ?? '');
  const [category, setCategory] = useState<'linked' | 'benchmark'>(
    editingSite?.category ?? 'linked'
  );
  const [occupancyId, setOccupancyId] = useState<OccupancyId>(
    editingSite?.occupancyId ?? 'g1'
  );
  const [zoneId, setZoneId] = useState<ClimateZoneId>(
    editingSite?.zoneId ?? 'W3'
  );
  const [restrictionId, setRestrictionId] = useState<RestrictionTierId>(
    editingSite?.restrictionId ?? 'level1'
  );
  const [driverCount, setDriverCount] = useState<string>(
    editingSite ? String(editingSite.activityDriverCount) : '100'
  );
  const [totalUsage, setTotalUsage] = useState<string>(
    editingSite ? String(editingSite.actualTotalUsageLiters) : '7500'
  );
  const [useManualOverrides, setUseManualOverrides] = useState<boolean>(
    editingSite?.useManualOverrides ?? false
  );
  const [manualBaseWei, setManualBaseWei] = useState<string>(
    editingSite?.manualBaseWei !== undefined ? String(editingSite.manualBaseWei) : ''
  );
  const [manualFZone, setManualFZone] = useState<string>(
    editingSite?.manualFZone !== undefined ? String(editingSite.manualFZone) : ''
  );
  const [manualCutPercent, setManualCutPercent] = useState<string>(
    editingSite?.manualCutPercent !== undefined
      ? String(editingSite.manualCutPercent)
      : ''
  );
  const [manualActualWei, setManualActualWei] = useState<string>(
    editingSite?.manualActualWei !== undefined
      ? String(editingSite.manualActualWei)
      : ''
  );
  const [error, setError] = useState<string>('');

  const selectedOccupancy =
    workbook.occupancyStandards.find((o) => o.id === occupancyId) ||
    workbook.occupancyStandards[0];

  const previewResult = useMemo(() => {
    const parsedCount = Number(driverCount) || 0;
    const parsedUsage = Number(totalUsage) || 0;
    const draftSite: SiteEntry = {
      id: editingSite?.id ?? 'preview',
      name: name.trim() || 'New Site',
      category,
      occupancyId,
      activityDriverCount: parsedCount,
      actualTotalUsageLiters: parsedUsage,
      zoneId,
      restrictionId,
      useManualOverrides,
      manualBaseWei:
        useManualOverrides && manualBaseWei !== '' ? Number(manualBaseWei) : undefined,
      manualFZone:
        useManualOverrides && manualFZone !== '' ? Number(manualFZone) : undefined,
      manualCutPercent:
        useManualOverrides && manualCutPercent !== ''
          ? Number(manualCutPercent)
          : undefined,
      manualActualWei:
        useManualOverrides && manualActualWei !== ''
          ? Number(manualActualWei)
          : undefined,
    };

    const computedZones = workbook.climateZones.map((z) =>
      computeClimateZone(z, workbook.climateSettings)
    );
    const zonesMap = new Map(computedZones.map((z) => [z.id, z]));
    return computeSiteResult(draftSite, workbook, zonesMap);
  }, [
    name,
    category,
    occupancyId,
    zoneId,
    restrictionId,
    driverCount,
    totalUsage,
    useManualOverrides,
    manualBaseWei,
    manualFZone,
    manualCutPercent,
    manualActualWei,
    workbook,
    editingSite,
  ]);

  if (!isOpen) return null;

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!name.trim()) {
      setError('Please enter a site or building name.');
      return;
    }
    const parsedCount = Number(driverCount);
    const parsedUsage = Number(totalUsage);
    if (!useManualOverrides && (!Number.isFinite(parsedCount) || parsedCount <= 0)) {
      setError('Activity driver count must be greater than 0.');
      return;
    }
    if (!useManualOverrides && (!Number.isFinite(parsedUsage) || parsedUsage < 0)) {
      setError('Actual total usage must be 0 or greater.');
      return;
    }

    const savedSite: SiteEntry = {
      id: editingSite?.id ?? `site-${Date.now()}`,
      name: name.trim(),
      category,
      occupancyId,
      activityDriverCount: Number.isFinite(parsedCount) && parsedCount > 0 ? parsedCount : 1,
      actualTotalUsageLiters: Number.isFinite(parsedUsage) && parsedUsage >= 0 ? parsedUsage : 0,
      zoneId,
      restrictionId,
      useManualOverrides,
      manualBaseWei:
        useManualOverrides && manualBaseWei !== '' ? Number(manualBaseWei) : undefined,
      manualFZone:
        useManualOverrides && manualFZone !== '' ? Number(manualFZone) : undefined,
      manualCutPercent:
        useManualOverrides && manualCutPercent !== ''
          ? Number(manualCutPercent)
          : undefined,
      manualActualWei:
        useManualOverrides && manualActualWei !== ''
          ? Number(manualActualWei)
          : undefined,
    };

    onSave(savedSite);
    onClose();
  };

  const gradeStyle = getGradeBadgeStyle(previewResult.step6Grade);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4 backdrop-blur-[1px]"
      role="dialog"
      aria-modal="true"
      aria-labelledby="site-modal-title"
    >
      <div className="w-full max-w-2xl rounded-xl border border-slate-200 bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-slate-200 px-6 py-4">
          <div>
            <h2 id="site-modal-title" className="text-base font-semibold text-slate-900">
              {editingSite ? 'Edit Site Parameters' : 'Add Site to Grading Workbook'}
            </h2>
            <p className="mt-0.5 text-xs text-slate-500">
              Configure occupancy, activity driver, DWS climate zone, and restriction tier.
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-2 text-slate-400 transition-colors hover:bg-slate-100 hover:text-slate-700"
            aria-label="Close modal"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="space-y-5 px-6 py-5">
          {error && (
            <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
              {error}
            </div>
          )}

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div className="sm:col-span-2">
              <label className="block text-xs font-medium text-slate-700">
                Site / Building Name
              </label>
              <input
                type="text"
                value={name}
                onChange={(e) => {
                  setName(e.target.value);
                  setError('');
                }}
                placeholder="e.g., Cape Town Logistics Depot"
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/15"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Workbook Section
              </label>
              <select
                value={category}
                onChange={(e) => setCategory(e.target.value as 'linked' | 'benchmark')}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/15"
              >
                <option value="linked">Linked Portfolio (Part C)</option>
                <option value="benchmark">Audit Benchmark (Part B)</option>
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                SANS 10400 Class
              </label>
              <select
                value={occupancyId}
                onChange={(e) => setOccupancyId(e.target.value as OccupancyId)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/15"
              >
                {workbook.occupancyStandards.map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.code}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                DWS Climate Zone
              </label>
              <select
                value={zoneId}
                onChange={(e) => setZoneId(e.target.value as ClimateZoneId)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/15"
              >
                {workbook.climateZones.map((z) => (
                  <option key={z.id} value={z.id}>
                    {z.name} · {z.hub}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Restriction Tier
              </label>
              <select
                value={restrictionId}
                onChange={(e) => setRestrictionId(e.target.value as RestrictionTierId)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 text-sm text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/15"
              >
                {workbook.restrictionTiers.map((r) => (
                  <option key={r.id} value={r.id}>
                    {r.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="block text-xs font-medium text-slate-700">
                Activity Driver Count ({selectedOccupancy.driverLabel})
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={driverCount}
                onChange={(e) => setDriverCount(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/15"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700">
                Actual Total Usage (L/day)
              </label>
              <input
                type="number"
                step="any"
                min="0"
                value={totalUsage}
                onChange={(e) => setTotalUsage(e.target.value)}
                className="mt-1.5 w-full rounded-lg border border-slate-200 bg-white px-3 py-2 font-mono text-sm tabular-nums text-slate-900 focus:border-sky-600 focus:outline-none focus:ring-2 focus:ring-sky-600/15"
              />
            </div>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
            <label className="flex cursor-pointer items-center justify-between gap-3">
              <div>
                <span className="text-xs font-semibold text-slate-900">
                  Direct Cell Overrides (Part B Mode)
                </span>
                <p className="text-xs text-slate-500">
                  Override linked Standards or Climate Zone values directly for manual audit comparisons.
                </p>
              </div>
              <input
                type="checkbox"
                checked={useManualOverrides}
                onChange={(e) => setUseManualOverrides(e.target.checked)}
                className="h-4 w-4 rounded border-slate-300 text-sky-600 focus:ring-sky-600"
              />
            </label>

            {useManualOverrides && (
              <div className="mt-4 grid grid-cols-2 gap-3 border-t border-slate-200 pt-3 sm:grid-cols-4">
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">
                    Base WEI
                  </label>
                  <input
                    type="number"
                    step="any"
                    placeholder={String(selectedOccupancy.baseWei)}
                    value={manualBaseWei}
                    onChange={(e) => setManualBaseWei(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">
                    F_zone
                  </label>
                  <input
                    type="number"
                    step="0.01"
                    placeholder="0.85"
                    value={manualFZone}
                    onChange={(e) => setManualFZone(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">
                    Cut (%)
                  </label>
                  <input
                    type="number"
                    step="any"
                    placeholder="7"
                    value={manualCutPercent}
                    onChange={(e) => setManualCutPercent(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                </div>
                <div>
                  <label className="block text-[11px] font-medium text-slate-600">
                    Actual WEI
                  </label>
                  <input
                    type="number"
                    step="any"
                    placeholder={formatNumber(previewResult.actualWei, 1)}
                    value={manualActualWei}
                    onChange={(e) => setManualActualWei(e.target.value)}
                    className="mt-1 w-full rounded-md border border-slate-200 bg-white px-2.5 py-1.5 font-mono text-xs tabular-nums"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Live Calculation Preview */}
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-lg border border-slate-200 bg-slate-50/70 px-4 py-3">
            <div className="flex flex-wrap items-center gap-6 text-xs">
              <div>
                <span className="block text-slate-500">Actual WEI</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {formatNumber(previewResult.actualWei, 1)} {selectedOccupancy.activityUnit}
                </span>
              </div>
              <div>
                <span className="block text-slate-500">Final WEI_ref (Step 3)</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {formatNumber(previewResult.step3FinalWeiRef, 1)} {selectedOccupancy.activityUnit}
                </span>
              </div>
              <div>
                <span className="block text-slate-500">Ratio / Diff</span>
                <span className="font-mono font-semibold tabular-nums text-slate-900">
                  {formatNumber(previewResult.step4Ratio, 2)} (
                  {formatSignedPercent(previewResult.step5PercentDiff, 1)})
                </span>
              </div>
            </div>
            <div
              className={`flex items-center gap-2 rounded-md border px-3 py-1.5 text-xs font-semibold ${gradeStyle.bg} ${gradeStyle.text} ${gradeStyle.border}`}
            >
              <span className="font-mono text-sm">Grade {previewResult.step6Grade}</span>
              <span className="font-normal">· {previewResult.gradeMeta.label}</span>
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 border-t border-slate-200 pt-4">
            <button
              type="button"
              onClick={onClose}
              className="rounded-lg border border-slate-200 bg-white px-4 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              Cancel
            </button>
            <button
              type="submit"
              className="rounded-lg bg-sky-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-sky-800 whitespace-nowrap shrink-0"
            >
              {editingSite ? 'Save Changes' : 'Add Site'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};
