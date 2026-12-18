import React from 'react';
import type { PlantConfig, PlantResult, UnitSystem } from '../../engine/types';
import { PAN_SCHEME_META, STEAM_TYPE_LABELS } from '../../engine/plantRunner';
import {
  cvMassFlow,
  cvTemp,
  cvU,
  fmtMassFlow,
  fmtNum,
  fmtPsia,
  fmtPsig,
  fmtTemp,
  fmtTpd,
  fmtU,
  unitMassFlow,
  unitPsia,
  unitPsig,
  unitTemp,
  unitTpd,
  unitU,
} from '../../engine/units';

interface SectorPFDProps {
  config: PlantConfig;
  plant: PlantResult;
  unitSys: UnitSystem;
}

/* ============================================================================
   1. MILL FLOOR TANDEM PFD (Counter-current Compound Imbibition)
============================================================================ */
export const MillFloorPFD: React.FC<SectorPFDProps> = ({ config, plant, unitSys }) => {
  const balances = plant.mill.mill_balances;
  const n = balances.length;
  const uTpd = unitTpd(unitSys);
  const uFlow = unitMassFlow(unitSys);

  const svgW = Math.max(820, 200 + n * 145);
  const startX = 110;
  const stepX = Math.min(155, (svgW - 220) / n);

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900">
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
          Fluxograma da Esteira de Moenda ({n} Ternos · Embebição Composta em Contracorrente)
        </span>
        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
          Extração {fmtNum(plant.mill.mill_extraction_pct, 2)}% · Embebição {fmtNum(config.mill.imbibition_pct_on_cane, 1)}% cana
        </span>
      </div>
      <div className="overflow-x-auto p-3 bg-slate-50/40 dark:bg-slate-950/60">
        <svg viewBox={`0 0 ${svgW} 275`} className="w-full min-w-[740px] h-auto select-none" role="img" aria-label="Fluxograma de moenda com embebição composta">
          <defs>
            <marker id="m-amb" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 1.5 L9 5 L0 8.5 z" fill="#B45309" />
            </marker>
            <marker id="m-grn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 1.5 L9 5 L0 8.5 z" fill="#047857" />
            </marker>
            <marker id="m-cyn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 1.5 L9 5 L0 8.5 z" fill="#0E7490" />
            </marker>
          </defs>

          {/* Cane In */}
          <path d={`M 16 112 L ${startX - 8} 112`} fill="none" stroke="#B45309" strokeWidth="3.5" markerEnd="url(#m-amb)" />
          <text x="16" y="96" className="fill-amber-800 dark:fill-amber-400 text-[10px] font-mono font-bold">
            CANA
          </text>
          <text x="16" y="130" className="fill-slate-600 dark:fill-slate-400 text-[9.5px] font-mono">
            {fmtTpd(plant.mill.cane_tpd, unitSys)} {uTpd}
          </text>

          {/* Imbibition Water entering before last mill */}
          {(() => {
            const lastX = startX + (n - 1) * stepX + 42;
            return (
              <g>
                <path d={`M ${lastX} 24 L ${lastX} 70`} fill="none" stroke="#0E7490" strokeWidth="2.5" className="pfd-flow-animated" markerEnd="url(#m-cyn)" />
                <text x={lastX - 6} y="20" textAnchor="end" className="fill-cyan-800 dark:fill-cyan-300 text-[10px] font-mono font-semibold">
                  Água de Embebição: {fmtMassFlow(plant.mill.imbibition_lb_hr, unitSys)} {uFlow}
                </text>
              </g>
            );
          })()}

          {/* Mills & Counter-current recirculation */}
          {/* eslint-disable-next-line @typescript-eslint/no-explicit-any */}
          {balances.map((b: any, i: number) => {
            const x = startX + i * stepX;
            const cx = x + 42;
            const nextX = startX + (i + 1) * stepX;
            return (
              <g key={b.mill}>
                {/* Bagasse conveyor to next mill or exit */}
                {i < n - 1 ? (
                  <path
                    d={`M ${x + 86} 112 L ${nextX - 4} 112`}
                    fill="none"
                    stroke="#B45309"
                    strokeWidth="3"
                    className="pfd-flow-slow"
                    markerEnd="url(#m-amb)"
                  />
                ) : (
                  <g>
                    <path
                      d={`M ${x + 86} 112 L ${svgW - 18} 112`}
                      fill="none"
                      stroke="#B45309"
                      strokeWidth="3.5"
                      markerEnd="url(#m-amb)"
                    />
                    <text x={svgW - 16} y="96" textAnchor="end" className="fill-amber-800 dark:fill-amber-400 text-[10px] font-mono font-bold">
                      BAGAÇO FINAL
                    </text>
                    <text x={svgW - 16} y="130" textAnchor="end" className="fill-slate-600 dark:fill-slate-400 text-[9.5px] font-mono">
                      {fmtMassFlow(plant.mill.bagasse_stream.flowrate_lb_hr, unitSys)} {uFlow}
                    </text>
                  </g>
                )}

                {/* Mill housing */}
                <rect
                  x={x}
                  y="74"
                  width="84"
                  height="78"
                  rx="6"
                  className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700"
                  strokeWidth="1.4"
                />
                <text x={cx} y="90" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[10.5px] font-display font-bold">
                  Terno {i + 1}
                </text>
                {/* 3-roller triangle */}
                <circle cx={cx - 12} cy="116" r="10" className="fill-slate-100 dark:fill-slate-800 stroke-amber-700 dark:stroke-amber-400" strokeWidth="1.4" />
                <circle cx={cx + 12} cy="116" r="10" className="fill-slate-100 dark:fill-slate-800 stroke-amber-700 dark:stroke-amber-400" strokeWidth="1.4" />
                <circle cx={cx} cy="102" r="9.5" className="fill-slate-200 dark:fill-slate-700 stroke-amber-700 dark:stroke-amber-400" strokeWidth="1.4" />
                <text x={cx} y="145" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[8.5px] font-mono">
                  Bag: {fmtTpd(b.bagasse_out_tpd, unitSys)} {uTpd}
                </text>

                {/* Juice extracted downward */}
                {i <= 1 ? (
                  <>
                    <path d={`M ${cx} 152 L ${cx} 224`} fill="none" stroke="#047857" strokeWidth="2.4" markerEnd="url(#m-grn)" />
                    <text x={cx + 5} y="184" className="fill-emerald-700 dark:fill-emerald-400 text-[8.5px] font-mono">
                      {fmtTpd(b.juice_out_tpd, unitSys)}
                    </text>
                  </>
                ) : (
                  /* Counter-current maceration return from Mill i -> inlet of Mill i-1 */
                  <g>
                    <path
                      d={`M ${cx} 152 L ${cx} 192 L ${startX + (i - 1) * stepX + 18} 192 L ${startX + (i - 1) * stepX + 18} 156`}
                      fill="none"
                      stroke="#0E7490"
                      strokeWidth="1.8"
                      strokeDasharray="5 3"
                      markerEnd="url(#m-cyn)"
                    />
                    <text x={(cx + startX + (i - 1) * stepX + 18) / 2} y="186" textAnchor="middle" className="fill-cyan-800 dark:fill-cyan-300 text-[8.5px] font-mono">
                      Caldo {i + 1}→{i} ({fmtTpd(b.juice_out_tpd, unitSys)})
                    </text>
                  </g>
                )}
              </g>
            );
          })}

          {/* Mixed Juice Collector Header (Mill 1 + Mill 2) */}
          <path d={`M ${startX + 42} 228 L ${startX + stepX + 42} 228 L ${startX + stepX + 42} 248 L ${svgW - 120} 248`} fill="none" stroke="#047857" strokeWidth="3" className="pfd-flow-animated" markerEnd="url(#m-grn)" />
          <rect x={startX + stepX + 68} y="236" width="290" height="22" rx="4" className="fill-emerald-50 dark:fill-emerald-950 stroke-emerald-600/50" strokeWidth="1" />
          <text x={startX + stepX + 213} y="250" textAnchor="middle" className="fill-emerald-800 dark:fill-emerald-300 text-[10px] font-mono font-semibold">
            CALDO MISTO: {fmtMassFlow(plant.mill.mixed_juice_stream.flow_lb_per_hr, unitSys)} {uFlow} · {fmtNum(plant.mill.mixed_juice_stream.brix, 2)}°Bx
          </text>
        </svg>
      </div>
    </div>
  );
};

/* ============================================================================
   2. CLARIFICATION & JUICE HEATING PFD (Adapts Parallel vs Series Heaters)
============================================================================ */
export const ClarificationHeatPFD: React.FC<SectorPFDProps> = ({ config, plant, unitSys }) => {
  const uFlow = unitMassFlow(unitSys);
  const uTemp = unitTemp(unitSys);
  const isParallel = config.heaters.mode === 'parallel';
  const [h1, h2] = plant.heaters.heaters;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900">
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
          Fluxograma de Caleagem, Aquecimento ({isParallel ? 'Paralelo' : 'Série'}), Decantação e Filtração
        </span>
        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
          Fechamento ΔMassa: {fmtNum(plant.clar.balance_check.difference.lb_per_hr, 2)} lb/h
        </span>
      </div>
      <div className="overflow-x-auto p-3 bg-slate-50/40 dark:bg-slate-950/60">
        <svg viewBox="0 0 1080 285" className="w-full min-w-[820px] h-auto select-none" role="img" aria-label="Fluxograma de clarificação e aquecedores de caldo">
          <defs>
            <marker id="c-grn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 1.5 L9 5 L0 8.5 z" fill="#047857" />
            </marker>
            <marker id="c-sky" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 1.5 L9 5 L0 8.5 z" fill="#0369A1" />
            </marker>
            <marker id="c-amb" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 1.5 L9 5 L0 8.5 z" fill="#B45309" />
            </marker>
          </defs>

          {/* Mixed Juice + Lime Tank */}
          <path d="M 16 122 L 88 122" fill="none" stroke="#047857" strokeWidth="3" markerEnd="url(#c-grn)" />
          <text x="16" y="108" className="fill-emerald-800 dark:fill-emerald-300 text-[9.5px] font-mono font-semibold">
            Caldo Misto
          </text>
          <text x="16" y="138" className="fill-slate-500 text-[9px] font-mono">
            {fmtTemp(config.clar.limed_juice_cold_temp_f, unitSys)}{uTemp}
          </text>

          {/* Liming Tank */}
          <rect x="94" y="88" width="112" height="68" rx="6" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.4" />
          <text x="150" y="108" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11px] font-display font-bold">
            Caleagem
          </text>
          <text x="150" y="125" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[9.5px] font-mono font-semibold">
            {fmtMassFlow(plant.clar.limed_juice_cold_stream.flow_lb_per_hr, unitSys)} {uFlow}
          </text>
          <text x="150" y="142" textAnchor="middle" className="fill-slate-500 text-[8.5px] font-mono">
            Cal {fmtNum(config.clar.lime_lb_per_ton_cane, 2)} lb/t
          </text>
          {/* Filtrate recycle from rotary filter back to liming */}
          <path d="M 800 248 L 150 248 L 150 160" fill="none" stroke="#047857" strokeWidth="1.8" strokeDasharray="5 3" markerEnd="url(#c-grn)" />
          <text x="470" y="242" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[9px] font-mono">
            Reciclo de Caldo Filtrado (Filtro Rotativo → Caleagem)
          </text>

          {/* Heaters Arrangement: Parallel vs Series */}
          {isParallel ? (
            <g>
              {/* Split lines */}
              <path d="M 206 122 L 246 122 L 246 72 L 284 72" fill="none" stroke="#047857" strokeWidth="2.4" markerEnd="url(#c-grn)" />
              <path d="M 246 122 L 246 168 L 284 168" fill="none" stroke="#047857" strokeWidth="2.4" markerEnd="url(#c-grn)" />
              {/* Heater 1 */}
              <rect x="290" y="42" width="166" height="58" rx="6" className="fill-white dark:fill-slate-900 stroke-sky-600/70" strokeWidth="1.4" />
              <text x="302" y="60" className="fill-slate-900 dark:fill-slate-100 text-[10.5px] font-display font-bold">
                Aquecedor 1 ({fmtNum(config.heaters.split1_pct, 0)}%)
              </text>
              <text x="302" y="75" className="fill-sky-700 dark:fill-sky-400 text-[9px] font-mono">
                Vap: {fmtMassFlow(h1.steam_required_lb_per_hr, unitSys)} {uFlow}
              </text>
              <text x="302" y="89" className="fill-slate-500 text-[8.5px] font-mono">
                → {fmtTemp(h1.juice_out_temp_degF, unitSys)}{uTemp} · LMTD {fmtNum(cvTemp(h1.LMTD_degF + 32, unitSys), 1)}
              </text>
              {/* Heater 2 */}
              <rect x="290" y="138" width="166" height="58" rx="6" className="fill-white dark:fill-slate-900 stroke-sky-600/70" strokeWidth="1.4" />
              <text x="302" y="156" className="fill-slate-900 dark:fill-slate-100 text-[10.5px] font-display font-bold">
                Aquecedor 2 ({fmtNum(100 - config.heaters.split1_pct, 0)}%)
              </text>
              <text x="302" y="171" className="fill-sky-700 dark:fill-sky-400 text-[9px] font-mono">
                Vap: {fmtMassFlow(h2.steam_required_lb_per_hr, unitSys)} {uFlow}
              </text>
              <text x="302" y="185" className="fill-slate-500 text-[8.5px] font-mono">
                → {fmtTemp(h2.juice_out_temp_degF, unitSys)}{uTemp}
              </text>
              {/* Recombine */}
              <path d="M 456 72 L 496 72 L 496 122 L 542 122" fill="none" stroke="#047857" strokeWidth="2.8" className="pfd-flow-animated" markerEnd="url(#c-grn)" />
              <path d="M 456 168 L 496 168 L 496 122" fill="none" stroke="#047857" strokeWidth="2.4" />
            </g>
          ) : (
            <g>
              <path d="M 206 122 L 244 122" fill="none" stroke="#047857" strokeWidth="2.8" markerEnd="url(#c-grn)" />
              <rect x="250" y="88" width="118" height="68" rx="6" className="fill-white dark:fill-slate-900 stroke-sky-600/70" strokeWidth="1.4" />
              <text x="260" y="106" className="fill-slate-900 dark:fill-slate-100 text-[10.5px] font-display font-bold">
                Aquecedor 1
              </text>
              <text x="260" y="123" className="fill-sky-700 dark:fill-sky-400 text-[9px] font-mono">
                → {fmtTemp(h1.juice_out_temp_degF, unitSys)}{uTemp}
              </text>
              <text x="260" y="139" className="fill-slate-500 text-[8.5px] font-mono">
                Vap: {fmtMassFlow(h1.steam_required_lb_per_hr, unitSys)}
              </text>

              <path d="M 368 122 L 404 122" fill="none" stroke="#047857" strokeWidth="2.8" className="pfd-flow-animated" markerEnd="url(#c-grn)" />

              <rect x="410" y="88" width="118" height="68" rx="6" className="fill-white dark:fill-slate-900 stroke-sky-600/70" strokeWidth="1.4" />
              <text x="420" y="106" className="fill-slate-900 dark:fill-slate-100 text-[10.5px] font-display font-bold">
                Aquecedor 2
              </text>
              <text x="420" y="123" className="fill-sky-700 dark:fill-sky-400 text-[9px] font-mono">
                → {fmtTemp(h2.juice_out_temp_degF, unitSys)}{uTemp}
              </text>
              <text x="420" y="139" className="fill-slate-500 text-[8.5px] font-mono">
                Vap: {fmtMassFlow(h2.steam_required_lb_per_hr, unitSys)}
              </text>
              <path d="M 528 122 L 542 122" fill="none" stroke="#047857" strokeWidth="2.8" markerEnd="url(#c-grn)" />
            </g>
          )}

          {/* Steam Header feeding heaters */}
          <path d="M 372 18 L 372 38" fill="none" stroke="#0369A1" strokeWidth="2.2" markerEnd="url(#c-sky)" />
          <text x="372" y="14" textAnchor="middle" className="fill-sky-700 dark:fill-sky-400 text-[9.5px] font-mono font-semibold">
            Vapor Escape ({fmtPsig(config.heaters.fabrication_exhaust_psig, unitSys)} {unitPsig(unitSys)}) · Total {fmtMassFlow(plant.heaters.total_steam_lb_hr, unitSys)} {uFlow}
          </text>

          {/* Flash Tank */}
          <rect x="548" y="82" width="96" height="80" rx="14" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.4" />
          <text x="596" y="110" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[10.5px] font-display font-bold">
            Balão Flash
          </text>
          <text x="596" y="128" textAnchor="middle" className="fill-sky-700 dark:fill-sky-400 text-[9px] font-mono">
            Flash {fmtNum(plant.clar.flash_vapor_pct, 2)}%
          </text>
          <path d="M 596 82 L 596 36" fill="none" stroke="#0369A1" strokeWidth="1.8" strokeDasharray="4 3" markerEnd="url(#c-sky)" />
          <text x="596" y="28" textAnchor="middle" className="fill-sky-700 dark:fill-sky-400 text-[8.5px] font-mono">
            Vapor Flash
          </text>

          {/* Flash -> Clarifier */}
          <path d="M 644 122 L 700 122" fill="none" stroke="#047857" strokeWidth="2.8" className="pfd-flow-animated" markerEnd="url(#c-grn)" />

          {/* Clarifier */}
          <path d="M 706 78 L 844 78 L 844 136 L 775 166 L 706 136 Z" className="fill-white dark:fill-slate-900 stroke-emerald-700/70" strokeWidth="1.5" />
          <text x="775" y="104" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11px] font-display font-bold">
            Decantador
          </text>
          <text x="775" y="120" textAnchor="middle" className="fill-slate-500 text-[8.5px] font-mono">
            Polímero {fmtNum(config.clar.polymer_lb_per_ton_cane, 3)} lb/t
          </text>
          <text x="775" y="136" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[9px] font-mono font-semibold">
            Lodo {fmtNum(config.clar.clarifier_underflow_pct_cane, 0)}% cana
          </text>

          {/* Clarified Juice Out */}
          <path d="M 844 108 L 1060 108" fill="none" stroke="#047857" strokeWidth="3.2" className="pfd-flow-animated" markerEnd="url(#c-grn)" />
          <rect x="866" y="76" width="184" height="24" rx="4" className="fill-emerald-50 dark:fill-emerald-950 stroke-emerald-600/50" strokeWidth="1" />
          <text x="958" y="91" textAnchor="middle" className="fill-emerald-800 dark:fill-emerald-300 text-[9.5px] font-mono font-bold">
            CALDO CLARIFICADO: {fmtMassFlow(plant.clar.clarified_juice_stream.flow_lb_per_hr, unitSys)} {uFlow}
          </text>
          <text x="958" y="124" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[9px] font-mono">
            {fmtNum(plant.clar.clarified_juice_stream.brix, 2)}°Bx · Pur {fmtNum(plant.clar.clarified_juice_stream.purity, 2)}% · {fmtTemp(plant.clar.clarified_juice_stream.temp_deg_F, unitSys)}{uTemp}
          </text>

          {/* Mud -> Rotary Filter */}
          <path d="M 775 166 L 775 196" fill="none" stroke="#B45309" strokeWidth="2.2" markerEnd="url(#c-amb)" />
          <rect x="720" y="200" width="160" height="44" rx="6" className="fill-white dark:fill-slate-900 stroke-amber-700/60" strokeWidth="1.4" />
          <text x="800" y="218" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[10px] font-display font-bold">
            Filtro Rotativo a Vácuo
          </text>
          <text x="800" y="234" textAnchor="middle" className="fill-amber-800 dark:fill-amber-400 text-[8.5px] font-mono">
            Lavagem {fmtNum(config.clar.filter_wash_water_pct_on_cane, 1)}% cana
          </text>
          {/* Filter cake exit */}
          <path d="M 880 222 L 1054 222" fill="none" stroke="#B45309" strokeWidth="2.4" markerEnd="url(#c-amb)" />
          <text x="966" y="214" textAnchor="middle" className="fill-amber-800 dark:fill-amber-400 text-[9px] font-mono font-semibold">
            Torta: {fmtNum(config.clar.filter_cake_pct_on_cane, 1)}% · Pol {fmtNum(config.clar.filter_cake_pol_pct, 1)}%
          </text>
        </svg>
      </div>
    </div>
  );
};

/* ============================================================================
   3. MULTI-EFFECT EVAPORATION PFD + BRIX/TEMP/U PROFILE CHART
============================================================================ */
export const EvaporationPFD: React.FC<SectorPFDProps> = ({ config, plant, unitSys }) => {
  const firstSet = plant.evapSets[0];
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const effects: any[] = firstSet.evaporator_list;
  const n = effects.length;
  const uFlow = unitMassFlow(unitSys);
  const uTemp = unitTemp(unitSys);
  const uPsia = unitPsia(unitSys);
  const uU = unitU(unitSys);

  const svgW = Math.max(820, 220 + n * 165);
  const startX = 115;
  const stepX = Math.min(175, (svgW - 230) / n);

  // Chart calculations for Brix & Temp profile + U calc vs Dessin
  const maxBrix = Math.max(70, ...effects.map((e) => e.juice_side_out.brix));
  const maxU = Math.max(
    ...effects.map((e) => Math.max(cvU(e.heat_xfer_U, unitSys), cvU(e.dessin_U, unitSys))),
    1
  );

  return (
    <div className="space-y-4">
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
        <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900">
          <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            Fluxograma de Evaporação — {firstSet.name} ({n} Efeitos · Perfil Termodinâmico IAPWS-IF97)
          </span>
          <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
            Vapor 1º Ef.: {fmtMassFlow(firstSet.supply_steam.flow_lb_per_hr, unitSys)} {uFlow} · Sangria V1: {fmtMassFlow(plant.evapSummary.v1Demand, unitSys)} {uFlow}
          </span>
        </div>

        <div className="overflow-x-auto p-3 bg-slate-50/40 dark:bg-slate-950/60">
          <svg viewBox={`0 0 ${svgW} 290`} className="w-full min-w-[760px] h-auto select-none" role="img" aria-label="Fluxograma de evaporação múltiplo efeito">
            <defs>
              <marker id="e-sky" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M0 1.5 L9 5 L0 8.5 z" fill="#0369A1" />
              </marker>
              <marker id="e-grn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M0 1.5 L9 5 L0 8.5 z" fill="#047857" />
              </marker>
              <marker id="e-cyn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
                <path d="M0 1.5 L9 5 L0 8.5 z" fill="#0E7490" />
              </marker>
            </defs>

            {/* Exhaust steam into Effect 1 calandria */}
            <path d={`M 18 148 L ${startX - 4} 148`} fill="none" stroke="#0369A1" strokeWidth="3.2" className="pfd-flow-animated" markerEnd="url(#e-sky)" />
            <text x="18" y="132" className="fill-sky-700 dark:fill-sky-400 text-[9.5px] font-mono font-bold">
              VAPOR ESCAPE
            </text>
            <text x="18" y="164" className="fill-slate-600 dark:fill-slate-400 text-[9px] font-mono">
              {fmtMassFlow(firstSet.supply_steam.flow_lb_per_hr, unitSys)} {uFlow}
            </text>

            {/* Clarified Juice into Effect 1 */}
            <path d={`M 18 214 L ${startX - 4} 214`} fill="none" stroke="#047857" strokeWidth="2.8" markerEnd="url(#e-grn)" />
            <text x="18" y="202" className="fill-emerald-700 dark:fill-emerald-400 text-[9.5px] font-mono font-bold">
              CALDO CLARIF.
            </text>
            <text x="18" y="229" className="fill-slate-500 text-[9px] font-mono">
              {fmtNum(firstSet.juice_in.brix, 1)}°Bx
            </text>

            {/* Effects 1..N */}
            {effects.map((ef, i) => {
              const x = startX + i * stepX;
              const cx = x + 46;
              const nextX = startX + (i + 1) * stepX;
              const fillOpacity = 0.12 + (i / Math.max(n - 1, 1)) * 0.25;

              return (
                <g key={i}>
                  {/* Vapor dome -> next calandria OR condenser */}
                  {i < n - 1 ? (
                    <path
                      d={`M ${cx} 74 L ${cx} 46 L ${nextX - 18} 46 L ${nextX - 18} 148 L ${nextX - 4} 148`}
                      fill="none"
                      stroke="#0369A1"
                      strokeWidth="2.4"
                      className="pfd-flow-animated"
                      markerEnd="url(#e-sky)"
                    />
                  ) : (
                    <g>
                      <path
                        d={`M ${cx} 74 L ${cx} 46 L ${svgW - 86} 46 L ${svgW - 86} 102`}
                        fill="none"
                        stroke="#0E7490"
                        strokeWidth="2.4"
                        strokeDasharray="5 3"
                        markerEnd="url(#e-cyn)"
                      />
                      {/* Barometric Condenser */}
                      <rect x={svgW - 120} y="106" width="96" height="68" rx="10" className="fill-cyan-50/70 dark:fill-cyan-950/60 stroke-cyan-700" strokeWidth="1.4" />
                      <text x={svgW - 72} y="128" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[10px] font-display font-bold">
                        Condensador
                      </text>
                      <text x={svgW - 72} y="145" textAnchor="middle" className="fill-cyan-800 dark:fill-cyan-300 text-[9px] font-mono font-semibold">
                        Injeção: {fmtMassFlow(firstSet.condenser.injection_water_flow_lb_hr, unitSys)}
                      </text>
                      <text x={svgW - 72} y="160" textAnchor="middle" className="fill-slate-500 text-[8.5px] font-mono">
                        {fmtPsia(ef.vapor_pressure_psia, unitSys)} {uPsia}
                      </text>
                    </g>
                  )}

                  {/* V1 Bleed off Effect 1 */}
                  {i === 0 && ef.vapor_bleed.flow_lb_per_hr > 0 && (
                    <g>
                      <path d={`M ${cx + 26} 46 L ${cx + 26} 18`} fill="none" stroke="#0284C7" strokeWidth="2.4" strokeDasharray="5 3" markerEnd="url(#e-sky)" />
                      <text x={cx + 34} y="24" className="fill-sky-700 dark:fill-sky-400 text-[9.5px] font-mono font-bold">
                        Sangria V1 → Tachos: {fmtMassFlow(ef.vapor_bleed.flow_lb_per_hr, unitSys)} {uFlow}
                      </text>
                    </g>
                  )}

                  {/* Juice transfer to next effect or Syrup out */}
                  {i < n - 1 ? (
                    <path d={`M ${x + 92} 214 L ${nextX - 4} 214`} fill="none" stroke="#047857" strokeWidth="2.6" markerEnd="url(#e-grn)" />
                  ) : (
                    <g>
                      <path d={`M ${x + 92} 214 L ${svgW - 18} 214`} fill="none" stroke="#047857" strokeWidth="3.2" className="pfd-flow-animated" markerEnd="url(#e-grn)" />
                      <text x={svgW - 18} y="202" textAnchor="end" className="fill-emerald-800 dark:fill-emerald-300 text-[10px] font-mono font-bold">
                        XAROPE · {fmtNum(ef.juice_side_out.brix, 1)}°Bx
                      </text>
                      <text x={svgW - 18} y="229" textAnchor="end" className="fill-slate-600 dark:fill-slate-400 text-[9.5px] font-mono">
                        {fmtMassFlow(ef.juice_side_out.flow_lb_per_hr, unitSys)} {uFlow}
                      </text>
                    </g>
                  )}

                  {/* Evaporator Body (Roberts vessel) */}
                  <rect x={x} y="74" width="92" height="154" rx="14" className="fill-white dark:fill-slate-900 stroke-slate-400 dark:stroke-slate-600" strokeWidth="1.5" />
                  {/* Calandria liquid zone */}
                  <rect x={x + 2} y="138" width="88" height="88" rx="12" fill="#047857" fillOpacity={fillOpacity} />
                  <line x1={x} y1="138" x2={x + 92} y2="138" stroke="#0369A1" strokeWidth="1.4" strokeDasharray="3 2" />
                  <line x1={x} y1="194" x2={x + 92} y2="194" stroke="#0369A1" strokeWidth="1.4" strokeDasharray="3 2" />

                  <text x={cx} y="96" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11.5px] font-display font-bold">
                    Efeito {i + 1}
                  </text>
                  <text x={cx} y="114" textAnchor="middle" className="fill-sky-700 dark:fill-sky-400 text-[9px] font-mono font-semibold">
                    P: {fmtPsia(ef.vapor_pressure_psia, unitSys)} {uPsia}
                  </text>
                  <text x={cx} y="128" textAnchor="middle" className="fill-slate-500 text-[8.5px] font-mono">
                    T cal: {fmtTemp(ef.calandria_side.sat_temp_deg_F, unitSys)}{uTemp}
                  </text>

                  <text x={cx} y="162" textAnchor="middle" className="fill-emerald-900 dark:fill-emerald-200 text-[12px] font-mono font-bold">
                    {fmtNum(ef.juice_side_out.brix, 1)}°Bx
                  </text>
                  <text x={cx} y="179" textAnchor="middle" className="fill-slate-700 dark:fill-slate-300 text-[8.5px] font-mono">
                    U: {fmtU(ef.heat_xfer_U, unitSys)}
                  </text>
                  <text x={cx} y="213" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[8.5px] font-mono">
                    {fmtMassFlow(ef.juice_side_out.flow_lb_per_hr, unitSys)} {uFlow}
                  </text>

                  {/* Condensate drain underneath */}
                  <path d={`M ${cx} 228 L ${cx} 254`} fill="none" stroke="#0E7490" strokeWidth="1.6" markerEnd="url(#e-cyn)" />
                  <text x={cx} y="268" textAnchor="middle" className="fill-cyan-800 dark:fill-cyan-400 text-[8.5px] font-mono">
                    {i === 0 ? 'Cond. Limpo' : 'Cond. Sujo'}
                  </text>
                </g>
              );
            })}
          </svg>
        </div>
      </div>

      {/* Dual Engineering Profile Charts: Brix/Temp & U_calc vs U_Dessin */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
        {/* Brix & Calandria Temperature Profile */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Perfil de Concentração (°Bx) e Temperatura de Calandra ({uTemp})
            </h3>
            <span className="text-[11px] font-mono text-slate-500">
              Alvo: {fmtNum(config.evap.target_brix_out, 1)}°Bx
            </span>
          </div>
          <svg viewBox="0 0 460 175" className="w-full h-auto" role="img" aria-label="Gráfico de perfil de Brix e temperatura nos efeitos">
            {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
              const y = 140 - t * 115;
              return (
                <g key={idx}>
                  <line x1="42" y1={y} x2="418" y2={y} stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeWidth="1" />
                  <text x="36" y={y + 3} textAnchor="end" className="fill-slate-400 text-[9px] font-mono">
                    {Math.round(t * maxBrix)}°
                  </text>
                </g>
              );
            })}
            {/* Brix bars */}
            {effects.map((ef, i) => {
              const x = 64 + (i * 330) / Math.max(n, 1);
              const bw = Math.min(48, 220 / n);
              const bh = (ef.juice_side_out.brix / maxBrix) * 115;
              return (
                <g key={i}>
                  <rect x={x} y={140 - bh} width={bw} height={bh} rx="3" className="fill-emerald-600/80 dark:fill-emerald-500/70" />
                  <text x={x + bw / 2} y={140 - bh - 5} textAnchor="middle" className="fill-emerald-800 dark:fill-emerald-300 text-[9.5px] font-mono font-semibold">
                    {fmtNum(ef.juice_side_out.brix, 1)}
                  </text>
                  <text x={x + bw / 2} y="158" textAnchor="middle" className="fill-slate-500 text-[9.5px] font-mono">
                    Ef. {i + 1}
                  </text>
                </g>
              );
            })}
            {/* Calandria Temperature line */}
            {(() => {
              const temps = effects.map((e) => cvTemp(e.calandria_side.sat_temp_deg_F, unitSys));
              const maxT = Math.max(...temps, 1) * 1.1;
              const bw = Math.min(48, 220 / n);
              const pts = temps.map((t, i) => {
                const x = 64 + (i * 330) / Math.max(n, 1) + bw / 2;
                const y = 140 - (t / maxT) * 110;
                return `${x},${y}`;
              });
              return (
                <g>
                  <polyline points={pts.join(' ')} fill="none" stroke="#0369A1" strokeWidth="2.2" />
                  {temps.map((t, i) => {
                    const x = 64 + (i * 330) / Math.max(n, 1) + bw / 2;
                    const y = 140 - (t / maxT) * 110;
                    return (
                      <g key={i}>
                        <circle cx={x} cy={y} r="3.5" fill="#0369A1" />
                        <text x={x} y={y - 8} textAnchor="middle" className="fill-sky-700 dark:fill-sky-300 text-[9px] font-mono font-semibold">
                          {fmtNum(t, 0)}{uTemp}
                        </text>
                      </g>
                    );
                  })}
                </g>
              );
            })()}
          </svg>
        </div>

        {/* U Calculated vs U Dessin */}
        <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
          <div className="flex items-center justify-between mb-2">
            <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
              Coeficiente Global U Calculado vs Referência Dessin ({uU})
            </h3>
            <span className="text-[11px] font-mono text-slate-500">
              Razão média: {fmtNum(firstSet.U_ratio_avg, 3)}
            </span>
          </div>
          <svg viewBox="0 0 460 175" className="w-full h-auto" role="img" aria-label="Comparação entre U calculado e U Dessin">
            {[0, 0.25, 0.5, 0.75, 1].map((t, idx) => {
              const y = 140 - t * 115;
              return (
                <g key={idx}>
                  <line x1="48" y1={y} x2="430" y2={y} stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeWidth="1" />
                  <text x="42" y={y + 3} textAnchor="end" className="fill-slate-400 text-[9px] font-mono">
                    {Math.round(t * maxU)}
                  </text>
                </g>
              );
            })}
            {effects.map((ef, i) => {
              const x = 70 + (i * 340) / Math.max(n, 1);
              const uCalc = cvU(ef.heat_xfer_U, unitSys);
              const uDes = cvU(ef.dessin_U, unitSys);
              const hCalc = (uCalc / maxU) * 115;
              const hDes = (uDes / maxU) * 115;
              return (
                <g key={i}>
                  <rect x={x} y={140 - hCalc} width="22" height={hCalc} rx="2" className="fill-sky-600" />
                  <rect x={x + 26} y={140 - hDes} width="22" height={hDes} rx="2" className="fill-slate-300 dark:fill-slate-600" />
                  <text x={x + 24} y="158" textAnchor="middle" className="fill-slate-500 text-[9.5px] font-mono">
                    Ef. {i + 1}
                  </text>
                </g>
              );
            })}
            <rect x="290" y="6" width="10" height="10" rx="2" className="fill-sky-600" />
            <text x="304" y="14" className="fill-slate-600 dark:fill-slate-300 text-[9.5px] font-mono">U Calc</text>
            <rect x="358" y="6" width="10" height="10" rx="2" className="fill-slate-300 dark:fill-slate-600" />
            <text x="372" y="14" className="fill-slate-600 dark:fill-slate-300 text-[9.5px] font-mono">U Dessin</text>
          </svg>
        </div>
      </div>
    </div>
  );
};

/* ============================================================================
   4. PAN FLOOR PFD (Adapts dynamically to all 4 Boiling Schemes)
============================================================================ */
export const PanFloorPFD: React.FC<SectorPFDProps> = ({ config, plant, unitSys }) => {
  const uFlow = unitMassFlow(unitSys);
  const pf = plant.panFloor;
  const pans = plant.panStations.pans;
  const cens = plant.panStations.centrifugals;
  const raw = pf.total_raw_sugar;
  const mol = pf._final_molasses_out || pf.C_centrifugals.molasses_stream;
  const schemeMeta = PAN_SCHEME_META[config.pan.scheme];

  const svgW = Math.max(920, 200 + pans.length * 168);
  const startX = 110;
  const stepX = (svgW - 220) / pans.length;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
      <div className="px-4 py-2.5 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-2 bg-slate-50/70 dark:bg-slate-900">
        <span className="text-xs font-semibold text-slate-800 dark:text-slate-200">
          Fluxograma de Cozimento &amp; Centrifugação — {schemeMeta.label}
        </span>
        <span className="text-xs font-mono text-slate-500 dark:text-slate-400">
          Xarope: {fmtMassFlow(pf.syrup.flow_lb_per_hr, unitSys)} {uFlow} → Açúcar: {fmtMassFlow(raw.flow_lb_per_hr, unitSys)} {uFlow}
        </span>
      </div>

      <div className="overflow-x-auto p-3 bg-slate-50/40 dark:bg-slate-950/60">
        <svg viewBox={`0 0 ${svgW} 310`} className="w-full min-w-[780px] h-auto select-none" role="img" aria-label="Fluxograma do setor de cozimento e centrífugas">
          <defs>
            <marker id="p-grn" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 1.5 L9 5 L0 8.5 z" fill="#047857" />
            </marker>
            <marker id="p-amb" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 1.5 L9 5 L0 8.5 z" fill="#B45309" />
            </marker>
            <marker id="p-sky" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto">
              <path d="M0 1.5 L9 5 L0 8.5 z" fill="#0369A1" />
            </marker>
          </defs>

          {/* Syrup Main Header along top */}
          <path d={`M 16 32 L ${startX + (pans.length - 1) * stepX + 60} 32`} fill="none" stroke="#047857" strokeWidth="3" className="pfd-flow-animated" />
          <text x="16" y="22" className="fill-emerald-800 dark:fill-emerald-300 text-[10px] font-mono font-bold">
            XAROPE ({fmtNum(pf.syrup.brix, 1)}°Bx · {fmtMassFlow(pf.syrup.flow_lb_per_hr, unitSys)} {uFlow})
          </text>

          {/* Pans row */}
          {pans.map((pan, i) => {
            const x = startX + i * stepX;
            const cx = x + 62;
            const isC = pan.name.includes('C');
            const isGrain = pan.name.includes('Grão');
            return (
              <g key={pan.name}>
                {/* Feed drop from syrup header */}
                <path d={`M ${cx} 32 L ${cx} 68`} fill="none" stroke="#047857" strokeWidth="2" markerEnd="url(#p-grn)" />

                {/* Pan Body */}
                <rect x={x} y="72" width="124" height="92" rx="8" className="fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700" strokeWidth="1.4" />
                <text x={cx} y="90" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[11px] font-display font-bold">
                  {pan.name}
                </text>
                <text x={cx} y="108" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[10px] font-mono font-semibold">
                  {fmtMassFlow(pan.massecuite_flow_lb_hr, unitSys)} {uFlow}
                </text>
                <text x={cx} y="124" textAnchor="middle" className="fill-slate-500 text-[9px] font-mono">
                  {fmtNum(pan.masse_brix, 1)}°Bx · LM {fmtNum(pan.ml_purity, 1)}%
                </text>
                <text x={cx} y="140" textAnchor="middle" className="fill-sky-700 dark:fill-sky-400 text-[9px] font-mono font-semibold">
                  {STEAM_TYPE_LABELS[pan.steam_type]}: {fmtMassFlow(pan.steam_flow_lb_hr, unitSys)}
                </text>
                <text x={cx} y="155" textAnchor="middle" className="fill-slate-400 text-[8.5px] font-mono">
                  Vácuo: {fmtPsia(pan.massecuite.vapor_pressure_psia, unitSys)} {unitPsia(unitSys)}
                </text>

                {/* Flow down to Centrifugal or Crystallizer -> Centrifugal */}
                {isGrain ? (
                  <g>
                    <path d={`M ${cx} 164 L ${cx} 202 L ${cx + stepX} 202 L ${cx + stepX} 170`} fill="none" stroke="#B45309" strokeWidth="1.8" strokeDasharray="4 3" markerEnd="url(#p-amb)" />
                    <text x={cx + stepX / 2} y="196" textAnchor="middle" className="fill-amber-700 dark:fill-amber-400 text-[8.5px] font-mono">
                      Pé de Grão → C
                    </text>
                  </g>
                ) : (
                  <path d={`M ${cx} 164 L ${cx} 202`} fill="none" stroke={isC ? '#B45309' : '#047857'} strokeWidth="2.2" markerEnd={isC ? 'url(#p-amb)' : 'url(#p-grn)'} />
                )}
              </g>
            );
          })}

          {/* Centrifugals Row */}
          {cens.map(([label, cen], idx) => {
            // Align centrifugals beneath non-grain pans
            const nonGrainIndices = pans.map((p, i) => (p.name.includes('Grão') ? -1 : i)).filter((i) => i >= 0);
            const panIdx = nonGrainIndices[idx] ?? idx;
            const x = startX + panIdx * stepX;
            const cx = x + 62;
            const isC = /\bC$/.test(label.trim());
            return (
              <g key={label}>
                <rect
                  x={x}
                  y="206"
                  width="124"
                  height="74"
                  rx="8"
                  className={`fill-white dark:fill-slate-900 ${isC ? 'stroke-amber-600/60' : 'stroke-emerald-600/60'}`}
                  strokeWidth="1.4"
                />
                <text x={cx} y="224" textAnchor="middle" className="fill-slate-900 dark:fill-slate-100 text-[10.5px] font-display font-bold">
                  {label}
                </text>
                <text x={cx} y="241" textAnchor="middle" className="fill-emerald-700 dark:fill-emerald-400 text-[9.5px] font-mono font-semibold">
                  Aç: {fmtMassFlow(cen.sugar_wet_lb_hr, unitSys)} ({fmtNum(cen.sugar_purity, 1)}%)
                </text>
                <text x={cx} y="257" textAnchor="middle" className="fill-amber-800 dark:fill-amber-400 text-[9px] font-mono">
                  Mel: {fmtMassFlow(cen.molasses_flow_lb_hr, unitSys)} ({fmtNum(cen.molasses_purity, 1)}%)
                </text>
                <text x={cx} y="272" textAnchor="middle" className="fill-slate-500 text-[8.5px] font-mono">
                  {isC ? 'Crist. + Reaq. → Magma' : `Água Lav.: ${fmtMassFlow(cen.wash_water_lb_hr, unitSys)}`}
                </text>
              </g>
            );
          })}

          {/* Output summary banner at bottom right */}
          <text x={svgW - 18} y="298" textAnchor="end" className="fill-emerald-800 dark:fill-emerald-300 text-[10px] font-mono font-bold">
            PRODUTO FINAL: Açúcar Bruto {fmtMassFlow(raw.flow_lb_per_hr, unitSys)} {uFlow} ({fmtNum(raw.purity, 2)}%) · Melaço Final {fmtMassFlow(mol.flow_lb_per_hr, unitSys)} {uFlow} ({fmtNum(mol.purity, 1)}%)
          </text>
        </svg>
      </div>
    </div>
  );
};

/* ============================================================================
   5. STEAM, TURBINES & BOILER COGENERATION CHART + PFD
============================================================================ */
export const SteamBalanceVisual: React.FC<SectorPFDProps> = ({ config, plant, unitSys }) => {
  const uFlow = unitMassFlow(unitSys);
  const e = plant.exhaust;
  const ss = plant.steamSummary;

  const demands = [
    { label: 'Evaporadores', val: e.exhaust_for_evaporators, color: 'bg-sky-600' },
    { label: 'Cozimento (Tachos)', val: e.exhaust_for_pans, color: 'bg-emerald-600' },
    { label: 'Aquecedores de Caldo', val: e.exhaust_for_heaters, color: 'bg-cyan-600' },
    { label: 'Desaerador', val: e.exhaust_for_da, color: 'bg-indigo-500' },
    { label: 'Perdas de Rede', val: e.exh_losses, color: 'bg-slate-400' },
  ];

  const totalDem = Math.max(e.total_exhaust_required, 1);
  const maxBar = Math.max(
    e.total_exhaust_required,
    ss.exhaust_available,
    ss.live_steam_total_lb_hr,
    plant.boiler.steam_availabe_lb_hr,
    config.boiler.capacity,
    1
  );

  const compBars = [
    { label: 'Capacidade Nominal Caldeira', val: config.boiler.capacity, tone: 'bg-slate-300 dark:bg-slate-700' },
    { label: 'Vapor Gerável pelo Bagaço', val: plant.boiler.steam_availabe_lb_hr, tone: 'bg-amber-600' },
    { label: 'Demanda Vapor Vivo (Turbinas + Jatos)', val: ss.live_steam_total_lb_hr, tone: 'bg-rose-600' },
    { label: 'Escape Disponível (Turbinas)', val: ss.exhaust_available, tone: 'bg-sky-600' },
    { label: 'Escape Requerido (Processo + Perdas)', val: e.total_exhaust_required, tone: 'bg-emerald-600' },
  ];

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-4">
      {/* Stacked Exhaust Demand Breakdown */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-col justify-between gap-4">
        <div>
          <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            Distribuição de Consumo no Coletor de Vapor de Escape
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Total requerido: <span className="font-mono font-semibold text-slate-800 dark:text-slate-200">{fmtMassFlow(e.total_exhaust_required, unitSys)} {uFlow}</span>
          </p>
        </div>

        {/* Stacked proportional bar */}
        <div className="w-full h-7 rounded-md overflow-hidden flex bg-slate-100 dark:bg-slate-800">
          {demands.map((d) => {
            const pct = (d.val / totalDem) * 100;
            if (pct <= 0) return null;
            return (
              <div
                key={d.label}
                style={{ width: `${pct}%` }}
                className={`${d.color} h-full transition-all duration-200`}
                title={`${d.label}: ${fmtMassFlow(d.val, unitSys)} ${uFlow} (${pct.toFixed(1)}%)`}
              />
            );
          })}
        </div>

        <div className="space-y-2">
          {demands.map((d) => {
            const pct = (d.val / totalDem) * 100;
            return (
              <div key={d.label} className="flex items-center justify-between text-xs gap-2">
                <div className="flex items-center gap-2 min-w-0">
                  <span className={`w-2.5 h-2.5 rounded-xs shrink-0 ${d.color}`} aria-hidden="true" />
                  <span className="text-slate-700 dark:text-slate-300 truncate">{d.label}</span>
                </div>
                <div className="font-mono tabular-nums text-slate-800 dark:text-slate-200 shrink-0">
                  {fmtMassFlow(d.val, unitSys)} {uFlow}{' '}
                  <span className="text-slate-400">({pct.toFixed(1)}%)</span>
                </div>
              </div>
            );
          })}
        </div>
      </div>

      {/* Supply vs Demand Comparison */}
      <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 flex flex-col justify-between gap-3">
        <div>
          <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
            Comparativo Energético: Geração × Demanda de Vapor ({uFlow})
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            {ss.makeup_steam > 0
              ? `Válvula redutora (Make-up): +${fmtMassFlow(ss.makeup_steam, unitSys)} ${uFlow}`
              : `Excedente de escape disponível: +${fmtMassFlow(ss.excess_exhaust, unitSys)} ${uFlow}`}
          </p>
        </div>

        <div className="space-y-3">
          {compBars.map((b) => {
            const w = Math.min(100, (cvMassFlow(b.val, unitSys) / cvMassFlow(maxBar, unitSys)) * 100);
            return (
              <div key={b.label} className="space-y-1">
                <div className="flex items-center justify-between text-xs gap-2">
                  <span className="text-slate-700 dark:text-slate-300 truncate">{b.label}</span>
                  <span className="font-mono tabular-nums font-semibold text-slate-900 dark:text-slate-100 shrink-0">
                    {fmtMassFlow(b.val, unitSys)} {uFlow}
                  </span>
                </div>
                <div className="w-full h-2.5 bg-slate-100 dark:bg-slate-800 rounded-xs overflow-hidden">
                  <div className={`h-full ${b.tone} rounded-xs transition-all duration-200`} style={{ width: `${w}%` }} />
                </div>
              </div>
            );
          })}
        </div>
      </div>
    </div>
  );
};
