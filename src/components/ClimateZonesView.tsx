import React from 'react';
import {
  ClimateModelSettings,
  ClimateZone,
  ComputedClimateZone,
  OccupancyStandard,
} from '../types/waterModel';
import { formatNumber } from '../utils/waterCalculations';

interface ClimateZonesViewProps {
  computedZones: ComputedClimateZone[];
  settings: ClimateModelSettings;
  occupancyStandards: OccupancyStandard[];
  onUpdateZone: (zone: ClimateZone) => void;
  onUpdateSettings: (settings: ClimateModelSettings) => void;
}

export const ClimateZonesView: React.FC<ClimateZonesViewProps> = ({
  computedZones,
  settings,
  occupancyStandards,
  onUpdateZone,
  onUpdateSettings,
}) => {
  return (
    <div className="space-y-6">
      {/* Global Reference Rainfall & Bounds */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="border-b border-slate-100 pb-3">
          <h2 className="text-sm font-semibold text-slate-900">
            Part A: How F_zone is Calculated (One Step Per Row)
          </h2>
          <p className="mt-0.5 text-xs text-slate-500">
            Edit regional rainfall MAP (SAWS / WRC) or the reference baseline below. Every linked site updates automatically.
          </p>
        </div>

        <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
            <label className="block text-xs font-medium text-slate-600">
              Reference Rainfall Standard (mm/yr)
            </label>
            <input
              type="number"
              min="1"
              step="1"
              value={settings.referenceRainfallMm}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (Number.isFinite(v) && v > 0) {
                  onUpdateSettings({ ...settings, referenceRainfallMm: v });
                }
              }}
              className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 font-mono text-sm font-semibold tabular-nums text-slate-900 focus:border-sky-600 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Workbook standard: 750 mm/yr
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
            <label className="block text-xs font-medium text-slate-600">
              Lower Bound (Min F_zone)
            </label>
            <input
              type="number"
              min="0.1"
              max={settings.maxFZone}
              step="0.05"
              value={settings.minFZone}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (Number.isFinite(v) && v > 0 && v <= settings.maxFZone) {
                  onUpdateSettings({ ...settings, minFZone: v });
                }
              }}
              className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 font-mono text-sm font-semibold tabular-nums text-slate-900 focus:border-sky-600 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Protects arid zones from excessive target cuts
            </p>
          </div>

          <div className="rounded-lg border border-slate-200 bg-slate-50/60 p-3.5">
            <label className="block text-xs font-medium text-slate-600">
              Upper Bound (Max F_zone)
            </label>
            <input
              type="number"
              min={settings.minFZone}
              max="2.0"
              step="0.05"
              value={settings.maxFZone}
              onChange={(e) => {
                const v = parseFloat(e.target.value);
                if (Number.isFinite(v) && v >= settings.minFZone) {
                  onUpdateSettings({ ...settings, maxFZone: v });
                }
              }}
              className="mt-1.5 w-full rounded-md border border-slate-200 bg-white px-3 py-1.5 font-mono text-sm font-semibold tabular-nums text-slate-900 focus:border-sky-600 focus:outline-none"
            />
            <p className="mt-1 text-[11px] text-slate-500">
              Caps high-rainfall allowance (default 1.05)
            </p>
          </div>
        </div>

        {/* Excel Part A Step-by-Row Matrix */}
        <div className="mt-6 overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-700">
                <th className="min-w-[210px] px-4 py-3">Step</th>
                <th className="min-w-[160px] px-4 py-3">Formula / Basis</th>
                {computedZones.map((z) => (
                  <th key={z.id} className="min-w-[140px] px-4 py-3 text-right">
                    {z.name}
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              <tr>
                <td className="px-4 py-2.5 font-medium text-slate-900">
                  Representative Hub (DWS System)
                </td>
                <td className="px-4 py-2.5 text-slate-500">DWS Oct 2026 Dam Map</td>
                {computedZones.map((z) => (
                  <td key={z.id} className="px-4 py-2.5 text-right text-slate-800">
                    <input
                      type="text"
                      value={z.hub}
                      onChange={(e) =>
                        onUpdateZone({
                          id: z.id,
                          name: z.name,
                          hub: e.target.value,
                          mapMm: z.mapMm,
                        })
                      }
                      aria-label={`Hub name for ${z.name}`}
                      className="w-full rounded border border-transparent bg-transparent px-1.5 py-1 text-right text-xs text-slate-800 hover:border-slate-200 focus:border-sky-600 focus:bg-white focus:outline-none"
                    />
                  </td>
                ))}
              </tr>

              <tr className="bg-amber-50/35">
                <td className="px-4 py-2.5 font-medium text-slate-900">
                  1. Regional Rainfall MAP (mm/yr)
                </td>
                <td className="px-4 py-2.5 text-slate-500">Input (SAWS / WRC)</td>
                {computedZones.map((z) => (
                  <td key={z.id} className="px-4 py-2 text-right">
                    <input
                      type="number"
                      min="1"
                      step="1"
                      value={z.mapMm}
                      onChange={(e) => {
                        const val = parseFloat(e.target.value);
                        if (Number.isFinite(val) && val >= 0) {
                          onUpdateZone({
                            id: z.id,
                            name: z.name,
                            hub: z.hub,
                            mapMm: val,
                          });
                        }
                      }}
                      aria-label={`Regional rainfall for ${z.name}`}
                      className="w-24 rounded border border-amber-200 bg-white px-2 py-1 text-right font-mono font-medium tabular-nums text-slate-900 focus:border-sky-600 focus:outline-none"
                    />
                  </td>
                ))}
              </tr>

              <tr>
                <td className="px-4 py-2.5 font-medium text-slate-900">
                  2. Reference Rainfall (mm/yr)
                </td>
                <td className="px-4 py-2.5 text-slate-500">
                  Standard baseline ({settings.referenceRainfallMm} mm/yr)
                </td>
                {computedZones.map((z) => (
                  <td
                    key={z.id}
                    className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-600"
                  >
                    {settings.referenceRainfallMm}
                  </td>
                ))}
              </tr>

              <tr>
                <td className="px-4 py-2.5 font-medium text-slate-900">
                  3. Raw Ratio (MAP ÷ {settings.referenceRainfallMm})
                </td>
                <td className="px-4 py-2.5 font-mono text-slate-500">
                  = Row 1 ÷ Row 2
                </td>
                {computedZones.map((z) => (
                  <td
                    key={z.id}
                    className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700"
                  >
                    {formatNumber(z.rawRatio, 2)}
                  </td>
                ))}
              </tr>

              <tr className="bg-sky-50/40">
                <td className="px-4 py-3 font-semibold text-slate-900">
                  4. Bounded F_zone [{settings.minFZone.toFixed(2)} to{' '}
                  {settings.maxFZone.toFixed(2)}]
                </td>
                <td className="px-4 py-3 font-mono text-slate-600">
                  = CLAMP(Raw, Min, Max)
                </td>
                {computedZones.map((z) => (
                  <td
                    key={z.id}
                    className="px-4 py-3 text-right font-mono font-semibold tabular-nums text-sky-800"
                  >
                    <span>{formatNumber(z.boundedFZone, 2)}</span>
                    {(z.isClampedHigh || z.isClampedLow) && (
                      <span className="block text-[10px] font-normal text-slate-500">
                        {z.isClampedHigh ? 'Capped at max' : 'Floored at min'}
                      </span>
                    )}
                  </td>
                ))}
              </tr>
            </tbody>
          </table>
        </div>
      </div>

      {/* Climate-Adjusted Reference Matrix (Rows 4-7 of Workbook) */}
      <div className="rounded-xl border border-slate-200 bg-white p-5">
        <div className="border-b border-slate-100 pb-3">
          <h3 className="text-sm font-semibold text-slate-900">
            Climate-Adjusted Occupancy Targets (WEI_base × F_zone)
          </h3>
          <p className="mt-0.5 text-xs text-slate-500">
            Derived directly from the Regulations Control Table and Bounded F_zone values above (before municipal restrictions).
          </p>
        </div>

        <div className="mt-4 overflow-x-auto rounded-lg border border-slate-200">
          <table className="w-full border-collapse text-left text-xs">
            <thead>
              <tr className="border-b border-slate-200 bg-slate-50 font-semibold text-slate-700">
                <th className="min-w-[230px] px-4 py-3">SANS 10400 Occupancy Class</th>
                <th className="px-4 py-3">Unit</th>
                <th className="px-4 py-3 text-right">Base (WEI_base)</th>
                {computedZones.map((z) => (
                  <th key={z.id} className="px-4 py-3 text-right">
                    {z.name} ({formatNumber(z.boundedFZone, 2)})
                  </th>
                ))}
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-200">
              {occupancyStandards.map((occ) => (
                <tr key={occ.id} className="hover:bg-slate-50/70">
                  <td className="px-4 py-2.5 font-medium text-slate-900">
                    {occ.code}
                  </td>
                  <td className="px-4 py-2.5 text-slate-500">{occ.activityUnit}</td>
                  <td className="px-4 py-2.5 text-right font-mono font-semibold tabular-nums text-slate-900">
                    {formatNumber(occ.baseWei, 1)}
                  </td>
                  {computedZones.map((z) => (
                    <td
                      key={z.id}
                      className="px-4 py-2.5 text-right font-mono tabular-nums text-slate-700"
                    >
                      {formatNumber(occ.baseWei * z.boundedFZone, 1)}
                    </td>
                  ))}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};
