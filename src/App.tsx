import React, { useEffect, useMemo, useState } from 'react';
import {
  Download,
  Moon,
  RotateCcw,
  Save,
  Sun,
  Trash2,
} from 'lucide-react';
import {
  PAN_SCHEME_META,
  PLANT_PRESETS,
  computePlant,
  createDefaultConfig,
} from './engine/plantRunner';
import type {
  PlantConfig,
  PlantResult,
  SavedScenario,
  UnitSystem,
} from './engine/types';
import {
  fmtMassFlow,
  fmtNum,
  fmtTpd,
  unitMassFlow,
  unitTpd,
} from './engine/units';
import { exportPlantToExcel } from './engine/excelExport';
import { MasterPlantPFD, type SectorTarget } from './components/pfd/MasterPlantPFD';
import {
  ClarHeatModule,
  EvaporationModule,
  MillModule,
  PanFloorModule,
} from './components/sectors/ProcessModules';
import {
  CoolingCondensateModule,
  SteamTurbineModule,
} from './components/sectors/ThermalUtilityModules';
import { EngineeringToolsView } from './components/sectors/EngineeringToolsView';
import {
  AlertStrip,
  DataTable,
  KpiMetric,
  SectionHeader,
} from './components/ui/EngineeringPrimitives';

type TopSection = 'overview' | 'process' | 'thermal' | 'utilities' | 'tools';
type ProcessSubTab = 'mill' | 'clarHeat' | 'evap' | 'pan';

const STORAGE_SCENARIOS_KEY = 'usinaflow_scenarios_v1';
const STORAGE_UNITS_KEY = 'usinaflow_units_v1';
const STORAGE_THEME_KEY = 'usinaflow_theme_v1';

function loadScenarios(): SavedScenario[] {
  try {
    const raw = localStorage.getItem(STORAGE_SCENARIOS_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

export default function App() {
  const [config, setConfig] = useState<PlantConfig>(() => createDefaultConfig());
  const [activePresetId, setActivePresetId] = useState<string>('ref-15k');
  const [unitSys, setUnitSys] = useState<UnitSystem>(() => {
    try {
      const saved = localStorage.getItem(STORAGE_UNITS_KEY);
      return saved === 'US' ? 'US' : 'SI';
    } catch {
      return 'SI';
    }
  });
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    try {
      return localStorage.getItem(STORAGE_THEME_KEY) === 'dark';
    } catch {
      return false;
    }
  });

  const [section, setSection] = useState<TopSection>('overview');
  const [processTab, setProcessTab] = useState<ProcessSubTab>('mill');

  const [scenarios, setScenarios] = useState<SavedScenario[]>(loadScenarios);
  const [saveOpen, setSaveOpen] = useState<boolean>(false);
  const [scenarioName, setScenarioName] = useState<string>('');
  const [feedbackMsg, setFeedbackMsg] = useState<string | null>(null);

  // Sync dark class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    try {
      localStorage.setItem(STORAGE_THEME_KEY, darkMode ? 'dark' : 'light');
    } catch {
      // ignore storage failure
    }
  }, [darkMode]);

  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_UNITS_KEY, unitSys);
    } catch {
      // ignore
    }
  }, [unitSys]);

  // Compute full coupled mass & energy balance
  const { plant, calcError } = useMemo<{
    plant: PlantResult | null;
    calcError: string | null;
  }>(() => {
    try {
      return { plant: computePlant(config), calcError: null };
    } catch (err) {
      return {
        plant: null,
        calcError:
          err instanceof Error
            ? err.message
            : 'Parâmetros fora do envelope termodinâmico de convergência.',
      };
    }
  }, [config]);

  const notify = (msg: string) => {
    setFeedbackMsg(msg);
    window.setTimeout(() => setFeedbackMsg((cur) => (cur === msg ? null : cur)), 3200);
  };

  const handleSelectSector = (target: SectorTarget) => {
    if (target === 'mill' || target === 'clarHeat' || target === 'evap' || target === 'pan') {
      setProcessTab(target);
      setSection('process');
    } else if (target === 'steamTurbines') {
      setSection('thermal');
    } else if (target === 'coolingCondensate') {
      setSection('utilities');
    }
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handlePresetChange = (id: string) => {
    const preset = PLANT_PRESETS.find((p) => p.id === id);
    if (preset) {
      setConfig(preset.build());
      setActivePresetId(id);
      notify(`Cenário carregado: ${preset.name}`);
      return;
    }
    const saved = scenarios.find((s) => s.id === id);
    if (saved) {
      setConfig(saved.config);
      setActivePresetId(id);
      notify(`Cenário salvo carregado: ${saved.name}`);
    }
  };

  const handleSaveScenario = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = scenarioName.trim();
    if (!trimmed) return;
    const entry: SavedScenario = {
      id: `custom-${Date.now()}`,
      name: trimmed,
      savedAt: new Date().toLocaleDateString('pt-BR'),
      config: JSON.parse(JSON.stringify(config)),
    };
    const next = [entry, ...scenarios];
    setScenarios(next);
    setActivePresetId(entry.id);
    setScenarioName('');
    setSaveOpen(false);
    try {
      localStorage.setItem(STORAGE_SCENARIOS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
    notify(`Cenário "${trimmed}" salvo.`);
  };

  const handleDeleteScenario = (id: string) => {
    const next = scenarios.filter((s) => s.id !== id);
    setScenarios(next);
    if (activePresetId === id) {
      setActivePresetId('ref-15k');
    }
    try {
      localStorage.setItem(STORAGE_SCENARIOS_KEY, JSON.stringify(next));
    } catch {
      // ignore
    }
  };

  const handleReset = () => {
    setConfig(createDefaultConfig());
    setActivePresetId('ref-15k');
    notify('Parâmetros restaurados para Usina Referência (15.000 TPD).');
  };

  const handleExportExcel = () => {
    if (!plant) return;
    const presetLabel =
      PLANT_PRESETS.find((p) => p.id === activePresetId)?.name ||
      scenarios.find((s) => s.id === activePresetId)?.name ||
      'UsinaFlow_Balanco';
    exportPlantToExcel(config, plant, unitSys, presetLabel);
    notify('Relatório Excel (.xlsx) exportado com sucesso.');
  };

  const uFlow = unitMassFlow(unitSys);
  const uTpd = unitTpd(unitSys);

  const navItems: { id: TopSection; label: string }[] = [
    { id: 'overview', label: 'Fluxograma' },
    { id: 'process', label: 'Processo' },
    { id: 'thermal', label: 'Térmico' },
    { id: 'utilities', label: 'Utilidades' },
    { id: 'tools', label: 'Ferramentas' },
  ];

  const processTabs: { id: ProcessSubTab; label: string }[] = [
    { id: 'mill', label: '01. Moenda' },
    { id: 'clarHeat', label: '02. Clarificação & Aquec.' },
    { id: 'evap', label: '03. Evaporação' },
    { id: 'pan', label: '04. Cozimento' },
  ];

  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 text-slate-900 dark:text-slate-100 flex flex-col">
      {/* =====================================================================
          TOP BAR CONTRACT: 3 Zones (Wordmark — 5 Nav Links — 1 Primary CTA)
      ===================================================================== */}
      <header className="bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-8">
          {/* Zone 1: Single-line Brand Wordmark */}
          <button
            type="button"
            onClick={() => setSection('overview')}
            className="text-lg font-display font-extrabold tracking-tight text-slate-900 dark:text-slate-100 whitespace-nowrap shrink-0 cursor-pointer"
          >
            UsinaFlow
          </button>

          {/* Zone 2: 5 Concise Single-Line Navigation Links */}
          <nav
            className="hidden md:flex items-center gap-6"
            aria-label="Navegação principal"
          >
            {navItems.map((item) => {
              const active = section === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => setSection(item.id)}
                  aria-current={active ? 'page' : undefined}
                  className={`py-1 text-sm font-medium transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b-2 ${
                    active
                      ? 'text-slate-900 dark:text-white border-sky-600 dark:border-sky-400'
                      : 'text-slate-600 dark:text-slate-400 border-transparent hover:text-slate-900 dark:hover:text-slate-100 hover:border-slate-300 dark:hover:border-slate-700'
                  }`}
                >
                  {item.label}
                </button>
              );
            })}
          </nav>

          {/* Zone 3: 1 Primary Action */}
          <div className="flex items-center shrink-0">
            <button
              type="button"
              onClick={handleExportExcel}
              disabled={!plant}
              className="inline-flex items-center gap-2 px-4 py-2 text-xs font-semibold text-white bg-slate-900 dark:bg-sky-600 hover:bg-slate-800 dark:hover:bg-sky-500 disabled:opacity-50 rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              Exportar Excel
            </button>
          </div>
        </div>

        {/* Mobile Nav Row (shown only below md) */}
        <nav
          className="md:hidden border-t border-slate-100 dark:border-slate-800 px-4 py-2 flex items-center gap-4 overflow-x-auto"
          aria-label="Navegação principal móvel"
        >
          {navItems.map((item) => {
            const active = section === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => setSection(item.id)}
                className={`text-xs font-medium whitespace-nowrap shrink-0 pb-1 border-b-2 cursor-pointer ${
                  active
                    ? 'text-slate-900 dark:text-white border-sky-600'
                    : 'text-slate-500 dark:text-slate-400 border-transparent'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </nav>
      </header>

      {/* =====================================================================
          WORKSPACE ENGINEERING TOOLBAR (Units, Presets, Save/Reset, Theme)
      ===================================================================== */}
      <div className="bg-slate-100/80 dark:bg-slate-900/60 border-b border-slate-200 dark:border-slate-800">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
          {/* Left: Scenario / Preset selector */}
          <div className="flex flex-wrap items-center gap-2.5">
            <label htmlFor="preset-select" className="text-xs font-medium text-slate-600 dark:text-slate-400 whitespace-nowrap">
              Cenário:
            </label>
            <select
              id="preset-select"
              value={activePresetId}
              onChange={(e) => handlePresetChange(e.target.value)}
              className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs font-medium text-slate-800 dark:text-slate-200 focus:outline-none focus:ring-2 focus:ring-sky-600/30"
            >
              <optgroup label="Usinas de Referência">
                {PLANT_PRESETS.map((p) => (
                  <option key={p.id} value={p.id}>
                    {p.name}
                  </option>
                ))}
              </optgroup>
              {scenarios.length > 0 && (
                <optgroup label="Cenários Salvos">
                  {scenarios.map((s) => (
                    <option key={s.id} value={s.id}>
                      {s.name} ({s.savedAt})
                    </option>
                  ))}
                </optgroup>
              )}
            </select>

            {scenarios.some((s) => s.id === activePresetId) && (
              <button
                type="button"
                aria-label="Excluir cenário salvo atual"
                onClick={() => handleDeleteScenario(activePresetId)}
                className="p-1.5 text-slate-500 hover:text-rose-600 transition-colors cursor-pointer"
              >
                <Trash2 className="w-3.5 h-3.5" />
              </button>
            )}

            {saveOpen ? (
              <form onSubmit={handleSaveScenario} className="flex items-center gap-1.5">
                <input
                  type="text"
                  value={scenarioName}
                  onChange={(e) => setScenarioName(e.target.value)}
                  placeholder="Nome do cenário..."
                  aria-label="Nome do cenário para salvar"
                  className="rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1 text-xs text-slate-900 dark:text-slate-100 w-40 focus:outline-none focus:ring-2 focus:ring-sky-600/30"
                  autoFocus
                />
                <button
                  type="submit"
                  className="px-2.5 py-1 text-xs font-medium rounded-md bg-sky-600 text-white hover:bg-sky-700 cursor-pointer whitespace-nowrap"
                >
                  Confirmar
                </button>
                <button
                  type="button"
                  onClick={() => setSaveOpen(false)}
                  className="px-2 py-1 text-xs text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 cursor-pointer"
                >
                  Cancelar
                </button>
              </form>
            ) : (
              <button
                type="button"
                onClick={() => setSaveOpen(true)}
                className="inline-flex items-center gap-1.5 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
              >
                <Save className="w-3.5 h-3.5" aria-hidden="true" />
                Salvar Cenário
              </button>
            )}
          </div>

          {/* Right: Unit Toggle + Reset + Theme */}
          <div className="flex items-center gap-2.5">
            {feedbackMsg && (
              <span className="text-xs font-medium text-emerald-700 dark:text-emerald-400 hidden lg:inline">
                {feedbackMsg}
              </span>
            )}

            <div
              className="flex items-center gap-0.5 p-0.5 bg-slate-200/80 dark:bg-slate-800 rounded-md"
              role="group"
              aria-label="Sistema de unidades de engenharia"
            >
              <button
                type="button"
                onClick={() => setUnitSys('SI')}
                className={`px-2.5 py-1 text-xs font-mono font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  unitSys === 'SI'
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                SI (t/h · °C)
              </button>
              <button
                type="button"
                onClick={() => setUnitSys('US')}
                className={`px-2.5 py-1 text-xs font-mono font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                  unitSys === 'US'
                    ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400'
                }`}
              >
                US (lb/hr · °F)
              </button>
            </div>

            <button
              type="button"
              onClick={handleReset}
              aria-label="Restaurar parâmetros padrão"
              title="Restaurar parâmetros padrão"
              className="inline-flex items-center gap-1 px-2.5 py-1 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer whitespace-nowrap shrink-0"
            >
              <RotateCcw className="w-3.5 h-3.5" aria-hidden="true" />
              <span className="hidden sm:inline">Restaurar</span>
            </button>

            <button
              type="button"
              onClick={() => setDarkMode((d) => !d)}
              aria-label={darkMode ? 'Ativar modo claro' : 'Ativar modo escuro'}
              title={darkMode ? 'Modo Claro' : 'Modo Sala de Controle (Escuro)'}
              className="p-1.5 rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 text-slate-700 dark:text-slate-300 hover:bg-slate-50 dark:hover:bg-slate-800 cursor-pointer shrink-0"
            >
              {darkMode ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
          </div>
        </div>
      </div>

      {/* =====================================================================
          MAIN WORKSPACE CANVAS
      ===================================================================== */}
      <main className="flex-1 max-w-[1400px] w-full mx-auto px-4 sm:px-6 py-6 space-y-6">
        {calcError && (
          <div
            role="alert"
            className="bg-rose-50 dark:bg-rose-950/50 border border-rose-300 dark:border-rose-800 rounded-lg px-4 py-3 flex flex-wrap items-center justify-between gap-3"
          >
            <div>
              <p className="text-sm font-semibold text-rose-800 dark:text-rose-300">
                Erro de convergência no modelo termodinâmico
              </p>
              <p className="text-xs text-rose-700 dark:text-rose-400 mt-0.5">{calcError}</p>
            </div>
            <button
              type="button"
              onClick={handleReset}
              className="px-3 py-1.5 text-xs font-semibold rounded-md bg-rose-700 text-white hover:bg-rose-800 cursor-pointer whitespace-nowrap"
            >
              Restaurar Padrão
            </button>
          </div>
        )}

        {/* ==================== 1. OVERVIEW / MASTER PFD ==================== */}
        {section === 'overview' && plant && (
          <div className="space-y-6">
            <SectionHeader
              title="Balanço Integrado de Massa e Energia — Usina de Açúcar de Cana"
              subtitle="Simulação acoplada da moenda à casa de caldeiras com propriedades termodinâmicas IAPWS-IF97 e diagnóstico operacional em tempo real."
              meta={[
                `Moagem ${fmtTpd(plant.mill.cane_tpd, unitSys)} ${uTpd}`,
                `${Math.round(config.mill.number_of_mills)} ternos`,
                `${plant.evapSets.length} ${plant.evapSets.length === 1 ? 'trem de evaporação' : 'trens de evaporação'}`,
                PAN_SCHEME_META[config.pan.scheme].shortLabel,
              ]}
            />

            {/* Primary Plant KPI Strip */}
            {(() => {
              const raw = plant.panFloor.total_raw_sugar;
              const mol =
                plant.panFloor._final_molasses_out ||
                plant.panFloor.C_centrifugals.molasses_stream;
              const steamOnCane =
                (plant.exhaust.total_exhaust_required / plant.mill.cane_lb_hr) * 100;
              return (
                <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
                  <KpiMetric
                    label="Moagem de Cana"
                    value={fmtTpd(plant.mill.cane_tpd, unitSys)}
                    unit={uTpd}
                    tag="WI-100"
                    sublabel={`Extração Pol: ${fmtNum(plant.mill.mill_extraction_pct, 2)}%`}
                    tone="biomass"
                  />
                  <KpiMetric
                    label="Açúcar Bruto"
                    value={fmtMassFlow(raw.flow_lb_per_hr, unitSys)}
                    unit={uFlow}
                    tag="WI-401"
                    sublabel={`Pureza: ${fmtNum(raw.purity, 2)}%`}
                    tone="process"
                  />
                  <KpiMetric
                    label="Melaço Final"
                    value={fmtMassFlow(mol.flow_lb_per_hr, unitSys)}
                    unit={uFlow}
                    tag="FI-403"
                    sublabel={`Pureza: ${fmtNum(mol.purity, 1)}%`}
                  />
                  <KpiMetric
                    label="Escape Requerido"
                    value={fmtMassFlow(plant.exhaust.total_exhaust_required, unitSys)}
                    unit={uFlow}
                    tag="FI-603"
                    sublabel={`${fmtNum(steamOnCane, 1)}% vapor/cana`}
                    tone="steam"
                  />
                  <KpiMetric
                    label="Vapor Disp. Caldeira"
                    value={fmtMassFlow(plant.boiler.steam_availabe_lb_hr, unitSys)}
                    unit={uFlow}
                    tag="FI-501"
                    sublabel={`Vivo req.: ${fmtMassFlow(plant.steamSummary.live_steam_total_lb_hr, unitSys)}`}
                  />
                  <KpiMetric
                    label={plant.steamSummary.makeup_steam > 0 ? 'Make-up PRV' : 'Folga de Escape'}
                    value={fmtMassFlow(
                      plant.steamSummary.makeup_steam > 0
                        ? plant.steamSummary.makeup_steam
                        : plant.steamSummary.excess_exhaust,
                      unitSys
                    )}
                    unit={uFlow}
                    tag="PV-602"
                    sublabel={`Condensado: ${plant.condBal.condensate_surplus_deficit_lb_hr >= 0 ? 'Superávit' : 'Déficit'}`}
                    tone={plant.steamSummary.makeup_steam > 0 ? 'warn' : 'process'}
                  />
                </div>
              );
            })()}

            {/* Dominant Visual Anchor: Master Interactive PFD */}
            <MasterPlantPFD
              config={config}
              plant={plant}
              unitSys={unitSys}
              onSelectSector={handleSelectSector}
            />

            {/* Bottom Split: Engineering Diagnostics + Consolidated Stream Summary */}
            <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
              <div className="lg:col-span-5 space-y-2.5">
                <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
                  Diagnóstico Operacional &amp; Intertravamentos
                </h3>
                <AlertStrip alerts={plant.alerts} />
              </div>

              <div className="lg:col-span-7 space-y-2.5">
                <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
                  Resumo Consolidado das Correntes Principais
                </h3>
                <DataTable
                  caption="Resumo das correntes principais da usina"
                  headers={['Tag', 'Corrente / Setor', `Vazão (${uFlow})`, 'Propriedade Chave']}
                  numericCols={[2]}
                  rows={[
                    [
                      'WI-100',
                      'Cana Moída (Alimentação)',
                      fmtMassFlow(plant.mill.cane_lb_hr, unitSys),
                      `Pol ${fmtNum(config.mill.cane_pol_pct, 1)}% · Fibra ${fmtNum(config.mill.cane_fiber_pct, 1)}%`,
                    ],
                    [
                      'FI-102',
                      'Caldo Misto (Moenda → Tratamento)',
                      fmtMassFlow(plant.mill.mixed_juice_stream.flow_lb_per_hr, unitSys),
                      `${fmtNum(plant.mill.mixed_juice_stream.brix, 2)}°Bx · Pur ${fmtNum(config.mill.mix_juice_purity, 1)}%`,
                    ],
                    [
                      'WI-104',
                      'Bagaço Final (Moenda → Caldeira)',
                      fmtMassFlow(plant.mill.bagasse_stream.flowrate_lb_hr, unitSys),
                      `Umidade ${fmtNum(config.mill.bagasse_moisture_pct, 1)}%`,
                    ],
                    [
                      'FI-201',
                      'Caldo Clarificado (Decantador → Evap.)',
                      fmtMassFlow(plant.clar.clarified_juice_stream.flow_lb_per_hr, unitSys),
                      `${fmtNum(plant.clar.clarified_juice_stream.brix, 2)}°Bx · Pur ${fmtNum(plant.clar.clarified_juice_stream.purity, 1)}%`,
                    ],
                    [
                      'FI-303',
                      'Xarope Concentrado (Evap. → Cozimento)',
                      fmtMassFlow(plant.evapSummary.totalSyrupOut, unitSys),
                      `${fmtNum(plant.evapSummary.avgSyrupBrix, 2)}°Bx`,
                    ],
                    [
                      'WI-401',
                      'Açúcar Bruto Produzido',
                      fmtMassFlow(plant.panFloor.total_raw_sugar.flow_lb_per_hr, unitSys),
                      `Pureza ${fmtNum(plant.panFloor.total_raw_sugar.purity, 2)}%`,
                    ],
                    [
                      'FI-603',
                      'Vapor de Escape Total Requerido',
                      fmtMassFlow(plant.exhaust.total_exhaust_required, unitSys),
                      `Evap ${fmtMassFlow(plant.exhaust.exhaust_for_evaporators, unitSys)} + Tachos ${fmtMassFlow(plant.exhaust.exhaust_for_pans, unitSys)}`,
                    ],
                  ]}
                />
              </div>
            </div>
          </div>
        )}

        {/* ==================== 2. PROCESS SECTORS ==================== */}
        {section === 'process' && plant && (
          <div className="space-y-5">
            {/* Process Sector Sub-Navigation */}
            <div
              className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg w-fit"
              role="tablist"
              aria-label="Setores de processo açucareiro"
            >
              {processTabs.map((t) => (
                <button
                  key={t.id}
                  type="button"
                  role="tab"
                  aria-selected={processTab === t.id}
                  onClick={() => setProcessTab(t.id)}
                  className={`px-3.5 py-1.5 text-xs font-semibold rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
                    processTab === t.id
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {t.label}
                </button>
              ))}
            </div>

            {processTab === 'mill' && (
              <MillModule config={config} plant={plant} unitSys={unitSys} onUpdate={setConfig} />
            )}
            {processTab === 'clarHeat' && (
              <ClarHeatModule config={config} plant={plant} unitSys={unitSys} onUpdate={setConfig} />
            )}
            {processTab === 'evap' && (
              <EvaporationModule config={config} plant={plant} unitSys={unitSys} onUpdate={setConfig} />
            )}
            {processTab === 'pan' && (
              <PanFloorModule config={config} plant={plant} unitSys={unitSys} onUpdate={setConfig} />
            )}
          </div>
        )}

        {/* ==================== 3. THERMAL & COGENERATION ==================== */}
        {section === 'thermal' && plant && (
          <SteamTurbineModule config={config} plant={plant} unitSys={unitSys} onUpdate={setConfig} />
        )}

        {/* ==================== 4. UTILITIES (COOLING & CONDENSATE) ==================== */}
        {section === 'utilities' && plant && (
          <CoolingCondensateModule config={config} plant={plant} unitSys={unitSys} onUpdate={setConfig} />
        )}

        {/* ==================== 5. ENGINEERING TOOLS ==================== */}
        {section === 'tools' && <EngineeringToolsView unitSys={unitSys} />}
      </main>

      {/* Quiet Engineering Footer */}
      <footer className="border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 mt-10">
        <div className="max-w-[1400px] mx-auto px-4 sm:px-6 py-4 flex flex-wrap items-center justify-between gap-2 text-xs text-slate-500 dark:text-slate-400">
          <span>UsinaFlow · Balanço de Massa e Energia de Usinas de Açúcar de Cana</span>
          <span className="font-mono">
            Motor termodinâmico IAPWS-IF97 (Regiões 1, 2 e 4) · Correlação Hoekstra/Love
          </span>
        </div>
      </footer>
    </div>
  );
}
