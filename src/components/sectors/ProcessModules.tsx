import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type {
  EvapSetConfig,
  PanSchemeId,
  PlantConfig,
  PlantResult,
  UnitSystem,
} from '../../engine/types';
import { PAN_SCHEME_META, STEAM_TYPE_LABELS } from '../../engine/plantRunner';
import {
  CONSTANTS,
  cvDeltaT,
  cvPsig,
  cvTemp,
  cvTpd,
  fmtArea,
  fmtDuty,
  fmtEnthalpy,
  fmtMassFlow,
  fmtNum,
  fmtPsia,
  fmtTemp,
  fmtTpd,
  fmtU,
  fmtVolFlow,
  invPsig,
  invTemp,
  unitArea,
  unitDuty,
  unitEnthalpy,
  unitMassFlow,
  unitPsia,
  unitPsig,
  unitTemp,
  unitTpd,
  unitU,
  unitVolFlow,
} from '../../engine/units';
import {
  DataTable,
  KpiMetric,
  ParamField,
  SectionHeader,
} from '../ui/EngineeringPrimitives';
import {
  ClarificationHeatPFD,
  EvaporationPFD,
  MillFloorPFD,
  PanFloorPFD,
} from '../pfd/SectorPFDs';

interface ModuleProps {
  config: PlantConfig;
  plant: PlantResult;
  unitSys: UnitSystem;
  onUpdate: (updater: (prev: PlantConfig) => PlantConfig) => void;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/* ============================================================================
   1. MILL FLOOR MODULE
============================================================================ */
export const MillModule: React.FC<ModuleProps> = ({ config, plant, unitSys, onUpdate }) => {
  const m = plant.mill;
  const mj = m.mixed_juice_stream;
  const bag = m.bagasse_stream;
  const uFlow = unitMassFlow(unitSys);
  const uTpd = unitTpd(unitSys);
  const uTemp = unitTemp(unitSys);

  const setMill = <K extends keyof PlantConfig['mill']>(key: K, val: PlantConfig['mill'][K]) =>
    onUpdate((prev) => ({ ...prev, mill: { ...prev.mill, [key]: val } }));

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Moenda & Extração de Caldo"
        subtitle="Balanço de massa de cana, embebição composta em contracorrente, extração de Pol e poder calorífico do bagaço."
        meta={[
          `${Math.round(config.mill.number_of_mills)} ternos ativos`,
          `Moagem ${fmtTpd(m.cane_tpd, unitSys)} ${uTpd}`,
          `Extração ${fmtNum(m.mill_extraction_pct, 2)}%`,
        ]}
      />

      {/* Sector KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiMetric label="Extração de Pol" value={fmtNum(m.mill_extraction_pct, 2)} unit="%" tag="QI-101" tone="process" />
        <KpiMetric label="Caldo Misto" value={fmtMassFlow(mj.flow_lb_per_hr, unitSys)} unit={uFlow} tag="FI-102" />
        <KpiMetric label="Brix Caldo Misto" value={fmtNum(mj.brix, 2)} unit="°Bx" tag="AI-103" />
        <KpiMetric label="Bagaço Final" value={fmtMassFlow(bag.flowrate_lb_hr, unitSys)} unit={uFlow} tag="WI-104" tone="biomass" />
        <KpiMetric label="PCS do Bagaço" value={fmtEnthalpy(bag.gcv, unitSys)} unit={unitEnthalpy(unitSys)} tag="QI-105" />
        <KpiMetric label="Água Embebição" value={fmtVolFlow(m.imbibition_gpm, unitSys)} unit={unitVolFlow(unitSys)} tag="FI-106" tone="steam" />
      </div>

      {/* Mill Tandem PFD */}
      <MillFloorPFD config={config} plant={plant} unitSys={unitSys} />

      {/* Split: Left Engineering Inputs | Right Per-Mill Table */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-4">
          <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
            Parâmetros de Moagem &amp; Qualidade
          </h3>
          <div className="grid grid-cols-2 gap-3">
            <ParamField
              id="mill-cane-tpd"
              label="Moagem Diária"
              value={Math.round(cvTpd(config.mill.cane_tpd, unitSys))}
              unit={uTpd}
              step={500}
              min={1000}
              onChange={(v) =>
                setMill('cane_tpd', unitSys === 'SI' ? v / CONSTANTS.SHORT_TON_TO_METRIC_T : v)
              }
            />
            <ParamField
              id="mill-n-mills"
              label="Número de Ternos"
              value={config.mill.number_of_mills}
              unit="un"
              step={1}
              min={2}
              max={7}
              onChange={(v) => setMill('number_of_mills', Math.max(2, Math.min(7, Math.round(v))))}
            />
            <ParamField
              id="mill-pol"
              label="Pol % Cana"
              value={config.mill.cane_pol_pct}
              unit="%"
              step={0.1}
              min={5}
              max={20}
              onChange={(v) => setMill('cane_pol_pct', v)}
            />
            <ParamField
              id="mill-fiber"
              label="Fibra % Cana"
              value={config.mill.cane_fiber_pct}
              unit="%"
              step={0.1}
              min={8}
              max={22}
              onChange={(v) => setMill('cane_fiber_pct', v)}
            />
            <ParamField
              id="mill-imb"
              label="Embebição % Cana"
              value={config.mill.imbibition_pct_on_cane}
              unit="%"
              step={1}
              min={0}
              max={50}
              onChange={(v) => setMill('imbibition_pct_on_cane', v)}
            />
            <ParamField
              id="mill-bag-moist"
              label="Umidade Bagaço"
              value={config.mill.bagasse_moisture_pct}
              unit="%"
              step={0.5}
              min={40}
              max={58}
              onChange={(v) => setMill('bagasse_moisture_pct', v)}
            />
            <ParamField
              id="mill-bag-pol"
              label="Pol % Bagaço"
              value={config.mill.bagasse_pol_pct}
              unit="%"
              step={0.05}
              min={0.5}
              max={6}
              onChange={(v) => setMill('bagasse_pol_pct', v)}
            />
            <ParamField
              id="mill-mj-pur"
              label="Pureza Caldo Misto"
              value={config.mill.mix_juice_purity}
              unit="%"
              step={0.1}
              min={65}
              max={95}
              onChange={(v) => setMill('mix_juice_purity', v)}
            />
            <ParamField
              id="mill-last-pur"
              label="Pureza Último Terno"
              value={config.mill.last_roll_purity}
              unit="%"
              step={0.5}
              min={55}
              max={90}
              onChange={(v) => setMill('last_roll_purity', v)}
            />
            <ParamField
              id="mill-temp"
              label="Temp. Caldo Misto"
              value={r2(cvTemp(config.mill.juice_temp_F, unitSys))}
              unit={uTemp}
              step={1}
              onChange={(v) => setMill('juice_temp_F', invTemp(v, unitSys))}
            />
          </div>
        </div>

        <div className="lg:col-span-8 space-y-3">
          <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
            Balanço de Embebição por Terno ({uTpd})
          </h3>
          <DataTable
            caption="Balanço por terno da moenda"
            headers={[
              'Terno',
              `Bagaço Ent. (${uTpd})`,
              `Líq. Embebição (${uTpd})`,
              'Origem Líquido',
              `Bagaço Saída (${uTpd})`,
              `Caldo Saída (${uTpd})`,
            ]}
            numericCols={[1, 2, 4, 5]}
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            rows={m.mill_balances.map((b: any) => [
              `Terno ${b.mill}`,
              fmtTpd(b.bagasse_in_tpd, unitSys),
              fmtTpd(b.mac_in_tpd, unitSys),
              b.mac_in_source,
              fmtTpd(b.bagasse_out_tpd, unitSys),
              fmtTpd(b.juice_out_tpd, unitSys),
            ])}
          />
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   2. CLARIFICATION & JUICE HEATERS MODULE
============================================================================ */
export const ClarHeatModule: React.FC<ModuleProps> = ({ config, plant, unitSys, onUpdate }) => {
  const c = plant.clar;
  const h = plant.heaters;
  const cj = c.clarified_juice_stream;
  const bal = c.balance_check;
  const uFlow = unitMassFlow(unitSys);
  const uTemp = unitTemp(unitSys);
  const uPsig = unitPsig(unitSys);

  const setClar = <K extends keyof PlantConfig['clar']>(key: K, val: PlantConfig['clar'][K]) =>
    onUpdate((prev) => ({ ...prev, clar: { ...prev.clar, [key]: val } }));

  const setHeat = <K extends keyof PlantConfig['heaters']>(key: K, val: PlantConfig['heaters'][K]) =>
    onUpdate((prev) => ({ ...prev, heaters: { ...prev.heaters, [key]: val } }));

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Clarificação & Aquecimento de Caldo"
        subtitle="Caleagem, troca térmica em aquecedores casco-tubo (paralelo ou série), balão flash, decantação e filtração de lodo."
        meta={[
          `Arranjo ${config.heaters.mode === 'parallel' ? 'Paralelo' : 'Série'}`,
          `Caldo Clarificado ${fmtMassFlow(cj.flow_lb_per_hr, unitSys)} ${uFlow}`,
          `Vapor Aquecedores ${fmtMassFlow(h.total_steam_lb_hr, unitSys)} ${uFlow}`,
        ]}
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiMetric label="Caldo Clarificado" value={fmtMassFlow(cj.flow_lb_per_hr, unitSys)} unit={uFlow} tag="FI-201" tone="process" />
        <KpiMetric label="Brix Clarificado" value={fmtNum(cj.brix, 2)} unit="°Bx" tag="AI-202" />
        <KpiMetric label="Temp. Saída Aquec." value={fmtTemp(h.juice_out.temp_deg_F, unitSys)} unit={uTemp} tag="TI-203" />
        <KpiMetric label="Vapor Total Aquec." value={fmtMassFlow(h.total_steam_lb_hr, unitSys)} unit={uFlow} tag="FI-204" tone="steam" />
        <KpiMetric label="Vapor Flash" value={fmtNum(c.flash_vapor_pct, 2)} unit="% caldo" tag="FI-205" />
        <KpiMetric label="Condensado Limpo" value={fmtMassFlow(h.clean_condensate, unitSys)} unit={uFlow} tag="FI-206" tone="steam" />
      </div>

      <ClarificationHeatPFD config={config} plant={plant} unitSys={unitSys} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 space-y-4">
          {/* Heaters config */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
            <div className="flex items-center justify-between gap-2">
              <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
                Bateria de Aquecedores
              </h3>
              <div className="flex items-center gap-1 p-0.5 bg-slate-100 dark:bg-slate-800 rounded-md">
                {(['parallel', 'series'] as const).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    onClick={() => setHeat('mode', mode)}
                    className={`px-2.5 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                      config.heaters.mode === mode
                        ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                        : 'text-slate-600 dark:text-slate-400'
                    }`}
                  >
                    {mode === 'parallel' ? 'Paralelo' : 'Série'}
                  </button>
                ))}
              </div>
            </div>
            <div className="grid grid-cols-2 gap-3">
              <ParamField
                id="heat-psig"
                label="Pressão Escape"
                value={r2(cvPsig(config.heaters.fabrication_exhaust_psig, unitSys))}
                unit={uPsig}
                step={0.1}
                onChange={(v) => setHeat('fabrication_exhaust_psig', invPsig(v, unitSys))}
              />
              <ParamField
                id="heat-u"
                label="Coef. Global U"
                value={config.heaters.U}
                unit="BTU/h·ft²·°F"
                step={10}
                min={50}
                onChange={(v) => setHeat('U', v)}
              />
              <ParamField
                id="heat-a1"
                label="Área Aquecedor 1"
                value={config.heaters.area1}
                unit="ft²"
                step={500}
                min={500}
                onChange={(v) => setHeat('area1', v)}
              />
              <ParamField
                id="heat-a2"
                label="Área Aquecedor 2"
                value={config.heaters.area2}
                unit="ft²"
                step={500}
                min={500}
                onChange={(v) => setHeat('area2', v)}
              />
              {config.heaters.mode === 'parallel' ? (
                <ParamField
                  id="heat-split"
                  label="Divisão Aquec. 1"
                  value={config.heaters.split1_pct}
                  unit="%"
                  step={5}
                  min={10}
                  max={90}
                  onChange={(v) => setHeat('split1_pct', Math.max(5, Math.min(95, v)))}
                />
              ) : (
                <ParamField
                  id="heat-t1"
                  label="Temp. Saída Aquec. 1"
                  value={r2(cvTemp(config.heaters.series_temp1_F, unitSys))}
                  unit={uTemp}
                  step={1}
                  onChange={(v) => setHeat('series_temp1_F', invTemp(v, unitSys))}
                />
              )}
              <ParamField
                id="clar-hot-t"
                label="Temp. Caldo Quente"
                value={r2(cvTemp(config.clar.limed_juice_hot_temp_f, unitSys))}
                unit={uTemp}
                step={1}
                onChange={(v) => setClar('limed_juice_hot_temp_f', invTemp(v, unitSys))}
              />
            </div>
          </div>

          {/* Clarification config */}
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
              Clarificação &amp; Filtração
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <ParamField
                id="clar-pur"
                label="Pureza Clarificado"
                value={config.clar.clarified_juice_purity}
                unit="%"
                step={0.1}
                onChange={(v) => setClar('clarified_juice_purity', v)}
              />
              <ParamField
                id="clar-temp"
                label="Temp. Clarificado"
                value={r2(cvTemp(config.clar.clarified_juice_temp_f, unitSys))}
                unit={uTemp}
                step={1}
                onChange={(v) => setClar('clarified_juice_temp_f', invTemp(v, unitSys))}
              />
              <ParamField
                id="clar-cake"
                label="Torta % Cana"
                value={config.clar.filter_cake_pct_on_cane}
                unit="%"
                step={0.2}
                onChange={(v) => setClar('filter_cake_pct_on_cane', v)}
              />
              <ParamField
                id="clar-cake-pol"
                label="Pol % Torta"
                value={config.clar.filter_cake_pol_pct}
                unit="%"
                step={0.1}
                onChange={(v) => setClar('filter_cake_pol_pct', v)}
              />
              <ParamField
                id="clar-wash"
                label="Água Lav. Filtro"
                value={config.clar.filter_wash_water_pct_on_cane}
                unit="% cana"
                step={0.5}
                onChange={(v) => setClar('filter_wash_water_pct_on_cane', v)}
              />
              <ParamField
                id="clar-lime"
                label="Dosagem de Cal"
                value={config.clar.lime_lb_per_ton_cane}
                unit="lb/t"
                step={0.1}
                onChange={(v) => setClar('lime_lb_per_ton_cane', v)}
              />
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-5">
          <div className="space-y-2">
            <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
              Desempenho Térmico dos Aquecedores
            </h3>
            <DataTable
              caption="Desempenho dos aquecedores de caldo"
              headers={[
                'Equipamento',
                `Caldo (${uFlow})`,
                `T Ent. (${uTemp})`,
                `T Saí. (${uTemp})`,
                `LMTD (${uTemp})`,
                `Carga (${unitDuty(unitSys)})`,
                `Área Req (${unitArea(unitSys)})`,
                `Área Inst (${unitArea(unitSys)})`,
                `Vapor (${uFlow})`,
              ]}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              rows={h.heaters.map((u: any) => [
                u.name,
                fmtMassFlow(u.cold_stream.flow_lb_per_hr, unitSys),
                fmtTemp(u.cold_stream.temp_deg_F, unitSys),
                fmtTemp(u.juice_out_temp_degF, unitSys),
                fmtNum(cvDeltaT(u.LMTD_degF, unitSys), 1),
                fmtDuty(u.Q_btu_per_hr, unitSys),
                fmtArea(u.required_area_ft2, unitSys),
                fmtArea(u.installed_area_ft2, unitSys),
                fmtMassFlow(u.steam_required_lb_per_hr, unitSys),
              ])}
              totalsRow={[
                'Total',
                fmtMassFlow(h.juice_out.flow_lb_per_hr, unitSys),
                '—',
                fmtTemp(h.juice_out.temp_deg_F, unitSys),
                '—',
                '—',
                '—',
                '—',
                fmtMassFlow(h.total_steam_lb_hr, unitSys),
              ]}
            />
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
              Tabela de Correntes &amp; Fechamento de Massa da Clarificação
            </h3>
            <DataTable
              caption="Correntes da clarificação"
              headers={['Corrente', 'Fluxo', `Vazão (${uFlow})`, 'Brix (%)', 'Pureza (%)']}
              numericCols={[2, 3, 4]}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              rows={Object.entries(c.streams).map(([name, s]: [string, any]) => [
                name,
                s.direction === 'in' ? 'Entrada' : s.direction === 'out' ? 'Saída' : 'Interno',
                fmtMassFlow(s.lb_per_hr, unitSys),
                fmtNum(s.brix_pct, 2),
                s.brix_pct > 0 ? fmtNum(s.purity_pct, 2) : '—',
              ])}
              totalsRow={[
                'Fechamento (Ent. − Saí.)',
                'Verificação',
                fmtMassFlow(bal.difference.lb_per_hr, unitSys),
                `ΔBx ${fmtMassFlow(bal.difference.brix_lb_per_hr, unitSys)}`,
                `ΔPol ${fmtMassFlow(bal.difference.pol_lb_per_hr, unitSys)}`,
              ]}
            />
          </div>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   3. EVAPORATION MODULE (Multi-Train + Multi-Effect)
============================================================================ */
export const EvaporationModule: React.FC<ModuleProps> = ({ config, plant, unitSys, onUpdate }) => {
  const s = plant.evapSummary;
  const uFlow = unitMassFlow(unitSys);
  const uTemp = unitTemp(unitSys);
  const uPsia = unitPsia(unitSys);
  const uU = unitU(unitSys);

  const updateSet = (idx: number, patch: Partial<EvapSetConfig>) =>
    onUpdate((prev) => ({
      ...prev,
      evap: {
        ...prev.evap,
        sets: prev.evap.sets.map((st, i) => (i === idx ? { ...st, ...patch } : st)),
      },
    }));

  const addSet = () =>
    onUpdate((prev) => {
      const nextIdx = prev.evap.sets.length + 1;
      return {
        ...prev,
        evap: {
          ...prev.evap,
          sets: [
            ...prev.evap.sets,
            {
              name: `Trem ${nextIdx} (Quádruplo)`,
              areas: '45000,32000,32000,32000',
              supply_steam_psig: 13.6,
              last_effect_inhg: 25.0,
              dessin_coefficient: 18000,
              v1_split_pct: 50,
            },
          ],
        },
      };
    });

  const removeSet = (idx: number) =>
    onUpdate((prev) => ({
      ...prev,
      evap: {
        ...prev.evap,
        sets: prev.evap.sets.filter((_, i) => i !== idx),
      },
    }));

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Evaporação Múltiplo Efeito (IAPWS-IF97)"
        subtitle="Simulação termodinâmica acoplada de 1 ou mais trens em paralelo com balanceamento automático por razão U_calc / U_Dessin e sangria V1."
        meta={[
          `${plant.evapSets.length} ${plant.evapSets.length === 1 ? 'trem ativo' : 'trens ativos'}`,
          `Xarope ${fmtNum(s.avgSyrupBrix, 2)}°Bx`,
          `U/U_Dessin ${fmtNum(s.avgURatio, 3)}`,
        ]}
        action={
          <button
            type="button"
            onClick={addSet}
            className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors cursor-pointer whitespace-nowrap shrink-0"
          >
            <Plus className="w-3.5 h-3.5" aria-hidden="true" />
            Adicionar Trem Paralelo
          </button>
        }
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiMetric label="Vapor de Escape" value={fmtMassFlow(s.totalSteam, unitSys)} unit={uFlow} tag="FI-301" tone="steam" />
        <KpiMetric label="Sangria Vapor V1" value={fmtMassFlow(s.v1Demand, unitSys)} unit={uFlow} tag="FI-302" tone="steam" />
        <KpiMetric label="Xarope Saída" value={fmtMassFlow(s.totalSyrupOut, unitSys)} unit={uFlow} tag="FI-303" tone="process" />
        <KpiMetric label="Brix Médio Xarope" value={fmtNum(s.avgSyrupBrix, 2)} unit="°Bx" tag="AI-304" />
        <KpiMetric label="Razão Média U" value={fmtNum(s.avgURatio, 3)} unit="U/U_Des" tag="QI-305" tone={s.avgURatio > 1.05 ? 'warn' : 'neutral'} />
        <KpiMetric label="Água Injeção Cond." value={fmtMassFlow(s.totalInjection, unitSys)} unit={uFlow} tag="FI-306" />
      </div>

      <EvaporationPFD config={config} plant={plant} unitSys={unitSys} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
              Parâmetros Globais de Evaporação
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <ParamField
                id="evap-brix"
                label="Brix Alvo Xarope"
                value={config.evap.target_brix_out}
                unit="°Bx"
                step={0.5}
                min={45}
                max={72}
                onChange={(v) =>
                  onUpdate((prev) => ({
                    ...prev,
                    evap: { ...prev.evap, target_brix_out: v },
                    pan: { ...prev.pan, syrup_brix: v },
                  }))
                }
              />
              <ParamField
                id="evap-inj-t"
                label="Temp. Água Injeção"
                value={r2(cvTemp(config.evap.injection_water_temp_F, unitSys))}
                unit={uTemp}
                step={1}
                onChange={(v) =>
                  onUpdate((prev) => ({
                    ...prev,
                    evap: { ...prev.evap, injection_water_temp_F: invTemp(v, unitSys) },
                  }))
                }
              />
            </div>
          </div>

          {config.evap.sets.map((setCfg, idx) => (
            <div
              key={idx}
              className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3"
            >
              <div className="flex items-center justify-between gap-2">
                <input
                  type="text"
                  aria-label={`Nome do conjunto ${idx + 1}`}
                  value={setCfg.name}
                  onChange={(e) => updateSet(idx, { name: e.target.value })}
                  className="text-sm font-display font-bold text-slate-900 dark:text-slate-100 bg-transparent border-b border-transparent focus:border-sky-600 focus:outline-none w-full"
                />
                {config.evap.sets.length > 1 && (
                  <button
                    type="button"
                    aria-label={`Remover ${setCfg.name}`}
                    onClick={() => removeSet(idx)}
                    className="p-1.5 text-slate-400 hover:text-rose-600 transition-colors cursor-pointer shrink-0"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                )}
              </div>

              <div className="flex flex-col gap-1">
                <label
                  htmlFor={`evap-areas-${idx}`}
                  className="text-xs font-medium text-slate-700 dark:text-slate-300"
                >
                  Áreas por Efeito (ft², separadas por vírgula)
                </label>
                <input
                  id={`evap-areas-${idx}`}
                  type="text"
                  value={setCfg.areas}
                  onChange={(e) => updateSet(idx, { areas: e.target.value })}
                  className="w-full rounded-md border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2.5 py-1.5 text-xs font-mono text-slate-900 dark:text-slate-100 focus:outline-none focus:ring-2 focus:ring-sky-600/30"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <ParamField
                  id={`evap-psig-${idx}`}
                  label="Vapor Escape"
                  value={r2(cvPsig(setCfg.supply_steam_psig, unitSys))}
                  unit={unitPsig(unitSys)}
                  step={0.1}
                  onChange={(v) => updateSet(idx, { supply_steam_psig: invPsig(v, unitSys) })}
                />
                <ParamField
                  id={`evap-vac-${idx}`}
                  label="Vácuo Últ. Efeito"
                  value={r2(setCfg.last_effect_inhg)}
                  unit="inHg vac"
                  step={0.2}
                  min={15}
                  max={28}
                  onChange={(v) => updateSet(idx, { last_effect_inhg: v })}
                />
                <ParamField
                  id={`evap-des-${idx}`}
                  label="Coef. Dessin"
                  value={setCfg.dessin_coefficient}
                  unit="BTU"
                  step={500}
                  onChange={(v) => updateSet(idx, { dessin_coefficient: v })}
                />
                <ParamField
                  id={`evap-v1-${idx}`}
                  label="Fração Sangria V1"
                  value={setCfg.v1_split_pct}
                  unit="%"
                  step={5}
                  min={0}
                  max={100}
                  onChange={(v) => updateSet(idx, { v1_split_pct: v })}
                />
              </div>
            </div>
          ))}
        </div>

        <div className="lg:col-span-8 space-y-5">
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          {plant.evapSets.map((set: any, sIdx: number) => {
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            const ef: any[] = set.evaporator_list;
            const lastOut = ef[ef.length - 1].juice_side_out;
            return (
              <div key={sIdx} className="space-y-2">
                <div className="flex flex-wrap items-baseline justify-between gap-2">
                  <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
                    {set.name}
                  </h3>
                  <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
                    {ef.length} efeitos · Vapor {fmtMassFlow(set.supply_steam.flow_lb_per_hr, unitSys)} {uFlow} · Xarope {fmtMassFlow(lastOut.flow_lb_per_hr, unitSys)} {uFlow} ({fmtNum(lastOut.brix, 2)}°Bx)
                  </span>
                </div>
                <DataTable
                  caption={`Balanço efeito a efeito de ${set.name}`}
                  headers={['Variável de Processo', ...ef.map((_, i) => `Efeito ${i + 1}`)]}
                  rows={[
                    [`Caldo Entrada (${uFlow})`, ...ef.map((e) => fmtMassFlow(e.juice_side_in.flow_lb_per_hr, unitSys))],
                    [`Caldo/Xarope Saída (${uFlow})`, ...ef.map((e) => fmtMassFlow(e.juice_side_out.flow_lb_per_hr, unitSys))],
                    [`Vapor Calandra (${uFlow})`, ...ef.map((e) => fmtMassFlow(e.calandria_side.flow_lb_per_hr, unitSys))],
                    ['Brix de Saída (°Bx)', ...ef.map((e) => fmtNum(e.juice_side_out.brix, 2))],
                    [`Pressão Vapor (${uPsia})`, ...ef.map((e) => fmtPsia(e.vapor_pressure_psia, unitSys))],
                    [`Temp. Calandra (${uTemp})`, ...ef.map((e) => fmtTemp(e.calandria_side.sat_temp_deg_F, unitSys))],
                    [`U Calculado (${uU})`, ...ef.map((e) => fmtU(e.heat_xfer_U, unitSys))],
                    [`U Dessin (${uU})`, ...ef.map((e) => fmtU(e.dessin_U, unitSys))],
                  ]}
                />
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   4. PAN FLOOR MODULE (4 Selectable Boiling Schemes)
============================================================================ */
export const PanFloorModule: React.FC<ModuleProps> = ({ config, plant, unitSys, onUpdate }) => {
  const pf = plant.panFloor;
  const raw = pf.total_raw_sugar;
  const mol = pf._final_molasses_out || pf.C_centrifugals.molasses_stream;
  const polRec = (raw.pol_flow / pf.syrup.pol_flow) * 100;
  const uFlow = unitMassFlow(unitSys);
  const uPsia = unitPsia(unitSys);
  const scheme = config.pan.scheme;

  const setScheme = (s: PanSchemeId) =>
    onUpdate((prev) => ({ ...prev, pan: { ...prev.pan, scheme: s } }));

  const setPanField = (
    schemeKey: PanSchemeId,
    unitKey: string,
    fieldKey: string,
    value: number
  ) => {
    onUpdate((prev) => {
      // eslint-disable-next-line @typescript-eslint/no-explicit-any
      const curScheme = prev.pan[schemeKey] as any;
      return {
        ...prev,
        pan: {
          ...prev.pan,
          [schemeKey]: {
            ...curScheme,
            [unitKey]: { ...curScheme[unitKey], [fieldKey]: value },
          },
        },
      };
    });
  };

  const setSchemeSplit = (schemeKey: PanSchemeId, fieldKey: string, value: number) => {
    onUpdate((prev) => ({
      ...prev,
      pan: {
        ...prev.pan,
        [schemeKey]: { ...prev.pan[schemeKey], [fieldKey]: value },
      },
    }));
  };

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Cozimento, Cristalização & Centrifugação"
        subtitle={PAN_SCHEME_META[scheme].description}
        meta={[
          PAN_SCHEME_META[scheme].shortLabel,
          `Recuperação Pol ${fmtNum(polRec, 2)}%`,
          `Açúcar ${fmtMassFlow(raw.flow_lb_per_hr, unitSys)} ${uFlow}`,
        ]}
      />

      {/* Boiling Scheme Selector Bar */}
      <div
        className="flex flex-wrap items-center gap-1.5 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-lg w-fit"
        role="tablist"
        aria-label="Selecionar esquema de cozimento"
      >
        {(Object.keys(PAN_SCHEME_META) as PanSchemeId[]).map((id) => (
          <button
            key={id}
            type="button"
            role="tab"
            aria-selected={scheme === id}
            onClick={() => setScheme(id)}
            className={`px-3 py-1.5 text-xs font-medium rounded-md transition-colors cursor-pointer whitespace-nowrap shrink-0 ${
              scheme === id
                ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
            }`}
          >
            {PAN_SCHEME_META[id].shortLabel}
          </button>
        ))}
      </div>

      {/* KPIs */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiMetric label="Açúcar Bruto" value={fmtMassFlow(raw.flow_lb_per_hr, unitSys)} unit={uFlow} tag="WI-401" tone="process" />
        <KpiMetric label="Pureza Açúcar" value={fmtNum(raw.purity, 2)} unit="%" tag="AI-402" />
        <KpiMetric label="Melaço Final" value={fmtMassFlow(mol.flow_lb_per_hr, unitSys)} unit={uFlow} tag="FI-403" tone="biomass" />
        <KpiMetric label="Pureza Melaço" value={fmtNum(mol.purity, 1)} unit="%" tag="AI-404" />
        <KpiMetric label="Recuperação Pol" value={fmtNum(polRec, 2)} unit="%" tag="QI-405" tone="process" />
        <KpiMetric label="Vapor Escape Tachos" value={fmtMassFlow(pf.total_exhaust_steam_lb_hr, unitSys)} unit={uFlow} tag="FI-406" tone="steam" />
      </div>

      {/* Adaptive Pan Floor PFD */}
      <PanFloorPFD config={config} plant={plant} unitSys={unitSys} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Controls for Active Scheme */}
        <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-4">
          <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
            Ajustes — {PAN_SCHEME_META[scheme].shortLabel}
          </h3>

          <ParamField
            id="pan-syrup-brix"
            label="Brix do Xarope (Alimentação)"
            value={config.pan.syrup_brix}
            unit="°Bx"
            step={0.5}
            min={50}
            max={72}
            onChange={(v) =>
              onUpdate((prev) => ({ ...prev, pan: { ...prev.pan, syrup_brix: v } }))
            }
          />

          {scheme === 'threeDoubleMagma' && (
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <ParamField id="tdm-brem" label="Refundição Magma B" value={config.pan.threeDoubleMagma.b_remelt_pct} unit="%" step={2} onChange={(v) => setSchemeSplit('threeDoubleMagma', 'b_remelt_pct', v)} />
              <ParamField id="tdm-crem" label="Refundição Magma C" value={config.pan.threeDoubleMagma.c_remelt_pct} unit="%" step={2} onChange={(v) => setSchemeSplit('threeDoubleMagma', 'c_remelt_pct', v)} />
              <ParamField id="tdm-a-brix" label="Brix Massa A" value={config.pan.threeDoubleMagma.A.brix} unit="°Bx" step={0.2} onChange={(v) => setPanField('threeDoubleMagma', 'A', 'brix', v)} />
              <ParamField id="tdm-a-mlp" label="Pur. Licor-Mãe A" value={config.pan.threeDoubleMagma.A.mlp} unit="%" step={0.5} onChange={(v) => setPanField('threeDoubleMagma', 'A', 'mlp', v)} />
              <ParamField id="tdm-b-mlp" label="Pur. Licor-Mãe B" value={config.pan.threeDoubleMagma.B.mlp} unit="%" step={0.5} onChange={(v) => setPanField('threeDoubleMagma', 'B', 'mlp', v)} />
              <ParamField id="tdm-c-mlp" label="Pur. Licor-Mãe C" value={config.pan.threeDoubleMagma.C.mlp} unit="%" step={0.5} onChange={(v) => setPanField('threeDoubleMagma', 'C', 'mlp', v)} />
            </div>
          )}

          {scheme === 'fourDoubleMagma' && (
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <ParamField id="fdm-s1" label="Xarope → A1" value={config.pan.fourDoubleMagma.syrup_to_A1_pct} unit="%" step={2} onChange={(v) => setSchemeSplit('fourDoubleMagma', 'syrup_to_A1_pct', v)} />
              <ParamField id="fdm-s2" label="Xarope → A2" value={config.pan.fourDoubleMagma.syrup_to_A2_pct} unit="%" step={2} onChange={(v) => setSchemeSplit('fourDoubleMagma', 'syrup_to_A2_pct', v)} />
              <ParamField id="fdm-a1m" label="Mel A1 → A2" value={config.pan.fourDoubleMagma.a1_mol_to_A2_pct} unit="%" step={2} onChange={(v) => setSchemeSplit('fourDoubleMagma', 'a1_mol_to_A2_pct', v)} />
              <ParamField id="fdm-c-mlp" label="Pur. Licor-Mãe C" value={config.pan.fourDoubleMagma.C.mlp} unit="%" step={0.5} onChange={(v) => setPanField('fourDoubleMagma', 'C', 'mlp', v)} />
            </div>
          )}

          {scheme === 'threeBoiling' && (
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <ParamField id="tb-cma" label="Magma C → Pé A" value={config.pan.threeBoiling.c_magma_A_footing_pct} unit="%" step={2} onChange={(v) => setSchemeSplit('threeBoiling', 'c_magma_A_footing_pct', v)} />
              <ParamField id="tb-cmb" label="Magma C → Pé B" value={config.pan.threeBoiling.c_magma_B_footing_pct} unit="%" step={2} onChange={(v) => setSchemeSplit('threeBoiling', 'c_magma_B_footing_pct', v)} />
              <ParamField id="tb-a-mlp" label="Pur. Licor-Mãe A" value={config.pan.threeBoiling.A.mlp} unit="%" step={0.5} onChange={(v) => setPanField('threeBoiling', 'A', 'mlp', v)} />
              <ParamField id="tb-c-mlp" label="Pur. Licor-Mãe C" value={config.pan.threeBoiling.C.mlp} unit="%" step={0.5} onChange={(v) => setPanField('threeBoiling', 'C', 'mlp', v)} />
            </div>
          )}

          {scheme === 'twoBoiling' && (
            <div className="grid grid-cols-2 gap-3 pt-2 border-t border-slate-100 dark:border-slate-800">
              <ParamField id="twb-crem" label="Refundição Magma C" value={config.pan.twoBoiling.c_remelt_pct} unit="%" step={2} onChange={(v) => setSchemeSplit('twoBoiling', 'c_remelt_pct', v)} />
              <ParamField id="twb-sc" label="Xarope → Massa C" value={config.pan.twoBoiling.syrup_to_C_pct} unit="%" step={1} onChange={(v) => setSchemeSplit('twoBoiling', 'syrup_to_C_pct', v)} />
              <ParamField id="twb-a-mlp" label="Pur. Licor-Mãe A" value={config.pan.twoBoiling.A.mlp} unit="%" step={0.5} onChange={(v) => setPanField('twoBoiling', 'A', 'mlp', v)} />
              <ParamField id="twb-c-mlp" label="Pur. Licor-Mãe C" value={config.pan.twoBoiling.C.mlp} unit="%" step={0.5} onChange={(v) => setPanField('twoBoiling', 'C', 'mlp', v)} />
            </div>
          )}
        </div>

        {/* Right Tables: Pans + Centrifugals */}
        <div className="lg:col-span-8 space-y-5">
          <div className="space-y-2">
            <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
              Balanço dos Tachos a Vácuo
            </h3>
            <DataTable
              caption="Desempenho dos tachos a vácuo"
              headers={[
                'Tacho',
                `Massa Cozida (${uFlow})`,
                'Brix (°Bx)',
                'Pur. Licor-Mãe (%)',
                `Vapor (${uFlow})`,
                'Fonte Vapor',
                `P Vácuo (${uPsia})`,
              ]}
              numericCols={[1, 2, 3, 4, 6]}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              rows={plant.panStations.pans.map((p: any) => [
                p.name,
                fmtMassFlow(p.massecuite_flow_lb_hr, unitSys),
                fmtNum(p.masse_brix, 1),
                fmtNum(p.ml_purity, 1),
                fmtMassFlow(p.steam_flow_lb_hr, unitSys),
                STEAM_TYPE_LABELS[p.steam_type] || 'Escape',
                fmtPsia(p.massecuite.vapor_pressure_psia, unitSys),
              ])}
            />
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
              Estações de Centrifugação
            </h3>
            <DataTable
              caption="Desempenho das centrífugas"
              headers={[
                'Estação',
                `Açúcar Úmido (${uFlow})`,
                'Pureza Açúcar (%)',
                `Mel (${uFlow})`,
                'Pureza Mel (%)',
                `Água Lavagem (${uFlow})`,
              ]}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              rows={plant.panStations.centrifugals.map(([, c]: [string, any]) => [
                c.name,
                fmtMassFlow(c.sugar_wet_lb_hr, unitSys),
                fmtNum(c.sugar_purity, 2),
                fmtMassFlow(c.molasses_flow_lb_hr, unitSys),
                fmtNum(c.molasses_purity, 1),
                fmtMassFlow(c.wash_water_lb_hr, unitSys),
              ])}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
