import {
  AuxillaryTurbines,
  Boiler,
  CanePrepTurbines,
  Centrifugal,
  Clarification,
  CondensateBalance,
  CondensateDemand,
  CoolingTowerSystem,
  Crystallizer,
  Deaerator,
  EvaporatorSetIAPWS,
  FourBoilingDoubleMagma,
  JuiceHeaterShellTube,
  JuiceHeatingStation,
  MillFloor,
  MillTurbines,
  Pan,
  Reheater,
  SteamStream,
  SteamStreamAdapter,
  SugarStream,
  ThreeBoiling,
  ThreeBoilingDoubleMagma,
  TwoBoiling,
  convert_inHg_vacuum_to_psia,
  convert_psig_to_psia,
} from './caneEngine.js';
import type {
  CentrifugalUnitConfig,
  PanSchemeId,
  PanUnitConfig,
  PlantConfig,
  PlantResult,
  ProcessAlert,
} from './types';

export const PAN_SCHEME_META: Record<
  PanSchemeId,
  { label: string; shortLabel: string; description: string }
> = {
  threeDoubleMagma: {
    label: '3 Massas — Duplo Magma (A · B · C)',
    shortLabel: '3 Massas Duplo Magma',
    description: 'Esquema padrão de alta eficiência: pé de magma C para massa B e pé de magma B para massa A, com refundição parcial.',
  },
  fourDoubleMagma: {
    label: '4 Massas — Duplo Magma (A1 · A2 · B · C)',
    shortLabel: '4 Massas Duplo Magma',
    description: 'Produção de açúcar A1 e A2 separados para alta pureza de açúcar bruto com duplo magma B/C.',
  },
  threeBoiling: {
    label: '3 Massas — Magma Simples (A · B · C)',
    shortLabel: '3 Massas Simples',
    description: 'Esquema clássico de três cozimentos com magma C distribuído para pés de A e B.',
  },
  twoBoiling: {
    label: '2 Massas — Esquema Simplificado (A · C)',
    shortLabel: '2 Massas (A · C)',
    description: 'Operação enxuta com cozimentos A, Grão e C, indicada para caldos de menor pureza ou plantas compactas.',
  },
};

export const STEAM_TYPE_LABELS = ['Escape', 'Vapor V1', 'Vapor V2', 'Vapor V3', 'Vapor V4'];

export function createDefaultConfig(): PlantConfig {
  return {
    mill: {
      cane_tpd: 15000,
      cane_pol_pct: 13.5,
      cane_fiber_pct: 14.5,
      imbibition_pct_on_cane: 25,
      bagasse_pol_pct: 2.04,
      last_roll_purity: 76,
      bagasse_moisture_pct: 48.5,
      bagasse_ash_pct: 3,
      mix_juice_purity: 87.29,
      number_of_mills: 5,
      juice_temp_F: 120,
    },
    clar: {
      filter_wash_water_pct_on_cane: 5,
      filter_cake_pct_on_cane: 5.0,
      filter_cake_pol_pct: 3.5,
      clarified_juice_purity: 87.5,
      limed_juice_cold_temp_f: 120,
      limed_juice_hot_temp_f: 218,
      clarified_juice_temp_f: 205,
      lime_lb_per_ton_cane: 1.3,
      lime_baume: 10,
      polymer_lb_per_ton_cane: 0.045,
      polymer_conc_ppm: 5000,
      clarifier_underflow_pct_cane: 20,
    },
    heaters: {
      mode: 'parallel',
      fabrication_exhaust_psig: 13.6,
      area1: 11000,
      area2: 5000,
      split1_pct: 75,
      U: 200,
      series_temp1_F: 180,
    },
    evap: {
      target_brix_out: 63,
      injection_water_temp_F: 90,
      sets: [
        {
          name: 'Trem 1 (Quádruplo Efeito)',
          areas: '72000,49000,49000,49000',
          supply_steam_psig: 13.6,
          last_effect_inhg: 24.994188081494602,
          dessin_coefficient: 18000,
          v1_split_pct: 100,
        },
      ],
    },
    pan: {
      scheme: 'threeDoubleMagma',
      syrup_brix: 63,
      twoBoiling: {
        A: { area: 22500, vac: 23.5, ss: 1.2, brix: 92, mlp: 55, cal_psig: 7, steam_type: 0, loss: 2 },
        grain: { area: 3000, vac: 25.5, ss: 1.2, brix: 88, mlp: 45, cal_psig: 15, steam_type: 0, loss: 5 },
        C: { area: 12000, vac: 26.5, ss: 1.2, brix: 95.5, mlp: 30, cal_psig: 7, steam_type: 1, loss: 5 },
        Acen: { mol_brix: 82, prise: 2, moist: 0.3, purity: 99.4 },
        Ccen: { mol_brix: 82, prise: 4, moist: 5, purity: 78 },
        c_remelt_pct: 20,
        syrup_to_grain_pct: 1,
        syrup_to_C_pct: 5,
        a_mol_to_grain_pct: 3,
        a_mol_top_off_pct: 30,
        c_mol_top_off_pct: 20,
      },
      threeBoiling: {
        A: { area: 22500, vac: 23.5, ss: 1.2, brix: 92, mlp: 65, cal_psig: 7, steam_type: 0, loss: 2 },
        B: { area: 7500, vac: 25, ss: 1.2, brix: 94, mlp: 48, cal_psig: 15, steam_type: 0, loss: 5 },
        grain: { area: 3000, vac: 25.5, ss: 1.2, brix: 88, mlp: 39, cal_psig: 15, steam_type: 0, loss: 5 },
        C: { area: 12000, vac: 26.5, ss: 1.2, brix: 95.5, mlp: 33, cal_psig: 7, steam_type: 1, loss: 5 },
        Acen: { mol_brix: 78, prise: 2, moist: 0.2, purity: 99.7 },
        Bcen: { mol_brix: 80, prise: 2, moist: 5, purity: 92 },
        Ccen: { mol_brix: 80, prise: 4, moist: 5, purity: 82 },
        c_magma_A_footing_pct: 40,
        c_magma_B_footing_pct: 40,
        a_mol_to_grain_pct: 3,
        b_mol_to_grain_pct: 10,
        syrup_to_grain_pct: 1,
        a_mol_top_off_pct: 0,
        b_mol_top_off_pct: 20,
        c_mol_top_off_pct: 20,
      },
      threeDoubleMagma: {
        A: { area: 22500, vac: 23.5, ss: 1.2, brix: 92.8, mlp: 73.5, cal_psig: 13.6, steam_type: 0, loss: 2 },
        B: { area: 7500, vac: 25, ss: 1.2, brix: 94.8, mlp: 53.3, cal_psig: 13.6, steam_type: 0, loss: 5 },
        grain: { area: 3000, vac: 25.5, ss: 1.2, brix: 90.4, mlp: 45, cal_psig: 13.6, steam_type: 0, loss: 5 },
        C: { area: 12000, vac: 26.5, ss: 1.2, brix: 93.5, mlp: 35.9, cal_psig: 6.94, steam_type: 1, loss: 5 },
        Acen: { mol_brix: 85.38, prise: 0, moist: 0.15, purity: 99.6 },
        Bcen: { mol_brix: 89.75, prise: 0, moist: 1, purity: 90.5 },
        Ccen: { mol_brix: 90, prise: 0, moist: 3.06, purity: 80 },
        b_remelt_pct: 20,
        c_remelt_pct: 50,
        a_mol_grain_pct: 6.92,
        b_mol_grain_pct: 11.02,
      },
      fourDoubleMagma: {
        A1: { area: 16000, vac: 23.5, ss: 1.2, brix: 92, mlp: 75, cal_psig: 7, steam_type: 1, loss: 2 },
        A2: { area: 6000, vac: 23.5, ss: 1.2, brix: 92, mlp: 70, cal_psig: 7, steam_type: 0, loss: 2 },
        B: { area: 7500, vac: 25, ss: 1.2, brix: 94, mlp: 52, cal_psig: 15, steam_type: 0, loss: 5 },
        grain: { area: 3000, vac: 25.5, ss: 1.2, brix: 88, mlp: 45, cal_psig: 15, steam_type: 0, loss: 5 },
        C: { area: 12000, vac: 26.5, ss: 1.2, brix: 95.5, mlp: 33, cal_psig: 7, steam_type: 1, loss: 5 },
        A1cen: { mol_brix: 82, prise: 0, moist: 0.2, purity: 99.7 },
        A2cen: { mol_brix: 82, prise: 0, moist: 0.2, purity: 99.3 },
        Bcen: { mol_brix: 82, prise: 0, moist: 5, purity: 92 },
        Ccen: { mol_brix: 82, prise: 0, moist: 5, purity: 82 },
        syrup_to_A1_pct: 75,
        syrup_to_A2_pct: 20,
        a1_mol_to_A2_pct: 80,
        a1_mol_to_grain_pct: 3,
        a2_mol_to_grain_pct: 0,
        b_mol_to_grain_pct: 10,
        b_magma_A1_pct: 40,
        b_magma_A2_pct: 40,
        c_magma_B_pct: 80,
      },
    },
    deaerator: {
      deaerator_psig: 12.6,
      water_in_deg_F: 210,
      water_in_lb_hr: 650000,
      vent_pct: 4,
    },
    boiler: {
      efficiency: 55,
      pressure_psig: 205,
      deg_superheat: 0,
      capacity: 955000,
    },
    turbines: {
      mill_hp: 11,
      mill_eff: 55,
      canePrep: [
        { name: 'Desfibrador', hp: 0, eff: 55 },
        { name: 'Picador 1', hp: 14, eff: 55 },
        { name: 'Picador 2', hp: 14, eff: 55 },
        { name: 'Picador 3', hp: 14, eff: 55 },
      ],
      misc: [
        { name: 'Exaustor ID 123', hp: 600, eff: 55 },
        { name: 'Exaustor ID 4', hp: 200, eff: 55 },
        { name: 'Exaustor ID 5', hp: 450, eff: 55 },
        { name: 'Exaustor ID 6', hp: 700, eff: 55 },
        { name: 'Exaustor ID 7', hp: 1100, eff: 55 },
        { name: 'Ventilador FD 7', hp: 300, eff: 55 },
        { name: 'Bomba BFW 1', hp: 700, eff: 55 },
        { name: 'Bomba JCE 1', hp: 400, eff: 55 },
      ],
      live_steam_psig: 165.3,
      exhaust_psig: 15,
      live_steam_jets: 25000,
      live_steam_loss_pct: 2,
      exh_losses_pct: 5,
    },
    cooling: {
      cool_water_temp_F: 90,
      percent_blowdown: 10,
      makeup_water_temp_F: 70,
    },
    condensate: {
      well_water_temp_F: 70,
      combined_condensate_temp_F: 210,
      bfw_temp_F: 210,
      imbibition_temp_F: 150,
      wash_water_temp_F: 180,
      dilution_temp_F: 150,
    },
  };
}

export const PLANT_PRESETS: { id: string; name: string; subtitle: string; build: () => PlantConfig }[] = [
  {
    id: 'ref-15k',
    name: 'Usina Referência (15.000 TPD)',
    subtitle: '5 ternos · Quádruplo efeito · 3 Massas Duplo Magma',
    build: () => createDefaultConfig(),
  },
  {
    id: 'high-20k-2trains',
    name: 'Alta Capacidade (20.000 TPD · 2 Trens)',
    subtitle: '6 ternos · 2 conjuntos de evaporação · 4 Massas Duplo Magma',
    build: () => {
      const cfg = createDefaultConfig();
      cfg.mill.cane_tpd = 20000;
      cfg.mill.number_of_mills = 6;
      cfg.mill.cane_pol_pct = 14.1;
      cfg.evap.sets = [
        {
          name: 'Trem A (Quádruplo)',
          areas: '54000,36000,36000,36000',
          supply_steam_psig: 14.5,
          last_effect_inhg: 25.0,
          dessin_coefficient: 18500,
          v1_split_pct: 55,
        },
        {
          name: 'Trem B (Quádruplo)',
          areas: '45000,32000,32000,32000',
          supply_steam_psig: 14.5,
          last_effect_inhg: 25.0,
          dessin_coefficient: 18500,
          v1_split_pct: 45,
        },
      ];
      cfg.pan.scheme = 'fourDoubleMagma';
      cfg.boiler.capacity = 1280000;
      cfg.boiler.efficiency = 64;
      cfg.deaerator.water_in_lb_hr = 860000;
      return cfg;
    },
  },
  {
    id: 'compact-8k',
    name: 'Planta Compacta (8.000 TPD)',
    subtitle: '4 ternos · Aquecedores em série · 2 Massas',
    build: () => {
      const cfg = createDefaultConfig();
      cfg.mill.cane_tpd = 8000;
      cfg.mill.number_of_mills = 4;
      cfg.heaters.mode = 'series';
      cfg.heaters.area1 = 6000;
      cfg.heaters.area2 = 3500;
      cfg.evap.sets = [
        {
          name: 'Trem 1 (Quádruplo)',
          areas: '40000,28000,28000,28000',
          supply_steam_psig: 13.6,
          last_effect_inhg: 25.0,
          dessin_coefficient: 18000,
          v1_split_pct: 100,
        },
      ];
      cfg.pan.scheme = 'twoBoiling';
      cfg.boiler.capacity = 540000;
      cfg.deaerator.water_in_lb_hr = 360000;
      return cfg;
    },
  },
];

export function parseAreas(str: string): number[] {
  return String(str)
    .split(',')
    .map((s) => parseFloat(s.trim()))
    .filter((n) => Number.isFinite(n) && n > 0);
}

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function solveEvaporatorSets(args: {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  juice_in: any;
  set_configs: {
    name: string;
    effect_areas_ft2: number[];
    supply_steam_psia: number;
    last_effect_psia: number;
    dessin_coefficient: number;
    vapor_bleeds: number[];
  }[];
  target_brix_out: number;
  injection_water_temp_F: number;
  n_iterations?: number;
  dampening?: number;
}) {
  const {
    juice_in,
    set_configs,
    target_brix_out,
    injection_water_temp_F,
    n_iterations = 10,
    dampening = 0.2,
  } = args;

  const n_sets = set_configs.length;
  const juice_flow_lb_per_hr = juice_in.flow_lb_per_hr;
  let fracs = Array(n_sets).fill(1 / n_sets);

  const sets = set_configs.map((cfg, idx) => {
    const j = SugarStream.copy(juice_in, { flow_lb_per_hr: fracs[idx] * juice_flow_lb_per_hr });
    return new EvaporatorSetIAPWS({
      juice_in: j,
      effect_areas_ft2: cfg.effect_areas_ft2,
      supply_steam: new SteamStreamAdapter({ P_psia: cfg.supply_steam_psia, flow_lb_per_hr: 0 }),
      last_effect_pressure_psia: cfg.last_effect_psia,
      target_brix_out,
      dessin_coefficient: cfg.dessin_coefficient,
      vapor_bleeds: cfg.vapor_bleeds,
      injection_water_temp_F,
      name: cfg.name,
    });
  });

  if (n_sets === 1) {
    sets[0].adjust_pressure_profile();
    return sets;
  }

  const setWeights = sets.map((s) => s.weight_for_init_distr);
  const swSum = setWeights.reduce((a, b) => a + b, 0) || 1;
  fracs = setWeights.map((w) => w / swSum);
  sets.forEach((evap, i) => {
    evap.juice_in.flow_lb_per_hr = fracs[i] * juice_flow_lb_per_hr;
    evap.adjust_pressure_profile();
  });

  for (let iter = 0; iter < n_iterations; iter++) {
    const uVals = sets.map((s) => s.U_ratio_avg);
    const uAvg = uVals.reduce((a, b) => a + b, 0) / n_sets;
    const newFracs: number[] = [];
    for (let i = 0; i < n_sets - 1; i++) {
      const ratio = uVals[i] !== 0 ? uAvg / uVals[i] : 1.0;
      newFracs.push(fracs[i] * ratio ** dampening);
    }
    newFracs.push(Math.max(0, 1 - newFracs.reduce((a, b) => a + b, 0)));
    fracs = newFracs;
    sets.forEach((evap, i) => {
      evap.juice_in.flow_lb_per_hr = fracs[i] * juice_flow_lb_per_hr;
      evap.adjust_pressure_profile();
    });
  }

  return sets;
}

const mkPan = (cfg: PanUnitConfig, name: string) =>
  new Pan({
    feed_streams: null,
    heating_surface_ft2: cfg.area,
    inches_vacuum: cfg.vac,
    supersaturation: cfg.ss,
    head_ft: 2,
    masse_brix: cfg.brix,
    ml_purity: cfg.mlp,
    calandria_pressure_psia: convert_psig_to_psia(cfg.cal_psig),
    steam_type: cfg.steam_type,
    heat_loss_factor: cfg.loss / 100,
    name,
  });

const mkCen = (cfg: CentrifugalUnitConfig, name: string) =>
  new Centrifugal({
    massecuite: null,
    massecuite_flow_lb_hr: 0,
    target_molasses_brix: cfg.mol_brix,
    purity_rise: cfg.prise,
    sugar_moisture: cfg.moist,
    sugar_purity: cfg.purity,
    sugar_temp: 150,
    molasses_temp: 145,
    name,
  });

const mkCrys = (mlp_out: number) =>
  new Crystallizer({
    massecuite_in: null,
    massecuite_flow_lb_hr: 0,
    masse_temp_out_deg_F: 120,
    ml_purity_out: mlp_out,
    water_temp_in_deg_F: 85,
    water_temp_out_deg_F: 105,
    name: 'Cristalizadores C',
  });

const mkReheat = () =>
  new Reheater({
    massecuite_in: null,
    massecuite_flow_lb_hr: 0,
    masse_temp_out_deg_F: 140,
    water_temp_in_deg_F: 150,
    water_temp_out_deg_F: 135,
    name: 'Reaquecedores C',
  });

// eslint-disable-next-line @typescript-eslint/no-explicit-any
function buildPanFloor(state: PlantConfig, syrup: any, injection_water_temp_F: number) {
  const scheme = state.pan.scheme;
  if (scheme === 'twoBoiling') {
    const s = state.pan.twoBoiling;
    const instance = new TwoBoiling({
      syrup,
      A_pans: mkPan(s.A, 'Tachos A'),
      C_pans: mkPan(s.C, 'Tachos C'),
      grain_pans: mkPan(s.grain, 'Tachos de Grão'),
      A_centrifugals: mkCen(s.Acen, 'Centrífugas A'),
      C_centrifugals: mkCen(s.Ccen, 'Centrífugas C'),
      C_crystallizers: mkCrys(s.C.mlp),
      C_reheaters: mkReheat(),
      c_magma_remelt_pct: s.c_remelt_pct,
      syrup_to_grain_pct: s.syrup_to_grain_pct,
      syrup_to_C_pct: s.syrup_to_C_pct,
      a_mol_to_grain_pct: s.a_mol_to_grain_pct,
      a_mol_top_off_pct: s.a_mol_top_off_pct,
      c_mol_top_off_pct: s.c_mol_top_off_pct,
      injection_water_temp_F,
    });
    return {
      instance,
      pans: [instance.A_pans, instance.grain_pans, instance.C_pans],
      centrifugals: [
        ['Centrífugas A', instance.A_centrifugals],
        ['Centrífugas C', instance.C_centrifugals],
      ] as [string, unknown][],
    };
  }

  if (scheme === 'threeBoiling') {
    const s = state.pan.threeBoiling;
    const instance = new ThreeBoiling({
      syrup,
      A_pans: mkPan(s.A, 'Tachos A'),
      B_pans: mkPan(s.B, 'Tachos B'),
      grain_pans: mkPan(s.grain, 'Tachos de Grão'),
      C_pans: mkPan(s.C, 'Tachos C'),
      A_centrifugals: mkCen(s.Acen, 'Centrífugas A'),
      B_centrifugals: mkCen(s.Bcen, 'Centrífugas B'),
      C_centrifugals: mkCen(s.Ccen, 'Centrífugas C'),
      C_crystallizers: mkCrys(s.C.mlp),
      C_reheaters: mkReheat(),
      c_magma_A_footing_pct: s.c_magma_A_footing_pct,
      c_magma_B_footing_pct: s.c_magma_B_footing_pct,
      syrup_to_grain_pct: s.syrup_to_grain_pct,
      a_mol_to_grain_pct: s.a_mol_to_grain_pct,
      b_mol_to_grain_pct: s.b_mol_to_grain_pct,
      a_mol_top_off_pct: s.a_mol_top_off_pct,
      b_mol_top_off_pct: s.b_mol_top_off_pct,
      c_mol_top_off_pct: s.c_mol_top_off_pct,
      injection_water_temp_F,
    });
    return {
      instance,
      pans: [instance.A_pans, instance.B_pans, instance.grain_pans, instance.C_pans],
      centrifugals: [
        ['Centrífugas A', instance.A_centrifugals],
        ['Centrífugas B', instance.B_centrifugals],
        ['Centrífugas C', instance.C_centrifugals],
      ] as [string, unknown][],
    };
  }

  if (scheme === 'fourDoubleMagma') {
    const s = state.pan.fourDoubleMagma;
    const instance = new FourBoilingDoubleMagma({
      syrup,
      A1_pans: mkPan(s.A1, 'Tachos A1'),
      A2_pans: mkPan(s.A2, 'Tachos A2'),
      B_pans: mkPan(s.B, 'Tachos B'),
      grain_pans: mkPan(s.grain, 'Tachos de Grão'),
      C_pans: mkPan(s.C, 'Tachos C'),
      A1_centrifugals: mkCen(s.A1cen, 'Centrífugas A1'),
      A2_centrifugals: mkCen(s.A2cen, 'Centrífugas A2'),
      B_centrifugals: mkCen(s.Bcen, 'Centrífugas B'),
      C_centrifugals: mkCen(s.Ccen, 'Centrífugas C'),
      C_crystallizers: mkCrys(s.C.mlp),
      C_reheaters: mkReheat(),
      syrup_to_A1_pans_pct: s.syrup_to_A1_pct,
      syrup_to_A2_pans_pct: s.syrup_to_A2_pct,
      a1_mol_to_A2_pct: s.a1_mol_to_A2_pct,
      a1_mol_to_grain_pct: s.a1_mol_to_grain_pct,
      a2_mol_to_grain_pct: s.a2_mol_to_grain_pct,
      b_mol_to_grain_pct: s.b_mol_to_grain_pct,
      b_magma_A1_footing_pct: s.b_magma_A1_pct,
      b_magma_A2_footing_pct: s.b_magma_A2_pct,
      c_magma_B_footing_pct: s.c_magma_B_pct,
      injection_water_temp_F,
    });
    return {
      instance,
      pans: [instance.A1_pans, instance.A2_pans, instance.B_pans, instance.grain_pans, instance.C_pans],
      centrifugals: [
        ['Centrífugas A1', instance.A1_centrifugals],
        ['Centrífugas A2', instance.A2_centrifugals],
        ['Centrífugas B', instance.B_centrifugals],
        ['Centrífugas C', instance.C_centrifugals],
      ] as [string, unknown][],
    };
  }

  // threeDoubleMagma
  const s = state.pan.threeDoubleMagma;
  const instance = new ThreeBoilingDoubleMagma({
    syrup,
    A_pans: mkPan(s.A, 'Tachos A'),
    B_pans: mkPan(s.B, 'Tachos B'),
    grain_pans: mkPan(s.grain, 'Tachos de Grão'),
    C_pans: mkPan(s.C, 'Tachos C'),
    A_centrifugals: mkCen(s.Acen, 'Centrífugas A'),
    B_centrifugals: mkCen(s.Bcen, 'Centrífugas B'),
    C_centrifugals: mkCen(s.Ccen, 'Centrífugas C'),
    C_crystallizers: mkCrys(s.C.mlp),
    C_reheaters: mkReheat(),
    b_magma_remelt_pct: s.b_remelt_pct,
    c_magma_remelt_pct: s.c_remelt_pct,
    a_mol_to_grain_pct: s.a_mol_grain_pct,
    b_mol_to_grain_pct: s.b_mol_grain_pct,
    syrup_to_grain_pct: 0,
    a_mol_top_off_pct: 0,
    a_mol_dilution_brix: 80,
    b_mol_dilution_brix: 80,
    b_magma_brix: 93.7,
    c_magma_brix: 93.8,
    b_remelt_brix: 65,
    c_remelt_brix: 65,
    injection_water_temp_F,
  });
  return {
    instance,
    pans: [instance.A_pans, instance.B_pans, instance.grain_pans, instance.C_pans],
    centrifugals: [
      ['Centrífugas A', instance.A_centrifugals],
      ['Centrífugas B', instance.B_centrifugals],
      ['Centrífugas C', instance.C_centrifugals],
    ] as [string, unknown][],
  };
}

export function computePlant(state: PlantConfig): PlantResult {
  // 1. MILL FLOOR
  const mill = new MillFloor({
    cane_tpd: state.mill.cane_tpd,
    cane_pol_pct: state.mill.cane_pol_pct,
    cane_fiber_pct: state.mill.cane_fiber_pct,
    imbibition_pct_on_cane: state.mill.imbibition_pct_on_cane,
    bagasse_pol_pct: state.mill.bagasse_pol_pct,
    last_roll_purity: state.mill.last_roll_purity,
    bagasse_moisture_pct: state.mill.bagasse_moisture_pct,
    bagasse_ash_pct: state.mill.bagasse_ash_pct,
    mix_juice_purity: state.mill.mix_juice_purity,
    number_of_mills: Math.max(2, Math.round(state.mill.number_of_mills)),
    juice_temp_F: state.mill.juice_temp_F,
  });

  // 2. CLARIFICATION
  const clar = new Clarification({
    mixed_juice_stream: mill.mixed_juice_stream,
    cane_tpd: mill.cane_tpd,
    filter_wash_water_pct_on_cane: state.clar.filter_wash_water_pct_on_cane,
    filter_cake_pct_on_cane: state.clar.filter_cake_pct_on_cane,
    filter_cake_pol_pct: state.clar.filter_cake_pol_pct,
    clarified_juice_purity: state.clar.clarified_juice_purity,
    limed_juice_cold_temp_f: state.clar.limed_juice_cold_temp_f,
    limed_juice_hot_temp_f: state.clar.limed_juice_hot_temp_f,
    clarified_juice_temp_f: state.clar.clarified_juice_temp_f,
    lime_lb_per_ton_cane: state.clar.lime_lb_per_ton_cane,
    lime_baume: state.clar.lime_baume,
    polymer_lb_per_ton_cane: state.clar.polymer_lb_per_ton_cane,
    polymer_conc_ppm: state.clar.polymer_conc_ppm,
    clarifier_underflow_pct_cane: state.clar.clarifier_underflow_pct_cane,
  });
  const filter_wash_water_lb_hr = (state.clar.filter_wash_water_pct_on_cane * mill.cane_lb_hr) / 100;

  // 3. JUICE HEATERS
  const fabExhPsia = convert_psig_to_psia(state.heaters.fabrication_exhaust_psig);
  const coldJuice = clar.limed_juice_cold_stream;
  const juiceTOut = state.clar.limed_juice_hot_temp_f;
  const heatMode = state.heaters.mode;
  const tempOuts = heatMode === 'series' ? [state.heaters.series_temp1_F, juiceTOut] : [juiceTOut, juiceTOut];
  const h1 = new JuiceHeaterShellTube({
    cold_stream: coldJuice,
    hot_stream: new SteamStream({ x: 1, P: fabExhPsia }),
    name: 'Aquecedor 1 (Escape)',
    juice_out_temp_degF: tempOuts[0],
    U_btu_per_ft2_degF: state.heaters.U,
    installed_area_ft2: state.heaters.area1,
    steam_type: 0,
  });
  const h2 = new JuiceHeaterShellTube({
    cold_stream: coldJuice,
    hot_stream: new SteamStream({ x: 1, P: fabExhPsia }),
    name: 'Aquecedor 2 (Escape)',
    juice_out_temp_degF: tempOuts[1],
    U_btu_per_ft2_degF: state.heaters.U,
    installed_area_ft2: state.heaters.area2,
    steam_type: 0,
  });
  const heaters = new JuiceHeatingStation({
    cold_stream: coldJuice,
    heaters: [h1, h2],
    mode: heatMode,
    split_pcts: heatMode === 'parallel' ? [state.heaters.split1_pct, 100 - state.heaters.split1_pct] : null,
    name: heatMode === 'parallel' ? 'Bateria de Aquecedores em Paralelo' : 'Bateria de Aquecedores em Série',
  });

  // 4. PAN FLOOR
  const cj = clar.clarified_juice_stream;
  const syrup_lb_hr = (cj.flow_lb_per_hr * cj.brix) / state.pan.syrup_brix;
  const syrup = SugarStream.copy(cj, { flow_lb_per_hr: syrup_lb_hr, brix: state.pan.syrup_brix });
  const { instance: panFloor, pans, centrifugals } = buildPanFloor(state, syrup, state.evap.injection_water_temp_F);
  const panStations = { pans, centrifugals };

  // 5. EVAPORATION
  const v1_demand = heaters.total_V1_steam_lb_hr + panFloor.total_V1_steam_lb_hr;
  const v1SplitTotal = state.evap.sets.reduce((s, cfg) => s + cfg.v1_split_pct, 0) || 1;
  const evapSetConfigs = state.evap.sets.map((cfg) => {
    const effect_areas_ft2 = parseAreas(cfg.areas);
    if (effect_areas_ft2.length < 1) {
      throw new Error(`${cfg.name}: informe ao menos uma área de efeito válida.`);
    }
    return {
      name: cfg.name,
      effect_areas_ft2,
      supply_steam_psia: convert_psig_to_psia(cfg.supply_steam_psig),
      last_effect_psia: convert_inHg_vacuum_to_psia(cfg.last_effect_inhg),
      dessin_coefficient: cfg.dessin_coefficient,
      vapor_bleeds: [(cfg.v1_split_pct / v1SplitTotal) * v1_demand],
    };
  });

  const evapSets = solveEvaporatorSets({
    juice_in: cj,
    set_configs: evapSetConfigs,
    target_brix_out: state.evap.target_brix_out,
    injection_water_temp_F: state.evap.injection_water_temp_F,
  });

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const lastOutOf = (e: any) => e.evaporator_list[e.evaporator_list.length - 1].juice_side_out;
  const evapTotalSyrup = evapSets.reduce((s, e) => s + lastOutOf(e).flow_lb_per_hr, 0);
  const evapSummary = {
    totalSteam: evapSets.reduce((s, e) => s + e.supply_steam.flow_lb_per_hr, 0),
    totalSyrupOut: evapTotalSyrup,
    avgSyrupBrix:
      evapTotalSyrup > 0
        ? evapSets.reduce((s, e) => s + lastOutOf(e).brix * lastOutOf(e).flow_lb_per_hr, 0) / evapTotalSyrup
        : 0,
    avgURatio: evapSets.reduce((s, e) => s + e.U_ratio_avg, 0) / evapSets.length,
    totalInjection: evapSets.reduce((s, e) => s + e.condenser.injection_water_flow_lb_hr, 0),
    v1Demand: v1_demand,
  };

  // 6. DEAERATOR
  const da = new Deaerator({
    deaerator_psig: state.deaerator.deaerator_psig,
    water_in_deg_F: state.deaerator.water_in_deg_F,
    water_in_lb_hr: state.deaerator.water_in_lb_hr,
    vent_pct: state.deaerator.vent_pct,
  });

  // 7. EXHAUST STEAM SUMMARY
  const exhaust_for_evaporators = evapSummary.totalSteam;
  const exhaust_for_pans = panFloor.total_exhaust_steam_lb_hr;
  const exhaust_for_heaters = heaters.total_exhaust_steam_lb_hr;
  const exhaust_for_da = da.steam_flow_lb_hr;
  const subtotal_exh = exhaust_for_evaporators + exhaust_for_pans + exhaust_for_heaters + exhaust_for_da;
  const exh_losses = (subtotal_exh * state.turbines.exh_losses_pct) / 100;
  const total_exhaust_required = subtotal_exh + exh_losses;
  const exhaust = {
    exhaust_for_evaporators,
    exhaust_for_pans,
    exhaust_for_heaters,
    exhaust_for_da,
    exh_losses,
    total_exhaust_required,
  };

  // 8. TURBINES
  const tons_fiber_hr = (mill.cane_fiber_pct / 100) * mill.cane_tph;
  const liveSteam = new SteamStream({ P: convert_psig_to_psia(state.turbines.live_steam_psig), x: 1 });
  const exhPsia = convert_psig_to_psia(state.turbines.exhaust_psig);

  const knfTrbs = new CanePrepTurbines({
    name_list: state.turbines.canePrep.map((u) => u.name),
    hp_ton_fiber_hr: state.turbines.canePrep.map((u) => u.hp),
    isentropic_efficiency: state.turbines.canePrep.map((u) => u.eff),
    live_steam_object: liveSteam,
    exhaust_psia: exhPsia,
    tons_fiber_hr,
  });

  const nMills = Math.max(2, Math.round(state.mill.number_of_mills));
  const millTrbs = new MillTurbines({
    hp_ton_fiber_hr: Array(nMills).fill(state.turbines.mill_hp),
    isentropic_efficiency: Array(nMills).fill(state.turbines.mill_eff),
    live_steam_object: liveSteam,
    exhaust_psia: exhPsia,
    tons_fiber_hr,
  });

  const miscTrbs = new AuxillaryTurbines({
    group_name: 'Turbinas de Ventiladores e Bombas',
    name_list: state.turbines.misc.map((u) => u.name),
    hp_list: state.turbines.misc.map((u) => u.hp),
    isentropic_efficiency: state.turbines.misc.map((u) => u.eff),
    live_steam_object: liveSteam,
    exhaust_psia: exhPsia,
  });

  const live_steam_subtotal =
    knfTrbs.total_inlet_flow_lb_hr +
    millTrbs.total_inlet_flow_lb_hr +
    miscTrbs.total_inlet_flow_lb_hr +
    state.turbines.live_steam_jets;
  const live_steam_loss_lb_hr = (live_steam_subtotal * state.turbines.live_steam_loss_pct) / 100;
  const live_steam_total_lb_hr = live_steam_subtotal + live_steam_loss_lb_hr;
  const exhaust_available =
    knfTrbs.total_exhaust_available_lb_hr +
    millTrbs.total_exhaust_available_lb_hr +
    miscTrbs.total_exhaust_available_lb_hr;
  const makeup_steam = total_exhaust_required > exhaust_available ? total_exhaust_required - exhaust_available : 0;
  const excess_exhaust = exhaust_available > total_exhaust_required ? exhaust_available - total_exhaust_required : 0;
  const steamSummary = {
    live_steam_subtotal,
    live_steam_loss_lb_hr,
    live_steam_total_lb_hr,
    exhaust_available,
    makeup_steam,
    excess_exhaust,
  };

  // 9. BOILER
  const boiler = new Boiler({
    bagasse: mill.bagasse_stream,
    efficiency: state.boiler.efficiency,
    pressure_psig: state.boiler.pressure_psig,
    deg_superheat: state.boiler.deg_superheat,
    feed_water_temp: da.water_out.T,
    capacity: state.boiler.capacity,
    name: 'Central de Caldeiras',
  });

  // 10. COOLING TOWER
  const condenserList = panFloor.pan_condensers.concat(
    evapSets.map((e) => [`${e.name} (Condensador)`, e.condenser])
  );
  const ctwrs = new CoolingTowerSystem({
    condensers: condenserList,
    cool_water_temp_F: state.cooling.cool_water_temp_F,
    percent_blowdown: state.cooling.percent_blowdown,
    makeup_water_temp_F: state.cooling.makeup_water_temp_F,
    iterations: 20,
    name: 'Sistema de Torres de Resfriamento',
  });

  // 11. CONDENSATE BALANCE
  const clean_condensate_dict = {
    'Evaporadores (1º Efeito)': evapSets.reduce((s, e) => s + e.clean_condensate, 0),
    'Cozimento (Escape)': panFloor.clean_condensate,
    'Aquecedores de Caldo': heaters.clean_condensate,
  };
  const dirty_condensate_dict = {
    'Evaporadores (Efeitos 2+)': evapSets.reduce((s, e) => s + e.dirty_condensate, 0),
    'Cozimento (V1–V4)': panFloor.dirty_condensate,
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const panWashWater = centrifugals.reduce((sum, [, cen]: [string, any]) => sum + cen.wash_water_lb_hr, 0);
  const panDilutionWater = panFloor.total_water.flow_lb_per_hr - panWashWater;
  const demands = [
    new CondensateDemand({
      name: 'Água de Alimentação de Caldeiras (BFW)',
      flow_lb_hr: da.water_in_lb_hr,
      temp_F: state.condensate.bfw_temp_F,
      method: 'blended',
    }),
    new CondensateDemand({
      name: 'Água de Embebição (Moenda)',
      flow_lb_hr: mill.imbibition_lb_hr,
      temp_F: state.condensate.imbibition_temp_F,
      method: 'blended',
    }),
    new CondensateDemand({
      name: 'Lavagem de Torta (Filtros)',
      flow_lb_hr: filter_wash_water_lb_hr,
      temp_F: 200,
      method: 'blended',
    }),
    new CondensateDemand({
      name: 'Água de Lavagem (Centrífugas)',
      flow_lb_hr: panWashWater,
      temp_F: state.condensate.wash_water_temp_F,
      method: 'cooled',
    }),
    new CondensateDemand({
      name: 'Diluição (Tachos / Méis)',
      flow_lb_hr: Math.max(panDilutionWater, 0),
      temp_F: state.condensate.dilution_temp_F,
      method: 'blended',
    }),
  ];
  const condBal = new CondensateBalance({
    clean_condensate_dict,
    dirty_condensate_dict,
    demands,
    well_water_temp_F: state.condensate.well_water_temp_F,
    combined_condensate_temp_F: state.condensate.combined_condensate_temp_F,
  });

  // 12. AUTOMATION & ENGINEERING DIAGNOSTICS
  const alerts: ProcessAlert[] = [];

  const boilerLoadPct = state.boiler.capacity > 0 ? (boiler.steam_availabe_lb_hr / state.boiler.capacity) * 100 : 0;
  const boilerLoadStr = boilerLoadPct.toLocaleString('pt-BR', { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  if (boilerLoadPct > 100) {
    alerts.push({
      id: 'boiler-overcap',
      severity: 'critical',
      sector: 'Caldeira',
      tag: 'FI-701',
      title: 'Geração potencial acima da capacidade instalada',
      detail: `O potencial de vapor do bagaço atinge ${boilerLoadStr}% da capacidade nominal da caldeira.`,
    });
  } else {
    alerts.push({
      id: 'boiler-ok',
      severity: 'ok',
      sector: 'Caldeira',
      tag: 'FI-701',
      title: 'Capacidade de geração dentro da faixa nominal',
      detail: `Carga de vapor disponível em ${boilerLoadStr}% da capacidade instalada da central.`,
    });
  }

  const totalLiveDemandWithMakeup = live_steam_total_lb_hr + makeup_steam;
  if (totalLiveDemandWithMakeup > boiler.steam_availabe_lb_hr) {
    alerts.push({
      id: 'steam-deficit',
      severity: 'critical',
      sector: 'Balanço Térmico',
      tag: 'PI-601',
      title: 'Déficit de vapor vivo frente ao bagaço disponível',
      detail: 'Demanda combinada (turbinas + válvula redutora) excede o vapor gerado apenas pelo bagaço; requer combustível auxiliar ou redução de consumo.',
    });
  } else if (makeup_steam > 0) {
    alerts.push({
      id: 'makeup-active',
      severity: 'warn',
      sector: 'Coletor Escape',
      tag: 'PV-602',
      title: 'Válvula redutora (make-up) em operação',
      detail: 'O coletor de escape necessita complementação de vapor vivo via redutora para atender à fábrica.',
    });
  } else {
    alerts.push({
      id: 'exhaust-surplus',
      severity: 'ok',
      sector: 'Coletor Escape',
      tag: 'PV-602',
      title: 'Coletor de vapor de escape autossuficiente',
      detail: 'O escape das turbinas supre 100% da demanda térmica do processo sem necessidade de make-up.',
    });
  }

  if (evapSummary.avgURatio > 1.05) {
    const uStr = evapSummary.avgURatio.toLocaleString('pt-BR', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    alerts.push({
      id: 'evap-fouling',
      severity: 'warn',
      sector: 'Evaporação',
      tag: 'TI-401',
      title: 'Taxa de transferência U acima da referência Dessin',
      detail: `Razão média U_calc/U_Dessin = ${uStr}. Área de troca pode estar subdimensionada para o Brix alvo.`,
    });
  }

  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const underSizedHeaters = heaters.heaters.filter((u: any) => u.required_area_ft2 > u.installed_area_ft2);
  if (underSizedHeaters.length > 0) {
    alerts.push({
      id: 'heater-area',
      severity: 'warn',
      sector: 'Aquecedores',
      tag: 'TI-302',
      title: 'Área requerida excede área instalada nos aquecedores',
      detail: `${underSizedHeaters.map((u: { name: string }) => u.name).join(', ')} operam acima da área nominal.`,
    });
  }

  if (condBal.condensate_surplus_deficit_lb_hr < 0) {
    alerts.push({
      id: 'condensate-deficit',
      severity: 'warn',
      sector: 'Condensados',
      tag: 'LI-901',
      title: 'Déficit no balanço de condensados',
      detail: 'Necessidade de reposição adicional de água tratada/poço para suprir demandas térmicas.',
    });
  }

  return {
    mill,
    clar,
    heaters,
    panFloor,
    panStations,
    evapSets,
    evapSummary,
    da,
    exhaust,
    knfTrbs,
    millTrbs,
    miscTrbs,
    steamSummary,
    boiler,
    ctwrs,
    condBal,
    alerts,
  };
}
