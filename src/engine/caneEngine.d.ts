/* eslint-disable @typescript-eslint/no-explicit-any */

export function region1(P: number, T: number): { v: number; h: number; s: number; cp: number };
export function region2(P: number, T: number): { v: number; h: number; s: number; cp: number };
export function saturationTemperature(P: number): number;
export function saturationPressure(T: number): number;
export function stateFromPS(P: number, s: number): { T: number; h: number; x: number };
export function stateFromPH(P: number, h: number): { T: number; s: number; x: number };
export function buildState(args?: { T?: number; P?: number; h?: number; s?: number; x?: number }): any;

export class SteamStream {
  flow_lb_per_hr: number;
  constructor(args?: { T?: number; P?: number; h?: number; s?: number; x?: number; flow_lb_per_hr?: number });
  readonly T: number;
  readonly P: number;
  readonly h: number;
  readonly s: number;
  readonly x: number;
  readonly h_fg: number;
  readonly v: number;
  readonly is_superheated: boolean;
}

export class SugarStream {
  flow_lb_per_hr: number;
  brix: number;
  purity: number;
  temp_deg_F: number;
  pol_flow: number;
  constructor(args?: Record<string, any>);
  static copy(src: SugarStream, overrides?: Record<string, any>): SugarStream;
  [key: string]: any;
}

export class EvaporatorSteam {
  constructor(args?: Record<string, any>);
  [key: string]: any;
}

export class SteamStreamAdapter {
  constructor(args?: Record<string, any>);
  [key: string]: any;
}

export function flash_condensate(flow_lb_per_hr: number, sat_temp_deg_F: number, flash_temp_F?: number, h_fg_flash_btu_lb?: number): any;
export function calculate_U_dessin(brix_out: number, calandria_temp_deg_F: number, h_fg_juice_vapors: number, dessin_coefficient: number): number;
export function calculate_U_heat_xfer(heat_duty_btu_per_hr: number, area_ft2: number, temp_diff_deg_F: number): number;
export function shortcut_evaporator_steam(juice_in_lb_per_hr: number, brix_in: number, brix_out: number, number_of_effects: number, vapor_bleeds?: number[]): number;
export function initial_brix_profile(juice_in_lb_per_hr: number, brix_in: number, brix_out: number, number_of_effects: number, vapor_bleeds?: number[]): number[];
export function sat_pressure_from_temp(temp_deg_F: number): number;
export function convert_psia_to_psig(pressure_psia: number): number;
export function convert_psia_to_inHgVac(pressure_psia: number): number;
export function convert_psig_to_psia(pressure_psig: number): number;
export function convert_inHg_vacuum_to_psia(vacuum_inHg: number): number;
export function pressure_profile_initial(supply_steam_pressure_psia: number, last_effect_pressure_psia: number, number_of_effects: number): number[];
export function bpeBrix(brix: number): number;
export function bpeHead(lvl: number, brix: number, t_vap: number): number;
export function satSteamTemp(p_psia: number): number;
export function bpeTotal(lvl: number, brix: number, p_vap_psia: number): number;
export function getLatentHeat(p_psia: number): number;
export function getCp(brix: number): number;
export function specificGravity(brix: number): number;

export class Bagasse { constructor(args?: Record<string, any>); [key: string]: any; }
export class Boiler { constructor(args?: Record<string, any>); [key: string]: any; }
export class Turbine { constructor(args?: Record<string, any>); [key: string]: any; }
export class CogenTurbine extends Turbine { constructor(args?: Record<string, any>); [key: string]: any; }
export class AuxillaryTurbines { constructor(args?: Record<string, any>); [key: string]: any; }
export class CanePrepTurbines { constructor(args?: Record<string, any>); [key: string]: any; }
export class MillTurbines { constructor(args?: Record<string, any>); [key: string]: any; }
export class Condenser { constructor(args?: Record<string, any>); [key: string]: any; }
export class CoolingTower { constructor(args?: Record<string, any>); [key: string]: any; }
export class CoolingTowerSystem { constructor(args?: Record<string, any>); [key: string]: any; }
export class Deaerator { constructor(args?: Record<string, any>); [key: string]: any; }
export class JuiceHeaterShellTube { constructor(args?: Record<string, any>); [key: string]: any; }
export class JuiceHeatingStation { constructor(args?: Record<string, any>); [key: string]: any; }
export class Massecuite { constructor(args?: Record<string, any>); [key: string]: any; }
export class Crystallizer { constructor(args?: Record<string, any>); [key: string]: any; }
export class Reheater { constructor(args?: Record<string, any>); [key: string]: any; }
export class Pan { constructor(args?: Record<string, any>); [key: string]: any; }
export class Centrifugal { constructor(args?: Record<string, any>); [key: string]: any; }
export class Evaporator { constructor(args?: Record<string, any>); [key: string]: any; }
export class EvaporatorSet { constructor(args?: Record<string, any>); [key: string]: any; }
export class EvaporatorIAPWS extends Evaporator { constructor(args?: Record<string, any>); [key: string]: any; }
export class EvaporatorSetIAPWS extends EvaporatorSet { constructor(args?: Record<string, any>); [key: string]: any; }
export class PreEvaporator { constructor(args?: Record<string, any>); [key: string]: any; }
export class Clarification { constructor(args?: Record<string, any>); [key: string]: any; }
export class MillFloor { constructor(args?: Record<string, any>); [key: string]: any; }
export class ThermoCompressor { constructor(args?: Record<string, any>); [key: string]: any; }
export class ThreeBoilingDoubleMagma { constructor(args?: Record<string, any>); [key: string]: any; }
export class TwoBoiling { constructor(args?: Record<string, any>); [key: string]: any; }
export class ThreeBoiling { constructor(args?: Record<string, any>); [key: string]: any; }
export class FourBoilingDoubleMagma { constructor(args?: Record<string, any>); [key: string]: any; }
export class CondensateDemand { constructor(args?: Record<string, any>); [key: string]: any; }
export class CondensateBalance { constructor(args?: Record<string, any>); [key: string]: any; }
