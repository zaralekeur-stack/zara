import {
  ActiveFormulaCell,
  ClimateModelSettings,
  ClimateZone,
  ComputedClimateZone,
  ComputedSiteResult,
  GradeLetter,
  GradeThreshold,
  SiteEntry,
  WorkbookState,
} from '../types/waterModel';

/**
 * Excel-style round half away from zero to match spreadsheet cell formatting.
 */
export function roundExcel(value: number, decimals: number): number {
  if (!Number.isFinite(value)) return 0;
  const factor = Math.pow(10, decimals);
  const sign = value < 0 ? -1 : 1;
  return (sign * Math.round(Math.abs(value) * factor + 1e-12)) / factor;
}

export function formatNumber(value: number, decimals = 1): string {
  const rounded = roundExcel(value, decimals);
  return rounded.toLocaleString('en-US', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

export function formatSignedPercent(value: number, decimals = 1): string {
  const rounded = roundExcel(value, decimals);
  const prefix = rounded > 0 ? '+' : '';
  return `${prefix}${rounded.toFixed(decimals)}%`;
}

export function computeClimateZone(
  zone: ClimateZone,
  settings: ClimateModelSettings
): ComputedClimateZone {
  const safeRef = settings.referenceRainfallMm > 0 ? settings.referenceRainfallMm : 750;
  const rawRatio = zone.mapMm / safeRef;
  const boundedFZone = Math.min(
    settings.maxFZone,
    Math.max(settings.minFZone, rawRatio)
  );
  return {
    ...zone,
    rawRatio,
    boundedFZone,
    isClampedLow: rawRatio < settings.minFZone,
    isClampedHigh: rawRatio > settings.maxFZone,
  };
}

export function determineGrade(
  ratio: number,
  thresholds: GradeThreshold[]
): GradeThreshold {
  for (const t of thresholds) {
    if (t.maxRatio === null || ratio <= t.maxRatio) {
      return t;
    }
  }
  return thresholds[thresholds.length - 1];
}

export function computeSiteResult(
  site: SiteEntry,
  workbook: WorkbookState,
  computedZonesMap: Map<string, ComputedClimateZone>
): ComputedSiteResult {
  const occupancy =
    workbook.occupancyStandards.find((o) => o.id === site.occupancyId) ||
    workbook.occupancyStandards[0];
  const zone =
    computedZonesMap.get(site.zoneId) ||
    computeClimateZone(workbook.climateZones[0], workbook.climateSettings);
  const restriction =
    workbook.restrictionTiers.find((r) => r.id === site.restrictionId) ||
    workbook.restrictionTiers[0];

  const linkedActualWei =
    site.activityDriverCount > 0
      ? site.actualTotalUsageLiters / site.activityDriverCount
      : 0;

  const baseWei =
    site.useManualOverrides && site.manualBaseWei !== undefined
      ? site.manualBaseWei
      : occupancy.baseWei;

  const fZone =
    site.useManualOverrides && site.manualFZone !== undefined
      ? site.manualFZone
      : zone.boundedFZone;

  const cutPercent =
    site.useManualOverrides && site.manualCutPercent !== undefined
      ? site.manualCutPercent
      : restriction.cutPercent;

  const actualWei =
    site.useManualOverrides && site.manualActualWei !== undefined
      ? site.manualActualWei
      : linkedActualWei;

  const step1ClimateTarget = baseWei * fZone;
  const step2Multiplier = 1 - cutPercent / 100;
  const step3FinalWeiRef = step1ClimateTarget * step2Multiplier;
  const step4Ratio = step3FinalWeiRef > 0 ? actualWei / step3FinalWeiRef : 0;
  const step5PercentDiff = (step4Ratio - 1) * 100;
  const gradeMeta = determineGrade(step4Ratio, workbook.gradeThresholds);

  return {
    site,
    occupancy,
    zone,
    restriction,
    baseWei,
    fZone,
    cutPercent,
    actualWei,
    step1ClimateTarget,
    step2Multiplier,
    step3FinalWeiRef,
    step4Ratio,
    step5PercentDiff,
    step6Grade: gradeMeta.grade,
    gradeMeta,
  };
}

export function computeAllResults(workbook: WorkbookState): {
  computedZones: ComputedClimateZone[];
  results: ComputedSiteResult[];
} {
  const computedZones = workbook.climateZones.map((z) =>
    computeClimateZone(z, workbook.climateSettings)
  );
  const zonesMap = new Map(computedZones.map((z) => [z.id, z]));
  const results = workbook.sites.map((site) =>
    computeSiteResult(site, workbook, zonesMap)
  );
  return { computedZones, results };
}

export interface FormulaExplanation {
  title: string;
  formulaTemplate: string;
  substitution: string;
  resultText: string;
  sourceNote: string;
}

export function explainFormulaCell(
  result: ComputedSiteResult,
  columnKey: ActiveFormulaCell['columnKey']
): FormulaExplanation {
  const unit = result.occupancy.activityUnit;
  const isManual = result.site.useManualOverrides;

  switch (columnKey) {
    case 'actualWei':
      if (isManual && result.site.manualActualWei !== undefined) {
        return {
          title: 'Actual Usage (Direct WEI Input)',
          formulaTemplate: '= Direct Actual WEI Input',
          substitution: `${formatNumber(result.actualWei, 1)} ${unit}`,
          resultText: `${formatNumber(result.actualWei, 1)} ${unit}`,
          sourceNote: 'Entered as a direct Part B cell value',
        };
      }
      return {
        title: 'Actual WEI',
        formulaTemplate: '= Actual Total Usage (L/day) ÷ Activity Driver Count',
        substitution: `= ${result.site.actualTotalUsageLiters.toLocaleString('en-US', { maximumFractionDigits: 1 })} ÷ ${result.site.activityDriverCount.toLocaleString('en-US')}`,
        resultText: `${formatNumber(result.actualWei, 1)} ${unit} (exact ${result.actualWei.toFixed(4)})`,
        sourceNote: `Driver unit: ${result.occupancy.driverLabel}`,
      };
    case 'baseWei':
      return {
        title: 'Base Standard (WEI_base)',
        formulaTemplate: isManual
          ? '= Direct Standard Base Input'
          : '= VLOOKUP(Occupancy Class, Regulations Table)',
        substitution: isManual
          ? `Direct input: ${formatNumber(result.baseWei, 1)}`
          : `${result.occupancy.code} → ${formatNumber(result.baseWei, 1)} ${unit}`,
        resultText: `${formatNumber(result.baseWei, 1)} ${unit}`,
        sourceNote: `Source: ${result.occupancy.source}`,
      };
    case 'fZone':
      return {
        title: 'Zone Factor (F_zone)',
        formulaTemplate: isManual
          ? '= Direct Zone Factor Input'
          : '= BOUND(MAP ÷ Reference Rainfall, [Min, Max])',
        substitution: isManual
          ? `Direct input: ${result.fZone.toFixed(2)}`
          : `= BOUND(${result.zone.mapMm} ÷ 750 = ${result.zone.rawRatio.toFixed(3)}, [0.75, 1.05])`,
        resultText: `${formatNumber(result.fZone, 2)} (${result.zone.name} · ${result.zone.hub})`,
        sourceNote: isManual
          ? 'Manual Part B override'
          : `Unrounded factor: ${result.fZone.toFixed(6)}`,
      };
    case 'cutPercent':
      return {
        title: 'Restriction Cut (R_rest)',
        formulaTemplate: isManual
          ? '= Direct Restriction Cut Input'
          : '= VLOOKUP(Restriction Tier, Municipal Tiers Table)',
        substitution: isManual
          ? `Direct input: ${result.cutPercent}%`
          : `${result.restriction.name} → ${result.cutPercent}%`,
        resultText: `${result.cutPercent}%`,
        sourceNote: `Basis: ${result.restriction.regulatoryBasis}`,
      };
    case 'step1':
      return {
        title: 'Step 1: Climate Target',
        formulaTemplate: '= Base Standard × F_zone',
        substitution: `= ${formatNumber(result.baseWei, 1)} × ${result.fZone.toFixed(4)}`,
        resultText: `${formatNumber(result.step1ClimateTarget, 1)} ${unit} (exact ${result.step1ClimateTarget.toFixed(4)})`,
        sourceNote: 'Adjusts national SANS baseline for regional rainfall',
      };
    case 'step2':
      return {
        title: 'Step 2: Multiplier',
        formulaTemplate: '= 1 - R_rest',
        substitution: `= 1 - (${result.cutPercent}% = ${(result.cutPercent / 100).toFixed(2)})`,
        resultText: `${formatNumber(result.step2Multiplier, 2)}`,
        sourceNote: 'Applies municipal drought curtailment factor',
      };
    case 'step3':
      return {
        title: 'Step 3: Final WEI_ref',
        formulaTemplate: '= Step 1 (Climate Target) × Step 2 (Multiplier)',
        substitution: `= ${formatNumber(result.step1ClimateTarget, 1)} × ${formatNumber(result.step2Multiplier, 2)}`,
        resultText: `${formatNumber(result.step3FinalWeiRef, 1)} ${unit} (exact ${result.step3FinalWeiRef.toFixed(4)})`,
        sourceNote: 'Final climate- and restriction-adjusted benchmark target',
      };
    case 'step4':
      return {
        title: 'Step 4: Ratio (R)',
        formulaTemplate: '= Actual WEI ÷ Step 3 (Final WEI_ref)',
        substitution: `= ${result.actualWei.toFixed(3)} ÷ ${result.step3FinalWeiRef.toFixed(3)}`,
        resultText: `${formatNumber(result.step4Ratio, 2)}`,
        sourceNote: 'Values < 1.00 outperform the benchmark target',
      };
    case 'step5':
      return {
        title: 'Step 5: % Diff',
        formulaTemplate: '= Step 4 (Ratio) - 1',
        substitution: `= ${result.step4Ratio.toFixed(4)} - 1`,
        resultText: formatSignedPercent(result.step5PercentDiff, 1),
        sourceNote: 'Negative % means water saved vs. benchmark target',
      };
    case 'step6':
      return {
        title: 'Step 6: Grade (A–G Rating)',
        formulaTemplate: '= GRADE_LOOKUP(Step 4 Ratio)',
        substitution: `Ratio ${formatNumber(result.step4Ratio, 2)} → ${result.gradeMeta.description}`,
        resultText: `Grade ${result.step6Grade} (${result.gradeMeta.label})`,
        sourceNote: 'A = Best efficiency · D = Baseline · G = Critical over-use',
      };
  }
}

export function getGradeBadgeStyle(grade: GradeLetter): {
  bg: string;
  text: string;
  border: string;
  bar: string;
} {
  switch (grade) {
    case 'A':
      return {
        bg: 'bg-emerald-50',
        text: 'text-emerald-800',
        border: 'border-emerald-200',
        bar: 'bg-emerald-600',
      };
    case 'B':
      return {
        bg: 'bg-teal-50',
        text: 'text-teal-800',
        border: 'border-teal-200',
        bar: 'bg-teal-600',
      };
    case 'C':
      return {
        bg: 'bg-sky-50',
        text: 'text-sky-800',
        border: 'border-sky-200',
        bar: 'bg-sky-600',
      };
    case 'D':
      return {
        bg: 'bg-amber-50',
        text: 'text-amber-800',
        border: 'border-amber-200',
        bar: 'bg-amber-500',
      };
    case 'E':
      return {
        bg: 'bg-orange-50',
        text: 'text-orange-800',
        border: 'border-orange-200',
        bar: 'bg-orange-500',
      };
    case 'F':
      return {
        bg: 'bg-rose-50',
        text: 'text-rose-800',
        border: 'border-rose-200',
        bar: 'bg-rose-600',
      };
    case 'G':
      return {
        bg: 'bg-red-50',
        text: 'text-red-800',
        border: 'border-red-200',
        bar: 'bg-red-600',
      };
  }
}

export function exportWorkbookToCsv(results: ComputedSiteResult[]): string {
  const headers = [
    'Site Name',
    'Mode',
    'Occupancy Class',
    'Activity Driver Count',
    'Activity Unit',
    'Actual Total Usage (L/day)',
    'Climate Zone',
    'Restriction Tier',
    'Base Standard (WEI_base)',
    'Zone Factor (F_zone)',
    'Restriction Cut (%)',
    'Actual WEI',
    'Step 1: Climate Target',
    'Step 2: Multiplier',
    'Step 3: Final WEI_ref',
    'Step 4: Ratio (R)',
    'Step 5: % Diff',
    'Step 6: Grade',
  ];

  const escapeCell = (val: string | number) => {
    const str = String(val);
    if (str.includes(',') || str.includes('"') || str.includes('\n')) {
      return `"${str.replace(/"/g, '""')}"`;
    }
    return str;
  };

  const rows = results.map((r) => [
    r.site.name,
    r.site.useManualOverrides ? 'Direct Input (Part B)' : 'Linked (Part C)',
    r.occupancy.code,
    r.site.activityDriverCount,
    r.occupancy.activityUnit,
    r.site.actualTotalUsageLiters.toFixed(1),
    `${r.zone.name} (${r.zone.hub})`,
    r.restriction.name,
    roundExcel(r.baseWei, 1).toFixed(1),
    roundExcel(r.fZone, 2).toFixed(2),
    `${r.cutPercent}%`,
    roundExcel(r.actualWei, 1).toFixed(1),
    roundExcel(r.step1ClimateTarget, 1).toFixed(1),
    roundExcel(r.step2Multiplier, 2).toFixed(2),
    roundExcel(r.step3FinalWeiRef, 1).toFixed(1),
    roundExcel(r.step4Ratio, 2).toFixed(2),
    formatSignedPercent(r.step5PercentDiff, 1),
    r.step6Grade,
  ]);

  return [headers, ...rows]
    .map((row) => row.map(escapeCell).join(','))
    .join('\n');
}
