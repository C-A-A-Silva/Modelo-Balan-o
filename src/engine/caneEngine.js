// ============================================================
// Cane sugar mill material & energy balance engine.
// Direct JS port of the Python calculation modules, validated
// against live Python runs of each module (see project notes).
// ============================================================

// ---- iapws_if97.js ----
// IAPWS-IF97 Region 1 (liquid) and Region 2 (steam) implementation,
// plus Region 4 saturation-temperature backward equation.
// Coefficients are the published IAPWS-IF97 standard tables (public technical
// standard, not implementation-specific). Validated below against the
// official IF97 verification (check) values.

const R = 0.461526; // kJ/(kg K), specific gas constant for water

// ---------- Region 1 (liquid water) ----------
// Table 2 of IF97: I, J, n for the 34-term dimensionless Gibbs free energy
const region1_IJn = [
  [0, -2, 0.14632971213167],
  [0, -1, -0.84548187169114],
  [0, 0, -0.37563603672040e1],
  [0, 1, 0.33855169168385e1],
  [0, 2, -0.95791963387872],
  [0, 3, 0.15772038513228],
  [0, 4, -0.16616417199501e-1],
  [0, 5, 0.81214629983568e-3],
  [1, -9, 0.28319080123804e-3],
  [1, -7, -0.60706301565874e-3],
  [1, -1, -0.18990068218419e-1],
  [1, 0, -0.32529748770505e-1],
  [1, 1, -0.21841717175414e-1],
  [1, 3, -0.52838357969930e-4],
  [2, -3, -0.47184321073267e-3],
  [2, 0, -0.30001780793026e-3],
  [2, 1, 0.47661393906987e-4],
  [2, 3, -0.44141845330846e-5],
  [2, 17, -0.72694996297594e-15],
  [3, -4, -0.31679644845054e-4],
  [3, 0, -0.28270797985312e-5],
  [3, 6, -0.85205128120103e-9],
  [4, -5, -0.22425281908000e-5],
  [4, -2, -0.65171222895601e-6],
  [4, 10, -0.14341729937924e-12],
  [5, -8, -0.40516996860117e-6],
  [8, -11, -0.12734301741641e-8],
  [8, -6, -0.17424871230634e-9],
  [21, -29, -0.68762131295531e-18],
  [23, -31, 0.14478307828521e-19],
  [29, -38, 0.26335781662795e-22],
  [30, -39, -0.11947622640071e-22],
  [31, -40, 0.18228094581404e-23],
  [32, -41, -0.93537087292458e-25],
];

function region1(P, T) {
  // P in MPa, T in K. Returns { v [m3/kg], h [kJ/kg], s [kJ/(kg K)], cp [kJ/(kg K)] }
  const pi = P / 16.53;
  const tau = 1386 / T;
  const piBar = 7.1 - pi;
  const tauBar = tau - 1.222;

  let gamma = 0, gamma_pi = 0, gamma_pipi = 0, gamma_tau = 0, gamma_tautau = 0, gamma_pitau = 0;
  for (const [I, J, n] of region1_IJn) {
    const piPow = Math.pow(piBar, I);
    const tauPow = Math.pow(tauBar, J);
    gamma += n * piPow * tauPow;
    gamma_pi += -n * I * Math.pow(piBar, I - 1) * tauPow;
    gamma_pipi += n * I * (I - 1) * Math.pow(piBar, I - 2) * tauPow;
    gamma_tau += n * piPow * J * Math.pow(tauBar, J - 1);
    gamma_tautau += n * piPow * J * (J - 1) * Math.pow(tauBar, J - 2);
    gamma_pitau += -n * I * Math.pow(piBar, I - 1) * J * Math.pow(tauBar, J - 1);
  }

  const v = pi * gamma_pi * R * T / (P * 1000); // m3/kg
  const h = R * T * tau * gamma_tau; // kJ/kg
  const s = R * (tau * gamma_tau - gamma); // kJ/(kg K)
  const cp = -R * tau * tau * gamma_tautau; // kJ/(kg K)
  return { v, h, s, cp };
}

// ---------- Region 2 (dry steam) ----------
// Table 10: ideal-gas part (J0, n0)
const region2_ideal = [
  [0, -0.96927686500217e1],
  [1, 0.10086655968018e2],
  [-5, -0.56087911283020e-2],
  [-4, 0.71452738081455e-1],
  [-3, -0.40710498223928],
  [-2, 0.14240819171444e1],
  [-1, -0.43839511319450e1],
  [2, -0.28408632460772],
  [3, 0.21268463753307e-1],
];

// Table 11: residual part (I, J, n) - 43 terms
const region2_residual = [
  [1, 0, -0.17731742473213e-2],
  [1, 1, -0.17834862292358e-1],
  [1, 2, -0.45996013696365e-1],
  [1, 3, -0.57581259083432e-1],
  [1, 6, -0.50325278727930e-1],
  [2, 1, -0.33032641670203e-4],
  [2, 2, -0.18948987516315e-3],
  [2, 4, -0.39392777243355e-2],
  [2, 7, -0.43797295650573e-1],
  [2, 36, -0.26674547914087e-4],
  [3, 0, 0.20481737692309e-7],
  [3, 1, 0.43870667284435e-6],
  [3, 3, -0.32277677238570e-4],
  [3, 6, -0.15033924542148e-2],
  [3, 35, -0.40668253562649e-1],
  [4, 1, -0.78847309559367e-9],
  [4, 2, 0.12790717852285e-7],
  [4, 3, 0.48225372718507e-6],
  [5, 7, 0.22922076337661e-5],
  [6, 3, -0.16714766451061e-10],
  [6, 16, -0.21171472321355e-2],
  [6, 35, -0.23895741934104e2],
  [7, 0, -0.59059564324270e-17],
  [7, 11, -0.12621808899101e-5],
  [7, 25, -0.38946842435739e-1],
  [8, 8, 0.11256211360459e-10],
  [8, 36, -0.82311340897998e1],
  [9, 13, 0.19809712802088e-7],
  [10, 4, 0.10406965210174e-18],
  [10, 10, -0.10234747095929e-12],
  [10, 14, -0.10018179379511e-8],
  [16, 29, -0.80882908646985e-10],
  [16, 50, 0.10693031879409],
  [18, 57, -0.33662250574171],
  [20, 20, 0.89185845355421e-24],
  [20, 35, 0.30629316876232e-12],
  [20, 48, -0.42002467698208e-5],
  [21, 21, -0.59056029685639e-25],
  [22, 53, 0.37826947613457e-5],
  [23, 39, -0.12768608934681e-14],
  [24, 26, 0.73087610595061e-28],
  [24, 40, 0.55414715350778e-16],
  [24, 58, -0.94369707241210e-6],
];

function region2(P, T) {
  // P in MPa, T in K. Returns { v [m3/kg], h [kJ/kg], s [kJ/(kg K)], cp [kJ/(kg K)] }
  const pi = P;
  const tau = 540 / T;

  let g0 = Math.log(pi), g0_pi = 1 / pi, g0_pipi = -1 / (pi * pi), g0_tau = 0, g0_tautau = 0;
  for (const [J, n] of region2_ideal) {
    g0 += n * Math.pow(tau, J);
    g0_tau += n * J * Math.pow(tau, J - 1);
    g0_tautau += n * J * (J - 1) * Math.pow(tau, J - 2);
  }

  const tauBar = tau - 0.5;
  let gr = 0, gr_pi = 0, gr_pipi = 0, gr_tau = 0, gr_tautau = 0;
  for (const [I, J, n] of region2_residual) {
    const piPow = Math.pow(pi, I);
    const tauPow = Math.pow(tauBar, J);
    gr += n * piPow * tauPow;
    gr_pi += n * I * Math.pow(pi, I - 1) * tauPow;
    gr_pipi += n * I * (I - 1) * Math.pow(pi, I - 2) * tauPow;
    gr_tau += n * piPow * J * Math.pow(tauBar, J - 1);
    gr_tautau += n * piPow * J * (J - 1) * Math.pow(tauBar, J - 2);
  }

  const gamma_pi = g0_pi + gr_pi;
  const gamma_tau = g0_tau + gr_tau;
  const gamma_tautau = g0_tautau + gr_tautau;

  const v = pi * gamma_pi * R * T / (P * 1000); // m3/kg
  const h = R * T * tau * gamma_tau; // kJ/kg
  const s = R * (tau * gamma_tau - (g0 + gr)); // kJ/(kg K)
  const cp = -R * tau * tau * gamma_tautau; // kJ/(kg K)
  return { v, h, s, cp };
}

// ---------- Region 4 (saturation line) ----------
// IF97 eq 31: backward Tsat(P). Coefficients from Table 34.
const satCoeff = [
  0.11670521452767e4, -0.72421316703206e6, -0.17073846940092e2,
  0.12020824702470e5, -0.32325550322333e7, 0.14915108613530e2,
  -0.48232657361591e4, 0.40511340542057e6, -0.23855557567849,
  0.65017534844798e3,
];

function saturationTemperature(P) {
  // P in MPa (0.000611657 to 22.064). Returns T in K. (IF97 Eq. 31)
  const [n1, n2, n3, n4, n5, n6, n7, n8, n9, n10] = satCoeff;
  const beta = Math.pow(P, 0.25);
  const E = beta * beta + n3 * beta + n6;
  const F = n1 * beta * beta + n4 * beta + n7;
  const G = n2 * beta * beta + n5 * beta + n8;
  const D = 2 * G / (-F - Math.sqrt(F * F - 4 * E * G));
  const T = (n10 + D - Math.sqrt(Math.pow(n10 + D, 2) - 4 * (n9 + n10 * D))) / 2;
  return T;
}

function saturationPressure(T) {
  // T in K (273.15 to 647.096). Returns P in MPa. (IF97 Eq. 30)
  const [n1, n2, n3, n4, n5, n6, n7, n8, n9, n10] = satCoeff;
  const theta = T + n9 / (T - n10);
  const A = theta * theta + n1 * theta + n2;
  const B = n3 * theta * theta + n4 * theta + n5;
  const C = n6 * theta * theta + n7 * theta + n8;
  return Math.pow(2 * C / (-B + Math.sqrt(B * B - 4 * A * C)), 4);
}

// ---- steam_engine_v2.js ----
// Bisects for T such that monotoneFn(T) == target, given monotoneFn is
// increasing in T over [lo, hi]. 80 iterations converges far past double
// precision for any physically sized bracket.
function solveT_bisect(monotoneFn, target, lo, hi, iters = 80) {
  for (let i = 0; i < iters; i++) {
    const mid = (lo + hi) / 2;
    if (monotoneFn(mid) < target) lo = mid; else hi = mid;
  }
  return (lo + hi) / 2;
}

// Given P (MPa) and s (kJ/kg-K), find T,h,x by bisection-inverting the
// already-validated forward region1/region2 functions. Handles the
// two-phase (wet exhaust) case via region4 quality interpolation.
function stateFromPS(P, s) {
  const Tsat = saturationTemperature(P);
  const liq = region1(P, Tsat);
  const vap = region2(P, Tsat);

  if (s < liq.s) {
    // subcooled liquid (region 1)
    const T = solveT_bisect((t) => region1(P, t).s, s, 273.16, Tsat);
    const r = region1(P, T);
    return { T, h: r.h, x: 0 };
  }
  if (s > vap.s) {
    // superheated (region 2)
    const T = solveT_bisect((t) => region2(P, t).s, s, Tsat, 1073);
    const r = region2(P, T);
    return { T, h: r.h, x: 1 };
  }
  // two-phase, boundaries inclusive so x lands exactly on 0 or 1 there
  const x = (s - liq.s) / (vap.s - liq.s);
  return { T: Tsat, h: liq.h + x * (vap.h - liq.h), x };
}

// Given P (MPa) and h (kJ/kg), find T,x the same way (h is monotonic in T
// within each single-phase branch).
function stateFromPH(P, h) {
  const Tsat = saturationTemperature(P);
  const liq = region1(P, Tsat);
  const vap = region2(P, Tsat);

  if (h < liq.h) {
    const T = solveT_bisect((t) => region1(P, t).h, h, 273.16, Tsat);
    return { T, s: region1(P, T).s, x: 0 };
  }
  if (h > vap.h) {
    const T = solveT_bisect((t) => region2(P, t).h, h, Tsat, 1073);
    return { T, s: region2(P, T).s, x: 1 };
  }
  const x = (h - liq.h) / (vap.h - liq.h);
  return { T: Tsat, s: liq.s + x * (vap.s - liq.s), x };
}

// ---- steam_stream_v2.js ----
function buildState({ T, P, h, s, x } = {}) {
  let P_MPa = P !== undefined ? P * 0.00689476 : undefined;
  const T_K = T !== undefined ? (T - 32) * 5 / 9 + 273.15 : undefined;
  const h_si = h !== undefined ? h * 2.326 : undefined;
  const s_si = s !== undefined ? s * 4.1868 : undefined;

  if (P_MPa === undefined && T_K !== undefined && x !== undefined) {
    // saturated state given only temperature + quality: derive P from Tsat
    P_MPa = saturationPressure(T_K);
  }

  if (P_MPa !== undefined && x !== undefined) {
    const Tsat = saturationTemperature(P_MPa);
    const liq = region1(P_MPa, Tsat);
    const vap = region2(P_MPa, Tsat);
    return { T: Tsat, P: P_MPa, h: liq.h + x * (vap.h - liq.h), s: liq.s + x * (vap.s - liq.s), x };
  }
  if (P_MPa !== undefined && T_K !== undefined) {
    const Tsat = saturationTemperature(P_MPa);
    const r = T_K <= Tsat ? region1(P_MPa, T_K) : region2(P_MPa, T_K);
    return { T: T_K, P: P_MPa, h: r.h, s: r.s, x: T_K <= Tsat ? 0 : 1 };
  }
  if (P_MPa !== undefined && s_si !== undefined) {
    const r = stateFromPS(P_MPa, s_si);
    return { T: r.T, P: P_MPa, h: r.h, s: s_si, x: r.x };
  }
  if (P_MPa !== undefined && h_si !== undefined) {
    const r = stateFromPH(P_MPa, h_si);
    return { T: r.T, P: P_MPa, h: h_si, s: r.s, x: r.x };
  }
  throw new Error('SteamStream: unsupported input combination');
}

class SteamStream {
  constructor({ T, P, h, s, x, flow_lb_per_hr = 0 } = {}) {
    this.flow_lb_per_hr = flow_lb_per_hr;
    this._state = buildState({ T, P, h, s, x });
  }
  get T() { return (this._state.T - 273.15) * 9 / 5 + 32; }
  get P() { return this._state.P / 0.00689476; }
  get h() { return this._state.h / 2.326; }
  get s() { return this._state.s / 4.1868; }
  get x() { return this._state.x; }
  get h_fg() {
    const Tsat = saturationTemperature(this._state.P);
    const liq = region1(this._state.P, Tsat);
    const vap = region2(this._state.P, Tsat);
    return (vap.h - liq.h) / 2.326;
  }
  get is_superheated() {
    const Tsat = saturationTemperature(this._state.P);
    return this._state.T > Tsat + 1e-3;
  }
  get v() {
    const Tsat = saturationTemperature(this._state.P);
    let v_m3_kg;
    if (this._state.T > Tsat + 1e-3) {
      v_m3_kg = region2(this._state.P, this._state.T).v;
    } else if (this._state.T < Tsat - 1e-3) {
      v_m3_kg = region1(this._state.P, this._state.T).v;
    } else {
      const liq = region1(this._state.P, Tsat);
      const vap = region2(this._state.P, Tsat);
      v_m3_kg = liq.v + this._state.x * (vap.v - liq.v);
    }
    return v_m3_kg * 16.01846337;
  }
}

// ---- sugar_stream_properties.js ----
// Direct port of sugar_stream_properties.py — plain polynomial correlations.
function bpeBrix(brix) { return 4.266667 * brix / (100 - brix); }

function bpeHead(lvl, brix, t_vap) {
  const brixPoly = 0.99991 + 0.0038008 * brix + 0.000012662 * brix ** 2 + 0.00000009596 * brix ** 3;
  const tempPoly = 5.314 - 0.07135 * t_vap + 0.00033908 * t_vap ** 2 - 0.00000055728 * t_vap ** 3;
  const bpeCalc = lvl * 6 * brixPoly * tempPoly;
  return bpeCalc < 1 ? 1 : bpeCalc;
}

function satSteamTemp(p_psia) {
  const A = 6.239238, B = 2988.801361, C = 377.305590;
  return B / (A - Math.log10(p_psia)) - C;
}

function bpeTotal(lvl, brix, p_vap_psia) {
  const t_vap = satSteamTemp(p_vap_psia);
  return bpeBrix(brix) + bpeHead(lvl, brix, t_vap);
}

function getLatentHeat(p_psia) {
  const temp = satSteamTemp(p_psia);
  return -0.00000152231563 * temp ** 3 + 0.000504774867 * temp ** 2 - 0.634291695987 * temp + 1096.29;
}

function getCp(brix) { return 0.9964 - 0.005656 * brix; }

function specificGravity(brix) {
  return (62.2511 + 0.24081 * brix + 0.0007902404 * brix ** 2 + 0.00000423954 * brix ** 3 - 0.00000001657193 * brix ** 4) / 62.4;
}

// ---- sugar_stream.js ----
class SugarStream {
  constructor({ brix = 0, purity = 0, flow_lb_per_hr = 0, temp_deg_F = 90, pressure_psia = 14.7, level_ft = 0 } = {}) {
    this.brix = brix;
    this.purity = purity;
    this.flow_lb_per_hr = flow_lb_per_hr;
    this.temp_deg_F = temp_deg_F;
    this.pressure_psia = pressure_psia;
    this.level_ft = level_ft;
  }
  get pol() { return this.brix > 0 && this.purity > 0 ? this.purity * this.brix / 100 : 0; }
  get boiling_point_elevation_deg_F() { return this.brix > 0 ? bpeTotal(this.level_ft, this.brix, this.pressure_psia) : 0; }
  get cp_btu_per_lb_deg_F() { return this.brix > 0 ? getCp(this.brix) : 1; }
  get specific_gravity() { return this.brix > 0 ? specificGravity(this.brix) : 1; }
  get cu_ft_hr() { return this.flow_lb_per_hr / (62.4 * this.specific_gravity); }
  get latent_heat_btu_per_lb() { return this.pressure_psia > 0 ? getLatentHeat(this.pressure_psia) : 0; }
  get vapor_saturation_temp_deg_F() { return this.pressure_psia > 0 ? satSteamTemp(this.pressure_psia) : 0; }
  get solids_flow() { return this.brix * this.flow_lb_per_hr / 100; }
  get pol_flow() { return this.pol * this.flow_lb_per_hr / 100; }

  current_temp_to_bpe_plus_vapor_temp() {
    this.temp_deg_F = this.vapor_saturation_temp_deg_F + this.boiling_point_elevation_deg_F;
  }

  evaporate(new_brix = 65, new_temp = 140) {
    const current_solids = this.solids_flow;
    this.flow_lb_per_hr = 100 / new_brix * current_solids;
    this.brix = new_brix;
    this.temp_deg_F = new_temp;
  }

  static copy(stream, overrides = {}) {
    return new SugarStream({
      brix: stream.brix, purity: stream.purity, flow_lb_per_hr: stream.flow_lb_per_hr,
      temp_deg_F: stream.temp_deg_F, pressure_psia: stream.pressure_psia, level_ft: stream.level_ft,
      ...overrides,
    });
  }
}

// ---- evaporator_steam.js ----
class EvaporatorSteam {
  constructor({ P_psia = 14.7, flow_lb_per_hr = 0 } = {}) {
    this.P_psia = P_psia;
    this.flow_lb_per_hr = flow_lb_per_hr;
  }
  get sat_temp_deg_F() { return satSteamTemp(this.P_psia); }
  get h_fg() { return getLatentHeat(this.P_psia); }
}

// ---- condensate_utils.js ----
const FLASH_TEMP_F = 212.0;
const H_FG_FLASH_BTU_LB = 970.0;

function flash_condensate(flow_lb_per_hr, sat_temp_deg_F, flash_temp_F = FLASH_TEMP_F, h_fg_flash_btu_lb = H_FG_FLASH_BTU_LB) {
  if (sat_temp_deg_F <= flash_temp_F) return flow_lb_per_hr;
  const flash = flow_lb_per_hr * (sat_temp_deg_F - flash_temp_F) / h_fg_flash_btu_lb;
  return flow_lb_per_hr - flash;
}

// ---- evaporator_functions.js ----
function calculate_U_dessin(brix_out, calandria_temp_deg_F, h_fg_juice_vapors, dessin_coefficient) {
  return (100 - brix_out) * (calandria_temp_deg_F - 130) * h_fg_juice_vapors / dessin_coefficient;
}

function calculate_U_heat_xfer(heat_duty_btu_per_hr, area_ft2, temp_diff_deg_F) {
  return heat_duty_btu_per_hr / (area_ft2 * temp_diff_deg_F);
}

function shortcut_evaporator_steam(juice_in_lb_per_hr, brix_in, brix_out, number_of_effects, vapor_bleeds = []) {
  const solids_lb_per_hr = juice_in_lb_per_hr * brix_in / 100;
  const syrup_lb_per_hr = solids_lb_per_hr * 100 / brix_out;
  const evap_lb_per_hr = juice_in_lb_per_hr - syrup_lb_per_hr;

  const effect_number_list = Array.from({ length: number_of_effects }, (_, i) => i + 1);
  const vapor_bleed_list_weighted = vapor_bleeds.map((vb, i) => vb * effect_number_list[i]);

  const sum_of_weighted_bleeds = vapor_bleed_list_weighted.reduce((a, b) => a + b, 0);
  const x_factor = (evap_lb_per_hr - sum_of_weighted_bleeds) / number_of_effects;
  return x_factor + vapor_bleeds.reduce((a, b) => a + b, 0);
}

function initial_brix_profile(juice_in_lb_per_hr, brix_in, brix_out, number_of_effects, vapor_bleeds = []) {
  const steam_req = shortcut_evaporator_steam(juice_in_lb_per_hr, brix_in, brix_out, number_of_effects, vapor_bleeds);
  const solids_lb_per_hr = juice_in_lb_per_hr * brix_in / 100;

  const evaporated_list = [steam_req];
  const flow_list = [juice_in_lb_per_hr];
  const brix_list = [brix_in];
  for (let i = 0; i < number_of_effects; i++) {
    const bleed = i < vapor_bleeds.length ? vapor_bleeds[i] : 0;
    if (i < number_of_effects - 1) evaporated_list.push(evaporated_list[i] - bleed);
    const current_flow = flow_list[i] - evaporated_list[i];
    flow_list.push(current_flow);
    brix_list.push((solids_lb_per_hr / current_flow) * 100);
  }
  return brix_list;
}

function sat_pressure_from_temp(temp_deg_F) {
  return 4.29243 - 0.117802 * temp_deg_F + 0.001330114 * temp_deg_F ** 2 - 0.00000679176 * temp_deg_F ** 3 + 0.0000000199634 * temp_deg_F ** 4;
}

function convert_psia_to_psig(pressure_psia) { return pressure_psia - 14.696; }
function convert_psia_to_inHgVac(pressure_psia) {
  const inHg_abs = pressure_psia / 0.491154;
  return 29.9213596 - inHg_abs;
}
function convert_psig_to_psia(pressure_psig) { return pressure_psig + 14.696; }
function convert_inHg_vacuum_to_psia(vacuum_inHg) {
  const inHg_abs = 29.9213596 - vacuum_inHg;
  return 0.491154 * inHg_abs;
}

function pressure_profile_initial(supply_steam_pressure_psia, last_effect_pressure_psia, number_of_effects) {
  const delta_p = (supply_steam_pressure_psia - last_effect_pressure_psia) / number_of_effects;
  const pressure_list = [supply_steam_pressure_psia];
  for (let i = 0; i < number_of_effects; i++) pressure_list.push(pressure_list[i] - delta_p);
  return pressure_list;
}

// ---- boiler.js ----
class Bagasse {
  constructor({ moisture_pct, brix_pct, pol_pct, ash_pct, flowrate_lb_hr }) {
    this.moisture_pct = moisture_pct;
    this.brix_pct = brix_pct;
    this.pol_pct = pol_pct;
    this.ash_pct = ash_pct;
    this.flowrate_lb_hr = flowrate_lb_hr;
  }
  get fiber_pct() { return 100 - this.moisture_pct - this.brix_pct; }
  get gcv() {
    const M = this.moisture_pct, A = this.ash_pct, B = this.brix_pct;
    return (19605 - 196.05 * M - 196.05 * A - 31.14 * B) * 0.4299;
  }
}

class Boiler {
  constructor({
    bagasse = new Bagasse({ moisture_pct: 50, brix_pct: 3, pol_pct: 2, ash_pct: 4, flowrate_lb_hr: 1 }),
    efficiency = 70,
    pressure_psig = 180,
    deg_superheat = 0,
    feed_water_temp = 230,
    capacity = 0,
    name = 'Boiler #',
  } = {}) {
    this.name = name;
    this.bagasse = bagasse;
    this.efficiency = efficiency;
    this.capacity = capacity;
    this.psia = pressure_psig + 14.696;
    this.deg_sh = deg_superheat;
    this.feed_wat_temp = feed_water_temp;
  }

  get feed_water_stream() {
    return new SteamStream({ T: this.feed_wat_temp, P: this.psia });
  }

  get steam_stream() {
    const sat_steam = new SteamStream({ P: this.psia, x: 1 });
    if (this.deg_sh > 0) {
      const temp = sat_steam.T + this.deg_sh;
      return new SteamStream({ P: this.psia, T: temp });
    }
    return sat_steam;
  }

  get btu_for_1_lb() { return this.steam_stream.h - this.feed_water_stream.h; }
  get steam_available_per_lb_bagasse() { return this.bagasse.gcv * this.efficiency / 100 / this.btu_for_1_lb; }
  get steam_availabe_lb_hr() { return this.steam_available_per_lb_bagasse * this.bagasse.flowrate_lb_hr; }
}

// ---- turbine.js ----
const BTU_PER_HP_HR = 2545.0;
const PSIA_TO_MPA = 0.00689476;
const KJ_KG_TO_BTU_LB = 1 / 2.326;
const BTU_LB_R_TO_KJ_KG_K = 4.1868;

class Turbine {
  constructor({ inlet_steam, outlet_pressure_psia, isentropic_efficiency, hp_demand, name = 'Turbine', desuperheating_water_temp = 212 }) {
    if (!(isentropic_efficiency > 0 && isentropic_efficiency <= 1)) {
      throw new Error(`Isentropic efficiency must be between 0 and 1, got ${isentropic_efficiency}`);
    }
    this.inlet_steam = inlet_steam;
    this.outlet_pressure_psia = outlet_pressure_psia;
    this.isentropic_efficiency = isentropic_efficiency;
    this.hp_demand = hp_demand;
    this.name = name;
    this.desuperheating_water_temp = desuperheating_water_temp;
  }

  get h_in() { return this.inlet_steam.h; }
  get s_in() { return this.inlet_steam.s; }

  get h_out_isentropic() {
    // mirrors the Python: build a state directly from (P_out, s_in)
    const state = new SteamStream({ P: this.outlet_pressure_psia, s: this.s_in });
    return state.h;
  }

  get h_out_actual() {
    return this.h_in - this.isentropic_efficiency * (this.h_in - this.h_out_isentropic);
  }

  get work_per_lb() { return this.h_in - this.h_out_actual; }
  get steam_flow_lb_hr() { return this.hp_demand * BTU_PER_HP_HR / this.work_per_lb; }
  get steam_rate() { return BTU_PER_HP_HR / this.work_per_lb; }

  get exhaust_steam() {
    return new SteamStream({ P: this.outlet_pressure_psia, h: this.h_out_actual, flow_lb_per_hr: this.steam_flow_lb_hr });
  }

  get exhaust_available() {
    const sat_exhaust_h = new SteamStream({ P: this.outlet_pressure_psia, x: 1 }).h;
    const exhaust = this.exhaust_steam;
    if (exhaust.h === sat_exhaust_h) {
      return exhaust.flow_lb_per_hr;
    } else if (exhaust.h > sat_exhaust_h) {
      const h_to_sat = exhaust.h - sat_exhaust_h;
      const water_h = new SteamStream({ P: this.outlet_pressure_psia, T: this.desuperheating_water_temp }).h;
      const btu_1_lb_water = sat_exhaust_h - water_h;
      const water_lb_hr = h_to_sat * exhaust.flow_lb_per_hr / btu_1_lb_water;
      return exhaust.flow_lb_per_hr + water_lb_hr;
    } else {
      return exhaust.flow_lb_per_hr * exhaust.x;
    }
  }
}

// ---- turbine_wrappers.js ----
const KW_PER_HP = 0.7456998715822702;

class CogenTurbine extends Turbine {
  constructor({ inlet_steam, outlet_pressure_psia, isentropic_efficiency, kw_demand, name = 'Cogen Turbine', desuperheating_water_temp = 212 }) {
    super({
      inlet_steam, outlet_pressure_psia, isentropic_efficiency,
      hp_demand: kw_demand / KW_PER_HP, name, desuperheating_water_temp,
    });
  }
  get kw_output() { return this.hp_demand * KW_PER_HP; }
  get steam_rate_kw() { return this.steam_flow_lb_hr / this.kw_output; }
}

class AuxillaryTurbines {
  constructor({ group_name, name_list, hp_list, isentropic_efficiency, live_steam_object, exhaust_psia }) {
    if (name_list.length !== hp_list.length) throw new Error('name_list/hp_list length mismatch');
    if (isentropic_efficiency.length !== hp_list.length) throw new Error('isentropic_efficiency/hp_list length mismatch');
    this.group_name = group_name;
    this.turbines = hp_list.map((hp, i) => new Turbine({
      inlet_steam: live_steam_object,
      outlet_pressure_psia: exhaust_psia,
      isentropic_efficiency: isentropic_efficiency[i] / 100,
      hp_demand: hp,
      name: name_list[i],
    }));
  }
  get total_hp() { return this.turbines.reduce((s, t) => s + t.hp_demand, 0); }
  get total_inlet_flow_lb_hr() { return this.turbines.reduce((s, t) => s + t.steam_flow_lb_hr, 0); }
  get total_exhaust_available_lb_hr() { return this.turbines.reduce((s, t) => s + t.exhaust_available, 0); }
}

class CanePrepTurbines {
  static DEFAULT_NAMES = ['Shredder', 'Knife 1', 'Knife 2', 'Knife 3'];
  constructor({ hp_ton_fiber_hr, isentropic_efficiency, live_steam_object, exhaust_psia, tons_fiber_hr, name_list = null }) {
    if (isentropic_efficiency.length !== hp_ton_fiber_hr.length) throw new Error('isentropic_efficiency/hp_ton_fiber_hr length mismatch');
    this.tons_fiber_hr = tons_fiber_hr;
    const names = name_list || CanePrepTurbines.DEFAULT_NAMES;
    const resolvedNames = hp_ton_fiber_hr.map((_, i) => (i < names.length ? names[i] : `Unit ${i + 1}`));
    this.hp_ton_fiber_hr = hp_ton_fiber_hr;
    this.turbines = hp_ton_fiber_hr.map((hptf, i) => new Turbine({
      inlet_steam: live_steam_object,
      outlet_pressure_psia: exhaust_psia,
      isentropic_efficiency: isentropic_efficiency[i] / 100,
      hp_demand: hptf * tons_fiber_hr,
      name: resolvedNames[i],
    }));
  }
  get total_hp() { return this.turbines.reduce((s, t) => s + t.hp_demand, 0); }
  get total_inlet_flow_lb_hr() { return this.turbines.reduce((s, t) => s + t.steam_flow_lb_hr, 0); }
  get total_exhaust_available_lb_hr() { return this.turbines.reduce((s, t) => s + t.exhaust_available, 0); }
}

class MillTurbines {
  constructor({ hp_ton_fiber_hr, isentropic_efficiency, live_steam_object, exhaust_psia, tons_fiber_hr }) {
    if (isentropic_efficiency.length !== hp_ton_fiber_hr.length) throw new Error('isentropic_efficiency/hp_ton_fiber_hr length mismatch');
    this.tons_fiber_hr = tons_fiber_hr;
    this.hp_ton_fiber_hr = hp_ton_fiber_hr;
    this.turbines = hp_ton_fiber_hr.map((hptf, i) => new Turbine({
      inlet_steam: live_steam_object,
      outlet_pressure_psia: exhaust_psia,
      isentropic_efficiency: isentropic_efficiency[i] / 100,
      hp_demand: hptf * tons_fiber_hr,
      name: `Mill ${i + 1}`,
    }));
  }
  get total_hp() { return this.turbines.reduce((s, t) => s + t.hp_demand, 0); }
  get total_inlet_flow_lb_hr() { return this.turbines.reduce((s, t) => s + t.steam_flow_lb_hr, 0); }
  get total_exhaust_available_lb_hr() { return this.turbines.reduce((s, t) => s + t.exhaust_available, 0); }
}

// ---- condenser.js ----
const CP_WATER = 1.0;

class Condenser {
  constructor(vapor, water_inlet_temp_F, water_outlet_temp_drop_F = 5) {
    this.vapor = vapor;
    this.water_inlet_temp_F = water_inlet_temp_F;
    this.water_out_temp_drop_F = water_outlet_temp_drop_F;
  }
  get vapor_sat_temp_F() {
    return this.vapor.sat_temp_deg_F !== undefined ? this.vapor.sat_temp_deg_F : this.vapor.T;
  }
  get vapor_flow_lb_hr() { return this.vapor.flow_lb_per_hr; }
  get vapor_h_fg_btu_lb() { return this.vapor.h_fg; }
  get heat_load_btu_hr() {
    return this.vapor_flow_lb_hr * this.vapor_h_fg_btu_lb + CP_WATER * this.vapor_flow_lb_hr * this.water_out_temp_drop_F;
  }
  get water_outlet_temp_F() { return this.vapor_sat_temp_F - this.water_out_temp_drop_F; }
  get injection_water_flow_lb_hr() {
    const delta_T = (this.vapor_sat_temp_F - this.water_out_temp_drop_F) - this.water_inlet_temp_F;
    if (delta_T < 0) {
      throw new Error(`Injection water inlet (${this.water_inlet_temp_F}F) must be below vapor saturation temp (${this.vapor_sat_temp_F.toFixed(2)}F).`);
    }
    return this.heat_load_btu_hr / (CP_WATER * delta_T);
  }
  get total_outlet_flow_lb_hr() { return this.injection_water_flow_lb_hr + this.vapor_flow_lb_hr; }
}

// ---- cooling_tower.js ----
class CoolingTower {
  constructor({ hot_water_temp, hot_water_lb_hr, cool_water_temp, percent_blowdown }) {
    this.hot_water_temp = hot_water_temp;
    this.hot_water_lb_hr = hot_water_lb_hr;
    this.cool_water_temp = cool_water_temp;
    this.perc_bd = percent_blowdown;
  }
  get blowdown_lb_hr() { return this.hot_water_lb_hr * this.perc_bd / 100; }
  get blowdown_gpm() { return this.blowdown_lb_hr / 60 / 8.3; }
  get water_to_tower() { return this.hot_water_lb_hr - this.blowdown_lb_hr; }
  get evaporated() {
    const heat_to_cool = this.water_to_tower * (this.hot_water_temp - this.cool_water_temp);
    return heat_to_cool / 1000;
  }
  get cool_water_lb_hr() { return this.water_to_tower - this.evaporated; }
  get cool_water_gpm() { return this.cool_water_lb_hr / 60 / 8.3; }
}

// Note: convert_inHg_vacuum_to_psia lives in evaporator_functions.js (identical
// formula) - not redefined here to avoid a duplicate top-level binding when
// every engine file is concatenated into one script scope for the browser bundle.

// ---- cooling_tower_system.js ----
const GPM = 8.3 * 60;

class CoolingTowerSystem {
  constructor({ condensers, cool_water_temp_F = 90, percent_blowdown = 1.0, makeup_water_temp_F = null, iterations = 15, name = 'Cooling Tower System' }) {
    this.name = name;
    this.cool_water_temp_F = cool_water_temp_F;
    this.percent_blowdown = percent_blowdown;
    this.makeup_water_temp_F = makeup_water_temp_F;

    this.condensers = condensers.map((item, i) => (Array.isArray(item) ? item : [`Condenser ${i + 1}`, item]));
    this._as_received_temps = this.condensers.map(([n, c]) => [n, c.water_inlet_temp_F]);
    this._solve(iterations);
  }

  _solve(iterations = 20) {
    for (let i = 0; i < iterations; i++) {
      const t = this.delivered_water_temp_F;
      for (const [, c] of this.condensers) c.water_inlet_temp_F = t;
    }
  }

  get total_vapor_lb_hr() { return this.condensers.reduce((s, [, c]) => s + c.vapor_flow_lb_hr, 0); }
  get total_heat_load_btu_hr() { return this.condensers.reduce((s, [, c]) => s + c.heat_load_btu_hr, 0); }
  get total_injection_water_lb_hr() { return this.condensers.reduce((s, [, c]) => s + c.injection_water_flow_lb_hr, 0); }
  get hot_water_return_lb_hr() { return this.condensers.reduce((s, [, c]) => s + c.total_outlet_flow_lb_hr, 0); }

  get hot_water_return_temp_F() {
    const flow = this.hot_water_return_lb_hr;
    if (flow === 0) return this.cool_water_temp_F;
    const heat = this.condensers.reduce((s, [, c]) => s + c.total_outlet_flow_lb_hr * c.water_outlet_temp_F, 0);
    return heat / flow;
  }

  get makeup_temp_F() {
    return this.makeup_water_temp_F !== null ? this.makeup_water_temp_F : this.cool_water_temp_F;
  }

  get delivered_water_temp_F() {
    const demand = this.total_injection_water_lb_hr;
    if (demand === 0) return this.cool_water_temp_F;
    const makeup = this.makeup_lb_hr;
    const cool = demand - makeup;
    return (cool * this.cool_water_temp_F + makeup * this.makeup_temp_F) / demand;
  }

  get mismatched_inlets() {
    return this._as_received_temps.filter(([, t]) => Math.abs(t - this.delivered_water_temp_F) > 0.01);
  }

  get tower() {
    return new CoolingTower({
      hot_water_temp: this.hot_water_return_temp_F,
      hot_water_lb_hr: this.hot_water_return_lb_hr,
      cool_water_temp: this.cool_water_temp_F,
      percent_blowdown: this.percent_blowdown,
    });
  }

  get evaporated_lb_hr() { return this.tower.evaporated; }
  get blowdown_lb_hr() { return this.tower.blowdown_lb_hr; }
  get cool_water_from_tower_lb_hr() { return this.tower.cool_water_lb_hr; }

  get makeup_lb_hr() {
    const short = this.total_injection_water_lb_hr - this.cool_water_from_tower_lb_hr;
    return Math.max(short, 0.0);
  }

  get surplus_lb_hr() {
    const short = this.total_injection_water_lb_hr - this.cool_water_from_tower_lb_hr;
    return Math.max(-short, 0.0);
  }

  get balance_check() {
    const water_in = this.total_vapor_lb_hr + this.makeup_lb_hr;
    const water_out = this.evaporated_lb_hr + this.blowdown_lb_hr + this.surplus_lb_hr;
    return { in_lb_hr: water_in, out_lb_hr: water_out, diff_lb_hr: water_in - water_out };
  }
}

// ---- deaerator.js ----
class Deaerator {
  constructor({ deaerator_psig = 10, water_in_deg_F = 200, water_in_lb_hr = 100, vent_pct = 1.0 } = {}) {
    this.psia = deaerator_psig + 14.696;
    this.water_in_deg_F = water_in_deg_F;
    this.water_in_lb_hr = water_in_lb_hr;
    this.vent_pct = vent_pct;
  }
  get _steam_state() { return new SteamStream({ x: 1, P: this.psia }); }
  get _water_out_state() { return new SteamStream({ x: 0, P: this.psia }); }
  get _water_in_state() { return new SteamStream({ x: 0, T: this.water_in_deg_F }); }

  get steam_flow_lb_hr() {
    const Q_sens = this.water_in_lb_hr * (this._water_out_state.h - this._water_in_state.h);
    const steam_net = Q_sens / this._steam_state.h_fg;
    return steam_net / (1 - this.vent_pct / 100);
  }
  get vent_flow_lb_hr() { return this.steam_flow_lb_hr * this.vent_pct / 100; }
  get water_out_flow_lb_hr() { return this.water_in_lb_hr + this.steam_flow_lb_hr - this.vent_flow_lb_hr; }

  get steam_in() {
    const s = new SteamStream({ x: 1, P: this.psia });
    s.flow_lb_per_hr = this.steam_flow_lb_hr;
    return s;
  }
  get water_in() {
    const s = new SteamStream({ x: 0, T: this.water_in_deg_F });
    s.flow_lb_per_hr = this.water_in_lb_hr;
    return s;
  }
  get water_out() {
    const s = new SteamStream({ x: 0, P: this.psia });
    s.flow_lb_per_hr = this.water_out_flow_lb_hr;
    return s;
  }
  get vent() {
    const s = new SteamStream({ x: 1, P: 14.696 });
    s.flow_lb_per_hr = this.vent_flow_lb_hr;
    return s;
  }
}

// ---- juice_heater.js ----
class JuiceHeaterShellTube {
  constructor({ cold_stream, hot_stream, name = 'Heater', juice_out_temp_degF = 220, U_btu_per_ft2_degF = 220, installed_area_ft2 = 22000, steam_type = 0 }) {
    this.name = name;
    this.U = U_btu_per_ft2_degF;
    this.cold_stream = cold_stream;
    this.hot_stream = hot_stream;
    this.juice_out_temp_degF = juice_out_temp_degF;
    this.installed_area_ft2 = installed_area_ft2;
    this.steam_type = steam_type;

    this.juice_out = new SugarStream({
      brix: this.cold_stream.brix,
      purity: this.cold_stream.purity,
      flow_lb_per_hr: this.cold_stream.flow_lb_per_hr,
      temp_deg_F: this.juice_out_temp_degF,
      pressure_psia: this.cold_stream.pressure_psia,
      level_ft: this.cold_stream.level_ft,
    });

    this.hot_stream.flow_lb_per_hr = this.steam_required_lb_per_hr;
  }

  get cold_delta_T() { return this.juice_out_temp_degF - this.cold_stream.temp_deg_F; }
  get Q_btu_per_hr() { return this.cold_stream.flow_lb_per_hr * this.cold_stream.cp_btu_per_lb_deg_F * this.cold_delta_T; }
  get LMTD_degF() {
    const delta_T1 = this.hot_stream.T - this.cold_stream.temp_deg_F;
    const delta_T2 = this.hot_stream.T - this.juice_out_temp_degF;
    if (delta_T1 === delta_T2) return delta_T1;
    return (delta_T1 - delta_T2) / Math.log(delta_T1 / delta_T2);
  }
  get required_area_ft2() { return this.Q_btu_per_hr / (this.U * this.LMTD_degF); }
  get steam_required_lb_per_hr() { return this.Q_btu_per_hr / this.hot_stream.h_fg; }
  get is_steam_hot_enough() {
    if (this.hot_stream.T <= this.juice_out_temp_degF) {
      return `NO! Steam temp (${this.hot_stream.T.toFixed(2)} F) <= juice out temperature (${this.juice_out_temp_degF} F).`;
    }
    return 'YES';
  }
}

// ---- juice_heating_station.js ----
class JuiceHeatingStation {
  constructor({ cold_stream, heaters, mode = 'series', split_pcts = null, name = 'Juice Heating Station' }) {
    mode = mode.toLowerCase();
    if (mode !== 'series' && mode !== 'parallel') throw new Error(`mode must be 'series' or 'parallel', got '${mode}'`);
    this.name = name;
    this.mode = mode;
    this.cold_stream = cold_stream;
    this._heater_cfgs = heaters;

    if (mode === 'parallel') {
      const n = heaters.length;
      this.split_pcts = split_pcts !== null ? split_pcts : Array(n).fill(100.0 / n);
      if (this.split_pcts.length !== n) throw new Error('split_pcts must have one entry per heater');
      if (Math.abs(this.split_pcts.reduce((a, b) => a + b, 0) - 100.0) > 0.01) {
        throw new Error(`split_pcts must sum to 100, got ${this.split_pcts.reduce((a, b) => a + b, 0)}`);
      }
    } else {
      this.split_pcts = null;
    }

    this._solve();
  }

  static _copy_steam(s) {
    if (s.x !== null && s.x !== undefined && s.x >= 0 && s.x <= 1) return new SteamStream({ P: s.P, x: s.x });
    return new SteamStream({ P: s.P, T: s.T });
  }

  static _repressure_steam(old, P) {
    if (old.x !== null && old.x !== undefined && old.x >= 0 && old.x <= 1) return new SteamStream({ P, x: old.x });
    return new SteamStream({ P, T: old.T });
  }

  set_steam_pressure(steam_type, P) {
    let matched = false;
    for (const cfg of this._heater_cfgs) {
      if (cfg.steam_type === steam_type) {
        cfg.hot_stream = JuiceHeatingStation._repressure_steam(cfg.hot_stream, P);
        matched = true;
      }
    }
    if (!matched) throw new Error(`no heaters found with steam_type=${steam_type}`);
    this._solve();
  }

  _rebuild(cfg, cold) {
    return new JuiceHeaterShellTube({
      cold_stream: cold,
      hot_stream: JuiceHeatingStation._copy_steam(cfg.hot_stream),
      name: cfg.name,
      juice_out_temp_degF: cfg.juice_out_temp_degF,
      U_btu_per_ft2_degF: cfg.U,
      installed_area_ft2: cfg.installed_area_ft2,
      steam_type: cfg.steam_type,
    });
  }

  _solve() {
    this.heaters = [];
    if (this.mode === 'series') {
      let cold = this.cold_stream;
      for (const cfg of this._heater_cfgs) {
        const heater = this._rebuild(cfg, cold);
        this.heaters.push(heater);
        cold = heater.juice_out;
      }
      this.juice_out = this.heaters[this.heaters.length - 1].juice_out;
    } else {
      this._heater_cfgs.forEach((cfg, i) => {
        const pct = this.split_pcts[i];
        const split = SugarStream.copy(this.cold_stream);
        split.flow_lb_per_hr = pct / 100 * this.cold_stream.flow_lb_per_hr;
        this.heaters.push(this._rebuild(cfg, split));
      });
      const total = this.heaters.reduce((s, h) => s + h.juice_out.flow_lb_per_hr, 0);
      const blend = this.heaters.reduce((s, h) => s + h.juice_out.flow_lb_per_hr * h.juice_out.temp_deg_F, 0) / total;
      const out = SugarStream.copy(this.cold_stream);
      out.flow_lb_per_hr = total;
      out.temp_deg_F = blend;
      this.juice_out = out;
    }
  }

  get total_steam_lb_hr() { return this.heaters.reduce((s, h) => s + h.steam_required_lb_per_hr, 0); }
  _steam_demand_lb_hr(steam_type) { return this.heaters.filter((h) => h.steam_type === steam_type).reduce((s, h) => s + h.steam_required_lb_per_hr, 0); }
  get total_exhaust_steam_lb_hr() { return this._steam_demand_lb_hr(0); }
  get total_V1_steam_lb_hr() { return this._steam_demand_lb_hr(1); }
  get total_V2_steam_lb_hr() { return this._steam_demand_lb_hr(2); }
  get total_V3_steam_lb_hr() { return this._steam_demand_lb_hr(3); }
  get total_V4_steam_lb_hr() { return this._steam_demand_lb_hr(4); }

  get clean_condensate() {
    return this.heaters.filter((h) => h.steam_type === 0).reduce((s, h) => s + flash_condensate(h.steam_required_lb_per_hr, h.hot_stream.T), 0);
  }
  get dirty_condensate() {
    return this.heaters.filter((h) => h.steam_type !== 0).reduce((s, h) => s + flash_condensate(h.steam_required_lb_per_hr, h.hot_stream.T), 0);
  }
  get total_duty_btu_hr() { return this.heaters.reduce((s, h) => s + h.Q_btu_per_hr, 0); }
}

// ---- massecuite.js ----
function linearFit(xs, ys) {
  const n = xs.length;
  const sumX = xs.reduce((a, b) => a + b, 0);
  const sumY = ys.reduce((a, b) => a + b, 0);
  const sumXY = xs.reduce((a, x, i) => a + x * ys[i], 0);
  const sumXX = xs.reduce((a, x) => a + x * x, 0);
  const slope = (n * sumXY - sumX * sumY) / (n * sumXX - sumX * sumX);
  const intercept = (sumY - slope * sumX) / n;
  return { slope, intercept };
}

const _PURITIES = [100, 90, 80, 70, 60];
const _Y1 = [9.9, 11, 12.5, 14.1, 16.3];
const _Y2 = [14.6, 16, 18, 20.3, 22.8];
const _T1 = 130, _T2 = 185;

const _slopesAndBs = (() => {
  const slopes = [], bs = [];
  for (let i = 0; i < _PURITIES.length; i++) {
    const m = (_Y2[i] - _Y1[i]) / (_T2 - _T1);
    slopes.push(m);
    bs.push(_Y2[i] - m * _T2);
  }
  return { slopes, bs };
})();
const _slopeFit = linearFit(_PURITIES, _slopesAndBs.slopes);
const _bFit = linearFit(_PURITIES, _slopesAndBs.bs);
const _slopePoly = (x) => _slopeFit.slope * x + _slopeFit.intercept;
const _bPoly = (x) => _bFit.slope * x + _bFit.intercept;

function predictMotherLiquorPurity(masse_purity, { use_birkett = true, slope = null, intercept = null } = {}) {
  const [m, b] = use_birkett ? [0.7609, -11.693] : [slope, intercept];
  const crystal_yield = m * masse_purity + b;
  return (masse_purity - crystal_yield) / (1 - crystal_yield / 100);
}

const PURITY_MIN = 20, PURITY_MAX = 100;

class Massecuite {
  constructor({ ml_purity, masse_purity, masse_brix, inches_vacuum, supersaturation = null, head_ft = null, flow_lb_hr = null, temp_F = null }) {
    if (!(ml_purity >= PURITY_MIN && ml_purity <= PURITY_MAX)) {
      throw new Error(`Mother liquor purity ${ml_purity} is outside the supported range (${PURITY_MIN}-${PURITY_MAX}).`);
    }
    if (masse_purity < ml_purity) {
      throw new Error(`Massecuite purity (${masse_purity}) cannot be less than mother liquor purity (${ml_purity}).`);
    }
    if ((supersaturation === null) === (temp_F === null)) {
      throw new Error('Give exactly one of supersaturation (boiling mode) or temp_F (set-temperature mode).');
    }
    if (supersaturation !== null && head_ft === null) {
      throw new Error('head_ft is required in boiling (supersaturation) mode.');
    }
    this.ml_purity = ml_purity;
    this.masse_purity = masse_purity;
    this.masse_brix = masse_brix;
    this.inches_vacuum = inches_vacuum;
    this.supersaturation = supersaturation;
    this.head_ft = head_ft;
    this.flow_lb_hr = flow_lb_hr;
    this.temp_F = temp_F;
    this._surfaceSolveCache = null;
    this._headSolveCache = null;
  }

  copy(changes = {}) {
    const params = {
      ml_purity: this.ml_purity, masse_purity: this.masse_purity, masse_brix: this.masse_brix,
      inches_vacuum: this.inches_vacuum, supersaturation: this.supersaturation, head_ft: this.head_ft,
      flow_lb_hr: this.flow_lb_hr, temp_F: this.temp_F,
    };
    if (changes.temp_F !== undefined && changes.temp_F !== null) params.supersaturation = null;
    if (changes.supersaturation !== undefined && changes.supersaturation !== null) params.temp_F = null;
    Object.assign(params, changes);
    return new Massecuite(params);
  }

  _densityAt() { return specificGravity(this.masse_brix) * 62.4; }

  _requireBoiling() {
    if (this.temp_F !== null) {
      throw new Error(
        'This property needs the boiling solve, but this massecuite was built with an explicit temp_F ' +
        '(set-temperature mode) - BPR-based supersaturation is only meaningful at boiling equilibrium. ' +
        'Use copy({supersaturation: ...}) if it is back in a pan.'
      );
    }
  }

  _satBprAt(temp_F) { return _slopePoly(this.ml_purity) * temp_F + _bPoly(this.ml_purity); }

  get vapor_pressure_psia() { return 14.696 - this.inches_vacuum * 0.491154; }

  get _surface_solve() {
    if (this._surfaceSolveCache) return this._surfaceSolveCache;
    this._requireBoiling();
    const water_bp = new EvaporatorSteam({ P_psia: this.vapor_pressure_psia }).sat_temp_deg_F;
    let T = water_bp + 20;
    for (let i = 0; i < 100; i++) {
      const T_new = water_bp + this.supersaturation * this._satBprAt(T);
      if (Math.abs(T_new - T) < 1e-6) {
        this._surfaceSolveCache = [T_new, water_bp];
        return this._surfaceSolveCache;
      }
      T = T_new;
    }
    throw new Error('Massecuite surface solve did not converge');
  }

  get _head_solve() {
    if (this._headSolveCache) return this._headSolveCache;
    this._requireBoiling();
    const P_vapor = this.vapor_pressure_psia;
    let T = new EvaporatorSteam({ P_psia: P_vapor }).sat_temp_deg_F + 20;
    for (let i = 0; i < 100; i++) {
      const delta_P = this._densityAt() * this.head_ft / 144;
      const water_bp_head = new EvaporatorSteam({ P_psia: P_vapor + delta_P }).sat_temp_deg_F;
      const T_new = water_bp_head + this.supersaturation * this._satBprAt(T);
      if (Math.abs(T_new - T) < 1e-6) {
        this._headSolveCache = [T_new, water_bp_head];
        return this._headSolveCache;
      }
      T = T_new;
    }
    throw new Error('Massecuite head solve did not converge');
  }

  get water_bp_surface() { return this._surface_solve[1]; }
  get massecuite_temp_surface() { return this._surface_solve[0]; }
  get bpr_at_surface() { return this.massecuite_temp_surface - this.water_bp_surface; }

  get water_bp_at_head() { return this._head_solve[1]; }
  get massecuite_temp() { return this.temp_F !== null ? this.temp_F : this._head_solve[0]; }
  get bpr_at_head() { return this.massecuite_temp - this.water_bp_at_head; }

  get density() { return this._densityAt(); }
  get saturation_bpr() { return this._satBprAt(this.massecuite_temp); }
  get specific_heat() { return getCp(this.masse_brix); }

  get crystal_content() { return this.masse_brix * (this.masse_purity - this.ml_purity) / (100 - this.ml_purity); }
  get mother_liquor_brix() { return 100 - 100 * (100 - this.masse_brix) / (100 - this.crystal_content); }
  get crystal_yield_pct_brix() { return (this.masse_purity - this.ml_purity) / (100 - this.ml_purity) * 100; }

  _checkFlow() {
    if (this.flow_lb_hr === null) throw new Error('flow_lb_hr is not set - pass it to the constructor or assign it directly.');
  }
  get solids_flow() { this._checkFlow(); return this.masse_brix / 100 * this.flow_lb_hr; }
  get pol_flow() { this._checkFlow(); return this.masse_purity * this.masse_brix / 10000 * this.flow_lb_hr; }
  get cu_ft_hr() { return this.flow_lb_hr / this.density; }
}

// ---- crystallizer_reheater.js ----
const CRYS_CP_WATER = 1.0;
const LB_PER_GAL_H2O = 8.34;

class Crystallizer {
  constructor({ massecuite_in, massecuite_flow_lb_hr, masse_temp_out_deg_F = 120.0, ml_purity_out = null, water_temp_in_deg_F = 85.0, water_temp_out_deg_F = 105.0, name = 'Crystallizer' }) {
    if (water_temp_out_deg_F <= water_temp_in_deg_F) {
      throw new Error(`Cooling water must leave hotter than it enters (${water_temp_in_deg_F}->${water_temp_out_deg_F}F).`);
    }
    this.massecuite_in = massecuite_in;
    this.massecuite_flow_lb_hr = massecuite_flow_lb_hr;
    this.masse_temp_out_deg_F = masse_temp_out_deg_F;
    this.ml_purity_out = ml_purity_out;
    this.water_temp_in_deg_F = water_temp_in_deg_F;
    this.water_temp_out_deg_F = water_temp_out_deg_F;
    this.name = name;
  }
  get masse_temp_in_deg_F() { return this.massecuite_in.massecuite_temp; }
  get massecuite_out() {
    const ml_out = this.ml_purity_out !== null ? this.ml_purity_out : this.massecuite_in.ml_purity;
    return this.massecuite_in.copy({ temp_F: this.masse_temp_out_deg_F, ml_purity: ml_out });
  }
  get crystal_growth_lb_hr() {
    const delta_pct = this.massecuite_out.crystal_content - this.massecuite_in.crystal_content;
    return this.massecuite_flow_lb_hr * delta_pct / 100.0;
  }
  get duty_btu_hr() {
    const dT = this.masse_temp_in_deg_F - this.masse_temp_out_deg_F;
    if (dT <= 0) throw new Error(`Crystallizer outlet (${this.masse_temp_out_deg_F}F) must be cooler than the inlet massecuite (${this.masse_temp_in_deg_F.toFixed(1)}F).`);
    return this.massecuite_flow_lb_hr * this.massecuite_in.specific_heat * dT;
  }
  get water_lb_hr() { return this.duty_btu_hr / (CRYS_CP_WATER * (this.water_temp_out_deg_F - this.water_temp_in_deg_F)); }
  get water_gpm() { return this.water_lb_hr / (LB_PER_GAL_H2O * 60); }
}

class Reheater {
  constructor({ massecuite_in, massecuite_flow_lb_hr, masse_temp_out_deg_F = 130.0, ml_purity_out = null, water_temp_in_deg_F = 150.0, water_temp_out_deg_F = 135.0, name = 'Reheater' }) {
    if (water_temp_in_deg_F <= water_temp_out_deg_F) {
      throw new Error(`Heating water must enter hotter than it leaves (${water_temp_in_deg_F}->${water_temp_out_deg_F}F).`);
    }
    this.massecuite_in = massecuite_in;
    this.massecuite_flow_lb_hr = massecuite_flow_lb_hr;
    this.masse_temp_out_deg_F = masse_temp_out_deg_F;
    this.ml_purity_out = ml_purity_out;
    this.water_temp_in_deg_F = water_temp_in_deg_F;
    this.water_temp_out_deg_F = water_temp_out_deg_F;
    this.name = name;
  }
  get masse_temp_in_deg_F() { return this.massecuite_in.massecuite_temp; }
  get massecuite_out() {
    const ml_out = this.ml_purity_out !== null ? this.ml_purity_out : this.massecuite_in.ml_purity;
    return this.massecuite_in.copy({ temp_F: this.masse_temp_out_deg_F, ml_purity: ml_out });
  }
  get duty_btu_hr() {
    const dT = this.masse_temp_out_deg_F - this.masse_temp_in_deg_F;
    if (dT <= 0) throw new Error(`Reheater outlet (${this.masse_temp_out_deg_F}F) must be hotter than the inlet massecuite (${this.masse_temp_in_deg_F.toFixed(1)}F).`);
    return this.massecuite_flow_lb_hr * this.massecuite_in.specific_heat * dT;
  }
  get water_lb_hr() { return this.duty_btu_hr / (CRYS_CP_WATER * (this.water_temp_in_deg_F - this.water_temp_out_deg_F)); }
  get water_gpm() { return this.water_lb_hr / (LB_PER_GAL_H2O * 60); }
}

// ---- pan.js ----
class Pan {
  constructor({ feed_streams, heating_surface_ft2, inches_vacuum, supersaturation, head_ft, masse_brix, ml_purity, calandria_pressure_psia = 21.696, heat_loss_factor = 0.0, name = 'Pan', steam_type = 0 }) {
    if (feed_streams === null || feed_streams === undefined) {
      this.feed_streams = [new SugarStream({ brix: 65, purity: 88, flow_lb_per_hr: 100, temp_deg_F: 140 })];
    } else {
      this.feed_streams = Array.isArray(feed_streams) ? feed_streams : [feed_streams];
    }
    this.heating_surface_ft2 = heating_surface_ft2;
    this.inches_vacuum = inches_vacuum;
    this.supersaturation = supersaturation;
    this.head_ft = head_ft;
    this.masse_brix = masse_brix;
    this.ml_purity = ml_purity;
    this.crys_yld_frac_brix = (this.masse_purity - ml_purity) / (100 - ml_purity);
    this.calandria_pressure_psia = calandria_pressure_psia;
    this.heat_loss_factor = heat_loss_factor;
    this.name = name;
    this.steam_type = steam_type;

    this.massecuite = new Massecuite({
      ml_purity: this.ml_purity,
      masse_purity: this.masse_purity,
      masse_brix,
      inches_vacuum,
      supersaturation,
      head_ft,
    });
  }

  get _calandria_steam() { return new EvaporatorSteam({ P_psia: this.calandria_pressure_psia }); }
  get calandria_T_sat_F() { return this._calandria_steam.sat_temp_deg_F; }
  get h_fg_calandria() { return this._calandria_steam.h_fg; }

  static _cp_sugar(brix) { return 1.0 - 0.006 * brix; }

  get feed_flow_lb_hr() { return this.feed_streams.reduce((s, f) => s + f.flow_lb_per_hr, 0); }
  get feed_solids_lb_hr() { return this.feed_streams.reduce((s, f) => s + f.flow_lb_per_hr * f.brix / 100, 0); }
  get feed_temp_F() {
    return this.feed_streams.reduce((s, f) => s + f.flow_lb_per_hr * f.temp_deg_F, 0) / this.feed_flow_lb_hr;
  }
  get masse_purity() {
    const total_pol = this.feed_streams.reduce((s, f) => s + f.flow_lb_per_hr * f.purity * f.brix / 10000, 0);
    return total_pol / this.feed_solids_lb_hr * 100;
  }
  get predicted_ml_purity() { return predictMotherLiquorPurity(this.masse_purity); }
  get cp_massecuite() { return Pan._cp_sugar(this.masse_brix); }

  get massecuite_flow_lb_hr() { return this.feed_solids_lb_hr / (this.masse_brix / 100); }
  get water_evaporated_lb_hr() { return this.feed_flow_lb_hr - this.massecuite_flow_lb_hr; }

  get h_fg_vapor() { return new EvaporatorSteam({ P_psia: this.massecuite.vapor_pressure_psia }).h_fg; }
  get heat_sensible_btu_hr() {
    return this.feed_flow_lb_hr * this.cp_massecuite * (this.massecuite.massecuite_temp - this.feed_temp_F);
  }
  get heat_evaporation_btu_hr() { return this.water_evaporated_lb_hr * this.h_fg_vapor; }
  get heat_loss_btu_hr() { return (this.heat_sensible_btu_hr + this.heat_evaporation_btu_hr) * this.heat_loss_factor; }
  get heat_transfer_btu_hr() { return this.heat_sensible_btu_hr + this.heat_evaporation_btu_hr + this.heat_loss_btu_hr; }

  get steam_flow_lb_hr() { return this.heat_transfer_btu_hr / this.h_fg_calandria; }
  get steam_to_evaporation_ratio() { return this.steam_flow_lb_hr / this.water_evaporated_lb_hr; }

  get delta_T() {
    const dT = this.calandria_T_sat_F - this.massecuite.massecuite_temp;
    if (dT <= 0) {
      throw new Error(`Calandria steam T_sat (${this.calandria_T_sat_F.toFixed(1)}F at ${this.calandria_pressure_psia.toFixed(2)} psia) must exceed massecuite boiling point (${this.massecuite.massecuite_temp.toFixed(1)}F).`);
    }
    return dT;
  }
  get U_btu_hr_ft2_F() { return this.heat_transfer_btu_hr / (this.heating_surface_ft2 * this.delta_T); }

  get vapor_evaporated() {
    const P_vap = this.massecuite.vapor_pressure_psia;
    return new EvaporatorSteam({ P_psia: P_vap, flow_lb_per_hr: this.water_evaporated_lb_hr });
  }
}

// ---- centrifugal.js ----
const GAL_PER_FT3 = 7.48052;

function sugarDensityLbFt3(brix, temp_F = 77.0) {
  const rho_20C = 0.99823 + 3.848e-3 * brix + 1.427e-5 * brix ** 2 + 1.5e-8 * brix ** 3;
  const temp_C = (temp_F - 32) * 5 / 9;
  return rho_20C * (1 - 4.1e-4 * (temp_C - 20)) * 62.428;
}

class Centrifugal {
  constructor({ massecuite, massecuite_flow_lb_hr, target_molasses_brix = 85.0, purity_rise = 2.0, sugar_purity = 99.5, sugar_moisture = 0.5, name = 'Centrifugal', sugar_temp = 155, molasses_temp = 155 }) {
    this.massecuite = massecuite;
    this.massecuite_flow_lb_hr = massecuite_flow_lb_hr;
    this.target_molasses_brix = target_molasses_brix;
    this.purity_rise = purity_rise;
    this.sugar_purity = sugar_purity;
    this.sugar_moisture = sugar_moisture;
    this.name = name;
    this.sugar_temp = sugar_temp;
    this.molasses_temp = molasses_temp;
  }

  get massecuite_solids_lb_hr() { return this.massecuite_flow_lb_hr * this.massecuite.masse_brix / 100.0; }
  get molasses_purity() { return this.massecuite.ml_purity + this.purity_rise; }
  get crystals_to_sugar_lb_hr() {
    const S = this.sugar_purity, J = this.massecuite.masse_purity, M = this.molasses_purity;
    return this.massecuite_solids_lb_hr * (J - M) / (S - M);
  }

  get sugar_wet_lb_hr() { return this.crystals_to_sugar_lb_hr / (1.0 - this.sugar_moisture / 100.0); }
  get sugar_moisture_lb_hr() { return this.sugar_wet_lb_hr - this.crystals_to_sugar_lb_hr; }
  get sugar_brix() { return 100.0 - this.sugar_moisture; }
  get sugar_pol_lb_hr() { return this.crystals_to_sugar_lb_hr * this.sugar_purity / 100.0; }

  get pol_in_lb_hr() { return this.massecuite_solids_lb_hr * this.massecuite.masse_purity / 100.0; }
  get molasses_solids_lb_hr() { return this.massecuite_solids_lb_hr - this.crystals_to_sugar_lb_hr; }
  get molasses_brix() { return this.target_molasses_brix; }
  get molasses_flow_lb_hr() { return this.molasses_solids_lb_hr / (this.target_molasses_brix / 100.0); }

  get wash_water_lb_hr() {
    const ww = this.molasses_flow_lb_hr + this.sugar_wet_lb_hr - this.massecuite_flow_lb_hr;
    if (ww < 0) {
      const naturalBrix = this.molasses_solids_lb_hr / (this.massecuite_flow_lb_hr - this.sugar_wet_lb_hr) * 100;
      throw new Error(`target_molasses_brix (${this.target_molasses_brix.toFixed(1)}) is higher than the natural molasses Brix without wash water (${naturalBrix.toFixed(1)}). Lower the target or set it to None to skip washing.`);
    }
    return ww;
  }

  get pol_to_sugar_lb_hr() { return this.sugar_pol_lb_hr; }
  get pol_to_molasses_lb_hr() { return this.pol_in_lb_hr - this.pol_to_sugar_lb_hr; }

  get molasses_density_lb_ft3() { return sugarDensityLbFt3(this.molasses_brix, 77.0); }
  get molasses_density_lb_gal() { return this.molasses_density_lb_ft3 / GAL_PER_FT3; }
  get molasses_flow_gal_min() { return this.molasses_flow_lb_hr / (this.molasses_density_lb_gal * 60.0); }
  get sugar_pol() { return this.sugar_pol_lb_hr / this.sugar_wet_lb_hr * 100; }

  get station_crystal_yield_pct_brix() {
    const J = this.massecuite.masse_purity, M = this.molasses_purity;
    return 100.0 * (J - M) / (100.0 - M);
  }
  get station_crystal_yield_pct_masse() { return this.station_crystal_yield_pct_brix * this.massecuite.masse_brix / 100.0; }

  get sugar_stream() {
    return new SugarStream({ brix: this.sugar_brix, purity: this.sugar_purity, flow_lb_per_hr: this.sugar_wet_lb_hr, temp_deg_F: this.sugar_temp, pressure_psia: 14.7, level_ft: 0 });
  }
  get molasses_stream() {
    return new SugarStream({ brix: this.molasses_brix, purity: this.molasses_purity, flow_lb_per_hr: this.molasses_flow_lb_hr, temp_deg_F: this.molasses_temp, pressure_psia: 14.7, level_ft: 0 });
  }

  get sugar() {
    return { flow_wet_lb_hr: this.sugar_wet_lb_hr, flow_dry_lb_hr: this.crystals_to_sugar_lb_hr, pol_lb_hr: this.sugar_pol_lb_hr, purity_pct: this.sugar_purity, moisture_pct: this.sugar_moisture };
  }
  get molasses() {
    return { flow_lb_hr: this.molasses_flow_lb_hr, brix: this.molasses_brix, purity: this.molasses_purity, pol_lb_hr: this.pol_to_molasses_lb_hr };
  }
}

// ---- evaporator.js ----
class Evaporator {
  constructor({ juice_side_in, calandria_side, area_ft2 = 1, liquid_level_ft = 2, dessin_coefficient = 18000, vapor_pressure_psia = 14.7, vapor_bleed = 0, condensate_temp_drop = false, heat_loss_percent = 0.0, calandria_bleed_pec = 0.0, cond_flash_to_next = false }) {
    this.juice_side_in = juice_side_in;
    this.calandria_side = calandria_side;
    this.area_ft2 = area_ft2;
    this.dessin_coefficient = dessin_coefficient;
    this.vapor_pressure_psia = vapor_pressure_psia;
    this.liquid_level_ft = liquid_level_ft;
    this.juice_side_out = new SugarStream({
      brix: this._initial_brix_guess_out(),
      purity: this.juice_side_in.purity,
      flow_lb_per_hr: this.juice_side_in.flow_lb_per_hr,
      temp_deg_F: this.juice_side_in.temp_deg_F,
      pressure_psia: this.vapor_pressure_psia,
      level_ft: this.liquid_level_ft,
    });
    this.juice_side_out.current_temp_to_bpe_plus_vapor_temp();
    this.vapor_out = new EvaporatorSteam({ P_psia: this.vapor_pressure_psia, flow_lb_per_hr: 0 });
    this.vapor_bleed = new EvaporatorSteam({ P_psia: this.vapor_pressure_psia, flow_lb_per_hr: vapor_bleed });
    this.condensate_temp_drop = condensate_temp_drop;
    this.heat_loss_percent = heat_loss_percent;
    this.calandria_bleed_pec = calandria_bleed_pec;
    this.cond_flash_to_next = cond_flash_to_next;
  }

  _initial_brix_guess_out() {
    const flow_out_lb_per_hr_initial = this.juice_side_in.flow_lb_per_hr - this.calandria_side.flow_lb_per_hr;
    const solids_lb_per_hour = this.juice_side_in.flow_lb_per_hr * this.juice_side_in.brix / 100;
    return flow_out_lb_per_hr_initial > 0 ? solids_lb_per_hour / flow_out_lb_per_hr_initial * 100 : this.juice_side_in.brix;
  }

  get condensing_steam_lb_per_hr() { return this.calandria_side.flow_lb_per_hr * (1 - this.calandria_bleed_pec / 100); }
  get heat_duty_btu_per_hr() { return this.condensing_steam_lb_per_hr * this.calandria_side.h_fg; }
  get heat_loss_btu_per_hr() { return this.heat_duty_btu_per_hr * this.heat_loss_percent / 100; }

  get heat_from_flash() {
    const juice_side_temp_rise = -this.juice_side_out.temp_deg_F + this.juice_side_in.temp_deg_F;
    const cp_juice = this.juice_side_in.cp_btu_per_lb_deg_F;
    return this.juice_side_in.flow_lb_per_hr * cp_juice * juice_side_temp_rise;
  }

  get condensate_temperature() {
    if (!this.condensate_temp_drop) return this.calandria_side.sat_temp_deg_F;
    const T_stm = this.calandria_side.sat_temp_deg_F;
    const T_j = this.juice_side_out.temp_deg_F;
    return T_stm - 0.4 * (T_stm - T_j);
  }

  get heat_available_for_evaporation() { return this.heat_duty_btu_per_hr - this.heat_loss_btu_per_hr + this.heat_from_flash; }

  get lbs_evaporated_per_hr() {
    const h_fg_juice_vapors = this.juice_side_out.latent_heat_btu_per_lb;
    return this.heat_available_for_evaporation / h_fg_juice_vapors;
  }

  get brix_out() {
    const flow_out_lb_per_hr = this.juice_side_in.flow_lb_per_hr - this.lbs_evaporated_per_hr;
    const solids_lb_per_hour = this.juice_side_in.flow_lb_per_hr * this.juice_side_in.brix / 100;
    return flow_out_lb_per_hr > 0 ? solids_lb_per_hour / flow_out_lb_per_hr * 100 : this.juice_side_in.brix;
  }

  get delta_T_juice_steam() { return this.calandria_side.sat_temp_deg_F - this.juice_side_out.temp_deg_F; }

  get dessin_U() {
    return calculate_U_dessin(this.brix_out, this.calandria_side.sat_temp_deg_F, this.juice_side_out.latent_heat_btu_per_lb, this.dessin_coefficient);
  }

  get heat_xfer_U() {
    return calculate_U_heat_xfer(this.heat_duty_btu_per_hr, this.area_ft2, this.calandria_side.sat_temp_deg_F - this.juice_side_out.temp_deg_F);
  }

  get U_ratio() { return this.heat_xfer_U / this.dessin_U; }
  get bpe_juice() { return this.juice_side_out.boiling_point_elevation_deg_F; }
  get vapor_temperature() { return this.juice_side_out.vapor_saturation_temp_deg_F; }
  get condensate_out() { return this.condensing_steam_lb_per_hr; }
  get condensate_flash_target_temp_deg_F() { return this.vapor_temperature; }

  get condensate_flash_vapor_lb_per_hr() {
    if (!this.cond_flash_to_next) return 0.0;
    const liquid_remaining = flash_condensate(this.condensate_out, this.condensate_temperature, this.condensate_flash_target_temp_deg_F, this.vapor_out.h_fg);
    return this.condensate_out - liquid_remaining;
  }

  get condensate_liquid_after_flash_lb_per_hr() { return this.condensate_out - this.condensate_flash_vapor_lb_per_hr; }
  get condensate_liquid_temp_after_flash_deg_F() { return this.cond_flash_to_next ? this.condensate_flash_target_temp_deg_F : this.condensate_temperature; }

  _update_juice_side_out(lbs_evap) {
    const flow_out = this.juice_side_in.flow_lb_per_hr - lbs_evap;
    const solids = this.juice_side_in.flow_lb_per_hr * this.juice_side_in.brix / 100;
    this.juice_side_out.brix = flow_out > 0 ? solids / flow_out * 100 : this.juice_side_in.brix;
    this.juice_side_out.flow_lb_per_hr = flow_out;
    this.juice_side_out.pressure_psia = this.vapor_pressure_psia;
    this.juice_side_out.level_ft = this.liquid_level_ft;
    this.juice_side_out.current_temp_to_bpe_plus_vapor_temp();
  }

  _update_vapor_out(lbs_evap) {
    this.vapor_out.P_psia = this.vapor_pressure_psia;
    this.vapor_out.flow_lb_per_hr = lbs_evap;
  }

  solve() {
    const lbs_evap = this.lbs_evaporated_per_hr;
    this._update_vapor_out(lbs_evap);
    this._update_juice_side_out(lbs_evap);
  }
}

// ---- evaporator_set.js ----
function sampleStdev(arr) {
  const n = arr.length;
  const mean = arr.reduce((a, b) => a + b, 0) / n;
  const variance = arr.reduce((a, x) => a + (x - mean) ** 2, 0) / (n - 1);
  return Math.sqrt(variance);
}

class EvaporatorSet {
  constructor({
    juice_in, supply_steam, last_effect_pressure_psia = 2.4, target_brix_out = 65,
    effect_areas_ft2 = [1000, 1000, 1000], vapor_bleeds = [0, 0], incond_gas_bleed_percent = 0.0,
    heat_loss_percent = [0.0, 0.0, 0.0], recover_condensate_flash = false, condensate_temp_drop = true,
    dessin_coefficient = 18000, liquid_level_ft = 2, injection_water_temp_F = 90,
    condenser_leg_temp_drop_F = 5, name = 'Evaporator Set',
  }) {
    this.name = name;
    this.juice_in = juice_in;
    this.supply_steam = supply_steam;
    this.last_effect_pressure_psia = last_effect_pressure_psia;
    this.target_brix_out = target_brix_out;
    this.effect_areas_ft2 = effect_areas_ft2;
    this.vapor_bleeds = vapor_bleeds;
    this.dessin_coefficient = dessin_coefficient;
    this.liquid_level_ft = liquid_level_ft;
    this.injection_water_temp_F = injection_water_temp_F;
    this.condenser_leg_temp_drop_F = condenser_leg_temp_drop_F;
    this.number_of_effects = this.effect_areas_ft2.length;
    this.incond_gas_bleed_percent = incond_gas_bleed_percent;
    this.heat_loss_percent = heat_loss_percent;
    this.recover_condensate_flash = recover_condensate_flash;
    this.condensate_temp_drop = condensate_temp_drop;

    this.steam_initial_guess = shortcut_evaporator_steam(
      this.juice_in.flow_lb_per_hr, this.juice_in.brix, this.target_brix_out,
      this.number_of_effects, this.vapor_bleeds
    );
    this.initial_brix_profile = initial_brix_profile(
      this.juice_in.flow_lb_per_hr, this.juice_in.brix, this.target_brix_out,
      this.number_of_effects, this.vapor_bleeds
    );
    this.pressure_profile_initial = pressure_profile_initial(this.supply_steam.P_psia, this.last_effect_pressure_psia, this.number_of_effects);
    this.supply_steam.flow_lb_per_hr = this.steam_initial_guess;
    this.build_effects();
  }

  _heat_loss_for_effect(i) {
    const losses = this.heat_loss_percent;
    if (!losses || losses.length === 0) return 0.0;
    return i < losses.length ? losses[i] : losses[losses.length - 1];
  }

  _vapor_to_next_effect(i) {
    const eff = this.evaporator_list[i];
    let vapor = eff.lbs_evaporated_per_hr - eff.vapor_bleed.flow_lb_per_hr;
    if (this.recover_condensate_flash) vapor += eff.condensate_flash_vapor_lb_per_hr;
    return vapor;
  }

  build_effects() {
    this.evaporator_list = [new Evaporator({
      juice_side_in: this.juice_in,
      calandria_side: this.supply_steam,
      area_ft2: this.effect_areas_ft2[0],
      liquid_level_ft: this.liquid_level_ft,
      dessin_coefficient: this.dessin_coefficient,
      vapor_pressure_psia: this.pressure_profile_initial[1],
      vapor_bleed: this.vapor_bleeds[0],
      heat_loss_percent: this._heat_loss_for_effect(0),
      calandria_bleed_pec: this.incond_gas_bleed_percent,
      condensate_temp_drop: this.condensate_temp_drop,
      cond_flash_to_next: this.recover_condensate_flash && this.number_of_effects > 1,
    })];

    this.evaporator_list[0].solve();

    for (let i = 0; i < this.number_of_effects - 1; i++) {
      const steam_to_next = this._vapor_to_next_effect(i);
      const bled_vapor = (i + 1) < this.vapor_bleeds.length ? this.vapor_bleeds[i + 1] : 0;
      const is_last_effect = (i + 1) === this.number_of_effects - 1;
      const evaporator = new Evaporator({
        juice_side_in: this.evaporator_list[i].juice_side_out,
        calandria_side: new EvaporatorSteam({ P_psia: this.pressure_profile_initial[i + 1], flow_lb_per_hr: steam_to_next }),
        area_ft2: this.effect_areas_ft2[i + 1],
        liquid_level_ft: this.liquid_level_ft,
        dessin_coefficient: this.dessin_coefficient,
        vapor_pressure_psia: this.pressure_profile_initial[i + 2],
        vapor_bleed: bled_vapor,
        heat_loss_percent: this._heat_loss_for_effect(i + 1),
        calandria_bleed_pec: this.incond_gas_bleed_percent,
        condensate_temp_drop: this.condensate_temp_drop,
        cond_flash_to_next: this.recover_condensate_flash && !is_last_effect,
      });
      evaporator.solve();
      this.evaporator_list.push(evaporator);
    }
  }

  update_steam_flow(new_steam_flow_lb_per_hr) {
    this.supply_steam.flow_lb_per_hr = new_steam_flow_lb_per_hr;
    this.evaporator_list[0].calandria_side.flow_lb_per_hr = this.supply_steam.flow_lb_per_hr;
    for (let i = 0; i < this.number_of_effects - 1; i++) {
      this.evaporator_list[i + 1].calandria_side.flow_lb_per_hr = this._vapor_to_next_effect(i);
    }
    this.update_set();
  }

  update_set() {
    for (let i = 0; i < this.number_of_effects; i++) this.evaporator_list[i].solve();
  }

  solve_for_steam() {
    let x_n_min_1 = this.supply_steam.flow_lb_per_hr > 0 ? this.supply_steam.flow_lb_per_hr : this.steam_initial_guess;
    this.update_steam_flow(x_n_min_1);
    const max_iterations = 100;
    const tolerance = 0.0001;
    let current_iteration = 0;
    let f_x_n_min_1 = this.target_brix_out - this.evaporator_list[this.evaporator_list.length - 1].juice_side_out.brix;
    let x_n = x_n_min_1 * 1.02;
    while (Math.abs(this.brix_target_difference) >= tolerance && current_iteration < max_iterations) {
      this.update_steam_flow(x_n);
      const f_x_n = this.target_brix_out - this.evaporator_list[this.evaporator_list.length - 1].juice_side_out.brix;
      const f_prime_x_n_min_1 = (f_x_n - f_x_n_min_1) / (x_n - x_n_min_1);
      x_n_min_1 = x_n;
      x_n = x_n_min_1 - (f_x_n / f_prime_x_n_min_1);
      f_x_n_min_1 = f_x_n;
      current_iteration++;
    }
    if (Math.abs(this.brix_target_difference) <= tolerance) {
      // converged
    } else {
      console.log(`XXX Failure to converge! XXX : Final guess: ${x_n_min_1.toFixed(2)} lb/hr | Difference: ${this.brix_target_difference.toFixed(6)} | Iteration: ${current_iteration}`);
    }
    this.update_steam_flow(x_n_min_1);
  }

  adjust_pressure_profile() {
    this.update_set();
    let u_dessin_list = this.evaporator_list.map((e) => e.dessin_U);
    let u_calc_list = this.evaporator_list.map((e) => e.heat_xfer_U);
    let u_ratio_list = u_calc_list.map((uc, i) => uc / u_dessin_list[i]);
    let average_u_ratio = u_ratio_list.reduce((a, b) => a + b, 0) / u_ratio_list.length;

    let pressure_iteration = 0;
    const max_pressure_iterations = 100;
    const isFinite_ = (u) => u === u && u !== Infinity && u !== -Infinity;
    if (!u_ratio_list.every(isFinite_)) {
      console.log('Warning: non-finite U ratio encountered before pressure loop, skipping adjustment.');
      return;
    }
    while (sampleStdev(u_ratio_list) > 0.0001 && pressure_iteration < max_pressure_iterations) {
      for (let i = 0; i < this.number_of_effects - 1; i++) {
        const ratio = average_u_ratio / u_ratio_list[i];
        if (ratio > 0) this.evaporator_list[i].vapor_pressure_psia *= ratio ** 0.1;
        this.evaporator_list[i + 1].calandria_side.P_psia = this.evaporator_list[i].vapor_pressure_psia;
      }
      this.update_set();
      this.solve_for_steam();

      u_dessin_list = this.evaporator_list.map((e) => e.dessin_U);
      u_calc_list = this.evaporator_list.map((e) => e.heat_xfer_U);
      u_ratio_list = u_calc_list.map((uc, i) => uc / u_dessin_list[i]);
      average_u_ratio = u_ratio_list.reduce((a, b) => a + b, 0) / u_ratio_list.length;
      pressure_iteration++;
      if (!u_ratio_list.every(isFinite_)) {
        console.log('Warning: non-finite U ratio encountered during pressure adjustment, stopping early.');
        break;
      }
    }
  }

  manually_set_pressures(pressure_list) {
    for (let i = 0; i < this.number_of_effects - 1; i++) {
      this.evaporator_list[i].vapor_pressure_psia = pressure_list[i];
      this.evaporator_list[i + 1].calandria_side.P_psia = pressure_list[i];
    }
    this.update_set();
    this.solve_for_steam();
  }

  get total_hs() { return this.effect_areas_ft2.reduce((a, b) => a + b, 0); }
  get hs_num_eff_ratio() { return this.total_hs / this.number_of_effects; }
  get delta_P_set() { return this.supply_steam.P_psia - this.last_effect_pressure_psia; }
  get weight_for_init_distr() { return this.hs_num_eff_ratio * this.delta_P_set; }
  get brix_target_difference() { return this.target_brix_out - this.evaporator_list[this.evaporator_list.length - 1].juice_side_out.brix; }
  get U_ratio_avg() {
    const list = this.evaporator_list.map((e) => e.U_ratio);
    return list.reduce((a, b) => a + b, 0) / this.number_of_effects;
  }

  get condenser() {
    const last = this.evaporator_list[this.evaporator_list.length - 1];
    const to_condenser = new EvaporatorSteam({
      P_psia: last.vapor_pressure_psia,
      flow_lb_per_hr: last.lbs_evaporated_per_hr - last.vapor_bleed.flow_lb_per_hr,
    });
    return new Condenser(to_condenser, this.injection_water_temp_F, this.condenser_leg_temp_drop_F);
  }

  get clean_condensate() {
    const eff = this.evaporator_list[0];
    return flash_condensate(eff.condensate_liquid_after_flash_lb_per_hr, eff.condensate_liquid_temp_after_flash_deg_F);
  }

  get dirty_condensate() {
    return this.evaporator_list.slice(1).reduce((s, eff) => s + flash_condensate(eff.condensate_liquid_after_flash_lb_per_hr, eff.condensate_liquid_temp_after_flash_deg_F), 0);
  }

  get total_condensate_flash_recovered() {
    return this.evaporator_list.reduce((s, eff) => s + eff.condensate_flash_vapor_lb_per_hr, 0);
  }
}

// ---- evaporator_set_iapws.js ----
class SteamStreamAdapter {
  constructor({ P_psia, flow_lb_per_hr = 0 }) {
    this.flow_lb_per_hr = flow_lb_per_hr;
    this._P_psia = P_psia;
    this._state = new SteamStream({ x: 1, P: P_psia });
  }
  get P_psia() { return this._P_psia; }
  set P_psia(value) {
    this._P_psia = value;
    this._state = new SteamStream({ x: 1, P: value });
  }
  get sat_temp_deg_F() { return this._state.T; }
  get h_fg() { return this._state.h_fg; }
}

class EvaporatorIAPWS extends Evaporator {
  constructor({ juice_side_in, calandria_side, area_ft2 = 1, liquid_level_ft = 2, dessin_coefficient = 18000, vapor_pressure_psia = 14.7, vapor_bleed = 0 }) {
    // bypass Evaporator's constructor body (super() must run first in JS, so
    // call it minimally then overwrite exactly what Python's bypassed __init__ sets)
    super({ juice_side_in, calandria_side, area_ft2, liquid_level_ft, dessin_coefficient, vapor_pressure_psia, vapor_bleed: 0 });
    this.juice_side_out.current_temp_to_bpe_plus_vapor_temp();
    this.vapor_out = new SteamStreamAdapter({ P_psia: vapor_pressure_psia, flow_lb_per_hr: 0 });
    this.vapor_bleed = new SteamStreamAdapter({ P_psia: vapor_pressure_psia, flow_lb_per_hr: vapor_bleed });
    this.condensate_temp_drop = false;
    this.heat_loss_percent = 0;
    this.calandria_bleed_pec = 0;
    this.cond_flash_to_next = false;
  }

  get lbs_evaporated_per_hr() {
    const juice_temp_rise = this.juice_side_in.temp_deg_F - this.juice_side_out.temp_deg_F;
    const h_fg_vapors = this.vapor_out.h_fg;
    const cp_juice = this.juice_side_in.cp_btu_per_lb_deg_F;
    const heat_from_flash = this.juice_side_in.flow_lb_per_hr * cp_juice * juice_temp_rise;
    const heat_for_evap = this.heat_duty_btu_per_hr + heat_from_flash;
    return heat_for_evap / h_fg_vapors;
  }
}

class EvaporatorSetIAPWS extends EvaporatorSet {
  build_effects() {
    this.evaporator_list = [new EvaporatorIAPWS({
      juice_side_in: this.juice_in,
      calandria_side: this.supply_steam,
      area_ft2: this.effect_areas_ft2[0],
      liquid_level_ft: this.liquid_level_ft,
      dessin_coefficient: this.dessin_coefficient,
      vapor_pressure_psia: this.pressure_profile_initial[1],
      vapor_bleed: this.vapor_bleeds[0],
    })];
    this.evaporator_list[0].solve();

    for (let i = 0; i < this.number_of_effects - 1; i++) {
      const steam_to_next = this.evaporator_list[i].lbs_evaporated_per_hr - this.evaporator_list[i].vapor_bleed.flow_lb_per_hr;
      const bled_vapor = (i + 1) < this.vapor_bleeds.length ? this.vapor_bleeds[i + 1] : 0;
      const evap = new EvaporatorIAPWS({
        juice_side_in: this.evaporator_list[i].juice_side_out,
        calandria_side: new SteamStreamAdapter({ P_psia: this.pressure_profile_initial[i + 1], flow_lb_per_hr: steam_to_next }),
        area_ft2: this.effect_areas_ft2[i + 1],
        liquid_level_ft: this.liquid_level_ft,
        dessin_coefficient: this.dessin_coefficient,
        vapor_pressure_psia: this.pressure_profile_initial[i + 2],
        vapor_bleed: bled_vapor,
      });
      evap.solve();
      this.evaporator_list.push(evap);
    }
  }
}

// ---- pre_evaporator.js ----
class PreEvaporator {
  constructor({ juice_in, supply_steam, vapor_bleed_lb_per_hr, area_ft2, liquid_level_ft = 2, dessin_coefficient = 18000 }) {
    this.juice_in = juice_in;
    this.supply_steam = supply_steam;
    this.vapor_bleed_lb_per_hr = vapor_bleed_lb_per_hr;
    this.area_ft2 = area_ft2;
    this.liquid_level_ft = liquid_level_ft;
    this.dessin_coefficient = dessin_coefficient;

    const solids_lb_hr = juice_in.flow_lb_per_hr * juice_in.brix / 100;
    this.juice_out_flow_lb_per_hr = juice_in.flow_lb_per_hr - vapor_bleed_lb_per_hr;
    this.juice_out_brix = solids_lb_hr / this.juice_out_flow_lb_per_hr * 100;

    this.vapor_pressure_psia = supply_steam.P_psia * 0.7;
    this.exhaust_required_lb_per_hr = 0.0;
    this.liquid_temp_deg_F = 0.0;
    this.vapor_temp_deg_F = 0.0;

    this.juice_out = new SugarStream({
      brix: this.juice_out_brix,
      purity: juice_in.purity,
      flow_lb_per_hr: this.juice_out_flow_lb_per_hr,
      temp_deg_F: juice_in.temp_deg_F,
      pressure_psia: this.vapor_pressure_psia,
      level_ft: liquid_level_ft,
    });
    this.solve();
  }

  solve(max_iter = 20) {
    const cp_in = getCp(this.juice_in.brix);
    const caland_h_fg = this.supply_steam.h_fg;
    const caland_temp = this.supply_steam.sat_temp_deg_F;
    let exh_req, liq_temp, vap_temp;

    for (let i = 0; i < max_iter; i++) {
      vap_temp = satSteamTemp(this.vapor_pressure_psia);
      const vap_h_fg = getLatentHeat(this.vapor_pressure_psia);
      const bpe = bpeTotal(this.liquid_level_ft, this.juice_in.brix, this.vapor_pressure_psia);
      liq_temp = vap_temp + bpe;

      const u_des = calculate_U_dessin(this.juice_out_brix, caland_temp, vap_h_fg, this.dessin_coefficient);

      exh_req = (this.juice_in.flow_lb_per_hr * cp_in * (liq_temp - this.juice_in.temp_deg_F)
        + this.vapor_bleed_lb_per_hr * vap_h_fg) / caland_h_fg;

      const heat_duty = exh_req * caland_h_fg;
      const delta_t = heat_duty / (u_des * this.area_ft2);
      liq_temp = caland_temp - delta_t;
      vap_temp = liq_temp - bpe;
      this.vapor_pressure_psia = sat_pressure_from_temp(vap_temp);
    }

    this.exhaust_required_lb_per_hr = exh_req;
    this.supply_steam.flow_lb_per_hr = exh_req;
    this.liquid_temp_deg_F = liq_temp;
    this.vapor_temp_deg_F = vap_temp;

    this.juice_out.brix = this.juice_out_brix;
    this.juice_out.flow_lb_per_hr = this.juice_out_flow_lb_per_hr;
    this.juice_out.temp_deg_F = liq_temp;
    this.juice_out.pressure_psia = this.vapor_pressure_psia;
  }

  get heat_duty_btu_per_hr() { return this.exhaust_required_lb_per_hr * this.supply_steam.h_fg; }
  get dessin_U() {
    return calculate_U_dessin(this.juice_out_brix, this.supply_steam.sat_temp_deg_F, getLatentHeat(this.vapor_pressure_psia), this.dessin_coefficient);
  }
  get delta_T_mean() { return this.supply_steam.sat_temp_deg_F - this.juice_out.temp_deg_F; }
  get U_calc() { return calculate_U_heat_xfer(this.heat_duty_btu_per_hr, this.area_ft2, this.delta_T_mean); }
  get U_ratio() { return this.U_calc / this.dessin_U; }
  get clean_condensate() { return flash_condensate(this.exhaust_required_lb_per_hr, this.supply_steam.sat_temp_deg_F); }
}

// ---- clarification.js ----
function specific_gravity(brix) {
  return (62.2511 + 0.24081 * brix + 0.0007902404 * brix ** 2 + 0.00000423954 * brix ** 3 - 0.00000001657193 * brix ** 4) / 62.4;
}

function get_cp(brix) { return 0.9964 - 0.005656 * brix; }

class Clarification {
  constructor({
    mixed_juice_stream, cane_tpd, filter_wash_water_pct_on_cane, filter_cake_pct_on_cane,
    filter_cake_pol_pct, clarified_juice_purity, limed_juice_cold_temp_f = 85.0,
    limed_juice_hot_temp_f = 220.0, clarified_juice_temp_f = 205.0, lime_lb_per_ton_cane = 1.3,
    lime_baume = 10, polymer_lb_per_ton_cane = 0.045, polymer_conc_ppm = 5000,
    clarifier_underflow_pct_cane = 20, name = 'Clarification',
  }) {
    this.name = name;
    this.cane_tpd = cane_tpd;
    this.filter_wash_water_pct_on_cane = filter_wash_water_pct_on_cane;
    this.filter_cake_pct_on_cane = filter_cake_pct_on_cane;
    this.filter_cake_pol_pct = filter_cake_pol_pct;
    this.clarified_juice_purity = clarified_juice_purity;
    this.limed_juice_cold_temp_f = limed_juice_cold_temp_f;
    this.limed_juice_hot_temp_f = limed_juice_hot_temp_f;
    this.clarified_juice_temp_f = clarified_juice_temp_f;
    this.lime_lb_per_ton_cane = lime_lb_per_ton_cane;
    this.lime_baume = lime_baume;
    this.polymer_lb_per_ton_cane = polymer_lb_per_ton_cane;
    this.polymer_conc_ppm = polymer_conc_ppm;
    this.clarifier_underflow_pct_cane = clarifier_underflow_pct_cane;

    const FLASH_TEMP_F = 212.0;

    const mj_lb_hr = mixed_juice_stream.flow_lb_per_hr;
    const mj_brix_pct = mixed_juice_stream.brix;
    const mj_purity = mixed_juice_stream.purity;
    const mj_temp_f = mixed_juice_stream.temp_deg_F;
    const mj_pol_pct = mj_brix_pct * mj_purity / 100;

    const cane_lb_hr = cane_tpd * 2000 / 24;

    const lime_lb_hr = cane_tpd * lime_lb_per_ton_cane / 24;
    const lime_water_lb_hr = lime_lb_hr / (lime_baume / 100) - lime_lb_hr;
    const polymer_lb_hr = cane_tpd * polymer_lb_per_ton_cane / 24;
    const poly_water_lb_hr = polymer_lb_hr * 1e6 / polymer_conc_ppm - polymer_lb_hr;
    const wash_water_lb_hr = cane_lb_hr * filter_wash_water_pct_on_cane / 100;
    const fc_lb_hr = cane_lb_hr * filter_cake_pct_on_cane / 100;
    const mol_lb_hr = lime_lb_hr + lime_water_lb_hr;
    const poly_sol_lb_hr = polymer_lb_hr + poly_water_lb_hr;
    const fixed_lb_hr = mj_lb_hr + mol_lb_hr + poly_sol_lb_hr;

    const mj_brix_lb_hr = mj_lb_hr * mj_brix_pct / 100;
    const mj_pol_lb_hr = mj_lb_hr * mj_pol_pct / 100;
    const fc_pol_lb_hr = fc_lb_hr * filter_cake_pol_pct / 100;

    const cj_pol_lb_hr = mj_pol_lb_hr - fc_pol_lb_hr;
    const cj_brix_lb_hr = cj_pol_lb_hr * 100 / clarified_juice_purity;

    const fc_brix_lb_hr = mj_brix_lb_hr - cj_brix_lb_hr;
    const fc_purity = fc_pol_lb_hr / fc_brix_lb_hr * 100;
    const fc_brix_pct = fc_brix_lb_hr / fc_lb_hr * 100;

    const uf_brix_pct = mj_brix_pct;
    const uf_pol_pct = uf_brix_pct * fc_purity / 100;
    const uf_lb_hr = clarifier_underflow_pct_cane / 100 * cane_lb_hr;
    const uf_pol_lb_hr = uf_lb_hr * uf_pol_pct / 100;
    const uf_brix_lb_hr = uf_lb_hr * uf_brix_pct / 100;

    const filtrate_lb_hr = wash_water_lb_hr + uf_lb_hr - fc_lb_hr;
    const filtrate_pol_lb_hr = uf_pol_lb_hr - fc_pol_lb_hr;
    const filtrate_brix_lb_hr = uf_brix_lb_hr - fc_brix_lb_hr;
    const filtrate_brix_pct = filtrate_brix_lb_hr / filtrate_lb_hr * 100;
    const filtrate_pol_pct = filtrate_pol_lb_hr / filtrate_lb_hr * 100;
    const filtrate_purity = filtrate_pol_lb_hr / filtrate_brix_lb_hr * 100;

    const lj_lb_hr = fixed_lb_hr + filtrate_lb_hr;
    const lj_brix_lb_hr = mj_brix_lb_hr + filtrate_brix_lb_hr;
    const lj_pol_lb_hr = mj_pol_lb_hr + filtrate_pol_lb_hr;
    const lj_brix_pct = lj_brix_lb_hr / lj_lb_hr * 100;
    const lj_pol_pct = lj_pol_lb_hr / lj_lb_hr * 100;

    const flash_vapor_lb_hr = limed_juice_hot_temp_f > 212
      ? lj_lb_hr * (limed_juice_hot_temp_f - 212) * get_cp(lj_brix_pct) / 970
      : 0;
    const fj_lb_hr = lj_lb_hr - flash_vapor_lb_hr;
    const fj_brix_lb_hr = lj_brix_lb_hr;
    const fj_pol_lb_hr = lj_pol_lb_hr;
    const fj_brix_pct = fj_brix_lb_hr / fj_lb_hr * 100;
    const fj_pol_pct = fj_pol_lb_hr / fj_lb_hr * 100;

    const cj_lb_hr = fixed_lb_hr + wash_water_lb_hr - fc_lb_hr - flash_vapor_lb_hr;
    const cj_pol_pct = cj_pol_lb_hr / cj_lb_hr * 100;
    const cj_brix_pct = cj_brix_lb_hr / cj_lb_hr * 100;

    this.flash_vapor_pct = flash_vapor_lb_hr / lj_lb_hr * 100;
    this.filter_cake_pol_lb_per_day = fc_pol_lb_hr * 24;
    this.filter_wash_water_lb_hr = wash_water_lb_hr;

    this.clarified_juice_stream = new SugarStream({
      brix: cj_brix_pct, purity: clarified_juice_purity, flow_lb_per_hr: cj_lb_hr,
      temp_deg_F: clarified_juice_temp_f, pressure_psia: 14.7, level_ft: 0,
    });

    this.limed_juice_cold_stream = new SugarStream({
      brix: lj_brix_pct, purity: lj_pol_lb_hr / lj_brix_lb_hr * 100,
      flow_lb_per_hr: lj_lb_hr, temp_deg_F: limed_juice_cold_temp_f,
    });

    const _gpm = (lb_hr, sg) => lb_hr / (sg * 8.34 * 60);

    const raw = [
      ['Mixed Juice', 'In', mj_lb_hr, mj_brix_pct, mj_pol_pct, mj_temp_f],
      ['Lime', 'In', lime_lb_hr, 0.0, 0.0, null],
      ['Water for Lime', 'In', lime_water_lb_hr, 0.0, 0.0, null],
      ['Polymer', 'In', polymer_lb_hr, 0.0, 0.0, null],
      ['Polymer Water', 'In', poly_water_lb_hr, 0.0, 0.0, null],
      ['Filter Wash Water', 'In', wash_water_lb_hr, 0.0, 0.0, null],
      ['Flash Vapors', 'Out', flash_vapor_lb_hr, 0.0, 0.0, FLASH_TEMP_F],
      ['Clarified Juice', 'Out', cj_lb_hr, cj_brix_pct, cj_pol_pct, clarified_juice_temp_f],
      ['Filter Cake', 'Out', fc_lb_hr, fc_brix_pct, filter_cake_pol_pct, null],
      ['Milk of Lime', 'Internal', mol_lb_hr, 0.0, 0.0, null],
      ['Polymer Solution', 'Internal', poly_sol_lb_hr, 0.0, 0.0, null],
      ['Limed Juice Cold', 'Internal', lj_lb_hr, lj_brix_pct, lj_pol_pct, limed_juice_cold_temp_f],
      ['Limed Juice Hot', 'Internal', lj_lb_hr, lj_brix_pct, lj_pol_pct, limed_juice_hot_temp_f],
      ['Flashed Juice', 'Internal', fj_lb_hr, fj_brix_pct, fj_pol_pct, FLASH_TEMP_F],
      ['Clarifier Underflow', 'Internal', uf_lb_hr, uf_brix_pct, uf_pol_pct, null],
      ['Filtrate', 'Internal', filtrate_lb_hr, filtrate_brix_pct, filtrate_pol_pct, null],
    ];

    this.streams = {};
    for (const [sname, direction, lb_hr, brix, pol, temp] of raw) {
      const purity = brix > 0 ? pol / brix * 100 : 0.0;
      const sg = brix > 0 ? specific_gravity(brix) : 1.0;
      this.streams[sname] = {
        direction, lb_per_hr: lb_hr, gpm: _gpm(lb_hr, sg), brix_pct: brix, pol_pct: pol,
        purity_pct: purity, sg, brix_lb_per_hr: lb_hr * brix / 100, pol_lb_per_hr: lb_hr * pol / 100,
        pct_on_cane: lb_hr / cane_lb_hr * 100, temp_f: temp,
      };
    }
  }

  get balance_check() {
    const keys = ['lb_per_hr', 'brix_lb_per_hr', 'pol_lb_per_hr'];
    const totals = { in: {}, out: {}, difference: {} };
    for (const key of keys) {
      const in_ = Object.values(this.streams).filter((s) => s.direction === 'In').reduce((a, s) => a + s[key], 0);
      const out_ = Object.values(this.streams).filter((s) => s.direction === 'Out').reduce((a, s) => a + s[key], 0);
      totals.in[key] = in_;
      totals.out[key] = out_;
      totals.difference[key] = in_ - out_;
    }
    return totals;
  }
}

// ---- mill_floor.js ----
class MillFloor {
  constructor({
    cane_tpd, cane_pol_pct, cane_fiber_pct, imbibition_pct_on_cane, bagasse_pol_pct,
    last_roll_purity, bagasse_moisture_pct, mix_juice_purity, number_of_mills,
    juice_temp_F = 90.0, bagasse_ash_pct = 2.0, mill_1_fiber_rise_load_fraction = 0.35,
    name = 'Mill Floor',
  }) {
    this.name = name;
    this.cane_tpd = cane_tpd;
    this.cane_tph = this.cane_tpd / 24;
    this.cane_lb_hr = this.cane_tpd * 2000 / 24;
    this.cane_pol_pct = cane_pol_pct;
    this.cane_fiber_pct = cane_fiber_pct;
    this.imbibition_pct_on_cane = imbibition_pct_on_cane;
    this.imbibition_lb_hr = this.imbibition_pct_on_cane / 100 * this.cane_lb_hr;
    this.imbibition_tph = this.imbibition_lb_hr / 2000;
    this.bagasse_pol_pct = bagasse_pol_pct;
    this.last_roll_purity = last_roll_purity;
    this.bagasse_moisture_pct = bagasse_moisture_pct;
    this.bagasse_ash_pct = bagasse_ash_pct;
    this.mix_juice_purity = mix_juice_purity;
    this.number_of_mills = number_of_mills;
    this.juice_temp_F = juice_temp_F;
    this.mill_1_fiber_rise_load_fraction = mill_1_fiber_rise_load_fraction;

    const imb_tpd = cane_tpd * imbibition_pct_on_cane / 100;
    const imb_gpm = imb_tpd * 2000 / 24 / 60 / 8.3;

    const bag_brix_pct = bagasse_pol_pct / last_roll_purity * 100;
    const bag_fiber_pct = 100 - bag_brix_pct - bagasse_moisture_pct;
    const bag_tpd = cane_tpd * cane_fiber_pct / bag_fiber_pct;

    const mix_juice_tpd = cane_tpd + imb_tpd - bag_tpd;
    const tons_pol_juice = cane_tpd * cane_pol_pct / 100 - bag_tpd * bagasse_pol_pct / 100;
    const tons_brix_juice = tons_pol_juice * 100 / mix_juice_purity;
    const mix_juice_brix = tons_brix_juice / mix_juice_tpd * 100;
    const mix_juice_lb_hr = mix_juice_tpd / 24 * 2000;

    const cane_brix_pct = (tons_brix_juice + bag_tpd * bag_brix_pct / 100) / cane_tpd * 100;
    const cane_moist_pct = 100 - cane_brix_pct - cane_fiber_pct;
    this.cane_brix_pct = cane_brix_pct;
    this.cane_moist_pct = cane_moist_pct;

    this.mill_extraction_pct = tons_pol_juice / (cane_tpd * cane_pol_pct / 100) * 100;
    this.imbibition_gpm = imb_gpm;

    const tons_fiber = cane_tpd * cane_fiber_pct / 100;
    const fib_change = bag_fiber_pct - cane_fiber_pct;
    const mill_1_bag_fib = cane_fiber_pct + mill_1_fiber_rise_load_fraction * fib_change;
    const fib_step = (bag_fiber_pct - mill_1_bag_fib) / Math.max(number_of_mills - 1, 1);

    const fiber_list = [mill_1_bag_fib];
    for (let i = 0; i < number_of_mills - 1; i++) fiber_list.push(fiber_list[i] + fib_step);

    const bag_flows = fiber_list.map((fib) => tons_fiber / (fib / 100));
    const j1 = cane_tpd - bag_flows[0];
    const j2 = mix_juice_tpd - j1;
    const juice_flows = [j1, j2];
    for (let i = 0; i < number_of_mills - 2; i++) {
      juice_flows.push(juice_flows[i + 1] - bag_flows[i] + bag_flows[i + 1]);
    }

    const mill_balances = [];
    for (let idx = 0; idx < number_of_mills; idx++) {
      const mill_num = idx + 1;
      const bag_in = idx === 0 ? cane_tpd : bag_flows[idx - 1];
      const bag_out = bag_flows[idx];
      const juice_out = juice_flows[idx];

      let mac_in, mac_src;
      if (mill_num === 1) { mac_in = 0.0; mac_src = 'None'; }
      else if (mill_num === number_of_mills) { mac_in = imb_tpd; mac_src = 'Imbibition'; }
      else { mac_in = juice_flows[idx + 1]; mac_src = `Mill ${mill_num + 1} maceration`; }

      const dest = mill_num <= 2 ? 'To process' : `Mill ${mill_num - 1} maceration`;
      mill_balances.push({
        mill: mill_num, bagasse_in_tpd: bag_in, mac_in_tpd: mac_in, mac_in_source: mac_src,
        bagasse_out_tpd: bag_out, juice_out_tpd: juice_out, juice_out_dest: dest,
      });
    }
    this.mill_balances = mill_balances;

    this.mixed_juice_stream = new SugarStream({
      brix: mix_juice_brix, purity: mix_juice_purity, flow_lb_per_hr: mix_juice_lb_hr,
      temp_deg_F: juice_temp_F, pressure_psia: 14.7, level_ft: 0,
    });

    this.bagasse_stream = new Bagasse({
      moisture_pct: bagasse_moisture_pct, brix_pct: bag_brix_pct, pol_pct: bagasse_pol_pct,
      ash_pct: bagasse_ash_pct, flowrate_lb_hr: bag_tpd / 24 * 2000,
    });
  }

  get balance_check() {
    const mj = this.mixed_juice_stream, bag = this.bagasse_stream;
    const mj_tph = mj.flow_lb_per_hr / 2000;
    const mj_brix_tph = mj.solids_flow / 2000;
    const mj_pol_tph = mj.pol_flow / 2000;
    const mj_moist_tph = mj_tph - mj_brix_tph;

    const bag_tph = bag.flowrate_lb_hr / 2000;
    const bag_brix_tph = bag_tph * bag.brix_pct / 100;
    const bag_pol_tph = bag_tph * bag.pol_pct / 100;
    const bag_fiber_tph = bag_tph * bag.fiber_pct / 100;
    const bag_moist_tph = bag_tph * bag.moisture_pct / 100;

    const total_in = this.cane_tph + this.imbibition_tph;
    const total_out = mj_tph + bag_tph;

    const pol_in = this.cane_tph * this.cane_pol_pct / 100;
    const pol_out = mj_pol_tph + bag_pol_tph;

    const brix_in = this.cane_tph * this.cane_brix_pct / 100;
    const brix_out = mj_brix_tph + bag_brix_tph;

    const fiber_in = this.cane_tph * this.cane_fiber_pct / 100;
    const fiber_out = bag_fiber_tph;

    const water_in = this.cane_tph * this.cane_moist_pct / 100 + this.imbibition_tph;
    const water_out = mj_moist_tph + bag_moist_tph;

    return {
      total: { in_tph: total_in, out_tph: total_out, diff_tph: total_in - total_out },
      pol: { in_tph: pol_in, out_tph: pol_out, diff_tph: pol_in - pol_out },
      brix: { in_tph: brix_in, out_tph: brix_out, diff_tph: brix_in - brix_out },
      fiber: { in_tph: fiber_in, out_tph: fiber_out, diff_tph: fiber_in - fiber_out },
      water: { in_tph: water_in, out_tph: water_out, diff_tph: water_in - water_out },
    };
  }
}

// ---- thermo_compressor.js ----
function get_entrainment_ratio(mix_psia, actuating_steam_psia, low_psia) {
  const t_m = satSteamTemp(mix_psia);
  const t_o = satSteamTemp(low_psia);
  const A = 144 / (t_m - t_o);
  const B = Math.log10(actuating_steam_psia) - Math.log10(mix_psia);
  const C = 0.0056 * (t_o - 212);
  return Math.sqrt(A * (B - C)) - 1;
}

class ThermoCompressor {
  constructor({ p_mix = 30, p_vap = 22, p_high = 180, act_steam_lb_hr = 1 } = {}) {
    this.p_mix = p_mix;
    this.T_mix = satSteamTemp(this.p_mix);
    this.p_vap = p_vap;
    this.T_vap = satSteamTemp(this.p_vap);
    this.p_high = p_high;
    this.act_steam_lb_hr = act_steam_lb_hr;
  }
  get entrainment_ratio() { return get_entrainment_ratio(this.p_mix, this.p_high, this.p_vap); }
  get low_pressure_steam_lb_hr() { return this.entrainment_ratio * this.act_steam_lb_hr; }
  get mix_steam_lb_hr() { return this.act_steam_lb_hr + this.low_pressure_steam_lb_hr; }
}

// ---- three_boiling_double_magma.js ----
function make_magma(sugar_stream, mingler_brix) {
  const magma = SugarStream.copy(sugar_stream);
  const solids = magma.solids_flow;
  magma.brix = mingler_brix;
  magma.flow_lb_per_hr = solids / magma.brix * 100;
  return magma;
}

function make_remelt(magma = new SugarStream(), remelt_brix = 65) {
  const remelt = SugarStream.copy(magma);
  const brix_flow = magma.solids_flow;
  const new_flow = brix_flow * 100 / remelt_brix;
  const new_brix = brix_flow / new_flow * 100;
  remelt.flow_lb_per_hr = new_flow;
  remelt.brix = new_brix;
  return remelt;
}

function dilute_molasses(mol, diluted_brix) {
  const diluted = SugarStream.copy(mol);
  diluted.brix = diluted_brix;
  diluted.flow_lb_per_hr = mol.solids_flow / (diluted_brix / 100);
  return diluted;
}

class ThreeBoilingDoubleMagma {
  constructor({
    syrup, A_pans, B_pans, C_pans, grain_pans, A_centrifugals, B_centrifugals, C_centrifugals,
    C_crystallizers = null, C_reheaters = null, c_magma_remelt_pct = 20, b_magma_remelt_pct = 20,
    syrup_to_grain_pct = 5, a_mol_to_grain_pct = 5, b_mol_to_grain_pct = 10, a_mol_top_off_pct = 30,
    a_mol_dilution_brix = 70, b_mol_top_off_pct = 0, b_mol_dilution_brix = 70, b_magma_brix = 92,
    c_mol_top_off_pct = 0, c_mol_top_off_brix = 70, c_magma_brix = 92, b_remelt_brix = 65,
    c_remelt_brix = 65, injection_water_temp_F = 90, condenser_leg_temp_drop_F = 5, iterations = 20,
  }) {
    this.syrup = syrup;
    this.injection_water_temp_F = injection_water_temp_F;
    this.condensor_leg_temp_drop_F = condenser_leg_temp_drop_F;
    this._A_pans_cfg = A_pans;
    this._B_pans_cfg = B_pans;
    this._C_pans_cfg = C_pans;
    this._grain_pans_cfg = grain_pans;
    this._A_cen_cfg = A_centrifugals;
    this._B_cen_cfg = B_centrifugals;
    this._C_cen_cfg = C_centrifugals;
    this._C_crys_cfg = C_crystallizers !== null ? C_crystallizers : new Crystallizer({ massecuite_in: null, massecuite_flow_lb_hr: 0, name: 'C Crystallizers' });
    this._C_reheat_cfg = C_reheaters !== null ? C_reheaters : new Reheater({ massecuite_in: null, massecuite_flow_lb_hr: 0, name: 'C Reheaters' });

    this.c_magma_remelt_pct = c_magma_remelt_pct;
    this.b_magma_remelt_pct = b_magma_remelt_pct;
    this.syrup_to_grain_pct = syrup_to_grain_pct;
    this.a_mol_to_grain_pct = a_mol_to_grain_pct;
    this.b_mol_to_grain_pct = b_mol_to_grain_pct;
    this.a_mol_top_off_pct = a_mol_top_off_pct;
    this.b_mol_top_off_pct = b_mol_top_off_pct;
    this.c_mol_top_off_pct = c_mol_top_off_pct;
    this.a_mol_B_pans_pct = 100.0 - a_mol_top_off_pct - a_mol_to_grain_pct;
    this.b_mol_C_pans_pct = 100.0 - b_mol_to_grain_pct - b_mol_top_off_pct;
    this.a_mol_dilution_brix = a_mol_dilution_brix;
    this.b_mol_dilution_brix = b_mol_dilution_brix;
    this.c_mol_top_off_brix = c_mol_top_off_brix;
    this.b_magma_brix = b_magma_brix;
    this.c_magma_brix = c_magma_brix;
    this.b_remelt_brix = b_remelt_brix;
    this.c_remelt_brix = c_remelt_brix;
    this.syrup_to_A_pans_pct = 100.0 - syrup_to_grain_pct;

    this._solve(iterations);
  }

  _rebuild_pan(config, feed_streams) {
    return new Pan({
      feed_streams, heating_surface_ft2: config.heating_surface_ft2, inches_vacuum: config.inches_vacuum,
      supersaturation: config.supersaturation, head_ft: config.head_ft, masse_brix: config.masse_brix,
      ml_purity: config.ml_purity, calandria_pressure_psia: config.calandria_pressure_psia,
      heat_loss_factor: config.heat_loss_factor, name: config.name, steam_type: config.steam_type,
    });
  }

  _rebuild_centrifugal(config, massecuite, massecuite_flow_lb_hr) {
    return new Centrifugal({
      massecuite, massecuite_flow_lb_hr, target_molasses_brix: config.target_molasses_brix,
      purity_rise: config.purity_rise, sugar_purity: config.sugar_purity, sugar_moisture: config.sugar_moisture,
      name: config.name, sugar_temp: config.sugar_temp, molasses_temp: config.molasses_temp,
    });
  }

  _rebuild_crystallizer(config, massecuite_in, massecuite_flow_lb_hr) {
    return new Crystallizer({
      massecuite_in, massecuite_flow_lb_hr, masse_temp_out_deg_F: config.masse_temp_out_deg_F,
      ml_purity_out: config.ml_purity_out, water_temp_in_deg_F: config.water_temp_in_deg_F,
      water_temp_out_deg_F: config.water_temp_out_deg_F, name: config.name,
    });
  }

  _rebuild_reheater(config, massecuite_in, massecuite_flow_lb_hr) {
    return new Reheater({
      massecuite_in, massecuite_flow_lb_hr, masse_temp_out_deg_F: config.masse_temp_out_deg_F,
      ml_purity_out: config.ml_purity_out, water_temp_in_deg_F: config.water_temp_in_deg_F,
      water_temp_out_deg_F: config.water_temp_out_deg_F, name: config.name,
    });
  }

  _solve(iterations = 20) {
    let c_magma_B_pans = new SugarStream({ brix: this.c_magma_brix, purity: 85, flow_lb_per_hr: 0, temp_deg_F: 130 });
    let b_magma_A_pans = new SugarStream({ brix: this.b_magma_brix, purity: 92, flow_lb_per_hr: 0, temp_deg_F: 130 });

    let syrup_as_fed = SugarStream.copy(this.syrup);

    let syrup_to_A_pans = SugarStream.copy(this.syrup);
    syrup_to_A_pans.flow_lb_per_hr = this.syrup_to_A_pans_pct / 100 * this.syrup.flow_lb_per_hr;

    let top_off_a_mol = new SugarStream({ brix: 70, purity: 70, flow_lb_per_hr: 0, temp_deg_F: 140 });
    let top_off_b_mol = new SugarStream({ brix: 70, purity: 55, flow_lb_per_hr: 0, temp_deg_F: 140 });
    let top_off_c_mol = new SugarStream({ brix: 80, purity: 35, flow_lb_per_hr: 0, temp_deg_F: 140 });

    let a_mol_diluted, b_mol_diluted, b_magma, c_magma, b_magma_to_rmlt, c_magma_to_rmlt, b_remelt, c_remelt, final_molasses_out, top_off_c_mol_non_dilute;

    for (let iter = 0; iter < iterations; iter++) {
      this.A_pans = this._rebuild_pan(this._A_pans_cfg, [syrup_to_A_pans, b_magma_A_pans, top_off_a_mol]);
      this.A_centrifugals = this._rebuild_centrifugal(this._A_cen_cfg, this.A_pans.massecuite, this.A_pans.massecuite_flow_lb_hr);

      a_mol_diluted = dilute_molasses(this.A_centrifugals.molasses_stream, this.a_mol_dilution_brix);

      top_off_a_mol = SugarStream.copy(a_mol_diluted);
      top_off_a_mol.flow_lb_per_hr = this.a_mol_top_off_pct / 100 * top_off_a_mol.flow_lb_per_hr;

      const a_mol_B_pans = SugarStream.copy(a_mol_diluted);
      a_mol_B_pans.flow_lb_per_hr = this.a_mol_B_pans_pct / 100 * a_mol_B_pans.flow_lb_per_hr;

      this.B_pans = this._rebuild_pan(this._B_pans_cfg, [c_magma_B_pans, a_mol_B_pans, top_off_b_mol]);
      this.B_centrifugals = this._rebuild_centrifugal(this._B_cen_cfg, this.B_pans.massecuite, this.B_pans.massecuite_flow_lb_hr);

      b_mol_diluted = dilute_molasses(this.B_centrifugals.molasses_stream, this.b_mol_dilution_brix);

      top_off_b_mol = SugarStream.copy(b_mol_diluted);
      top_off_b_mol.flow_lb_per_hr = this.b_mol_top_off_pct / 100 * top_off_b_mol.flow_lb_per_hr;

      const b_mol_grain = SugarStream.copy(b_mol_diluted);
      b_mol_grain.flow_lb_per_hr = this.b_mol_to_grain_pct / 100 * b_mol_grain.flow_lb_per_hr;

      const a_mol_grain = SugarStream.copy(a_mol_diluted);
      a_mol_grain.flow_lb_per_hr = this.a_mol_to_grain_pct / 100 * a_mol_grain.flow_lb_per_hr;

      const syrup_to_grain = SugarStream.copy(syrup_as_fed);
      syrup_to_grain.flow_lb_per_hr = this.syrup_to_grain_pct / 100 * syrup_as_fed.flow_lb_per_hr;

      this.grain_pans = this._rebuild_pan(this._grain_pans_cfg, [syrup_to_grain, a_mol_grain, b_mol_grain]);

      const grain_massecuite = new SugarStream({
        brix: this.grain_pans.masse_brix, purity: this.grain_pans.masse_purity,
        flow_lb_per_hr: this.grain_pans.massecuite_flow_lb_hr, temp_deg_F: this.grain_pans.massecuite.massecuite_temp,
        pressure_psia: 14.7, level_ft: 0,
      });

      const b_mol_C_pans = SugarStream.copy(b_mol_diluted);
      b_mol_C_pans.flow_lb_per_hr = this.b_mol_C_pans_pct / 100 * b_mol_C_pans.flow_lb_per_hr;

      this.C_pans = this._rebuild_pan(this._C_pans_cfg, [grain_massecuite, b_mol_C_pans, top_off_c_mol]);

      this.C_crystallizers = this._rebuild_crystallizer(this._C_crys_cfg, this.C_pans.massecuite, this.C_pans.massecuite_flow_lb_hr);
      this.C_reheaters = this._rebuild_reheater(this._C_reheat_cfg, this.C_crystallizers.massecuite_out, this.C_pans.massecuite_flow_lb_hr);
      this.C_centrifugals = this._rebuild_centrifugal(this._C_cen_cfg, this.C_reheaters.massecuite_out, this.C_pans.massecuite_flow_lb_hr);

      top_off_c_mol_non_dilute = this.C_centrifugals.molasses_stream;
      top_off_c_mol_non_dilute.flow_lb_per_hr = this.C_centrifugals.molasses_stream.flow_lb_per_hr * this.c_mol_top_off_pct / 100;
      top_off_c_mol = dilute_molasses(top_off_c_mol_non_dilute, this.c_mol_top_off_brix);

      final_molasses_out = this.C_centrifugals.molasses_stream;
      final_molasses_out.flow_lb_per_hr = this.C_centrifugals.molasses_stream.flow_lb_per_hr - top_off_c_mol_non_dilute.flow_lb_per_hr;

      b_magma = make_magma(this.B_centrifugals.sugar_stream, this.b_magma_brix);
      c_magma = make_magma(this.C_centrifugals.sugar_stream, this.c_magma_brix);

      b_magma_A_pans = SugarStream.copy(b_magma);
      b_magma_A_pans.flow_lb_per_hr = (100 - this.b_magma_remelt_pct) / 100 * b_magma_A_pans.flow_lb_per_hr;

      c_magma_B_pans = SugarStream.copy(c_magma);
      c_magma_B_pans.flow_lb_per_hr = (100 - this.c_magma_remelt_pct) / 100 * c_magma_B_pans.flow_lb_per_hr;

      b_magma_to_rmlt = SugarStream.copy(b_magma);
      b_magma_to_rmlt.flow_lb_per_hr = this.b_magma_remelt_pct / 100 * b_magma_to_rmlt.flow_lb_per_hr;
      b_remelt = make_remelt(b_magma_to_rmlt, this.b_remelt_brix);

      c_magma_to_rmlt = SugarStream.copy(c_magma);
      c_magma_to_rmlt.flow_lb_per_hr = this.c_magma_remelt_pct / 100 * c_magma_to_rmlt.flow_lb_per_hr;
      c_remelt = make_remelt(c_magma_to_rmlt, this.c_remelt_brix);

      const total_flows = this.syrup.flow_lb_per_hr + c_remelt.flow_lb_per_hr + b_remelt.flow_lb_per_hr;
      const total_solids = this.syrup.solids_flow + c_remelt.solids_flow + b_remelt.solids_flow;
      const total_pols = this.syrup.pol_flow + b_remelt.pol_flow + c_remelt.pol_flow;

      syrup_as_fed = SugarStream.copy(this.syrup);
      syrup_as_fed.flow_lb_per_hr = total_flows;
      syrup_as_fed.brix = total_solids / total_flows * 100;
      syrup_as_fed.purity = total_pols / total_solids * 100;

      syrup_to_A_pans = SugarStream.copy(syrup_as_fed);
      syrup_to_A_pans.flow_lb_per_hr = this.syrup_to_A_pans_pct / 100 * syrup_to_A_pans.flow_lb_per_hr;
    }

    this.syrup_as_fed = syrup_as_fed;
    this._b_magma = b_magma;
    this._c_magma = c_magma;
    this._b_magma_A_pans = b_magma_A_pans;
    this._c_magma_B_pans = c_magma_B_pans;
    this._b_magma_to_rmlt = b_magma_to_rmlt;
    this._c_magma_to_rmlt = c_magma_to_rmlt;
    this._b_remelt = b_remelt;
    this._c_remelt = c_remelt;
    this._a_mol_diluted = a_mol_diluted;
    this._b_mol_diluted = b_mol_diluted;
    this._final_molasses_out = final_molasses_out;
    this._c_mol_top_off_non_dilute = top_off_c_mol_non_dilute;
    this._c_mol_top_off = top_off_c_mol;
  }

  get pan_condensers() {
    return [this.A_pans, this.B_pans, this.grain_pans, this.C_pans].map((pan) =>
      [pan.name, new Condenser(pan.vapor_evaporated, this.injection_water_temp_F, this.condensor_leg_temp_drop_F)]
    );
  }

  get _pans() { return [this.A_pans, this.B_pans, this.grain_pans, this.C_pans]; }

  _steam_demand_lb_hr(steam_type) {
    return this._pans.filter((p) => p.steam_type === steam_type).reduce((s, p) => s + p.steam_flow_lb_hr, 0);
  }

  get total_raw_sugar() { return SugarStream.copy(this.A_centrifugals.sugar_stream); }
  get total_exhaust_steam_lb_hr() { return this._steam_demand_lb_hr(0); }
  get total_V1_steam_lb_hr() { return this._steam_demand_lb_hr(1); }
  get total_V2_steam_lb_hr() { return this._steam_demand_lb_hr(2); }
  get total_V3_steam_lb_hr() { return this._steam_demand_lb_hr(3); }
  get total_V4_steam_lb_hr() { return this._steam_demand_lb_hr(4); }

  get clean_condensate() {
    return this._pans.filter((p) => p.steam_type === 0).reduce((s, p) => s + flash_condensate(p.steam_flow_lb_hr, p.calandria_T_sat_F), 0);
  }
  get dirty_condensate() {
    return this._pans.filter((p) => p.steam_type !== 0).reduce((s, p) => s + flash_condensate(p.steam_flow_lb_hr, p.calandria_T_sat_F), 0);
  }

  get total_water() {
    const cen_wash = this.A_centrifugals.wash_water_lb_hr + this.B_centrifugals.wash_water_lb_hr + this.C_centrifugals.wash_water_lb_hr;
    const b_mingler = this._b_magma.flow_lb_per_hr - this.B_centrifugals.sugar_stream.flow_lb_per_hr;
    const c_mingler = this._c_magma.flow_lb_per_hr - this.C_centrifugals.sugar_stream.flow_lb_per_hr;
    const b_rmlt_water = this._b_remelt.flow_lb_per_hr - this._b_magma_to_rmlt.flow_lb_per_hr;
    const c_rmlt_water = this._c_remelt.flow_lb_per_hr - this._c_magma_to_rmlt.flow_lb_per_hr;
    const a_dil_water = this._a_mol_diluted.flow_lb_per_hr - this.A_centrifugals.molasses_stream.flow_lb_per_hr;
    const b_dil_water = this._b_mol_diluted.flow_lb_per_hr - this.B_centrifugals.molasses_stream.flow_lb_per_hr;
    const c_top_off_dil_water = this._c_mol_top_off.flow_lb_per_hr - this._c_mol_top_off_non_dilute.flow_lb_per_hr;
    const total_lb_hr = cen_wash + b_mingler + c_mingler + b_rmlt_water + c_rmlt_water + a_dil_water + b_dil_water + c_top_off_dil_water;
    return new SugarStream({ brix: 0, purity: 0, flow_lb_per_hr: total_lb_hr });
  }
}

// ---- two_boiling.js ----
class TwoBoiling {
  constructor({
    syrup, A_pans, C_pans, grain_pans, A_centrifugals, C_centrifugals,
    C_crystallizers = null, C_reheaters = null, c_magma_remelt_pct = 20, syrup_to_grain_pct = 5,
    syrup_to_C_pct = 5, a_mol_to_grain_pct = 5, a_mol_top_off_pct = 30, a_mol_dilution_brix = 70,
    c_mol_top_off_pct = 0, c_mol_top_off_brix = 70, c_magma_brix = 92, c_remelt_brix = 65,
    injection_water_temp_F = 90, condenser_leg_temp_drop_F = 5, iterations = 20,
  }) {
    this.syrup = syrup;
    this.injection_water_temp_F = injection_water_temp_F;
    this.condensor_leg_temp_drop_F = condenser_leg_temp_drop_F;
    this._A_pans_cfg = A_pans;
    this._C_pans_cfg = C_pans;
    this._grain_pans_cfg = grain_pans;
    this._A_cen_cfg = A_centrifugals;
    this._C_cen_cfg = C_centrifugals;
    this._C_crys_cfg = C_crystallizers !== null ? C_crystallizers : new Crystallizer({ massecuite_in: null, massecuite_flow_lb_hr: 0, name: 'C Crystallizers' });
    this._C_reheat_cfg = C_reheaters !== null ? C_reheaters : new Reheater({ massecuite_in: null, massecuite_flow_lb_hr: 0, name: 'C Reheaters' });

    this.c_magma_remelt_pct = c_magma_remelt_pct;
    this.syrup_to_grain_pct = syrup_to_grain_pct;
    this.syrup_to_C_pct = syrup_to_C_pct;
    this.a_mol_to_grain_pct = a_mol_to_grain_pct;
    this.a_mol_top_off_pct = a_mol_top_off_pct;
    this.a_mol_to_C_pans_pct = 100.0 - a_mol_top_off_pct - a_mol_to_grain_pct;
    this.a_mol_dilution_brix = a_mol_dilution_brix;
    this.c_mol_top_off_pct = c_mol_top_off_pct;
    this.c_mol_top_off_brix = c_mol_top_off_brix;
    this.c_magma_brix = c_magma_brix;
    this.c_remelt_brix = c_remelt_brix;
    this.syrup_to_A_pans_pct = 100.0 - this.syrup_to_grain_pct - this.syrup_to_C_pct;

    this._solve(iterations);
  }

  _rebuild_pan(config, feed_streams) {
    return new Pan({
      feed_streams, heating_surface_ft2: config.heating_surface_ft2, inches_vacuum: config.inches_vacuum,
      supersaturation: config.supersaturation, head_ft: config.head_ft, masse_brix: config.masse_brix,
      ml_purity: config.ml_purity, calandria_pressure_psia: config.calandria_pressure_psia,
      heat_loss_factor: config.heat_loss_factor, name: config.name, steam_type: config.steam_type,
    });
  }
  _rebuild_centrifugal(config, massecuite, massecuite_flow_lb_hr) {
    return new Centrifugal({
      massecuite, massecuite_flow_lb_hr, target_molasses_brix: config.target_molasses_brix,
      purity_rise: config.purity_rise, sugar_purity: config.sugar_purity, sugar_moisture: config.sugar_moisture,
      name: config.name, sugar_temp: config.sugar_temp, molasses_temp: config.molasses_temp,
    });
  }
  _rebuild_crystallizer(config, massecuite_in, massecuite_flow_lb_hr) {
    return new Crystallizer({
      massecuite_in, massecuite_flow_lb_hr, masse_temp_out_deg_F: config.masse_temp_out_deg_F,
      ml_purity_out: config.ml_purity_out, water_temp_in_deg_F: config.water_temp_in_deg_F,
      water_temp_out_deg_F: config.water_temp_out_deg_F, name: config.name,
    });
  }
  _rebuild_reheater(config, massecuite_in, massecuite_flow_lb_hr) {
    return new Reheater({
      massecuite_in, massecuite_flow_lb_hr, masse_temp_out_deg_F: config.masse_temp_out_deg_F,
      ml_purity_out: config.ml_purity_out, water_temp_in_deg_F: config.water_temp_in_deg_F,
      water_temp_out_deg_F: config.water_temp_out_deg_F, name: config.name,
    });
  }

  _solve(iterations = 20) {
    let c_magma_A_pans = new SugarStream({ brix: this.c_magma_brix, purity: 80, flow_lb_per_hr: 0, temp_deg_F: 130 });
    let syrup_as_fed = SugarStream.copy(this.syrup);
    let syrup_to_A_pans = SugarStream.copy(this.syrup);
    syrup_to_A_pans.flow_lb_per_hr = this.syrup_to_A_pans_pct / 100 * this.syrup.flow_lb_per_hr;

    let top_off_a_mol = new SugarStream({ brix: 70, purity: 70, flow_lb_per_hr: 0, temp_deg_F: 140 });
    let top_off_c_mol = new SugarStream({ brix: 80, purity: 35, flow_lb_per_hr: 0, temp_deg_F: 140 });

    let a_mol_diluted, c_magma, c_magma_to_rmlt, c_remelt, final_molasses_out, top_off_c_mol_non_dilute;

    for (let iter = 0; iter < iterations; iter++) {
      this.A_pans = this._rebuild_pan(this._A_pans_cfg, [syrup_to_A_pans, c_magma_A_pans, top_off_a_mol]);
      this.A_centrifugals = this._rebuild_centrifugal(this._A_cen_cfg, this.A_pans.massecuite, this.A_pans.massecuite_flow_lb_hr);

      a_mol_diluted = dilute_molasses(this.A_centrifugals.molasses_stream, this.a_mol_dilution_brix);

      top_off_a_mol = SugarStream.copy(a_mol_diluted);
      top_off_a_mol.flow_lb_per_hr = this.a_mol_top_off_pct / 100 * top_off_a_mol.flow_lb_per_hr;

      const a_mol_grain = SugarStream.copy(a_mol_diluted);
      a_mol_grain.flow_lb_per_hr = this.a_mol_to_grain_pct / 100 * a_mol_grain.flow_lb_per_hr;

      const a_mol_C_pans = SugarStream.copy(a_mol_diluted);
      a_mol_C_pans.flow_lb_per_hr = this.a_mol_to_C_pans_pct / 100 * a_mol_diluted.flow_lb_per_hr;

      const syrup_to_grain = SugarStream.copy(syrup_as_fed);
      syrup_to_grain.flow_lb_per_hr = this.syrup_to_grain_pct / 100 * syrup_as_fed.flow_lb_per_hr;

      const syrup_to_C = SugarStream.copy(syrup_as_fed);
      syrup_to_C.flow_lb_per_hr = this.syrup_to_C_pct / 100 * syrup_as_fed.flow_lb_per_hr;

      this.grain_pans = this._rebuild_pan(this._grain_pans_cfg, [syrup_to_grain, a_mol_grain]);

      const grain_massecuite = new SugarStream({
        brix: this.grain_pans.masse_brix, purity: this.grain_pans.masse_purity,
        flow_lb_per_hr: this.grain_pans.massecuite_flow_lb_hr, temp_deg_F: this.grain_pans.massecuite.massecuite_temp,
        pressure_psia: 14.7, level_ft: 0,
      });

      this.C_pans = this._rebuild_pan(this._C_pans_cfg, [grain_massecuite, a_mol_C_pans, syrup_to_C, top_off_c_mol]);

      this.C_crystallizers = this._rebuild_crystallizer(this._C_crys_cfg, this.C_pans.massecuite, this.C_pans.massecuite_flow_lb_hr);
      this.C_reheaters = this._rebuild_reheater(this._C_reheat_cfg, this.C_crystallizers.massecuite_out, this.C_pans.massecuite_flow_lb_hr);
      this.C_centrifugals = this._rebuild_centrifugal(this._C_cen_cfg, this.C_reheaters.massecuite_out, this.C_pans.massecuite_flow_lb_hr);

      top_off_c_mol_non_dilute = this.C_centrifugals.molasses_stream;
      top_off_c_mol_non_dilute.flow_lb_per_hr = this.C_centrifugals.molasses_stream.flow_lb_per_hr * this.c_mol_top_off_pct / 100;
      top_off_c_mol = dilute_molasses(top_off_c_mol_non_dilute, this.c_mol_top_off_brix);

      final_molasses_out = this.C_centrifugals.molasses_stream;
      final_molasses_out.flow_lb_per_hr = this.C_centrifugals.molasses_stream.flow_lb_per_hr - top_off_c_mol_non_dilute.flow_lb_per_hr;

      c_magma = make_magma(this.C_centrifugals.sugar_stream, this.c_magma_brix);

      c_magma_A_pans = SugarStream.copy(c_magma);
      c_magma_A_pans.flow_lb_per_hr = (100 - this.c_magma_remelt_pct) / 100 * c_magma_A_pans.flow_lb_per_hr;

      c_magma_to_rmlt = SugarStream.copy(c_magma);
      c_magma_to_rmlt.flow_lb_per_hr = this.c_magma_remelt_pct / 100 * c_magma_to_rmlt.flow_lb_per_hr;
      c_remelt = make_remelt(c_magma_to_rmlt, this.c_remelt_brix);

      const total_flows = this.syrup.flow_lb_per_hr + c_remelt.flow_lb_per_hr;
      const total_solids = this.syrup.solids_flow + c_remelt.solids_flow;
      const total_pols = this.syrup.pol_flow + c_remelt.pol_flow;

      syrup_as_fed = SugarStream.copy(this.syrup);
      syrup_as_fed.flow_lb_per_hr = total_flows;
      syrup_as_fed.brix = total_solids / total_flows * 100;
      syrup_as_fed.purity = total_pols / total_solids * 100;

      syrup_to_A_pans = SugarStream.copy(syrup_as_fed);
      syrup_to_A_pans.flow_lb_per_hr = this.syrup_to_A_pans_pct / 100 * syrup_to_A_pans.flow_lb_per_hr;
    }

    this.syrup_as_fed = syrup_as_fed;
    this._c_magma = c_magma;
    this._c_magma_A_pans = c_magma_A_pans;
    this._c_magma_to_rmlt = c_magma_to_rmlt;
    this._c_remelt = c_remelt;
    this._a_mol_diluted = a_mol_diluted;
    this._final_molasses_out = final_molasses_out;
    this._c_mol_top_off_non_dilute = top_off_c_mol_non_dilute;
    this._c_mol_top_off = top_off_c_mol;
  }

  get pan_condensers() {
    return [this.A_pans, this.grain_pans, this.C_pans].map((pan) =>
      [pan.name, new Condenser(pan.vapor_evaporated, this.injection_water_temp_F, this.condensor_leg_temp_drop_F)]
    );
  }
  get _pans() { return [this.A_pans, this.grain_pans, this.C_pans]; }
  _steam_demand_lb_hr(steam_type) {
    return this._pans.filter((p) => p.steam_type === steam_type).reduce((s, p) => s + p.steam_flow_lb_hr, 0);
  }
  get total_raw_sugar() { return SugarStream.copy(this.A_centrifugals.sugar_stream); }
  get total_exhaust_steam_lb_hr() { return this._steam_demand_lb_hr(0); }
  get total_V1_steam_lb_hr() { return this._steam_demand_lb_hr(1); }
  get total_V2_steam_lb_hr() { return this._steam_demand_lb_hr(2); }
  get total_V3_steam_lb_hr() { return this._steam_demand_lb_hr(3); }
  get total_V4_steam_lb_hr() { return this._steam_demand_lb_hr(4); }
  get clean_condensate() {
    return this._pans.filter((p) => p.steam_type === 0).reduce((s, p) => s + flash_condensate(p.steam_flow_lb_hr, p.calandria_T_sat_F), 0);
  }
  get dirty_condensate() {
    return this._pans.filter((p) => p.steam_type !== 0).reduce((s, p) => s + flash_condensate(p.steam_flow_lb_hr, p.calandria_T_sat_F), 0);
  }
  get total_water() {
    const cen_wash = this.A_centrifugals.wash_water_lb_hr + this.C_centrifugals.wash_water_lb_hr;
    const c_mingler = this._c_magma.flow_lb_per_hr - this.C_centrifugals.sugar_stream.flow_lb_per_hr;
    const c_rmlt_water = this._c_remelt.flow_lb_per_hr - this._c_magma_to_rmlt.flow_lb_per_hr;
    const a_dil_water = this._a_mol_diluted.flow_lb_per_hr - this.A_centrifugals.molasses_stream.flow_lb_per_hr;
    const c_top_off_dil_water = this._c_mol_top_off.flow_lb_per_hr - this._c_mol_top_off_non_dilute.flow_lb_per_hr;
    const total_lb_hr = cen_wash + c_mingler + c_rmlt_water + a_dil_water + c_top_off_dil_water;
    return new SugarStream({ brix: 0, purity: 0, flow_lb_per_hr: total_lb_hr });
  }
}

// ---- three_boiling.js ----
class ThreeBoiling {
  constructor({
    syrup, A_pans, B_pans, C_pans, grain_pans, A_centrifugals, B_centrifugals, C_centrifugals,
    C_crystallizers = null, C_reheaters = null, c_magma_A_footing_pct = 40, c_magma_B_footing_pct = 40,
    syrup_to_grain_pct = 5, a_mol_to_grain_pct = 5, b_mol_to_grain_pct = 10, a_mol_top_off_pct = 30,
    a_mol_dilution_brix = 70, b_mol_top_off_pct = 0, b_mol_dilution_brix = 70, c_mol_top_off_pct = 0,
    c_mol_top_off_brix = 70, c_magma_brix = 92, c_remelt_brix = 65, injection_water_temp_F = 90,
    condenser_leg_temp_drop_F = 5, iterations = 20,
  }) {
    this.syrup = syrup;
    this.injection_water_temp_F = injection_water_temp_F;
    this.condensor_leg_temp_drop_F = condenser_leg_temp_drop_F;
    this._A_pans_cfg = A_pans;
    this._B_pans_cfg = B_pans;
    this._C_pans_cfg = C_pans;
    this._grain_pans_cfg = grain_pans;
    this._A_cen_cfg = A_centrifugals;
    this._B_cen_cfg = B_centrifugals;
    this._C_cen_cfg = C_centrifugals;
    this._C_crys_cfg = C_crystallizers !== null ? C_crystallizers : new Crystallizer({ massecuite_in: null, massecuite_flow_lb_hr: 0, name: 'C Crystallizers' });
    this._C_reheat_cfg = C_reheaters !== null ? C_reheaters : new Reheater({ massecuite_in: null, massecuite_flow_lb_hr: 0, name: 'C Reheaters' });

    this.c_magma_A_footing_pct = c_magma_A_footing_pct;
    this.c_magma_B_footing_pct = c_magma_B_footing_pct;
    this.c_magma_remelt_pct = 100.0 - c_magma_A_footing_pct - c_magma_B_footing_pct;
    this.syrup_to_grain_pct = syrup_to_grain_pct;
    this.a_mol_to_grain_pct = a_mol_to_grain_pct;
    this.b_mol_to_grain_pct = b_mol_to_grain_pct;
    this.a_mol_top_off_pct = a_mol_top_off_pct;
    this.b_mol_top_off_pct = b_mol_top_off_pct;
    this.c_mol_top_off_pct = c_mol_top_off_pct;
    this.a_mol_B_pans_pct = 100.0 - a_mol_top_off_pct - a_mol_to_grain_pct;
    this.b_mol_C_pans_pct = 100.0 - b_mol_to_grain_pct - b_mol_top_off_pct;
    this.a_mol_dilution_brix = a_mol_dilution_brix;
    this.b_mol_dilution_brix = b_mol_dilution_brix;
    this.c_mol_top_off_brix = c_mol_top_off_brix;
    this.c_magma_brix = c_magma_brix;
    this.c_remelt_brix = c_remelt_brix;
    this.syrup_to_A_pans_pct = 100.0 - syrup_to_grain_pct;

    this._solve(iterations);
  }

  _rebuild_pan(config, feed_streams) {
    return new Pan({
      feed_streams, heating_surface_ft2: config.heating_surface_ft2, inches_vacuum: config.inches_vacuum,
      supersaturation: config.supersaturation, head_ft: config.head_ft, masse_brix: config.masse_brix,
      ml_purity: config.ml_purity, calandria_pressure_psia: config.calandria_pressure_psia,
      heat_loss_factor: config.heat_loss_factor, name: config.name, steam_type: config.steam_type,
    });
  }
  _rebuild_centrifugal(config, massecuite, massecuite_flow_lb_hr) {
    return new Centrifugal({
      massecuite, massecuite_flow_lb_hr, target_molasses_brix: config.target_molasses_brix,
      purity_rise: config.purity_rise, sugar_purity: config.sugar_purity, sugar_moisture: config.sugar_moisture,
      name: config.name, sugar_temp: config.sugar_temp, molasses_temp: config.molasses_temp,
    });
  }
  _rebuild_crystallizer(config, massecuite_in, massecuite_flow_lb_hr) {
    return new Crystallizer({
      massecuite_in, massecuite_flow_lb_hr, masse_temp_out_deg_F: config.masse_temp_out_deg_F,
      ml_purity_out: config.ml_purity_out, water_temp_in_deg_F: config.water_temp_in_deg_F,
      water_temp_out_deg_F: config.water_temp_out_deg_F, name: config.name,
    });
  }
  _rebuild_reheater(config, massecuite_in, massecuite_flow_lb_hr) {
    return new Reheater({
      massecuite_in, massecuite_flow_lb_hr, masse_temp_out_deg_F: config.masse_temp_out_deg_F,
      ml_purity_out: config.ml_purity_out, water_temp_in_deg_F: config.water_temp_in_deg_F,
      water_temp_out_deg_F: config.water_temp_out_deg_F, name: config.name,
    });
  }

  _solve(iterations = 20) {
    let c_magma_A_pans = new SugarStream({ brix: this.c_magma_brix, purity: 85, flow_lb_per_hr: 0, temp_deg_F: 130 });
    let c_magma_B_pans = new SugarStream({ brix: this.c_magma_brix, purity: 85, flow_lb_per_hr: 0, temp_deg_F: 130 });

    let syrup_as_fed = SugarStream.copy(this.syrup);
    let syrup_to_A_pans = SugarStream.copy(this.syrup);
    syrup_to_A_pans.flow_lb_per_hr = this.syrup_to_A_pans_pct / 100 * this.syrup.flow_lb_per_hr;

    let top_off_a_mol = new SugarStream({ brix: 70, purity: 70, flow_lb_per_hr: 0, temp_deg_F: 140 });
    let top_off_b_mol = new SugarStream({ brix: 70, purity: 55, flow_lb_per_hr: 0, temp_deg_F: 140 });
    let top_off_c_mol = new SugarStream({ brix: 80, purity: 35, flow_lb_per_hr: 0, temp_deg_F: 140 });

    let a_mol_diluted, b_mol_diluted, c_magma, c_magma_to_rmlt, c_remelt, final_molasses_out, top_off_c_mol_non_dilute;

    for (let iter = 0; iter < iterations; iter++) {
      this.A_pans = this._rebuild_pan(this._A_pans_cfg, [syrup_to_A_pans, c_magma_A_pans, top_off_a_mol]);
      this.A_centrifugals = this._rebuild_centrifugal(this._A_cen_cfg, this.A_pans.massecuite, this.A_pans.massecuite_flow_lb_hr);

      a_mol_diluted = dilute_molasses(this.A_centrifugals.molasses_stream, this.a_mol_dilution_brix);

      top_off_a_mol = SugarStream.copy(a_mol_diluted);
      top_off_a_mol.flow_lb_per_hr = this.a_mol_top_off_pct / 100 * top_off_a_mol.flow_lb_per_hr;

      const a_mol_B_pans = SugarStream.copy(a_mol_diluted);
      a_mol_B_pans.flow_lb_per_hr = this.a_mol_B_pans_pct / 100 * a_mol_B_pans.flow_lb_per_hr;

      this.B_pans = this._rebuild_pan(this._B_pans_cfg, [c_magma_B_pans, a_mol_B_pans, top_off_b_mol]);
      this.B_centrifugals = this._rebuild_centrifugal(this._B_cen_cfg, this.B_pans.massecuite, this.B_pans.massecuite_flow_lb_hr);

      b_mol_diluted = dilute_molasses(this.B_centrifugals.molasses_stream, this.b_mol_dilution_brix);

      top_off_b_mol = SugarStream.copy(b_mol_diluted);
      top_off_b_mol.flow_lb_per_hr = this.b_mol_top_off_pct / 100 * top_off_b_mol.flow_lb_per_hr;

      const b_mol_grain = SugarStream.copy(b_mol_diluted);
      b_mol_grain.flow_lb_per_hr = this.b_mol_to_grain_pct / 100 * b_mol_grain.flow_lb_per_hr;

      const a_mol_grain = SugarStream.copy(a_mol_diluted);
      a_mol_grain.flow_lb_per_hr = this.a_mol_to_grain_pct / 100 * a_mol_grain.flow_lb_per_hr;

      const syrup_to_grain = SugarStream.copy(syrup_as_fed);
      syrup_to_grain.flow_lb_per_hr = this.syrup_to_grain_pct / 100 * syrup_as_fed.flow_lb_per_hr;

      this.grain_pans = this._rebuild_pan(this._grain_pans_cfg, [syrup_to_grain, a_mol_grain, b_mol_grain]);

      const grain_massecuite = new SugarStream({
        brix: this.grain_pans.masse_brix, purity: this.grain_pans.masse_purity,
        flow_lb_per_hr: this.grain_pans.massecuite_flow_lb_hr, temp_deg_F: this.grain_pans.massecuite.massecuite_temp,
        pressure_psia: 14.7, level_ft: 0,
      });

      const b_mol_C_pans = SugarStream.copy(b_mol_diluted);
      b_mol_C_pans.flow_lb_per_hr = this.b_mol_C_pans_pct / 100 * b_mol_C_pans.flow_lb_per_hr;

      this.C_pans = this._rebuild_pan(this._C_pans_cfg, [grain_massecuite, b_mol_C_pans, top_off_c_mol]);

      this.C_crystallizers = this._rebuild_crystallizer(this._C_crys_cfg, this.C_pans.massecuite, this.C_pans.massecuite_flow_lb_hr);
      this.C_reheaters = this._rebuild_reheater(this._C_reheat_cfg, this.C_crystallizers.massecuite_out, this.C_pans.massecuite_flow_lb_hr);
      this.C_centrifugals = this._rebuild_centrifugal(this._C_cen_cfg, this.C_reheaters.massecuite_out, this.C_pans.massecuite_flow_lb_hr);

      top_off_c_mol_non_dilute = this.C_centrifugals.molasses_stream;
      top_off_c_mol_non_dilute.flow_lb_per_hr = this.C_centrifugals.molasses_stream.flow_lb_per_hr * this.c_mol_top_off_pct / 100;
      top_off_c_mol = dilute_molasses(top_off_c_mol_non_dilute, this.c_mol_top_off_brix);

      final_molasses_out = this.C_centrifugals.molasses_stream;
      final_molasses_out.flow_lb_per_hr = this.C_centrifugals.molasses_stream.flow_lb_per_hr - top_off_c_mol_non_dilute.flow_lb_per_hr;

      c_magma = make_magma(this.C_centrifugals.sugar_stream, this.c_magma_brix);

      c_magma_A_pans = SugarStream.copy(c_magma);
      c_magma_A_pans.flow_lb_per_hr = this.c_magma_A_footing_pct / 100 * c_magma_A_pans.flow_lb_per_hr;

      c_magma_B_pans = SugarStream.copy(c_magma);
      c_magma_B_pans.flow_lb_per_hr = this.c_magma_B_footing_pct / 100 * c_magma_B_pans.flow_lb_per_hr;

      c_magma_to_rmlt = SugarStream.copy(c_magma);
      c_magma_to_rmlt.flow_lb_per_hr = this.c_magma_remelt_pct / 100 * c_magma_to_rmlt.flow_lb_per_hr;
      c_remelt = make_remelt(c_magma_to_rmlt, this.c_remelt_brix);

      const total_flows = this.syrup.flow_lb_per_hr + c_remelt.flow_lb_per_hr;
      const total_solids = this.syrup.solids_flow + c_remelt.solids_flow;
      const total_pols = this.syrup.pol_flow + c_remelt.pol_flow;

      syrup_as_fed = SugarStream.copy(this.syrup);
      syrup_as_fed.flow_lb_per_hr = total_flows;
      syrup_as_fed.brix = total_solids / total_flows * 100;
      syrup_as_fed.purity = total_pols / total_solids * 100;

      syrup_to_A_pans = SugarStream.copy(syrup_as_fed);
      syrup_to_A_pans.flow_lb_per_hr = this.syrup_to_A_pans_pct / 100 * syrup_to_A_pans.flow_lb_per_hr;
    }

    this.syrup_as_fed = syrup_as_fed;
    this._c_magma = c_magma;
    this._c_magma_A_pans = c_magma_A_pans;
    this._c_magma_B_pans = c_magma_B_pans;
    this._c_magma_to_rmlt = c_magma_to_rmlt;
    this._c_remelt = c_remelt;
    this._a_mol_diluted = a_mol_diluted;
    this._b_mol_diluted = b_mol_diluted;
    this._final_molasses_out = final_molasses_out;
    this._c_mol_top_off_non_dilute = top_off_c_mol_non_dilute;
    this._c_mol_top_off = top_off_c_mol;
  }

  get pan_condensers() {
    return [this.A_pans, this.B_pans, this.grain_pans, this.C_pans].map((pan) =>
      [pan.name, new Condenser(pan.vapor_evaporated, this.injection_water_temp_F, this.condensor_leg_temp_drop_F)]
    );
  }
  get _pans() { return [this.A_pans, this.B_pans, this.grain_pans, this.C_pans]; }
  _steam_demand_lb_hr(steam_type) {
    return this._pans.filter((p) => p.steam_type === steam_type).reduce((s, p) => s + p.steam_flow_lb_hr, 0);
  }

  get total_raw_sugar() {
    const a = this.A_centrifugals.sugar_stream;
    const b = this.B_centrifugals.sugar_stream;
    const total_flow = a.flow_lb_per_hr + b.flow_lb_per_hr;
    const total_solids = a.solids_flow + b.solids_flow;
    const total_pol = a.pol_flow + b.pol_flow;
    const combined = SugarStream.copy(a);
    combined.flow_lb_per_hr = total_flow;
    combined.brix = total_solids / total_flow * 100;
    combined.purity = total_pol / total_solids * 100;
    return combined;
  }

  get total_exhaust_steam_lb_hr() { return this._steam_demand_lb_hr(0); }
  get total_V1_steam_lb_hr() { return this._steam_demand_lb_hr(1); }
  get total_V2_steam_lb_hr() { return this._steam_demand_lb_hr(2); }
  get total_V3_steam_lb_hr() { return this._steam_demand_lb_hr(3); }
  get total_V4_steam_lb_hr() { return this._steam_demand_lb_hr(4); }

  get clean_condensate() {
    return this._pans.filter((p) => p.steam_type === 0).reduce((s, p) => s + flash_condensate(p.steam_flow_lb_hr, p.calandria_T_sat_F), 0);
  }
  get dirty_condensate() {
    return this._pans.filter((p) => p.steam_type !== 0).reduce((s, p) => s + flash_condensate(p.steam_flow_lb_hr, p.calandria_T_sat_F), 0);
  }

  get total_water() {
    const cen_wash = this.A_centrifugals.wash_water_lb_hr + this.B_centrifugals.wash_water_lb_hr + this.C_centrifugals.wash_water_lb_hr;
    const c_mingler = this._c_magma.flow_lb_per_hr - this.C_centrifugals.sugar_stream.flow_lb_per_hr;
    const c_rmlt_water = this._c_remelt.flow_lb_per_hr - this._c_magma_to_rmlt.flow_lb_per_hr;
    const a_dil_water = this._a_mol_diluted.flow_lb_per_hr - this.A_centrifugals.molasses_stream.flow_lb_per_hr;
    const b_dil_water = this._b_mol_diluted.flow_lb_per_hr - this.B_centrifugals.molasses_stream.flow_lb_per_hr;
    const c_top_off_dil_water = this._c_mol_top_off.flow_lb_per_hr - this._c_mol_top_off_non_dilute.flow_lb_per_hr;
    const total_lb_hr = cen_wash + c_mingler + c_rmlt_water + a_dil_water + b_dil_water + c_top_off_dil_water;
    return new SugarStream({ brix: 0, purity: 0, flow_lb_per_hr: total_lb_hr });
  }
}

// ---- four_boiling_double_magma.js ----
class FourBoilingDoubleMagma {
  constructor({
    syrup, A1_pans, A2_pans, B_pans, C_pans, grain_pans, A1_centrifugals, A2_centrifugals,
    B_centrifugals, C_centrifugals, C_crystallizers = null, C_reheaters = null,
    syrup_to_A1_pans_pct = 75, syrup_to_A2_pans_pct = 20, a1_mol_to_A2_pct = 80,
    a1_mol_to_grain_pct = 3, a2_mol_to_grain_pct = 3, b_mol_to_grain_pct = 10,
    b_magma_A1_footing_pct = 40, b_magma_A2_footing_pct = 40, c_magma_B_footing_pct = 80,
    a1_mol_dilution_brix = 70, a2_mol_dilution_brix = 70, b_mol_dilution_brix = 70,
    b_magma_brix = 92, c_magma_brix = 92, b_remelt_brix = 65, c_remelt_brix = 65,
    injection_water_temp_F = 90, condenser_leg_temp_drop_F = 5, iterations = 15,
  }) {
    this.syrup = syrup;
    this.injection_water_temp_F = injection_water_temp_F;
    this.condensor_leg_temp_drop_F = condenser_leg_temp_drop_F;

    this._A1_pans_cfg = A1_pans;
    this._A2_pans_cfg = A2_pans;
    this._B_pans_cfg = B_pans;
    this._C_pans_cfg = C_pans;
    this._grain_pans_cfg = grain_pans;
    this._A1_cen_cfg = A1_centrifugals;
    this._A2_cen_cfg = A2_centrifugals;
    this._B_cen_cfg = B_centrifugals;
    this._C_cen_cfg = C_centrifugals;
    this._C_crys_cfg = C_crystallizers !== null ? C_crystallizers : new Crystallizer({ massecuite_in: null, massecuite_flow_lb_hr: 0, name: 'C Crystallizers' });
    this._C_reheat_cfg = C_reheaters !== null ? C_reheaters : new Reheater({ massecuite_in: null, massecuite_flow_lb_hr: 0, name: 'C Reheaters' });

    this.syrup_to_A1_pans_pct = syrup_to_A1_pans_pct;
    this.syrup_to_A2_pans_pct = syrup_to_A2_pans_pct;
    this.syrup_to_grain_pct = 100.0 - syrup_to_A1_pans_pct - syrup_to_A2_pans_pct;

    this.a1_mol_to_A2_pct = a1_mol_to_A2_pct;
    this.a1_mol_to_grain_pct = a1_mol_to_grain_pct;
    this.a1_mol_to_B_pct = 100.0 - a1_mol_to_A2_pct - a1_mol_to_grain_pct;

    this.a2_mol_to_grain_pct = a2_mol_to_grain_pct;
    this.a2_mol_to_B_pct = 100.0 - a2_mol_to_grain_pct;

    this.b_mol_to_grain_pct = b_mol_to_grain_pct;
    this.b_mol_to_C_pct = 100.0 - b_mol_to_grain_pct;

    this.b_magma_A1_footing_pct = b_magma_A1_footing_pct;
    this.b_magma_A2_footing_pct = b_magma_A2_footing_pct;
    this.b_magma_remelt_pct = 100.0 - b_magma_A1_footing_pct - b_magma_A2_footing_pct;

    this.c_magma_B_footing_pct = c_magma_B_footing_pct;
    this.c_magma_remelt_pct = 100.0 - c_magma_B_footing_pct;

    this.a1_mol_dilution_brix = a1_mol_dilution_brix;
    this.a2_mol_dilution_brix = a2_mol_dilution_brix;
    this.b_mol_dilution_brix = b_mol_dilution_brix;
    this.b_magma_brix = b_magma_brix;
    this.c_magma_brix = c_magma_brix;
    this.b_remelt_brix = b_remelt_brix;
    this.c_remelt_brix = c_remelt_brix;

    this._solve(iterations);
  }

  _rebuild_pan(config, feed_streams) {
    return new Pan({
      feed_streams, heating_surface_ft2: config.heating_surface_ft2, inches_vacuum: config.inches_vacuum,
      supersaturation: config.supersaturation, head_ft: config.head_ft, masse_brix: config.masse_brix,
      ml_purity: config.ml_purity, calandria_pressure_psia: config.calandria_pressure_psia,
      heat_loss_factor: config.heat_loss_factor, name: config.name, steam_type: config.steam_type,
    });
  }
  _rebuild_centrifugal(config, massecuite, massecuite_flow_lb_hr) {
    return new Centrifugal({
      massecuite, massecuite_flow_lb_hr, target_molasses_brix: config.target_molasses_brix,
      purity_rise: config.purity_rise, sugar_purity: config.sugar_purity, sugar_moisture: config.sugar_moisture,
      name: config.name, sugar_temp: config.sugar_temp, molasses_temp: config.molasses_temp,
    });
  }
  _rebuild_crystallizer(config, massecuite_in, massecuite_flow_lb_hr) {
    return new Crystallizer({
      massecuite_in, massecuite_flow_lb_hr, masse_temp_out_deg_F: config.masse_temp_out_deg_F,
      ml_purity_out: config.ml_purity_out, water_temp_in_deg_F: config.water_temp_in_deg_F,
      water_temp_out_deg_F: config.water_temp_out_deg_F, name: config.name,
    });
  }
  _rebuild_reheater(config, massecuite_in, massecuite_flow_lb_hr) {
    return new Reheater({
      massecuite_in, massecuite_flow_lb_hr, masse_temp_out_deg_F: config.masse_temp_out_deg_F,
      ml_purity_out: config.ml_purity_out, water_temp_in_deg_F: config.water_temp_in_deg_F,
      water_temp_out_deg_F: config.water_temp_out_deg_F, name: config.name,
    });
  }

  _solve(iterations = 15) {
    let b_magma_A1_footing = new SugarStream({ brix: this.b_magma_brix, purity: 92, flow_lb_per_hr: 0, temp_deg_F: 130 });
    let b_magma_A2_footing = new SugarStream({ brix: this.b_magma_brix, purity: 92, flow_lb_per_hr: 0, temp_deg_F: 130 });
    let c_magma_B_footing = new SugarStream({ brix: this.c_magma_brix, purity: 85, flow_lb_per_hr: 0, temp_deg_F: 130 });

    let syrup_as_fed = SugarStream.copy(this.syrup);

    let a1_mol_diluted, a2_mol_diluted, b_mol_diluted, b_magma, c_magma;
    let b_magma_to_rmlt, c_magma_to_rmlt, b_remelt, c_remelt;

    for (let iter = 0; iter < iterations; iter++) {
      const syrup_to_A1 = SugarStream.copy(syrup_as_fed);
      syrup_to_A1.flow_lb_per_hr = this.syrup_to_A1_pans_pct / 100 * syrup_as_fed.flow_lb_per_hr;

      const syrup_to_A2 = SugarStream.copy(syrup_as_fed);
      syrup_to_A2.flow_lb_per_hr = this.syrup_to_A2_pans_pct / 100 * syrup_as_fed.flow_lb_per_hr;

      const syrup_to_grain = SugarStream.copy(syrup_as_fed);
      syrup_to_grain.flow_lb_per_hr = this.syrup_to_grain_pct / 100 * syrup_as_fed.flow_lb_per_hr;

      this.A1_pans = this._rebuild_pan(this._A1_pans_cfg, [syrup_to_A1, b_magma_A1_footing]);
      this.A1_centrifugals = this._rebuild_centrifugal(this._A1_cen_cfg, this.A1_pans.massecuite, this.A1_pans.massecuite_flow_lb_hr);

      a1_mol_diluted = dilute_molasses(this.A1_centrifugals.molasses_stream, this.a1_mol_dilution_brix);

      const a1_mol_to_A2 = SugarStream.copy(a1_mol_diluted);
      a1_mol_to_A2.flow_lb_per_hr = this.a1_mol_to_A2_pct / 100 * a1_mol_diluted.flow_lb_per_hr;

      const a1_mol_to_grain = SugarStream.copy(a1_mol_diluted);
      a1_mol_to_grain.flow_lb_per_hr = this.a1_mol_to_grain_pct / 100 * a1_mol_diluted.flow_lb_per_hr;

      const a1_mol_to_B = SugarStream.copy(a1_mol_diluted);
      a1_mol_to_B.flow_lb_per_hr = this.a1_mol_to_B_pct / 100 * a1_mol_diluted.flow_lb_per_hr;

      this.A2_pans = this._rebuild_pan(this._A2_pans_cfg, [syrup_to_A2, a1_mol_to_A2, b_magma_A2_footing]);
      this.A2_centrifugals = this._rebuild_centrifugal(this._A2_cen_cfg, this.A2_pans.massecuite, this.A2_pans.massecuite_flow_lb_hr);

      a2_mol_diluted = dilute_molasses(this.A2_centrifugals.molasses_stream, this.a2_mol_dilution_brix);

      const a2_mol_to_grain = SugarStream.copy(a2_mol_diluted);
      a2_mol_to_grain.flow_lb_per_hr = this.a2_mol_to_grain_pct / 100 * a2_mol_diluted.flow_lb_per_hr;

      const a2_mol_to_B = SugarStream.copy(a2_mol_diluted);
      a2_mol_to_B.flow_lb_per_hr = this.a2_mol_to_B_pct / 100 * a2_mol_diluted.flow_lb_per_hr;

      this.B_pans = this._rebuild_pan(this._B_pans_cfg, [a2_mol_to_B, c_magma_B_footing, a1_mol_to_B]);
      this.B_centrifugals = this._rebuild_centrifugal(this._B_cen_cfg, this.B_pans.massecuite, this.B_pans.massecuite_flow_lb_hr);

      b_magma = make_magma(this.B_centrifugals.sugar_stream, this.b_magma_brix);
      b_magma_A1_footing = SugarStream.copy(b_magma);
      b_magma_A1_footing.flow_lb_per_hr = this.b_magma_A1_footing_pct / 100 * b_magma.flow_lb_per_hr;
      b_magma_A2_footing = SugarStream.copy(b_magma);
      b_magma_A2_footing.flow_lb_per_hr = this.b_magma_A2_footing_pct / 100 * b_magma.flow_lb_per_hr;
      b_magma_to_rmlt = SugarStream.copy(b_magma);
      b_magma_to_rmlt.flow_lb_per_hr = this.b_magma_remelt_pct / 100 * b_magma.flow_lb_per_hr;

      b_mol_diluted = dilute_molasses(this.B_centrifugals.molasses_stream, this.b_mol_dilution_brix);

      const b_mol_to_grain = SugarStream.copy(b_mol_diluted);
      b_mol_to_grain.flow_lb_per_hr = this.b_mol_to_grain_pct / 100 * b_mol_diluted.flow_lb_per_hr;

      const b_mol_to_C = SugarStream.copy(b_mol_diluted);
      b_mol_to_C.flow_lb_per_hr = this.b_mol_to_C_pct / 100 * b_mol_diluted.flow_lb_per_hr;

      this.grain_pans = this._rebuild_pan(this._grain_pans_cfg, [syrup_to_grain, a1_mol_to_grain, a2_mol_to_grain, b_mol_to_grain]);

      const grain_massecuite = new SugarStream({
        brix: this.grain_pans.masse_brix, purity: this.grain_pans.masse_purity,
        flow_lb_per_hr: this.grain_pans.massecuite_flow_lb_hr, temp_deg_F: this.grain_pans.massecuite.massecuite_temp,
        pressure_psia: 14.7, level_ft: 0,
      });

      this.C_pans = this._rebuild_pan(this._C_pans_cfg, [grain_massecuite, b_mol_to_C]);

      this.C_crystallizers = this._rebuild_crystallizer(this._C_crys_cfg, this.C_pans.massecuite, this.C_pans.massecuite_flow_lb_hr);
      this.C_reheaters = this._rebuild_reheater(this._C_reheat_cfg, this.C_crystallizers.massecuite_out, this.C_pans.massecuite_flow_lb_hr);
      this.C_centrifugals = this._rebuild_centrifugal(this._C_cen_cfg, this.C_reheaters.massecuite_out, this.C_pans.massecuite_flow_lb_hr);

      c_magma = make_magma(this.C_centrifugals.sugar_stream, this.c_magma_brix);
      c_magma_B_footing = SugarStream.copy(c_magma);
      c_magma_B_footing.flow_lb_per_hr = this.c_magma_B_footing_pct / 100 * c_magma.flow_lb_per_hr;
      c_magma_to_rmlt = SugarStream.copy(c_magma);
      c_magma_to_rmlt.flow_lb_per_hr = this.c_magma_remelt_pct / 100 * c_magma.flow_lb_per_hr;

      b_remelt = make_remelt(b_magma_to_rmlt, this.b_remelt_brix);
      c_remelt = make_remelt(c_magma_to_rmlt, this.c_remelt_brix);

      const total_flows = this.syrup.flow_lb_per_hr + b_remelt.flow_lb_per_hr + c_remelt.flow_lb_per_hr;
      const total_solids = this.syrup.solids_flow + b_remelt.solids_flow + c_remelt.solids_flow;
      const total_pols = this.syrup.pol_flow + b_remelt.pol_flow + c_remelt.pol_flow;

      syrup_as_fed = SugarStream.copy(this.syrup);
      syrup_as_fed.flow_lb_per_hr = total_flows;
      syrup_as_fed.brix = total_solids / total_flows * 100;
      syrup_as_fed.purity = total_pols / total_solids * 100;
    }

    this.syrup_as_fed = syrup_as_fed;
    this._a1_mol_diluted = a1_mol_diluted;
    this._a2_mol_diluted = a2_mol_diluted;
    this._b_mol_diluted = b_mol_diluted;
    this._b_magma = b_magma;
    this._c_magma = c_magma;
    this._b_magma_A1_footing = b_magma_A1_footing;
    this._b_magma_A2_footing = b_magma_A2_footing;
    this._c_magma_B_footing = c_magma_B_footing;
    this._b_magma_to_rmlt = b_magma_to_rmlt;
    this._c_magma_to_rmlt = c_magma_to_rmlt;
    this._b_remelt = b_remelt;
    this._c_remelt = c_remelt;
  }

  get pan_condensers() {
    return [this.A1_pans, this.A2_pans, this.B_pans, this.grain_pans, this.C_pans].map((pan) =>
      [pan.name, new Condenser(pan.vapor_evaporated, this.injection_water_temp_F, this.condensor_leg_temp_drop_F)]
    );
  }
  get _pans() { return [this.A1_pans, this.A2_pans, this.B_pans, this.grain_pans, this.C_pans]; }
  _steam_demand_lb_hr(steam_type) {
    return this._pans.filter((p) => p.steam_type === steam_type).reduce((s, p) => s + p.steam_flow_lb_hr, 0);
  }

  get total_raw_sugar() {
    const a1 = this.A1_centrifugals.sugar_stream;
    const a2 = this.A2_centrifugals.sugar_stream;
    const total_flow = a1.flow_lb_per_hr + a2.flow_lb_per_hr;
    const total_solids = a1.solids_flow + a2.solids_flow;
    const total_pol = a1.pol_flow + a2.pol_flow;
    const combined = SugarStream.copy(a1);
    combined.flow_lb_per_hr = total_flow;
    combined.brix = total_solids / total_flow * 100;
    combined.purity = total_pol / total_solids * 100;
    return combined;
  }

  get total_exhaust_steam_lb_hr() { return this._steam_demand_lb_hr(0); }
  get total_V1_steam_lb_hr() { return this._steam_demand_lb_hr(1); }
  get total_V2_steam_lb_hr() { return this._steam_demand_lb_hr(2); }
  get total_V3_steam_lb_hr() { return this._steam_demand_lb_hr(3); }
  get total_V4_steam_lb_hr() { return this._steam_demand_lb_hr(4); }

  get clean_condensate() {
    return this._pans.filter((p) => p.steam_type === 0).reduce((s, p) => s + flash_condensate(p.steam_flow_lb_hr, p.calandria_T_sat_F), 0);
  }
  get dirty_condensate() {
    return this._pans.filter((p) => p.steam_type !== 0).reduce((s, p) => s + flash_condensate(p.steam_flow_lb_hr, p.calandria_T_sat_F), 0);
  }

  get total_water() {
    const cen_wash = this.A1_centrifugals.wash_water_lb_hr + this.A2_centrifugals.wash_water_lb_hr
      + this.B_centrifugals.wash_water_lb_hr + this.C_centrifugals.wash_water_lb_hr;
    const b_mingler = this._b_magma.flow_lb_per_hr - this.B_centrifugals.sugar_stream.flow_lb_per_hr;
    const c_mingler = this._c_magma.flow_lb_per_hr - this.C_centrifugals.sugar_stream.flow_lb_per_hr;
    const b_rmlt_water = this._b_remelt.flow_lb_per_hr - this._b_magma_to_rmlt.flow_lb_per_hr;
    const c_rmlt_water = this._c_remelt.flow_lb_per_hr - this._c_magma_to_rmlt.flow_lb_per_hr;
    const a1_dil_water = this._a1_mol_diluted.flow_lb_per_hr - this.A1_centrifugals.molasses_stream.flow_lb_per_hr;
    const a2_dil_water = this._a2_mol_diluted.flow_lb_per_hr - this.A2_centrifugals.molasses_stream.flow_lb_per_hr;
    const b_dil_water = this._b_mol_diluted.flow_lb_per_hr - this.B_centrifugals.molasses_stream.flow_lb_per_hr;
    const total_lb_hr = cen_wash + b_mingler + c_mingler + b_rmlt_water + c_rmlt_water + a1_dil_water + a2_dil_water + b_dil_water;
    return new SugarStream({ brix: 0, purity: 0, flow_lb_per_hr: total_lb_hr });
  }
}

// ---- condensate_balance.js ----
class CondensateDemand {
  constructor({ name, flow_lb_hr, temp_F, method = 'blended', note = '' }) {
    method = method.toLowerCase();
    if (method !== 'blended' && method !== 'cooled') throw new Error(`method must be 'blended' or 'cooled', got '${method}'`);
    this.name = name;
    this.flow_lb_hr = flow_lb_hr;
    this.temp_F = temp_F;
    this.method = method;
    this.note = note;
    this.condensate_flow_lb_hr = 0.0;
    this.well_water_flow_lb_hr = 0.0;
    this.warning = '';
  }
  get condensate_pct() { return this.flow_lb_hr ? this.condensate_flow_lb_hr / this.flow_lb_hr * 100 : 0.0; }
}

class CondensateBalance {
  constructor({ clean_condensate_dict, dirty_condensate_dict, demands, well_water_temp_F = 90, combined_condensate_temp_F = 210, name = 'Condensate Balance' }) {
    this.name = name;
    this.clean_condensate_dict = clean_condensate_dict;
    this.dirty_condensate_dict = dirty_condensate_dict;
    this.demands = demands;
    this.well_water_temp_F = well_water_temp_F;
    this.combined_condensate_temp_F = combined_condensate_temp_F;
    this._solve();
  }

  _solve() {
    const t_cond = this.combined_condensate_temp_F;
    const t_well = this.well_water_temp_F;

    for (const d of this.demands) {
      d.warning = '';
      if (d.method === 'cooled') {
        d.condensate_flow_lb_hr = d.flow_lb_hr;
        d.well_water_flow_lb_hr = 0.0;
        continue;
      }
      let target = d.temp_F;
      if (target > t_cond) {
        d.warning = `Target ${target.toFixed(1)} F is above the condensate temp (${t_cond.toFixed(1)} F) - clamped to 100% condensate.`;
        target = t_cond;
      } else if (target < t_well) {
        d.warning = `Target ${target.toFixed(1)} F is below well water temp (${t_well.toFixed(1)} F) - clamped to 100% well water.`;
        target = t_well;
      }
      let cond_frac;
      if (t_cond === t_well) {
        cond_frac = target >= t_cond ? 1.0 : 0.0;
      } else {
        cond_frac = (target - t_well) / (t_cond - t_well);
        cond_frac = Math.min(Math.max(cond_frac, 0.0), 1.0);
      }
      d.condensate_flow_lb_hr = d.flow_lb_hr * cond_frac;
      d.well_water_flow_lb_hr = d.flow_lb_hr - d.condensate_flow_lb_hr;
    }
  }

  get total_clean_condensate_lb_hr() { return Object.values(this.clean_condensate_dict).reduce((a, b) => a + b, 0); }
  get total_dirty_condensate_lb_hr() { return Object.values(this.dirty_condensate_dict).reduce((a, b) => a + b, 0); }
  get total_condensate_available_lb_hr() { return this.total_clean_condensate_lb_hr + this.total_dirty_condensate_lb_hr; }
  get total_water_demand_lb_hr() { return this.demands.reduce((a, d) => a + d.flow_lb_hr, 0); }
  get total_condensate_required_lb_hr() { return this.demands.reduce((a, d) => a + d.condensate_flow_lb_hr, 0); }
  get total_well_water_required_lb_hr() { return this.demands.reduce((a, d) => a + d.well_water_flow_lb_hr, 0); }
  get condensate_surplus_deficit_lb_hr() { return this.total_condensate_available_lb_hr - this.total_condensate_required_lb_hr; }
}


export {
  region1,
  region2,
  saturationTemperature,
  saturationPressure,
  stateFromPS,
  stateFromPH,
  buildState,
  SteamStream,
  SugarStream,
  EvaporatorSteam,
  flash_condensate,
  calculate_U_dessin,
  calculate_U_heat_xfer,
  shortcut_evaporator_steam,
  initial_brix_profile,
  sat_pressure_from_temp,
  convert_psia_to_psig,
  convert_psia_to_inHgVac,
  convert_psig_to_psia,
  convert_inHg_vacuum_to_psia,
  pressure_profile_initial,
  bpeBrix,
  bpeHead,
  satSteamTemp,
  bpeTotal,
  getLatentHeat,
  getCp,
  specificGravity,
  Bagasse,
  Boiler,
  Turbine,
  CogenTurbine,
  AuxillaryTurbines,
  CanePrepTurbines,
  MillTurbines,
  Condenser,
  CoolingTower,
  CoolingTowerSystem,
  Deaerator,
  JuiceHeaterShellTube,
  JuiceHeatingStation,
  Massecuite,
  Crystallizer,
  Reheater,
  Pan,
  Centrifugal,
  Evaporator,
  EvaporatorSet,
  SteamStreamAdapter,
  EvaporatorIAPWS,
  EvaporatorSetIAPWS,
  PreEvaporator,
  Clarification,
  MillFloor,
  ThermoCompressor,
  ThreeBoilingDoubleMagma,
  TwoBoiling,
  ThreeBoiling,
  FourBoilingDoubleMagma,
  CondensateDemand,
  CondensateBalance,
};
