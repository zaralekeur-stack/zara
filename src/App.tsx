import { useEffect, useMemo, useState } from 'react';
import {
  Calculator,
  CloudRain,
  Download,
  Menu,
  Plus,
  RotateCcw,
  SlidersHorizontal,
  Table2,
  X,
} from 'lucide-react';
import { DEFAULT_WORKBOOK } from './data/defaultWorkbook';
import {
  ActiveFormulaCell,
  ClimateModelSettings,
  ClimateZone,
  GradeThreshold,
  OccupancyStandard,
  RestrictionTier,
  SiteEntry,
  WorkbookState,
} from './types/waterModel';
import { computeAllResults, exportWorkbookToCsv } from './utils/waterCalculations';
import { GradingWorkbench } from './components/GradingWorkbench';
import { StepInspectorView } from './components/StepInspectorView';
import { ClimateZonesView } from './components/ClimateZonesView';
import { RegulationsView } from './components/RegulationsView';
import { AddSiteModal } from './components/AddSiteModal';

type WorkbookTab = 'workbench' | 'inspector' | 'climate' | 'regulations';

const STORAGE_KEY = 'water_efficiency_grading_workbook_v1';

function loadInitialWorkbook(): WorkbookState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) as WorkbookState;
      if (
        parsed &&
        Array.isArray(parsed.sites) &&
        Array.isArray(parsed.occupancyStandards) &&
        Array.isArray(parsed.climateZones)
      ) {
        return parsed;
      }
    }
  } catch {
    // Fallback to default workbook if localStorage is unavailable or malformed
  }
  return DEFAULT_WORKBOOK;
}

export default function App() {
  const [workbook, setWorkbook] = useState<WorkbookState>(loadInitialWorkbook);
  const [activeTab, setActiveTab] = useState<WorkbookTab>('workbench');
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const [activeCell, setActiveCell] = useState<ActiveFormulaCell>({
    siteId: workbook.sites[0]?.id ?? 'bench-deli',
    columnKey: 'step3',
  });
  const [inspectedSiteId, setInspectedSiteId] = useState<string>(
    workbook.sites[3]?.id ?? workbook.sites[0]?.id ?? ''
  );

  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingSite, setEditingSite] = useState<SiteEntry | null>(null);
  const [confirmReset, setConfirmReset] = useState(false);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(workbook));
    } catch {
      // Ignore storage quota errors
    }
  }, [workbook]);

  const { computedZones, results } = useMemo(
    () => computeAllResults(workbook),
    [workbook]
  );

  const handleUpdateSite = (updatedSite: SiteEntry) => {
    setWorkbook((prev) => ({
      ...prev,
      sites: prev.sites.map((s) => (s.id === updatedSite.id ? updatedSite : s)),
    }));
  };

  const handleSaveSiteFromModal = (savedSite: SiteEntry) => {
    setWorkbook((prev) => {
      const exists = prev.sites.some((s) => s.id === savedSite.id);
      if (exists) {
        return {
          ...prev,
          sites: prev.sites.map((s) => (s.id === savedSite.id ? savedSite : s)),
        };
      }
      return {
        ...prev,
        sites: [...prev.sites, savedSite],
      };
    });
    setActiveCell({ siteId: savedSite.id, columnKey: 'step6' });
    setInspectedSiteId(savedSite.id);
  };

  const handleDeleteSite = (siteId: string) => {
    setWorkbook((prev) => {
      const nextSites = prev.sites.filter((s) => s.id !== siteId);
      return { ...prev, sites: nextSites };
    });
  };

  const handleUpdateZone = (updatedZone: ClimateZone) => {
    setWorkbook((prev) => ({
      ...prev,
      climateZones: prev.climateZones.map((z) =>
        z.id === updatedZone.id ? updatedZone : z
      ),
    }));
  };

  const handleUpdateClimateSettings = (settings: ClimateModelSettings) => {
    setWorkbook((prev) => ({
      ...prev,
      climateSettings: settings,
    }));
  };

  const handleUpdateOccupancy = (updated: OccupancyStandard) => {
    setWorkbook((prev) => ({
      ...prev,
      occupancyStandards: prev.occupancyStandards.map((o) =>
        o.id === updated.id ? updated : o
      ),
    }));
  };

  const handleUpdateRestriction = (updated: RestrictionTier) => {
    setWorkbook((prev) => ({
      ...prev,
      restrictionTiers: prev.restrictionTiers.map((t) =>
        t.id === updated.id ? updated : t
      ),
    }));
  };

  const handleUpdateGradeThreshold = (updated: GradeThreshold) => {
    setWorkbook((prev) => ({
      ...prev,
      gradeThresholds: prev.gradeThresholds.map((g) =>
        g.grade === updated.grade ? updated : g
      ),
    }));
  };

  const handleExportCsv = () => {
    const csvContent = exportWorkbookToCsv(results);
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = 'water_efficiency_grading_export.csv';
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleResetWorkbook = () => {
    if (!confirmReset) {
      setConfirmReset(true);
      setTimeout(() => setConfirmReset(false), 3500);
      return;
    }
    setWorkbook(DEFAULT_WORKBOOK);
    setConfirmReset(false);
    setActiveCell({
      siteId: DEFAULT_WORKBOOK.sites[0].id,
      columnKey: 'step3',
    });
    setInspectedSiteId(DEFAULT_WORKBOOK.sites[3].id);
  };

  const navItems: {
    id: WorkbookTab;
    label: string;
    subtitle: string;
    icon: typeof Table2;
  }[] = [
    {
      id: 'workbench',
      label: 'Grading Workbench',
      subtitle: 'Part B & C site grading',
      icon: Table2,
    },
    {
      id: 'inspector',
      label: 'Step-by-Step Math',
      subtitle: '6-step site calculator',
      icon: Calculator,
    },
    {
      id: 'climate',
      label: 'Climate Zones',
      subtitle: 'Part A F_zone & matrix',
      icon: CloudRain,
    },
    {
      id: 'regulations',
      label: 'Regulations & Tiers',
      subtitle: 'SANS 10400 & R_rest',
      icon: SlidersHorizontal,
    },
  ];

  const activeMeta = navItems.find((item) => item.id === activeTab) ?? navItems[0];

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900 lg:flex">
      {/* Mobile Sidebar Backdrop */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 z-30 bg-slate-900/30 lg:hidden"
          onClick={() => setMobileMenuOpen(false)}
          aria-hidden="true"
        />
      )}

      {/* Left Workspace Sidebar */}
      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-64 shrink-0 flex-col border-r border-slate-200 bg-white transition-transform duration-200 lg:static lg:translate-x-0 ${
          mobileMenuOpen ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex h-16 items-center justify-between border-b border-slate-200 px-5">
          <span className="text-sm font-bold tracking-tight text-slate-900 whitespace-nowrap shrink-0">
            Water Grading Model
          </span>
          <button
            type="button"
            onClick={() => setMobileMenuOpen(false)}
            className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 lg:hidden"
            aria-label="Close navigation"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <nav className="flex-1 space-y-1 p-3" aria-label="Workbook sections">
          {navItems.map((item) => {
            const Icon = item.icon;
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => {
                  setActiveTab(item.id);
                  setMobileMenuOpen(false);
                }}
                className={`flex w-full items-center gap-3 rounded-lg px-3 py-2.5 text-left transition-colors ${
                  isActive
                    ? 'bg-sky-50 text-sky-900'
                    : 'text-slate-600 hover:bg-slate-50 hover:text-slate-900'
                }`}
              >
                <Icon
                  className={`h-4 w-4 shrink-0 ${
                    isActive ? 'text-sky-700' : 'text-slate-400'
                  }`}
                />
                <div className="min-w-0">
                  <div className="truncate text-xs font-semibold">{item.label}</div>
                  <div className="truncate text-[11px] text-slate-500">
                    {item.subtitle}
                  </div>
                </div>
              </button>
            );
          })}
        </nav>

        <div className="border-t border-slate-200 p-4">
          <div className="space-y-2">
            <button
              type="button"
              onClick={handleExportCsv}
              className="flex w-full items-center justify-center gap-2 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 transition-colors hover:bg-slate-50 whitespace-nowrap shrink-0"
            >
              <Download className="h-3.5 w-3.5" />
              Export CSV
            </button>
            <button
              type="button"
              onClick={handleResetWorkbook}
              className={`flex w-full items-center justify-center gap-2 rounded-lg border px-3 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                confirmReset
                  ? 'border-red-300 bg-red-50 text-red-800 hover:bg-red-100'
                  : 'border-slate-200 bg-white text-slate-600 hover:bg-slate-50'
              }`}
            >
              <RotateCcw className="h-3.5 w-3.5" />
              {confirmReset ? 'Click Again to Reset' : 'Reset to Workbook'}
            </button>
          </div>
          <p className="mt-3 text-[11px] leading-relaxed text-slate-400">
            SANS 10400 · DWS Climate Zones W1–W5 · Auto-saved locally
          </p>
        </div>
      </aside>

      {/* Main Content Viewport */}
      <div className="flex min-w-0 flex-1 flex-col">
        {/* Top Bar Contract: Context Breadcrumb left, Primary Action right */}
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white/95 px-4 backdrop-blur-xs sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              className="rounded-lg p-2 text-slate-600 hover:bg-slate-100 lg:hidden"
              aria-label="Open navigation"
            >
              <Menu className="h-4 w-4" />
            </button>
            <div className="flex min-w-0 items-center gap-2 text-sm">
              <span className="hidden text-slate-400 sm:inline">Workbook</span>
              <span className="hidden text-slate-300 sm:inline">/</span>
              <h1 className="truncate font-semibold text-slate-900">
                {activeMeta.label}
              </h1>
            </div>
          </div>

          <div className="flex items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={() => {
                setEditingSite(null);
                setIsModalOpen(true);
              }}
              className="inline-flex items-center gap-1.5 rounded-lg bg-sky-700 px-4 py-2 text-xs font-medium text-white transition-colors hover:bg-sky-800 whitespace-nowrap shrink-0"
            >
              <Plus className="h-3.5 w-3.5" />
              Add Site
            </button>
          </div>
        </header>

        <main className="mx-auto w-full max-w-[1360px] flex-1 p-4 sm:p-6">
          {activeTab === 'workbench' && (
            <GradingWorkbench
              workbook={workbook}
              results={results}
              activeCell={activeCell}
              onSelectCell={setActiveCell}
              onUpdateSite={handleUpdateSite}
              onEditSiteModal={(site) => {
                setEditingSite(site);
                setIsModalOpen(true);
              }}
              onDeleteSite={handleDeleteSite}
              onInspectSite={(siteId) => {
                setInspectedSiteId(siteId);
                setActiveTab('inspector');
              }}
              onAddSiteClick={() => {
                setEditingSite(null);
                setIsModalOpen(true);
              }}
            />
          )}

          {activeTab === 'inspector' && (
            <StepInspectorView
              workbook={workbook}
              results={results}
              selectedSiteId={inspectedSiteId}
              onSelectSiteId={setInspectedSiteId}
              onUpdateSite={handleUpdateSite}
            />
          )}

          {activeTab === 'climate' && (
            <ClimateZonesView
              computedZones={computedZones}
              settings={workbook.climateSettings}
              occupancyStandards={workbook.occupancyStandards}
              onUpdateZone={handleUpdateZone}
              onUpdateSettings={handleUpdateClimateSettings}
            />
          )}

          {activeTab === 'regulations' && (
            <RegulationsView
              occupancyStandards={workbook.occupancyStandards}
              restrictionTiers={workbook.restrictionTiers}
              gradeThresholds={workbook.gradeThresholds}
              onUpdateOccupancy={handleUpdateOccupancy}
              onUpdateRestriction={handleUpdateRestriction}
              onUpdateGradeThreshold={handleUpdateGradeThreshold}
            />
          )}
        </main>
      </div>

      <AddSiteModal
        key={editingSite?.id ?? (isModalOpen ? 'new-site' : 'closed')}
        isOpen={isModalOpen}
        onClose={() => {
          setIsModalOpen(false);
          setEditingSite(null);
        }}
        onSave={handleSaveSiteFromModal}
        workbook={workbook}
        editingSite={editingSite}
      />
    </div>
  );
}
