export type GradeLetter = 'A' | 'B' | 'C' | 'D' | 'E' | 'F' | 'G';

export type OccupancyId =
  | 'd1_d2'
  | 'h1_h3'
  | 'a1_a2'
  | 'g1'
  | 'f1_f2'
  | 'e1_e2';

export type ClimateZoneId = 'W1' | 'W2' | 'W3' | 'W4' | 'W5';

export type RestrictionTierId = 'none' | 'level1' | 'level2' | 'level3';

export type SiteCategory = 'benchmark' | 'linked';

export interface OccupancyStandard {
  id: OccupancyId;
  code: string;
  shortLabel: string;
  driverLabel: string;
  activityUnit: string;
  baseWei: number;
  source: string;
}

export interface RestrictionTier {
  id: RestrictionTierId;
  name: string;
  shortName: string;
  cutPercent: number;
  regulatoryBasis: string;
}

export interface ClimateZone {
  id: ClimateZoneId;
  name: string;
  hub: string;
  mapMm: number;
}

export interface ClimateModelSettings {
  referenceRainfallMm: number;
  minFZone: number;
  maxFZone: number;
}

export interface GradeThreshold {
  grade: GradeLetter;
  maxRatio: number | null; // null means > previous max (Infinity)
  label: string;
  description: string;
}

export interface SiteEntry {
  id: string;
  name: string;
  category: SiteCategory;
  occupancyId: OccupancyId;
  activityDriverCount: number;
  actualTotalUsageLiters: number;
  zoneId: ClimateZoneId;
  restrictionId: RestrictionTierId;
  // Optional direct-input overrides (mirroring Part B manual inputs)
  useManualOverrides: boolean;
  manualBaseWei?: number;
  manualFZone?: number;
  manualCutPercent?: number;
  manualActualWei?: number;
}

export interface ComputedClimateZone extends ClimateZone {
  rawRatio: number;
  boundedFZone: number;
  isClampedLow: boolean;
  isClampedHigh: boolean;
}

export interface ComputedSiteResult {
  site: SiteEntry;
  occupancy: OccupancyStandard;
  zone: ComputedClimateZone;
  restriction: RestrictionTier;
  // Inputs resolved (either linked or manual override)
  baseWei: number;
  fZone: number;
  cutPercent: number;
  actualWei: number;
  // Step-by-step Excel pipeline
  step1ClimateTarget: number; // Base * F_zone
  step2Multiplier: number; // 1 - R_rest
  step3FinalWeiRef: number; // Step 1 * Step 2
  step4Ratio: number; // Actual / WEI_ref
  step5PercentDiff: number; // (Ratio - 1) * 100
  step6Grade: GradeLetter;
  gradeMeta: GradeThreshold;
}

export interface WorkbookState {
  occupancyStandards: OccupancyStandard[];
  restrictionTiers: RestrictionTier[];
  climateZones: ClimateZone[];
  climateSettings: ClimateModelSettings;
  gradeThresholds: GradeThreshold[];
  sites: SiteEntry[];
}

export type ActiveFormulaCell = {
  siteId: string;
  columnKey:
    | 'actualWei'
    | 'baseWei'
    | 'fZone'
    | 'cutPercent'
    | 'step1'
    | 'step2'
    | 'step3'
    | 'step4'
    | 'step5'
    | 'step6';
};
