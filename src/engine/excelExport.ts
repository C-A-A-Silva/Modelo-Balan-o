import * as XLSX from 'xlsx';
import type { PlantConfig, PlantResult, UnitSystem } from './types';
import { PAN_SCHEME_META, STEAM_TYPE_LABELS } from './plantRunner';
import {
  cvArea,
  cvDeltaT,
  cvDuty,
  cvEnthalpy,
  cvMassFlow,
  cvPower,
  cvPsia,
  cvTemp,
  cvTpd,
  cvU,
  cvVolFlow,
  unitArea,
  unitDuty,
  unitEnthalpy,
  unitMassFlow,
  unitPower,
  unitPsia,
  unitTemp,
  unitTpd,
  unitU,
  unitVolFlow,
} from './units';

function r(n: number, dec = 2): number {
  if (!Number.isFinite(n)) return 0;
  const f = 10 ** dec;
  return Math.round(n * f) / f;
}

export function exportPlantToExcel(
  config: PlantConfig,
  plant: PlantResult,
  unitSys: UnitSystem,
  scenarioName = 'UsinaFlow_Balanco'
): void {
  const wb = XLSX.utils.book_new();
  const uFlow = unitMassFlow(unitSys);
  const uTemp = unitTemp(unitSys);
  const uPsia = unitPsia(unitSys);
  const uArea = unitArea(unitSys);
  const uU = unitU(unitSys);
  const uDuty = unitDuty(unitSys);
  const uH = unitEnthalpy(unitSys);
  const uVol = unitVolFlow(unitSys);
  const uPwr = unitPower(unitSys);
  const uTpd = unitTpd(unitSys);

  const raw = plant.panFloor.total_raw_sugar;
  const mol = plant.panFloor._final_molasses_out || plant.panFloor.C_centrifugals.molasses_stream;
  const polRec = (raw.pol_flow / plant.panFloor.syrup.pol_flow) * 100;

  // 1. Resumo Executivo
  const summaryRows = [
    ['USINAFLOW — BALANÇO INTEGRADO DE MASSA E ENERGIA', ''],
    ['Sistema de Unidades', unitSys === 'SI' ? 'SI (Métrico Industrial)' : 'Imperial (US Sugar Mill)'],
    ['Esquema de Cozimento', PAN_SCHEME_META[config.pan.scheme].label],
    ['Data de Emissão', new Date().toLocaleString('pt-BR')],
    ['', ''],
    ['INDICADOR', 'VALOR', 'UNIDADE'],
    ['Moagem de Cana', r(cvTpd(plant.mill.cane_tpd, unitSys), 0), uTpd],
    ['Extração de Pol (Moenda)', r(plant.mill.mill_extraction_pct, 2), '%'],
    ['Caldo Misto', r(cvMassFlow(plant.mill.mixed_juice_stream.flow_lb_per_hr, unitSys), 1), uFlow],
    ['Brix Caldo Misto', r(plant.mill.mixed_juice_stream.brix, 2), '°Bx'],
    ['Bagaço Produzido', r(cvMassFlow(plant.mill.bagasse_stream.flowrate_lb_hr, unitSys), 1), uFlow],
    ['PCS do Bagaço', r(cvEnthalpy(plant.mill.bagasse_stream.gcv, unitSys), 1), uH],
    ['Caldo Clarificado', r(cvMassFlow(plant.clar.clarified_juice_stream.flow_lb_per_hr, unitSys), 1), uFlow],
    ['Xarope (Evaporação)', r(cvMassFlow(plant.evapSummary.totalSyrupOut, unitSys), 1), uFlow],
    ['Brix Médio do Xarope', r(plant.evapSummary.avgSyrupBrix, 2), '°Bx'],
    ['Açúcar Bruto Produzido', r(cvMassFlow(raw.flow_lb_per_hr, unitSys), 2), uFlow],
    ['Pureza do Açúcar Bruto', r(raw.purity, 2), '%'],
    ['Melaço Final', r(cvMassFlow(mol.flow_lb_per_hr, unitSys), 2), uFlow],
    ['Recuperação de Pol (Fábrica)', r(polRec, 2), '%'],
    ['Vapor de Escape Requerido', r(cvMassFlow(plant.exhaust.total_exhaust_required, unitSys), 1), uFlow],
    ['Vapor de Escape Disponível', r(cvMassFlow(plant.steamSummary.exhaust_available, unitSys), 1), uFlow],
    ['Vapor Redutora (Make-up)', r(cvMassFlow(plant.steamSummary.makeup_steam, unitSys), 1), uFlow],
    ['Vapor Vivo Total (Turbinas)', r(cvMassFlow(plant.steamSummary.live_steam_total_lb_hr, unitSys), 1), uFlow],
    ['Vapor Disponível (Caldeira)', r(cvMassFlow(plant.boiler.steam_availabe_lb_hr, unitSys), 1), uFlow],
    ['Água de Injeção (Condensadores)', r(cvMassFlow(plant.ctwrs.hot_water_return_lb_hr, unitSys), 1), uFlow],
    ['Saldo de Condensados', r(cvMassFlow(plant.condBal.condensate_surplus_deficit_lb_hr, unitSys), 1), uFlow],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(summaryRows), 'Resumo Executivo');

  // 2. Moenda
  const millRows = [
    ['Terno', `Bagaço Entrada (${uTpd})`, `Embebição/Líq. (${uTpd})`, 'Origem Líquido', `Bagaço Saída (${uTpd})`, `Caldo Saída (${uTpd})`],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ...plant.mill.mill_balances.map((b: any) => [
      b.mill,
      r(cvTpd(b.bagasse_in_tpd, unitSys), 1),
      r(cvTpd(b.mac_in_tpd, unitSys), 1),
      b.mac_in_source,
      r(cvTpd(b.bagasse_out_tpd, unitSys), 1),
      r(cvTpd(b.juice_out_tpd, unitSys), 1),
    ]),
    [],
    ['Água de Embebição', r(cvVolFlow(plant.mill.imbibition_gpm, unitSys), 1), uVol],
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(millRows), 'Moenda');

  // 3. Clarificação & Aquecedores
  const clarRows = [
    ['CORRENTES DE CLARIFICAÇÃO'],
    ['Corrente', 'Direção', `Vazão (${uFlow})`, 'Brix (%)', 'Pureza (%)'],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ...Object.entries(plant.clar.streams).map(([name, s]: [string, any]) => [
      name,
      s.direction,
      r(cvMassFlow(s.lb_per_hr, unitSys), 1),
      r(s.brix_pct, 2),
      s.brix_pct > 0 ? r(s.purity_pct, 2) : '',
    ]),
    [],
    ['AQUECEDORES DE CALDO', plant.heaters.mode === 'parallel' ? 'Paralelo' : 'Série'],
    ['Equipamento', `Caldo (${uFlow})`, `T ent (${uTemp})`, `T saí (${uTemp})`, `LMTD (${uTemp})`, `Carga (${uDuty})`, `Área Req (${uArea})`, `Área Inst (${uArea})`, `Vapor (${uFlow})`],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ...plant.heaters.heaters.map((u: any) => [
      u.name,
      r(cvMassFlow(u.cold_stream.flow_lb_per_hr, unitSys), 1),
      r(cvTemp(u.cold_stream.temp_deg_F, unitSys), 1),
      r(cvTemp(u.juice_out_temp_degF, unitSys), 1),
      r(cvDeltaT(u.LMTD_degF, unitSys), 1),
      r(cvDuty(u.Q_btu_per_hr, unitSys), 2),
      r(cvArea(u.required_area_ft2, unitSys), 1),
      r(cvArea(u.installed_area_ft2, unitSys), 1),
      r(cvMassFlow(u.steam_required_lb_per_hr, unitSys), 1),
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(clarRows), 'Clarif e Aquec');

  // 4. Evaporação
  const evapRows: (string | number)[][] = [];
  for (const set of plant.evapSets) {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const ef: any[] = set.evaporator_list;
    evapRows.push([set.name, `Vapor: ${r(cvMassFlow(set.supply_steam.flow_lb_per_hr, unitSys), 1)} ${uFlow}`]);
    evapRows.push(['Métrica', ...ef.map((_, i) => `Efeito ${i + 1}`)]);
    evapRows.push([`Caldo Entrada (${uFlow})`, ...ef.map((e) => r(cvMassFlow(e.juice_side_in.flow_lb_per_hr, unitSys), 1))]);
    evapRows.push([`Caldo Saída (${uFlow})`, ...ef.map((e) => r(cvMassFlow(e.juice_side_out.flow_lb_per_hr, unitSys), 1))]);
    evapRows.push([`Vapor Calandra (${uFlow})`, ...ef.map((e) => r(cvMassFlow(e.calandria_side.flow_lb_per_hr, unitSys), 1))]);
    evapRows.push(['Brix Saída (°Bx)', ...ef.map((e) => r(e.juice_side_out.brix, 2))]);
    evapRows.push([`Pressão Vapor (${uPsia})`, ...ef.map((e) => r(cvPsia(e.vapor_pressure_psia, unitSys), 2))]);
    evapRows.push([`Temp Calandra (${uTemp})`, ...ef.map((e) => r(cvTemp(e.calandria_side.sat_temp_deg_F, unitSys), 1))]);
    evapRows.push([`U Calculado (${uU})`, ...ef.map((e) => r(cvU(e.heat_xfer_U, unitSys), 1))]);
    evapRows.push([`U Dessin (${uU})`, ...ef.map((e) => r(cvU(e.dessin_U, unitSys), 1))]);
    evapRows.push([]);
  }
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(evapRows), 'Evaporacao');

  // 5. Cozimento
  const panRows = [
    ['TACHOS A VÁCUO', PAN_SCHEME_META[config.pan.scheme].label],
    ['Tacho', `Massa (${uFlow})`, 'Brix (°Bx)', 'Pureza Licor-Mãe (%)', `Vapor (${uFlow})`, 'Tipo Vapor', `Pressão (${uPsia})`],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ...plant.panStations.pans.map((p: any) => [
      p.name,
      r(cvMassFlow(p.massecuite_flow_lb_hr, unitSys), 1),
      r(p.masse_brix, 2),
      r(p.ml_purity, 2),
      r(cvMassFlow(p.steam_flow_lb_hr, unitSys), 1),
      STEAM_TYPE_LABELS[p.steam_type] || 'Escape',
      r(cvPsia(p.massecuite.vapor_pressure_psia, unitSys), 2),
    ]),
    [],
    ['CENTRÍFUGAS'],
    ['Estação', `Açúcar (${uFlow})`, 'Pureza Açúcar (%)', `Mel (${uFlow})`, 'Pureza Mel (%)', `Água Lavagem (${uFlow})`],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ...plant.panStations.centrifugals.map(([, c]: [string, any]) => [
      c.name,
      r(cvMassFlow(c.sugar_wet_lb_hr, unitSys), 1),
      r(c.sugar_purity, 2),
      r(cvMassFlow(c.molasses_flow_lb_hr, unitSys), 1),
      r(c.molasses_purity, 2),
      r(cvMassFlow(c.wash_water_lb_hr, unitSys), 1),
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(panRows), 'Cozimento');

  // 6. Vapor, Turbinas e Caldeira
  const steamRows = [
    ['BALANÇO DE VAPOR DE ESCAPE'],
    ['Consumidor', `Demanda (${uFlow})`],
    ['Evaporadores', r(cvMassFlow(plant.exhaust.exhaust_for_evaporators, unitSys), 1)],
    ['Tachos (Cozimento)', r(cvMassFlow(plant.exhaust.exhaust_for_pans, unitSys), 1)],
    ['Aquecedores de Caldo', r(cvMassFlow(plant.exhaust.exhaust_for_heaters, unitSys), 1)],
    ['Desaerador', r(cvMassFlow(plant.exhaust.exhaust_for_da, unitSys), 1)],
    ['Perdas de Rede', r(cvMassFlow(plant.exhaust.exh_losses, unitSys), 1)],
    ['TOTAL ESCAPE REQUERIDO', r(cvMassFlow(plant.exhaust.total_exhaust_required, unitSys), 1)],
    [],
    ['TURBINAS'],
    ['Grupo / Unidade', `Potência (${uPwr})`, `Vapor Vivo (${uFlow})`, `Escape Disp. (${uFlow})`],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ...[...plant.knfTrbs.turbines, ...plant.millTrbs.turbines, ...plant.miscTrbs.turbines].map((t: any) => [
      t.name,
      r(cvPower(t.hp_demand, unitSys), 1),
      r(cvMassFlow(t.steam_flow_lb_hr, unitSys), 1),
      r(cvMassFlow(t.exhaust_available, unitSys), 1),
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(steamRows), 'Vapor e Turbinas');

  // 7. Torre e Condensados
  const utilRows = [
    ['CONDENSADORES & TORRE DE RESFRIAMENTO'],
    ['Condensador', `Vapor (${uFlow})`, `T sat (${uTemp})`, `Água Injeção (${uFlow})`, `T saída (${uTemp})`],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ...plant.ctwrs.condensers.map(([name, cd]: [string, any]) => [
      name,
      r(cvMassFlow(cd.vapor_flow_lb_hr, unitSys), 1),
      r(cvTemp(cd.vapor_sat_temp_F, unitSys), 1),
      r(cvMassFlow(cd.injection_water_flow_lb_hr, unitSys), 1),
      r(cvTemp(cd.water_outlet_temp_F, unitSys), 1),
    ]),
    [],
    ['BALANÇO DE CONDENSADOS'],
    ['Demanda', `Vazão Total (${uFlow})`, 'Método', `Condensado (${uFlow})`, `Água Poço (${uFlow})`],
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    ...plant.condBal.demands.map((d: any) => [
      d.name,
      r(cvMassFlow(d.flow_lb_hr, unitSys), 1),
      d.method,
      r(cvMassFlow(d.condensate_flow_lb_hr, unitSys), 1),
      r(cvMassFlow(d.well_water_flow_lb_hr, unitSys), 1),
    ]),
  ];
  XLSX.utils.book_append_sheet(wb, XLSX.utils.aoa_to_sheet(utilRows), 'Torre e Condensados');

  const safeName = scenarioName.replace(/[^a-zA-Z0-9_-]/g, '_');
  XLSX.writeFile(wb, `${safeName}_${unitSys}.xlsx`);
}
