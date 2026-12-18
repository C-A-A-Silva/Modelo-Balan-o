export type UnitSystem = 'SI' | 'US';

export type PanSchemeId =
  | 'threeDoubleMagma'
  | 'fourDoubleMagma'
  | 'threeBoiling'
  | 'twoBoiling';

export interface EvapSetConfig {
  name: string;
  areas: string;
  supply_steam_psig: number;
  last_effect_inhg: number;
  dessin_coefficient: number;
  v1_split_pct: number;
}

export interface PanUnitConfig {
  area: number;
  vac: number;
  ss: number;
  brix: number;
  mlp: number;
  cal_psig: number;
  steam_type: number; // 0=Exhaust, 1=V1, 2=V2, 3=V3, 4=V4
  loss: number;
}

export interface CentrifugalUnitConfig {
  mol_brix: number;
  prise: number;
  moist: number;
  purity: number;
}

export interface TurbineUnitConfig {
  name: string;
  hp: number;
  eff: number;
}

export interface PlantConfig {
  mill: {
    cane_tpd: number;
    cane_pol_pct: number;
    cane_fiber_pct: number;
    imbibition_pct_on_cane: number;
    bagasse_pol_pct: number;
    last_roll_purity: number;
    bagasse_moisture_pct: number;
    bagasse_ash_pct: number;
    mix_juice_purity: number;
    number_of_mills: number;
    juice_temp_F: number;
  };
  clar: {
    filter_wash_water_pct_on_cane: number;
    filter_cake_pct_on_cane: number;
    filter_cake_pol_pct: number;
    clarified_juice_purity: number;
    limed_juice_cold_temp_f: number;
    limed_juice_hot_temp_f: number;
    clarified_juice_temp_f: number;
    lime_lb_per_ton_cane: number;
    lime_baume: number;
    polymer_lb_per_ton_cane: number;
    polymer_conc_ppm: number;
    clarifier_underflow_pct_cane: number;
  };
  heaters: {
    mode: 'parallel' | 'series';
    fabrication_exhaust_psig: number;
    area1: number;
    area2: number;
    split1_pct: number;
    U: number;
    series_temp1_F: number;
  };
  evap: {
    target_brix_out: number;
    injection_water_temp_F: number;
    sets: EvapSetConfig[];
  };
  pan: {
    scheme: PanSchemeId;
    syrup_brix: number;
    twoBoiling: {
      A: PanUnitConfig;
      grain: PanUnitConfig;
      C: PanUnitConfig;
      Acen: CentrifugalUnitConfig;
      Ccen: CentrifugalUnitConfig;
      c_remelt_pct: number;
      syrup_to_grain_pct: number;
      syrup_to_C_pct: number;
      a_mol_to_grain_pct: number;
      a_mol_top_off_pct: number;
      c_mol_top_off_pct: number;
    };
    threeBoiling: {
      A: PanUnitConfig;
      B: PanUnitConfig;
      grain: PanUnitConfig;
      C: PanUnitConfig;
      Acen: CentrifugalUnitConfig;
      Bcen: CentrifugalUnitConfig;
      Ccen: CentrifugalUnitConfig;
      c_magma_A_footing_pct: number;
      c_magma_B_footing_pct: number;
      a_mol_to_grain_pct: number;
      b_mol_to_grain_pct: number;
      syrup_to_grain_pct: number;
      a_mol_top_off_pct: number;
      b_mol_top_off_pct: number;
      c_mol_top_off_pct: number;
    };
    threeDoubleMagma: {
      A: PanUnitConfig;
      B: PanUnitConfig;
      grain: PanUnitConfig;
      C: PanUnitConfig;
      Acen: CentrifugalUnitConfig;
      Bcen: CentrifugalUnitConfig;
      Ccen: CentrifugalUnitConfig;
      b_remelt_pct: number;
      c_remelt_pct: number;
      a_mol_grain_pct: number;
      b_mol_grain_pct: number;
    };
    fourDoubleMagma: {
      A1: PanUnitConfig;
      A2: PanUnitConfig;
      B: PanUnitConfig;
      grain: PanUnitConfig;
      C: PanUnitConfig;
      A1cen: CentrifugalUnitConfig;
      A2cen: CentrifugalUnitConfig;
      Bcen: CentrifugalUnitConfig;
      Ccen: CentrifugalUnitConfig;
      syrup_to_A1_pct: number;
      syrup_to_A2_pct: number;
      a1_mol_to_A2_pct: number;
      a1_mol_to_grain_pct: number;
      a2_mol_to_grain_pct: number;
      b_mol_to_grain_pct: number;
      b_magma_A1_pct: number;
      b_magma_A2_pct: number;
      c_magma_B_pct: number;
    };
  };
  deaerator: {
    deaerator_psig: number;
    water_in_deg_F: number;
    water_in_lb_hr: number;
    vent_pct: number;
  };
  boiler: {
    efficiency: number;
    pressure_psig: number;
    deg_superheat: number;
    capacity: number;
  };
  turbines: {
    mill_hp: number;
    mill_eff: number;
    canePrep: TurbineUnitConfig[];
    misc: TurbineUnitConfig[];
    live_steam_psig: number;
    exhaust_psig: number;
    live_steam_jets: number;
    live_steam_loss_pct: number;
    exh_losses_pct: number;
  };
  cooling: {
    cool_water_temp_F: number;
    percent_blowdown: number;
    makeup_water_temp_F: number;
  };
  condensate: {
    well_water_temp_F: number;
    combined_condensate_temp_F: number;
    bfw_temp_F: number;
    imbibition_temp_F: number;
    wash_water_temp_F: number;
    dilution_temp_F: number;
  };
}

export interface ProcessAlert {
  id: string;
  severity: 'ok' | 'warn' | 'critical';
  sector: string;
  tag: string;
  title: string;
  detail: string;
}

export interface PlantResult {
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  mill: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  clar: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  heaters: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  panFloor: any;
  panStations: {
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    pans: any[];
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    centrifugals: [string, any][];
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  evapSets: any[];
  evapSummary: {
    totalSteam: number;
    totalSyrupOut: number;
    avgSyrupBrix: number;
    avgURatio: number;
    totalInjection: number;
    v1Demand: number;
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  da: any;
  exhaust: {
    exhaust_for_evaporators: number;
    exhaust_for_pans: number;
    exhaust_for_heaters: number;
    exhaust_for_da: number;
    exh_losses: number;
    total_exhaust_required: number;
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  knfTrbs: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  millTrbs: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  miscTrbs: any;
  steamSummary: {
    live_steam_subtotal: number;
    live_steam_loss_lb_hr: number;
    live_steam_total_lb_hr: number;
    exhaust_available: number;
    makeup_steam: number;
    excess_exhaust: number;
  };
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  boiler: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  ctwrs: any;
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  condBal: any;
  alerts: ProcessAlert[];
}

export interface SavedScenario {
  id: string;
  name: string;
  savedAt: string;
  config: PlantConfig;
}
