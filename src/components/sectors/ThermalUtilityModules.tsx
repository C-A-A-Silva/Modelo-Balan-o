import React from 'react';
import { Plus, Trash2 } from 'lucide-react';
import type { PlantConfig, PlantResult, TurbineUnitConfig, UnitSystem } from '../../engine/types';
import {
  CONSTANTS,
  cvMassFlow,
  cvPsig,
  cvTemp,
  fmtMassFlow,
  fmtNum,
  fmtPower,
  fmtTemp,
  invPsig,
  invTemp,
  unitMassFlow,
  unitPower,
  unitPsig,
  unitTemp,
} from '../../engine/units';
import {
  DataTable,
  KpiMetric,
  ParamField,
  SectionHeader,
} from '../ui/EngineeringPrimitives';
import { SteamBalanceVisual } from '../pfd/SectorPFDs';

interface ModuleProps {
  config: PlantConfig;
  plant: PlantResult;
  unitSys: UnitSystem;
  onUpdate: (updater: (prev: PlantConfig) => PlantConfig) => void;
}

const r2 = (n: number) => Math.round(n * 100) / 100;

/* ============================================================================
   1. STEAM, TURBINES, DEAERATOR & BOILER MODULE
============================================================================ */
export const SteamTurbineModule: React.FC<ModuleProps> = ({ config, plant, unitSys, onUpdate }) => {
  const e = plant.exhaust;
  const ss = plant.steamSummary;
  const da = plant.da;
  const boiler = plant.boiler;
  const uFlow = unitMassFlow(unitSys);
  const uTemp = unitTemp(unitSys);
  const uPsig = unitPsig(unitSys);
  const uPwr = unitPower(unitSys);

  const capPct =
    config.boiler.capacity > 0
      ? (boiler.steam_availabe_lb_hr / config.boiler.capacity) * 100
      : 0;

  const setBoiler = <K extends keyof PlantConfig['boiler']>(key: K, val: PlantConfig['boiler'][K]) =>
    onUpdate((prev) => ({ ...prev, boiler: { ...prev.boiler, [key]: val } }));

  const setDa = <K extends keyof PlantConfig['deaerator']>(key: K, val: PlantConfig['deaerator'][K]) =>
    onUpdate((prev) => ({ ...prev, deaerator: { ...prev.deaerator, [key]: val } }));

  const setTurb = <K extends keyof PlantConfig['turbines']>(key: K, val: PlantConfig['turbines'][K]) =>
    onUpdate((prev) => ({ ...prev, turbines: { ...prev.turbines, [key]: val } }));

  const updateTurbList = (
    group: 'canePrep' | 'misc',
    idx: number,
    patch: Partial<TurbineUnitConfig>
  ) =>
    onUpdate((prev) => ({
      ...prev,
      turbines: {
        ...prev.turbines,
        [group]: prev.turbines[group].map((u, i) => (i === idx ? { ...u, ...patch } : u)),
      },
    }));

  const addTurbUnit = (group: 'canePrep' | 'misc') =>
    onUpdate((prev) => ({
      ...prev,
      turbines: {
        ...prev.turbines,
        [group]: [
          ...prev.turbines[group],
          { name: group === 'canePrep' ? 'Novo Picador' : 'Nova Bomba/Vent.', hp: group === 'canePrep' ? 10 : 300, eff: 55 },
        ],
      },
    }));

  const removeTurbUnit = (group: 'canePrep' | 'misc', idx: number) =>
    onUpdate((prev) => ({
      ...prev,
      turbines: {
        ...prev.turbines,
        [group]: prev.turbines[group].filter((_, i) => i !== idx),
      },
    }));

  const toLbHr = (v: number) => (unitSys === 'SI' ? (v * 1000) / CONSTANTS.LB_TO_KG : v);

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Balanço Térmico: Caldeira, Desaerador & Turbinas"
        subtitle="Cogeração com bagaço, geração de vapor vivo, expansão isentrópica nas turbinas de acionamento e fechamento do coletor de escape."
        meta={[
          `Eficiência Caldeira ${fmtNum(config.boiler.efficiency, 0)}%`,
          `Uso Cap. ${fmtNum(capPct, 1)}%`,
          `Vapor/Bagaço ${fmtNum(boiler.steam_available_per_lb_bagasse, 2)}`,
        ]}
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiMetric label="Vapor Disp. Caldeira" value={fmtMassFlow(boiler.steam_availabe_lb_hr, unitSys)} unit={uFlow} tag="FI-501" tone={capPct > 100 ? 'critical' : 'biomass'} />
        <KpiMetric label="Vapor Vivo Turbinas" value={fmtMassFlow(ss.live_steam_total_lb_hr, unitSys)} unit={uFlow} tag="FI-601" />
        <KpiMetric label="Escape Disponível" value={fmtMassFlow(ss.exhaust_available, unitSys)} unit={uFlow} tag="FI-602" tone="steam" />
        <KpiMetric label="Escape Requerido" value={fmtMassFlow(e.total_exhaust_required, unitSys)} unit={uFlow} tag="FI-603" tone="steam" />
        <KpiMetric
          label={ss.makeup_steam > 0 ? 'Redutora (Make-up)' : 'Folga de Escape'}
          value={fmtMassFlow(ss.makeup_steam > 0 ? ss.makeup_steam : ss.excess_exhaust, unitSys)}
          unit={uFlow}
          tag="PV-602"
          tone={ss.makeup_steam > 0 ? 'warn' : 'process'}
        />
        <KpiMetric label="BFW Desaerador" value={fmtTemp(da.water_out.T, unitSys)} unit={uTemp} tag="TI-502" />
      </div>

      <SteamBalanceVisual config={config} plant={plant} unitSys={unitSys} />

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        {/* Left Inputs */}
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
              Central de Caldeiras &amp; Desaerador
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <ParamField id="boil-eff" label="Eficiência Caldeira" value={config.boiler.efficiency} unit="%" step={1} min={35} max={92} onChange={(v) => setBoiler('efficiency', v)} />
              <ParamField id="boil-p" label="Pressão Caldeira" value={r2(cvPsig(config.boiler.pressure_psig, unitSys))} unit={uPsig} step={0.5} onChange={(v) => setBoiler('pressure_psig', invPsig(v, unitSys))} />
              <ParamField id="boil-sh" label="Superaquecimento" value={config.boiler.deg_superheat} unit="°F ΔT" step={10} min={0} onChange={(v) => setBoiler('deg_superheat', v)} />
              <ParamField id="boil-cap" label="Capacidade Nominal" value={Math.round(cvMassFlow(config.boiler.capacity, unitSys))} unit={uFlow} step={10} onChange={(v) => setBoiler('capacity', toLbHr(v))} />
              <ParamField id="da-p" label="Pressão Desaerador" value={r2(cvPsig(config.deaerator.deaerator_psig, unitSys))} unit={uPsig} step={0.1} onChange={(v) => setDa('deaerator_psig', invPsig(v, unitSys))} />
              <ParamField id="da-bfw" label="Água Ent. Desaer." value={Math.round(cvMassFlow(config.deaerator.water_in_lb_hr, unitSys))} unit={uFlow} step={10} onChange={(v) => setDa('water_in_lb_hr', toLbHr(v))} />
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
              Parâmetros de Turbinas &amp; Rede
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <ParamField id="trb-lp" label="Vapor Vivo Admissão" value={r2(cvPsig(config.turbines.live_steam_psig, unitSys))} unit={uPsig} step={0.5} onChange={(v) => setTurb('live_steam_psig', invPsig(v, unitSys))} />
              <ParamField id="trb-ep" label="Pressão Contrapressão" value={r2(cvPsig(config.turbines.exhaust_psig, unitSys))} unit={uPsig} step={0.1} onChange={(v) => setTurb('exhaust_psig', invPsig(v, unitSys))} />
              <ParamField id="trb-mhp" label="Potência Moenda" value={config.turbines.mill_hp} unit="HP/TFH" step={0.5} onChange={(v) => setTurb('mill_hp', v)} />
              <ParamField id="trb-meff" label="Efic. Turbinas Moenda" value={config.turbines.mill_eff} unit="%" step={1} min={25} max={88} onChange={(v) => setTurb('mill_eff', v)} />
              <ParamField id="trb-eloss" label="Perdas Rede Escape" value={config.turbines.exh_losses_pct} unit="%" step={0.5} min={0} max={20} onChange={(v) => setTurb('exh_losses_pct', v)} />
              <ParamField id="trb-lloss" label="Perdas Vapor Vivo" value={config.turbines.live_steam_loss_pct} unit="%" step={0.5} min={0} max={15} onChange={(v) => setTurb('live_steam_loss_pct', v)} />
            </div>

            {/* Dynamic Auxiliary Turbine Editor */}
            <div className="pt-3 border-t border-slate-100 dark:border-slate-800 space-y-2">
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-slate-700 dark:text-slate-300">
                  Turbinas Auxiliares (HP · Efic. %)
                </span>
                <button
                  type="button"
                  onClick={() => addTurbUnit('misc')}
                  className="inline-flex items-center gap-1 text-xs font-medium text-sky-700 dark:text-sky-400 hover:underline cursor-pointer"
                >
                  <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                  Adicionar
                </button>
              </div>
              <div className="space-y-1.5 max-h-52 overflow-y-auto pr-1">
                {config.turbines.misc.map((u, i) => (
                  <div key={i} className="grid grid-cols-12 gap-1.5 items-center">
                    <input
                      type="text"
                      aria-label={`Nome turbina auxiliar ${i + 1}`}
                      value={u.name}
                      onChange={(ev) => updateTurbList('misc', i, { name: ev.target.value })}
                      className="col-span-6 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-2 py-1 text-xs text-slate-900 dark:text-slate-100"
                    />
                    <input
                      type="number"
                      aria-label={`HP de ${u.name}`}
                      value={u.hp}
                      onChange={(ev) => {
                        const v = parseFloat(ev.target.value);
                        if (Number.isFinite(v)) updateTurbList('misc', i, { hp: v });
                      }}
                      className="col-span-3 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-1.5 py-1 text-xs font-mono text-right text-slate-900 dark:text-slate-100"
                    />
                    <input
                      type="number"
                      aria-label={`Eficiência de ${u.name}`}
                      value={u.eff}
                      onChange={(ev) => {
                        const v = parseFloat(ev.target.value);
                        if (Number.isFinite(v)) updateTurbList('misc', i, { eff: v });
                      }}
                      className="col-span-2 rounded border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-950 px-1 py-1 text-xs font-mono text-right text-slate-900 dark:text-slate-100"
                    />
                    <button
                      type="button"
                      aria-label={`Remover ${u.name}`}
                      onClick={() => removeTurbUnit('misc', i)}
                      className="col-span-1 flex justify-center text-slate-400 hover:text-rose-600 cursor-pointer"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            </div>
          </div>
        </div>

        {/* Right Tables: Turbine Inventory */}
        <div className="lg:col-span-8 space-y-5">
          {[
            { title: 'Turbinas de Preparo de Cana (Picadores / Desfibrador)', grp: plant.knfTrbs },
            { title: 'Turbinas de Acionamento das Moendas', grp: plant.millTrbs },
            { title: 'Turbinas Auxiliares (Exaustores, Ventiladores e Bombas)', grp: plant.miscTrbs },
          ].map(({ title, grp }) => (
            <div key={title} className="space-y-2">
              <div className="flex items-baseline justify-between gap-2">
                <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
                  {title}
                </h3>
                <span className="text-xs font-mono text-slate-500">
                  Total: {fmtPower(grp.total_hp, unitSys)} {uPwr}
                </span>
              </div>
              <DataTable
                caption={title}
                headers={[
                  'Unidade',
                  `Potência (${uPwr})`,
                  `Vapor Vivo (${uFlow})`,
                  `Escape Disponível (${uFlow})`,
                ]}
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                rows={grp.turbines.map((t: any) => [
                  t.name,
                  fmtPower(t.hp_demand, unitSys),
                  fmtMassFlow(t.steam_flow_lb_hr, unitSys),
                  fmtMassFlow(t.exhaust_available, unitSys),
                ])}
                totalsRow={[
                  'Subtotal Grupo',
                  fmtPower(grp.total_hp, unitSys),
                  fmtMassFlow(grp.total_inlet_flow_lb_hr, unitSys),
                  fmtMassFlow(grp.total_exhaust_available_lb_hr, unitSys),
                ]}
              />
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   2. COOLING TOWER & CONDENSATE BALANCE MODULE
============================================================================ */
export const CoolingCondensateModule: React.FC<ModuleProps> = ({
  config,
  plant,
  unitSys,
  onUpdate,
}) => {
  const ct = plant.ctwrs;
  const cb = plant.condBal;
  const uFlow = unitMassFlow(unitSys);
  const uTemp = unitTemp(unitSys);

  const setCool = <K extends keyof PlantConfig['cooling']>(key: K, val: PlantConfig['cooling'][K]) =>
    onUpdate((prev) => ({ ...prev, cooling: { ...prev.cooling, [key]: val } }));

  const setCond = <K extends keyof PlantConfig['condensate']>(
    key: K,
    val: PlantConfig['condensate'][K]
  ) => onUpdate((prev) => ({ ...prev, condensate: { ...prev.condensate, [key]: val } }));

  const surplus = cb.condensate_surplus_deficit_lb_hr;

  return (
    <div className="space-y-5">
      <SectionHeader
        title="Torre de Resfriamento & Balanço de Condensados"
        subtitle="Inventário de condensadores barométricos, evaporação/purga da torre e distribuição de condensado limpo, sujo e água de poço."
        meta={[
          `${ct.condensers.length} condensadores`,
          `Água Injeção ${fmtMassFlow(ct.hot_water_return_lb_hr, unitSys)} ${uFlow}`,
          `Saldo Condensados ${surplus >= 0 ? '+' : ''}${fmtMassFlow(surplus, unitSys)} ${uFlow}`,
        ]}
      />

      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3">
        <KpiMetric label="Retorno Água Quente" value={fmtMassFlow(ct.hot_water_return_lb_hr, unitSys)} unit={uFlow} tag="FI-701" tone="steam" />
        <KpiMetric label="Temp. Retorno / Fria" value={`${fmtTemp(ct.hot_water_return_temp_F, unitSys)} / ${fmtTemp(ct.delivered_water_temp_F, unitSys)}`} unit={uTemp} tag="TI-702" />
        <KpiMetric label="Reposição Torre" value={fmtMassFlow(ct.makeup_lb_hr, unitSys)} unit={uFlow} tag="FI-703" />
        <KpiMetric label="Condensado Limpo" value={fmtMassFlow(cb.total_clean_condensate_lb_hr, unitSys)} unit={uFlow} tag="FI-801" tone="process" />
        <KpiMetric label="Condensado Sujo" value={fmtMassFlow(cb.total_dirty_condensate_lb_hr, unitSys)} unit={uFlow} tag="FI-802" />
        <KpiMetric
          label="Saldo Condensados"
          value={`${surplus >= 0 ? '+' : ''}${fmtMassFlow(surplus, unitSys)}`}
          unit={uFlow}
          tag="LI-803"
          tone={surplus < 0 ? 'critical' : 'process'}
        />
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
        <div className="lg:col-span-4 space-y-4">
          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
              Torre de Resfriamento
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <ParamField id="ct-cool" label="Temp. Água Fria" value={r2(cvTemp(config.cooling.cool_water_temp_F, unitSys))} unit={uTemp} step={1} onChange={(v) => setCool('cool_water_temp_F', invTemp(v, unitSys))} />
              <ParamField id="ct-mk" label="Temp. Água Reposição" value={r2(cvTemp(config.cooling.makeup_water_temp_F, unitSys))} unit={uTemp} step={1} onChange={(v) => setCool('makeup_water_temp_F', invTemp(v, unitSys))} />
              <ParamField id="ct-bd" label="Purga (% Evaporação)" value={config.cooling.percent_blowdown} unit="%" step={1} min={0} max={50} onChange={(v) => setCool('percent_blowdown', v)} />
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800 grid grid-cols-2 gap-2 text-xs">
              <div>
                <span className="text-slate-500 block">Evaporação na Torre</span>
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                  {fmtMassFlow(ct.evaporated_lb_hr, unitSys)} {uFlow}
                </span>
              </div>
              <div>
                <span className="text-slate-500 block">Purga (Blowdown)</span>
                <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">
                  {fmtMassFlow(ct.blowdown_lb_hr, unitSys)} {uFlow}
                </span>
              </div>
            </div>
          </div>

          <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
            <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
              Temperaturas de Condensados &amp; Poço
            </h3>
            <div className="grid grid-cols-2 gap-3">
              <ParamField id="cb-well" label="Água de Poço" value={r2(cvTemp(config.condensate.well_water_temp_F, unitSys))} unit={uTemp} step={1} onChange={(v) => setCond('well_water_temp_F', invTemp(v, unitSys))} />
              <ParamField id="cb-comb" label="Condensado Tanque" value={r2(cvTemp(config.condensate.combined_condensate_temp_F, unitSys))} unit={uTemp} step={1} onChange={(v) => setCond('combined_condensate_temp_F', invTemp(v, unitSys))} />
              <ParamField id="cb-imb" label="Temp. Embebição" value={r2(cvTemp(config.condensate.imbibition_temp_F, unitSys))} unit={uTemp} step={1} onChange={(v) => setCond('imbibition_temp_F', invTemp(v, unitSys))} />
              <ParamField id="cb-wash" label="Lavagem Centrífugas" value={r2(cvTemp(config.condensate.wash_water_temp_F, unitSys))} unit={uTemp} step={1} onChange={(v) => setCond('wash_water_temp_F', invTemp(v, unitSys))} />
            </div>
          </div>
        </div>

        <div className="lg:col-span-8 space-y-5">
          <div className="space-y-2">
            <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
              Inventário de Condensadores Barométricos
            </h3>
            <DataTable
              caption="Inventário de condensadores"
              headers={[
                'Condensador',
                `Vapor (${uFlow})`,
                `T Sat. (${uTemp})`,
                `Água Injeção (${uFlow})`,
                `T Saída (${uTemp})`,
              ]}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              rows={ct.condensers.map(([name, cd]: [string, any]) => [
                name,
                fmtMassFlow(cd.vapor_flow_lb_hr, unitSys),
                fmtTemp(cd.vapor_sat_temp_F, unitSys),
                fmtMassFlow(cd.injection_water_flow_lb_hr, unitSys),
                fmtTemp(cd.water_outlet_temp_F, unitSys),
              ])}
            />
          </div>

          <div className="space-y-2">
            <h3 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
              Alocação de Condensados × Água de Poço
            </h3>
            <DataTable
              caption="Distribuição de demandas de água e condensados"
              headers={[
                'Consumidor',
                `Demanda Total (${uFlow})`,
                'Método',
                `Condensado (${uFlow})`,
                `Água Poço (${uFlow})`,
              ]}
              numericCols={[1, 3, 4]}
              // eslint-disable-next-line @typescript-eslint/no-explicit-any
              rows={cb.demands.map((d: any) => [
                d.name,
                fmtMassFlow(d.flow_lb_hr, unitSys),
                d.method === 'blended' ? 'Mistura' : 'Resfriado',
                fmtMassFlow(d.condensate_flow_lb_hr, unitSys),
                fmtMassFlow(d.well_water_flow_lb_hr, unitSys),
              ])}
              totalsRow={[
                'Total Geral',
                fmtMassFlow(cb.total_water_demand_lb_hr, unitSys),
                '—',
                fmtMassFlow(cb.total_condensate_required_lb_hr, unitSys),
                fmtMassFlow(cb.total_well_water_required_lb_hr, unitSys),
              ]}
            />
          </div>
        </div>
      </div>
    </div>
  );
};
