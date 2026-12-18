import type { UnitSystem } from './types';

// Exact conversion constants
const LB_TO_KG = 0.45359237;
const SHORT_TON_TO_METRIC_T = 0.90718474; // US short ton (2000 lb) -> metric tonne (1000 kg)
const PSI_TO_BAR = 0.0689475729;
const FT2_TO_M2 = 0.09290304;
const BTU_TO_KJ = 1.05505585;
const BTU_LB_TO_KJ_KG = 2.326; // exact IT
const BTU_HR_TO_MW = 0.00000029307107;
const U_US_TO_SI = 5.67826334; // BTU/(hr·ft²·°F) -> W/(m²·K)
const GPM_TO_M3H = 0.2271247;
const HP_TO_KW = 0.745699872;
const INHG_TO_KPA = 3.386389;
const ATM_KPA = 101.325;

export function fmtNum(value: number, decimals = 1): string {
  if (!Number.isFinite(value)) return '—';
  return value.toLocaleString('pt-BR', {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  });
}

// Mass flow: internal engine uses lb/hr -> SI displays t/h, US displays lb/hr
export function cvMassFlow(lbHr: number, sys: UnitSystem): number {
  return sys === 'SI' ? (lbHr * LB_TO_KG) / 1000 : lbHr;
}
export function unitMassFlow(sys: UnitSystem): string {
  return sys === 'SI' ? 't/h' : 'lb/hr';
}
export function fmtMassFlow(lbHr: number, sys: UnitSystem): string {
  return fmtNum(cvMassFlow(lbHr, sys), sys === 'SI' ? 1 : 0);
}

// Daily cane tonnage: internal engine uses US short tons/day (TPD = 2000 lb/day) -> SI metric t/d
export function cvTpd(tpdUS: number, sys: UnitSystem): number {
  return sys === 'SI' ? tpdUS * SHORT_TON_TO_METRIC_T : tpdUS;
}
export function unitTpd(sys: UnitSystem): string {
  return sys === 'SI' ? 't/d' : 'TPD';
}
export function fmtTpd(tpdUS: number, sys: UnitSystem): string {
  return fmtNum(cvTpd(tpdUS, sys), 0);
}

// Temperature: internal °F -> SI °C
export function cvTemp(degF: number, sys: UnitSystem): number {
  return sys === 'SI' ? ((degF - 32) * 5) / 9 : degF;
}
export function invTemp(val: number, sys: UnitSystem): number {
  return sys === 'SI' ? (val * 9) / 5 + 32 : val;
}
export function unitTemp(sys: UnitSystem): string {
  return sys === 'SI' ? '°C' : '°F';
}
export function fmtTemp(degF: number, sys: UnitSystem): string {
  return fmtNum(cvTemp(degF, sys), 1);
}

// Delta T (LMTD, superheat, BPE): °F -> °C (K)
export function cvDeltaT(dF: number, sys: UnitSystem): number {
  return sys === 'SI' ? (dF * 5) / 9 : dF;
}

// Gauge pressure: psig -> bar g
export function cvPsig(psig: number, sys: UnitSystem): number {
  return sys === 'SI' ? psig * PSI_TO_BAR : psig;
}
export function invPsig(val: number, sys: UnitSystem): number {
  return sys === 'SI' ? val / PSI_TO_BAR : val;
}
export function unitPsig(sys: UnitSystem): string {
  return sys === 'SI' ? 'bar g' : 'psig';
}
export function fmtPsig(psig: number, sys: UnitSystem): string {
  return fmtNum(cvPsig(psig, sys), sys === 'SI' ? 2 : 1);
}

// Absolute pressure: psia -> bar a
export function cvPsia(psia: number, sys: UnitSystem): number {
  return sys === 'SI' ? psia * PSI_TO_BAR : psia;
}
export function unitPsia(sys: UnitSystem): string {
  return sys === 'SI' ? 'bar a' : 'psia';
}
export function fmtPsia(psia: number, sys: UnitSystem): string {
  return fmtNum(cvPsia(psia, sys), 2);
}

// Vacuum: inHg vac -> kPa abs (SI) or inHg vac (US)
export function cvVac(inHgVac: number, sys: UnitSystem): number {
  return sys === 'SI' ? Math.max(0, ATM_KPA - inHgVac * INHG_TO_KPA) : inHgVac;
}
export function unitVac(sys: UnitSystem): string {
  return sys === 'SI' ? 'kPa abs' : 'inHg vac';
}

// Area: ft² -> m²
export function cvArea(ft2: number, sys: UnitSystem): number {
  return sys === 'SI' ? ft2 * FT2_TO_M2 : ft2;
}
export function unitArea(sys: UnitSystem): string {
  return sys === 'SI' ? 'm²' : 'ft²';
}
export function fmtArea(ft2: number, sys: UnitSystem): string {
  return fmtNum(cvArea(ft2, sys), 0);
}

// Heat transfer coeff U: BTU/(hr·ft²·°F) -> W/(m²·K)
export function cvU(uUS: number, sys: UnitSystem): number {
  return sys === 'SI' ? uUS * U_US_TO_SI : uUS;
}
export function unitU(sys: UnitSystem): string {
  return sys === 'SI' ? 'W/m²·K' : 'BTU/h·ft²·°F';
}
export function fmtU(uUS: number, sys: UnitSystem): string {
  return fmtNum(cvU(uUS, sys), sys === 'SI' ? 0 : 1);
}

// Heat duty: BTU/hr -> MW (SI) or MMBTU/hr (US)
export function cvDuty(btuHr: number, sys: UnitSystem): number {
  return sys === 'SI' ? btuHr * BTU_HR_TO_MW : btuHr / 1e6;
}
export function unitDuty(sys: UnitSystem): string {
  return sys === 'SI' ? 'MW' : 'MMBTU/h';
}
export function fmtDuty(btuHr: number, sys: UnitSystem): string {
  return fmtNum(cvDuty(btuHr, sys), 2);
}

// Specific enthalpy / heating value: BTU/lb -> kJ/kg
export function cvEnthalpy(btuLb: number, sys: UnitSystem): number {
  return sys === 'SI' ? btuLb * BTU_LB_TO_KJ_KG : btuLb;
}
export function unitEnthalpy(sys: UnitSystem): string {
  return sys === 'SI' ? 'kJ/kg' : 'BTU/lb';
}
export function fmtEnthalpy(btuLb: number, sys: UnitSystem): string {
  return fmtNum(cvEnthalpy(btuLb, sys), 1);
}

// Specific entropy: BTU/(lb·R) -> kJ/(kg·K)
export function cvEntropy(btuLbR: number, sys: UnitSystem): number {
  return sys === 'SI' ? btuLbR * 4.1868 : btuLbR;
}
export function unitEntropy(sys: UnitSystem): string {
  return sys === 'SI' ? 'kJ/kg·K' : 'BTU/lb·R';
}

// Volumetric flow: GPM -> m³/h
export function cvVolFlow(gpm: number, sys: UnitSystem): number {
  return sys === 'SI' ? gpm * GPM_TO_M3H : gpm;
}
export function unitVolFlow(sys: UnitSystem): string {
  return sys === 'SI' ? 'm³/h' : 'GPM';
}
export function fmtVolFlow(gpm: number, sys: UnitSystem): string {
  return fmtNum(cvVolFlow(gpm, sys), 0);
}

// Power: HP -> kW
export function cvPower(hp: number, sys: UnitSystem): number {
  return sys === 'SI' ? hp * HP_TO_KW : hp;
}
export function unitPower(sys: UnitSystem): string {
  return sys === 'SI' ? 'kW' : 'HP';
}
export function fmtPower(hp: number, sys: UnitSystem): string {
  return fmtNum(cvPower(hp, sys), 0);
}

// Specific energy helper (BTU -> kJ)
export const CONSTANTS = {
  LB_TO_KG,
  SHORT_TON_TO_METRIC_T,
  PSI_TO_BAR,
  FT2_TO_M2,
  BTU_TO_KJ,
  BTU_LB_TO_KJ_KG,
  BTU_HR_TO_MW,
  U_US_TO_SI,
  GPM_TO_M3H,
  HP_TO_KW,
};
