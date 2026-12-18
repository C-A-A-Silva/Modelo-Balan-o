import React, { useState } from 'react';
import type { PlantConfig, PlantResult, UnitSystem } from '../../engine/types';
import {
  fmtMassFlow,
  fmtNum,
  fmtPsig,
  fmtTemp,
  fmtTpd,
  unitMassFlow,
  unitPsig,
  unitTemp,
  unitTpd,
} from '../../engine/units';

export type SectorTarget =
  | 'mill'
  | 'clarHeat'
  | 'evap'
  | 'pan'
  | 'steamTurbines'
  | 'coolingCondensate';

type CircuitFilter = 'all' | 'process' | 'steam' | 'water';

interface MasterPlantPFDProps {
  config: PlantConfig;
  plant: PlantResult;
  unitSys: UnitSystem;
  onSelectSector: (sector: SectorTarget) => void;
}

export const MasterPlantPFD: React.FC<MasterPlantPFDProps> = ({
  config,
  plant,
  unitSys,
  onSelectSector,
}) => {
  const [circuit, setCircuit] = useState<CircuitFilter>('all');
  const [hovered, setHovered] = useState<SectorTarget | null>(null);

  const uFlow = unitMassFlow(unitSys);
  const uTemp = unitTemp(unitSys);
  const uPsig = unitPsig(unitSys);
  const uTpd = unitTpd(unitSys);

  const raw = plant.panFloor.total_raw_sugar;
  const mol = plant.panFloor._final_molasses_out || plant.panFloor.C_centrifugals.molasses_stream;

  const opProcess = circuit === 'all' || circuit === 'process' ? 1 : 0.16;
  const opSteam = circuit === 'all' || circuit === 'steam' ? 1 : 0.16;
  const opWater = circuit === 'all' || circuit === 'water' ? 1 : 0.16;

  const isMakeup = plant.steamSummary.makeup_steam > 0;
  const boilerCapPct =
    config.boiler.capacity > 0
      ? (plant.boiler.steam_availabe_lb_hr / config.boiler.capacity) * 100
      : 0;

  return (
    <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden">
      {/* PFD Engineering Toolbar */}
      <div className="px-4 py-3 border-b border-slate-200 dark:border-slate-800 flex flex-wrap items-center justify-between gap-3 bg-slate-50/70 dark:bg-slate-900">
        <div>
          <h2 className="text-sm font-display font-bold text-slate-900 dark:text-slate-100">
            Fluxograma de Processo Integrado (PFD Geral da Usina)
          </h2>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Clique em qualquer equipamento para inspecionar parâmetros, fluxograma setorial e balanço detalhado.
          </p>
        </div>

        {/* Interactive Circuit Layer Filter */}
        <div
          className="flex items-center gap-1 p-1 bg-slate-200/70 dark:bg-slate-800 rounded-md overflow-x-auto max-w-full"
          role="group"
          aria-label="Destacar circuito no fluxograma"
        >
          {(
            [
              ['all', 'Todos Circuitos'],
              ['process', 'Cana & Açúcar'],
              ['steam', 'Vapor & Cogeração'],
              ['water', 'Água & Condensado'],
            ] as [CircuitFilter, string][]
          ).map(([id, label]) => (
            <button
              key={id}
              type="button"
              onClick={() => setCircuit(id)}
              className={`px-2.5 py-1 text-xs font-medium rounded transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                circuit === id
                  ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-200'
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Main SVG PFD Canvas — generous 1420x590 viewBox prevents any text collision */}
      <div className="w-full overflow-x-auto bg-slate-50/40 dark:bg-slate-950/60 p-3">
        <svg
          viewBox="0 0 1420 595"
          className="w-full min-w-[980px] h-auto select-none"
          role="img"
          aria-label="Fluxograma de processo completo da usina de açúcar de cana com vazões e temperaturas em tempo real"
        >
          <defs>
            <pattern id="pfd-grid" width="24" height="24" patternUnits="userSpaceOnUse">
              <path
                d="M 24 0 L 0 0 0 24"
                fill="none"
                stroke="currentColor"
                className="text-slate-200/70 dark:text-slate-800/50"
                strokeWidth="0.6"
              />
            </pattern>
            <marker id="arr-process" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#047857" />
            </marker>
            <marker id="arr-biomass" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#B45309" />
            </marker>
            <marker id="arr-live" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#BE123C" />
            </marker>
            <marker id="arr-exhaust" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#0369A1" />
            </marker>
            <marker id="arr-v1" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#0284C7" />
            </marker>
            <marker id="arr-water" viewBox="0 0 10 10" refX="8" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
              <path d="M 0 1.5 L 9 5 L 0 8.5 z" fill="#0E7490" />
            </marker>
          </defs>

          <rect x="0" y="0" width="1420" height="595" fill="url(#pfd-grid)" rx="6" />

          {/* ZONE BOUNDARIES */}
          <rect x="16" y="14" width="1388" height="242" rx="6" fill="none" stroke="currentColor" className="text-slate-300/80 dark:text-slate-800" strokeDasharray="4 4" />
          <text x="30" y="33" className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono font-semibold">
            ÁREA 100–400 · EXTRAÇÃO, TRATAMENTO DE CALDO, EVAPORAÇÃO E FABRICAÇÃO DE AÇÚCAR
          </text>

          <rect x="16" y="274" width="1388" height="306" rx="6" fill="none" stroke="currentColor" className="text-slate-300/80 dark:text-slate-800" strokeDasharray="4 4" />
          <text x="84" y="293" className="fill-slate-400 dark:fill-slate-500 text-[10px] font-mono font-semibold">
            ÁREA 500–800 · GERAÇÃO DE VAPOR, COGERAÇÃO, CONDENSADORES, TORRES E BALANÇO DE CONDENSADOS
          </text>

          {/* =================================================================
              FLOW LINES (1. Process, 2. Steam, 3. Water/Condensate)
          ================================================================= */}

          {/* 1. PROCESS CIRCUIT */}
          <g style={{ opacity: opProcess, transition: 'opacity 180ms ease' }}>
            {/* Cane Input (left margin 26..158 -> Mill at x=166) */}
            <path d="M 28 118 L 158 118" fill="none" stroke="#B45309" strokeWidth="3.5" markerEnd="url(#arr-biomass)" />
            <text x="28" y="96" className="fill-amber-800 dark:fill-amber-400 text-[10px] font-mono font-bold">
              CANA
            </text>
            <text x="28" y="110" className="fill-amber-800 dark:fill-amber-400 text-[10px] font-mono font-semibold">
              {fmtTpd(plant.mill.cane_tpd, unitSys)} {uTpd}
            </text>
            <text x="28" y="135" className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono">
              Pol {fmtNum(config.mill.cane_pol_pct, 1)}% · Fibra {fmtNum(config.mill.cane_fiber_pct, 1)}%
            </text>

            {/* Mixed Juice: Mill (334) -> Clar/Heat (458) */}
            <path d="M 334 118 L 452 118" fill="none" stroke="#047857" strokeWidth="3" className="pfd-flow-animated" markerEnd="url(#arr-process)" />
            <rect x="348" y="88" width="90" height="22" rx="3" className="fill-white dark:fill-slate-900 stroke-emerald-600/40" strokeWidth="1" />
            <text x="393" y="102" textAnchor="middle" className="fill-emerald-800 dark:fill-emerald-300 text-[9.5px] font-mono font-semibold">
              {fmtMassFlow(plant.mill.mixed_juice_stream.flow_lb_per_hr, unitSys)} {uFlow}
            </text>
            <text x="393" y="134" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[9px] font-mono">
              Caldo Misto
            </text>
            <text x="393" y="146" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono">
              {fmtNum(plant.mill.mixed_juice_stream.brix, 1)}°Bx
            </text>

            {/* Clarified Juice: Clar/Heat (646) -> Evap (770) */}
            <path d="M 646 118 L 764 118" fill="none" stroke="#047857" strokeWidth="3" className="pfd-flow-animated" markerEnd="url(#arr-process)" />
            <rect x="660" y="88" width="90" height="22" rx="3" className="fill-white dark:fill-slate-900 stroke-emerald-600/40" strokeWidth="1" />
            <text x="705" y="102" textAnchor="middle" className="fill-emerald-800 dark:fill-emerald-300 text-[9.5px] font-mono font-semibold">
              {fmtMassFlow(plant.clar.clarified_juice_stream.flow_lb_per_hr, unitSys)} {uFlow}
            </text>
            <text x="705" y="134" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[9px] font-mono">
              Clarificado
            </text>
            <text x="705" y="146" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono">
              {fmtTemp(plant.clar.clarified_juice_stream.temp_deg_F, unitSys)}{uTemp}
            </text>

            {/* Filter cake out from left side of Clar (x=496) so it never crosses exhaust line (x=586) */}
            <path d="M 496 186 L 496 238" fill="none" stroke="#B45309" strokeWidth="1.8" strokeDasharray="3 3" markerEnd="url(#arr-biomass)" />
            <rect x="424" y="210" width="136" height="19" rx="3" className="fill-white dark:fill-slate-900 stroke-amber-600/30" strokeWidth="1" />
            <text x="492" y="222" textAnchor="middle" className="fill-amber-800 dark:fill-amber-400 text-[9px] font-mono font-medium">
              Torta ({fmtNum(config.clar.filter_cake_pct_on_cane, 1)}% cana)
            </text>

            {/* Syrup: Evap (960) -> Pan Floor (1076) */}
            <path d="M 960 118 L 1070 118" fill="none" stroke="#047857" strokeWidth="3" className="pfd-flow-animated" markerEnd="url(#arr-process)" />
            <rect x="970" y="88" width="90" height="22" rx="3" className="fill-white dark:fill-slate-900 stroke-emerald-600/40" strokeWidth="1" />
            <text x="1015" y="102" textAnchor="middle" className="fill-emerald-800 dark:fill-emerald-300 text-[9.5px] font-mono font-semibold">
              {fmtMassFlow(plant.evapSummary.totalSyrupOut, unitSys)} {uFlow}
            </text>
            <text x="1015" y="134" textAnchor="middle" className="fill-slate-600 dark:fill-slate-400 text-[9px] font-mono">
              Xarope
            </text>
            <text x="1015" y="146" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono">
              {fmtNum(plant.evapSummary.avgSyrupBrix, 1)}°Bx
            </text>

            {/* Raw Sugar Output (Pan ends at 1248 -> right margin 1248..1400) */}
            <path d="M 1248 98 L 1392 98" fill="none" stroke="#047857" strokeWidth="3.2" markerEnd="url(#arr-process)" />
            <text x="1394" y="88" textAnchor="end" className="fill-emerald-800 dark:fill-emerald-300 text-[10px] font-mono font-bold">
              AÇÚCAR BRUTO
            </text>
            <text x="1394" y="114" textAnchor="end" className="fill-emerald-700 dark:fill-emerald-400 text-[10px] font-mono font-semibold">
              {fmtMassFlow(raw.flow_lb_per_hr, unitSys)} {uFlow} ({fmtNum(raw.purity, 2)}%)
            </text>

            {/* Final Molasses Output */}
            <path d="M 1248 152 L 1392 152" fill="none" stroke="#B45309" strokeWidth="2.4" markerEnd="url(#arr-biomass)" />
            <text x="1394" y="142" textAnchor="end" className="fill-amber-800 dark:fill-amber-400 text-[9.5px] font-mono font-semibold">
              MELAÇO FINAL
            </text>
            <text x="1394" y="167" textAnchor="end" className="fill-slate-600 dark:fill-slate-400 text-[9.5px] font-mono">
              {fmtMassFlow(mol.flow_lb_per_hr, unitSys)} {uFlow} ({fmtNum(mol.purity, 1)}%)
            </text>

            {/* Bagasse: Mill (x=250) -> Boiler (x=250) */}
            <path d="M 250 186 L 250 344" fill="none" stroke="#B45309" strokeWidth="3.5" className="pfd-flow-slow" markerEnd="url(#arr-biomass)" />
            <rect x="174" y="218" width="152" height="22" rx="3" className="fill-white dark:fill-slate-900 stroke-amber-600/40" strokeWidth="1" />
            <text x="250" y="232" textAnchor="middle" className="fill-amber-800 dark:fill-amber-400 text-[9.5px] font-mono font-semibold">
              Bagaço: {fmtMassFlow(plant.mill.bagasse_stream.flowrate_lb_hr, unitSys)} {uFlow}
            </text>
          </g>

          {/* 2. STEAM & COGENERATION CIRCUIT */}
          <g style={{ opacity: opSteam, transition: 'opacity 180ms ease' }}>
            {/* Live Steam: Boiler (340) -> Turbines (486) */}
            <path d="M 340 412 L 478 412" fill="none" stroke="#BE123C" strokeWidth="3.5" className="pfd-flow-animated" markerEnd="url(#arr-live)" />
            <rect x="360" y="382" width="102" height="22" rx="3" className="fill-white dark:fill-slate-900 stroke-rose-600/40" strokeWidth="1" />
            <text x="411" y="396" textAnchor="middle" className="fill-rose-700 dark:fill-rose-400 text-[9.5px] font-mono font-semibold">
              {fmtMassFlow(plant.steamSummary.live_steam_total_lb_hr, unitSys)} {uFlow}
            </text>
            <text x="411" y="428" textAnchor="middle" className="fill-rose-700 dark:fill-rose-400 text-[9px] font-mono font-semibold">
              Vapor Vivo
            </text>
            <text x="411" y="440" textAnchor="middle" className="fill-slate-500 dark:fill-slate-400 text-[9px] font-mono">
              {fmtPsig(config.boiler.pressure_psig, unitSys)} {uPsig}
            </text>

            {/* Exhaust Header Spine (y=316) from Turbines across to Heaters, Evap, Pans, Deaerator */}
            <path d="M 586 350 L 586 316 L 1146 316" fill="none" stroke="#0369A1" strokeWidth="3" className="pfd-flow-animated" />
            {/* Exhaust branch to Heaters/Clar (x=586) */}
            <path d="M 586 316 L 586 192" fill="none" stroke="#0369A1" strokeWidth="2.2" markerEnd="url(#arr-exhaust)" />
            {/* Exhaust branch to Evaporator 1st effect (x=835) */}
            <path d="M 835 316 L 835 192" fill="none" stroke="#0369A1" strokeWidth="2.6" markerEnd="url(#arr-exhaust)" />
            {/* Exhaust branch to Pans (x=1146) */}
            <path d="M 1146 316 L 1146 192" fill="none" stroke="#0369A1" strokeWidth="2.2" markerEnd="url(#arr-exhaust)" />
            {/* Exhaust branch to Deaerator (routed at x=468 clear of Vapor Vivo callout) */}
            <path d="M 586 316 L 468 316 L 468 504 L 346 504" fill="none" stroke="#0369A1" strokeWidth="1.8" strokeDasharray="4 3" markerEnd="url(#arr-exhaust)" />

            {/* Exhaust Header Callout */}
            <rect x="616" y="304" width="194" height="24" rx="3" className="fill-sky-50 dark:fill-sky-950 stroke-sky-600/60" strokeWidth="1" />
            <text x="713" y="319" textAnchor="middle" className="fill-sky-800 dark:fill-sky-300 text-[9.5px] font-mono font-semibold">
              COLETOR ESCAPE · {fmtMassFlow(plant.exhaust.total_exhaust_required, unitSys)} {uFlow}
            </text>
            {isMakeup && (
              <text x="713" y="340" textAnchor="middle" className="fill-amber-700 dark:fill-amber-400 text-[9px] font-mono font-semibold">
                PRV Make-up ativa: +{fmtMassFlow(plant.steamSummary.makeup_steam, unitSys)} {uFlow}
              </text>
            )}

            {/* V1 Bleed: Evap -> Pan Floor (top arc) */}
            {plant.evapSummary.v1Demand > 0 && (
              <>
                <path
                  d="M 870 66 L 870 46 L 1158 46 L 1158 60"
                  fill="none"
                  stroke="#0284C7"
                  strokeWidth="2.2"
                  strokeDasharray="6 3"
                  markerEnd="url(#arr-v1)"
                />
                <rect x="936" y="35" width="154" height="20" rx="3" className="fill-white dark:fill-slate-900 stroke-sky-500/50" strokeWidth="1" />
                <text x="1013" y="48" textAnchor="middle" className="fill-sky-700 dark:fill-sky-300 text-[9.5px] font-mono font-semibold">
                  Sangria V1: {fmtMassFlow(plant.evapSummary.v1Demand, unitSys)} {uFlow}
                </text>
              </>
            )}
          </g>

          {/* 3. WATER, CONDENSERS & CONDENSATE CIRCUIT */}
          <g style={{ opacity: opWater, transition: 'opacity 180ms ease' }}>
            {/* Last-effect & Pan vapors -> Cooling Tower / Barometric Condensers */}
            <path d="M 914 186 L 914 374" fill="none" stroke="#0E7490" strokeWidth="2.2" strokeDasharray="5 3" markerEnd="url(#arr-water)" />
            <path d="M 1196 186 L 1196 420 L 1018 420" fill="none" stroke="#0E7490" strokeWidth="2.2" strokeDasharray="5 3" markerEnd="url(#arr-water)" />
            <rect x="922" y="218" width="112" height="19" rx="3" className="fill-white dark:fill-slate-900 stroke-cyan-600/30" strokeWidth="1" />
            <text x="978" y="230" textAnchor="middle" className="fill-cyan-800 dark:fill-cyan-300 text-[9px] font-mono">
              Vapor Condensadores
            </text>

            {/* Condensate return & BFW loop */}
            <path d="M 1094 526 L 346 526" fill="none" stroke="#0E7490" strokeWidth="2.2" className="pfd-flow-slow" markerEnd="url(#arr-water)" />
            <rect x="650" y="516" width="166" height="19" rx="3" className="fill-white dark:fill-slate-900 stroke-cyan-600/30" strokeWidth="1" />
            <text x="733" y="528" textAnchor="middle" className="fill-cyan-800 dark:fill-cyan-300 text-[9px] font-mono">
              Retorno Condensado → BFW
            </text>

            {/* Deaerator -> Boiler BFW */}
            <path d="M 250 484 L 250 462" fill="none" stroke="#0E7490" strokeWidth="2.4" markerEnd="url(#arr-water)" />

            {/* Imbibition return along far left clear channel (x=54) -> Mill */}
            <path d="M 158 526 L 54 526 L 54 162 L 158 162" fill="none" stroke="#0E7490" strokeWidth="1.9" strokeDasharray="4 3" markerEnd="url(#arr-water)" />
            <rect x="26" y="346" width="56" height="92" rx="3" className="fill-white dark:fill-slate-900 stroke-cyan-600/30" strokeWidth="1" />
            <text x="54" y="378" textAnchor="middle" className="fill-cyan-800 dark:fill-cyan-300 text-[8.5px] font-mono font-semibold">
              Embeb.
            </text>
            <text x="54" y="394" textAnchor="middle" className="fill-cyan-800 dark:fill-cyan-300 text-[9px] font-mono font-bold">
              {fmtMassFlow(plant.mill.imbibition_lb_hr, unitSys)}
            </text>
            <text x="54" y="408" textAnchor="middle" className="fill-slate-500 text-[8.5px] font-mono">
              {uFlow}
            </text>
          </g>

          {/* =================================================================
              EQUIPMENT BLOCKS (Interactive)
          ================================================================= */}

          {/* 1. MILL FLOOR (M-101) */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Abrir módulo Moenda e Extração"
            onClick={() => onSelectSector('mill')}
            onKeyDown={(e) => e.key === 'Enter' && onSelectSector('mill')}
            onMouseEnter={() => setHovered('mill')}
            onMouseLeave={() => setHovered(null)}
            className="cursor-pointer"
          >
            <rect
              x="166"
              y="66"
              width="168"
              height="120"
              rx="7"
              className={`transition-all ${
                hovered === 'mill'
                  ? 'fill-emerald-50 dark:fill-emerald-950/60 stroke-emerald-600'
                  : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700'
              }`}
              strokeWidth={hovered === 'mill' ? '2' : '1.4'}
            />
            <text x="178" y="84" className="fill-slate-400 dark:fill-slate-500 text-[9.5px] font-mono font-semibold">
              M-101 · {Math.round(config.mill.number_of_mills)} TERNOS
            </text>
            <text x="178" y="102" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-display font-bold">
              Moenda &amp; Extração
            </text>
            {[0, 1, 2, 3].map((r) => (
              <g key={r} transform={`translate(${182 + r * 33}, 115)`}>
                <circle cx="8" cy="10" r="6" className="fill-slate-100 dark:fill-slate-800 stroke-amber-700 dark:stroke-amber-400" strokeWidth="1.2" />
                <circle cx="19" cy="10" r="6" className="fill-slate-100 dark:fill-slate-800 stroke-amber-700 dark:stroke-amber-400" strokeWidth="1.2" />
                <circle cx="13.5" cy="2" r="5.5" className="fill-slate-200 dark:fill-slate-700 stroke-amber-700 dark:stroke-amber-400" strokeWidth="1.2" />
              </g>
            ))}
            <text x="178" y="156" className="fill-emerald-700 dark:fill-emerald-400 text-[11px] font-mono font-semibold">
              Extração: {fmtNum(plant.mill.mill_extraction_pct, 2)}%
            </text>
            <text x="178" y="172" className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono">
              Umidade Bag.: {fmtNum(config.mill.bagasse_moisture_pct, 1)}%
            </text>
          </g>

          {/* 2. CLARIFICATION & HEATERS (C-201 / E-202) */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Abrir módulo Clarificação e Aquecimento"
            onClick={() => onSelectSector('clarHeat')}
            onKeyDown={(e) => e.key === 'Enter' && onSelectSector('clarHeat')}
            onMouseEnter={() => setHovered('clarHeat')}
            onMouseLeave={() => setHovered(null)}
            className="cursor-pointer"
          >
            <rect
              x="458"
              y="66"
              width="188"
              height="120"
              rx="7"
              className={`transition-all ${
                hovered === 'clarHeat'
                  ? 'fill-emerald-50 dark:fill-emerald-950/60 stroke-emerald-600'
                  : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700'
              }`}
              strokeWidth={hovered === 'clarHeat' ? '2' : '1.4'}
            />
            <text x="470" y="84" className="fill-slate-400 dark:fill-slate-500 text-[9.5px] font-mono font-semibold">
              E-201 / C-202 · {config.heaters.mode === 'parallel' ? 'PARALELO' : 'SÉRIE'}
            </text>
            <text x="470" y="102" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-display font-bold">
              Clarificação &amp; Aquec.
            </text>
            <circle cx="488" cy="126" r="12" className="fill-sky-50 dark:fill-sky-950 stroke-sky-600" strokeWidth="1.3" />
            <path d="M 478 126 L 484 126 L 488 120 L 492 132 L 498 126" fill="none" stroke="#0369A1" strokeWidth="1.3" />
            <path d="M 512 114 L 552 114 L 552 132 L 532 142 L 512 132 Z" className="fill-emerald-50 dark:fill-emerald-950 stroke-emerald-700" strokeWidth="1.3" />
            <text x="562" y="122" className="fill-slate-700 dark:fill-slate-300 text-[9.5px] font-mono">
              T: {fmtTemp(plant.heaters.juice_out.temp_deg_F, unitSys)}{uTemp}
            </text>
            <text x="562" y="136" className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono">
              Pur: {fmtNum(plant.clar.clarified_juice_stream.purity, 1)}%
            </text>
            <text x="470" y="158" className="fill-sky-700 dark:fill-sky-400 text-[10.5px] font-mono font-semibold">
              Vapor: {fmtMassFlow(plant.heaters.total_steam_lb_hr, unitSys)} {uFlow}
            </text>
            <text x="470" y="173" className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono">
              Flash: {fmtNum(plant.clar.flash_vapor_pct, 2)}% · Cal {fmtNum(config.clar.lime_lb_per_ton_cane, 1)} lb/t
            </text>
          </g>

          {/* 3. EVAPORATION (V-301..304) */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Abrir módulo Evaporação Múltiplo Efeito"
            onClick={() => onSelectSector('evap')}
            onKeyDown={(e) => e.key === 'Enter' && onSelectSector('evap')}
            onMouseEnter={() => setHovered('evap')}
            onMouseLeave={() => setHovered(null)}
            className="cursor-pointer"
          >
            <rect
              x="770"
              y="66"
              width="190"
              height="120"
              rx="7"
              className={`transition-all ${
                hovered === 'evap'
                  ? 'fill-sky-50 dark:fill-sky-950/60 stroke-sky-600'
                  : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700'
              }`}
              strokeWidth={hovered === 'evap' ? '2' : '1.4'}
            />
            <text x="782" y="84" className="fill-slate-400 dark:fill-slate-500 text-[9.5px] font-mono font-semibold">
              V-301 · {plant.evapSets.length} {plant.evapSets.length === 1 ? 'TREM' : 'TRENS'}
            </text>
            <text x="782" y="102" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-display font-bold">
              Evaporação Múltiplo Ef.
            </text>
            {[0, 1, 2, 3].map((ef) => (
              <g key={ef} transform={`translate(${784 + ef * 34}, 111)`}>
                <rect x="0" y="0" width="22" height="28" rx="4" className="fill-sky-50 dark:fill-sky-950 stroke-sky-700 dark:stroke-sky-400" strokeWidth="1.2" />
                <line x1="0" y1="16" x2="22" y2="16" stroke="#0369A1" strokeWidth="1" />
                <text x="11" y="12" textAnchor="middle" className="fill-sky-800 dark:fill-sky-300 text-[8px] font-mono font-bold">
                  E{ef + 1}
                </text>
              </g>
            ))}
            <text x="782" y="158" className="fill-sky-700 dark:fill-sky-400 text-[10.5px] font-mono font-semibold">
              Escape: {fmtMassFlow(plant.evapSummary.totalSteam, unitSys)} {uFlow}
            </text>
            <text x="782" y="173" className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono">
              U/U_Des: {fmtNum(plant.evapSummary.avgURatio, 3)} · Alvo {fmtNum(config.evap.target_brix_out, 0)}°Bx
            </text>
          </g>

          {/* 4. PAN FLOOR (P-401) */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Abrir módulo Cozimento e Centrifugação"
            onClick={() => onSelectSector('pan')}
            onKeyDown={(e) => e.key === 'Enter' && onSelectSector('pan')}
            onMouseEnter={() => setHovered('pan')}
            onMouseLeave={() => setHovered(null)}
            className="cursor-pointer"
          >
            <rect
              x="1076"
              y="66"
              width="172"
              height="120"
              rx="7"
              className={`transition-all ${
                hovered === 'pan'
                  ? 'fill-emerald-50 dark:fill-emerald-950/60 stroke-emerald-600'
                  : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700'
              }`}
              strokeWidth={hovered === 'pan' ? '2' : '1.4'}
            />
            <text x="1088" y="84" className="fill-slate-400 dark:fill-slate-500 text-[9.5px] font-mono font-semibold">
              P-401 · {plant.panStations.pans.length} TACHOS
            </text>
            <text x="1088" y="102" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-display font-bold">
              Cozimento &amp; Centríf.
            </text>
            <path d="M 1094 114 L 1124 114 L 1124 134 L 1109 144 L 1094 134 Z" className="fill-emerald-50 dark:fill-emerald-950 stroke-emerald-700" strokeWidth="1.2" />
            <circle cx="1152" cy="128" r="12" className="fill-slate-100 dark:fill-slate-800 stroke-emerald-700" strokeWidth="1.2" />
            <text x="1152" y="131" textAnchor="middle" className="fill-emerald-800 dark:fill-emerald-300 text-[8.5px] font-mono font-bold">
              C
            </text>
            <text x="1174" y="124" className="fill-slate-600 dark:fill-slate-300 text-[9.5px] font-mono">
              Rec. Pol
            </text>
            <text x="1174" y="138" className="fill-emerald-700 dark:fill-emerald-400 text-[11px] font-mono font-bold">
              {fmtNum((raw.pol_flow / plant.panFloor.syrup.pol_flow) * 100, 1)}%
            </text>
            <text x="1088" y="159" className="fill-sky-700 dark:fill-sky-400 text-[10px] font-mono font-semibold">
              Escape: {fmtMassFlow(plant.panFloor.total_exhaust_steam_lb_hr, unitSys)} {uFlow}
            </text>
            <text x="1088" y="174" className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono">
              V1: {fmtMassFlow(plant.panFloor.total_V1_steam_lb_hr, unitSys)} {uFlow}
            </text>
          </g>

          {/* 5. BOILER (B-501) */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Abrir módulo Vapor, Turbinas e Caldeira"
            onClick={() => onSelectSector('steamTurbines')}
            onKeyDown={(e) => e.key === 'Enter' && onSelectSector('steamTurbines')}
            onMouseEnter={() => setHovered('steamTurbines')}
            onMouseLeave={() => setHovered(null)}
            className="cursor-pointer"
          >
            <rect
              x="160"
              y="350"
              width="180"
              height="106"
              rx="7"
              className={`transition-all ${
                hovered === 'steamTurbines'
                  ? 'fill-rose-50 dark:fill-rose-950/50 stroke-rose-600'
                  : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700'
              }`}
              strokeWidth={hovered === 'steamTurbines' ? '2' : '1.4'}
            />
            <text x="172" y="368" className="fill-slate-400 dark:fill-slate-500 text-[9.5px] font-mono font-semibold">
              B-501 · η {fmtNum(config.boiler.efficiency, 0)}% · {fmtNum(boilerCapPct, 0)}% CAP
            </text>
            <text x="172" y="386" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-display font-bold">
              Central de Caldeiras
            </text>
            <text x="172" y="408" className="fill-rose-700 dark:fill-rose-400 text-[11px] font-mono font-semibold">
              Disp: {fmtMassFlow(plant.boiler.steam_availabe_lb_hr, unitSys)} {uFlow}
            </text>
            <text x="172" y="425" className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono">
              Relação: {fmtNum(plant.boiler.steam_available_per_lb_bagasse, 2)} t vap/t bag
            </text>
            <text x="172" y="440" className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono">
              Pressão: {fmtPsig(config.boiler.pressure_psig, unitSys)} {uPsig}
            </text>
          </g>

          {/* 5b. DEAERATOR (DA-502) */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Inspecionar Desaerador em Vapor e Caldeira"
            onClick={() => onSelectSector('steamTurbines')}
            onKeyDown={(e) => e.key === 'Enter' && onSelectSector('steamTurbines')}
            className="cursor-pointer"
          >
            <rect
              x="160"
              y="486"
              width="180"
              height="70"
              rx="18"
              className="fill-white dark:fill-slate-900 stroke-cyan-700/60 dark:stroke-cyan-500/60"
              strokeWidth="1.4"
            />
            <text x="178" y="505" className="fill-slate-400 dark:fill-slate-500 text-[9px] font-mono font-semibold">
              DA-502 · DESAERADOR
            </text>
            <text x="178" y="523" className="fill-cyan-800 dark:fill-cyan-300 text-[10.5px] font-mono font-semibold">
              BFW: {fmtMassFlow(plant.da.water_out_flow_lb_hr, unitSys)} {uFlow}
            </text>
            <text x="178" y="539" className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono">
              T: {fmtTemp(plant.da.water_out.T, unitSys)}{uTemp} · Vap {fmtMassFlow(plant.da.steam_flow_lb_hr, unitSys)}
            </text>
          </g>

          {/* 6. TURBINES & EXHAUST (T-601) */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Abrir módulo Turbinas e Balanço de Vapor"
            onClick={() => onSelectSector('steamTurbines')}
            onKeyDown={(e) => e.key === 'Enter' && onSelectSector('steamTurbines')}
            onMouseEnter={() => setHovered('steamTurbines')}
            onMouseLeave={() => setHovered(null)}
            className="cursor-pointer"
          >
            <rect
              x="484"
              y="350"
              width="224"
              height="130"
              rx="7"
              className={`transition-all ${
                hovered === 'steamTurbines'
                  ? 'fill-sky-50 dark:fill-sky-950/60 stroke-sky-600'
                  : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700'
              }`}
              strokeWidth={hovered === 'steamTurbines' ? '2' : '1.4'}
            />
            <text x="496" y="368" className="fill-slate-400 dark:fill-slate-500 text-[9.5px] font-mono font-semibold">
              T-601 · ACIONAMENTOS A VAPOR
            </text>
            <text x="496" y="386" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-display font-bold">
              Turbinas &amp; Cogeração
            </text>
            <polygon points="500,400 540,392 540,426 500,418" className="fill-sky-50 dark:fill-sky-950 stroke-sky-700 dark:stroke-sky-400" strokeWidth="1.3" />
            <text x="552" y="406" className="fill-slate-700 dark:fill-slate-300 text-[9.5px] font-mono">
              Preparo + Moenda + Aux.
            </text>
            <text x="552" y="421" className="fill-sky-700 dark:fill-sky-400 text-[10.5px] font-mono font-semibold">
              Escape: {fmtMassFlow(plant.steamSummary.exhaust_available, unitSys)} {uFlow}
            </text>
            <text x="496" y="446" className="fill-slate-600 dark:fill-slate-400 text-[9.5px] font-mono">
              Pressão Escape: {fmtPsig(config.turbines.exhaust_psig, unitSys)} {uPsig}
            </text>
            <text x="496" y="463" className={`text-[10px] font-mono font-semibold ${isMakeup ? 'fill-amber-700 dark:fill-amber-400' : 'fill-emerald-700 dark:fill-emerald-400'}`}>
              {isMakeup
                ? `Make-up PRV: ${fmtMassFlow(plant.steamSummary.makeup_steam, unitSys)} ${uFlow}`
                : `Folga Escape: +${fmtMassFlow(plant.steamSummary.excess_exhaust, unitSys)} ${uFlow}`}
            </text>
          </g>

          {/* 7. COOLING TOWER & CONDENSERS (CT-701) */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Abrir módulo Torre de Resfriamento e Condensados"
            onClick={() => onSelectSector('coolingCondensate')}
            onKeyDown={(e) => e.key === 'Enter' && onSelectSector('coolingCondensate')}
            onMouseEnter={() => setHovered('coolingCondensate')}
            onMouseLeave={() => setHovered(null)}
            className="cursor-pointer"
          >
            <rect
              x="808"
              y="378"
              width="206"
              height="106"
              rx="7"
              className={`transition-all ${
                hovered === 'coolingCondensate'
                  ? 'fill-cyan-50 dark:fill-cyan-950/60 stroke-cyan-600'
                  : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700'
              }`}
              strokeWidth={hovered === 'coolingCondensate' ? '2' : '1.4'}
            />
            <text x="820" y="396" className="fill-slate-400 dark:fill-slate-500 text-[9.5px] font-mono font-semibold">
              CT-701 · {plant.ctwrs.condensers.length} CONDENSADORES
            </text>
            <text x="820" y="414" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-display font-bold">
              Torres de Resfriamento
            </text>
            <text x="820" y="436" className="fill-cyan-800 dark:fill-cyan-300 text-[10.5px] font-mono font-semibold">
              Retorno: {fmtMassFlow(plant.ctwrs.hot_water_return_lb_hr, unitSys)} {uFlow}
            </text>
            <text x="820" y="453" className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono">
              T: {fmtTemp(plant.ctwrs.hot_water_return_temp_F, unitSys)} → {fmtTemp(plant.ctwrs.delivered_water_temp_F, unitSys)}{uTemp}
            </text>
            <text x="820" y="469" className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono">
              Reposição: {fmtMassFlow(plant.ctwrs.makeup_lb_hr, unitSys)} {uFlow}
            </text>
          </g>

          {/* 8. CONDENSATE TANK & WATER BALANCE (TK-801) */}
          <g
            role="button"
            tabIndex={0}
            aria-label="Abrir Balanço de Condensados"
            onClick={() => onSelectSector('coolingCondensate')}
            onKeyDown={(e) => e.key === 'Enter' && onSelectSector('coolingCondensate')}
            onMouseEnter={() => setHovered('coolingCondensate')}
            onMouseLeave={() => setHovered(null)}
            className="cursor-pointer"
          >
            <rect
              x="1094"
              y="454"
              width="280"
              height="106"
              rx="7"
              className={`transition-all ${
                hovered === 'coolingCondensate'
                  ? 'fill-cyan-50 dark:fill-cyan-950/60 stroke-cyan-600'
                  : 'fill-white dark:fill-slate-900 stroke-slate-300 dark:stroke-slate-700'
              }`}
              strokeWidth={hovered === 'coolingCondensate' ? '2' : '1.4'}
            />
            <text x="1106" y="472" className="fill-slate-400 dark:fill-slate-500 text-[9.5px] font-mono font-semibold">
              TK-801 · BALANÇO DE CONDENSADOS
            </text>
            <text x="1106" y="490" className="fill-slate-900 dark:fill-slate-100 text-[13px] font-display font-bold">
              Tanques de Condensado
            </text>
            <text x="1106" y="510" className="fill-cyan-800 dark:fill-cyan-300 text-[10px] font-mono font-semibold">
              Limpo: {fmtMassFlow(plant.condBal.total_clean_condensate_lb_hr, unitSys)} · Sujo: {fmtMassFlow(plant.condBal.total_dirty_condensate_lb_hr, unitSys)} {uFlow}
            </text>
            <text x="1106" y="527" className="fill-slate-500 dark:fill-slate-400 text-[9.5px] font-mono">
              Água de Poço: {fmtMassFlow(plant.condBal.total_well_water_required_lb_hr, unitSys)} {uFlow}
            </text>
            <text
              x="1106"
              y="543"
              className={`text-[10px] font-mono font-semibold ${
                plant.condBal.condensate_surplus_deficit_lb_hr < 0
                  ? 'fill-rose-700 dark:fill-rose-400'
                  : 'fill-emerald-700 dark:fill-emerald-400'
              }`}
            >
              Saldo: {plant.condBal.condensate_surplus_deficit_lb_hr >= 0 ? '+' : ''}
              {fmtMassFlow(plant.condBal.condensate_surplus_deficit_lb_hr, unitSys)} {uFlow}
            </text>
          </g>
        </svg>
      </div>

      {/* Color-Coded Process Stream Legend */}
      <div className="px-4 py-2.5 border-t border-slate-200 dark:border-slate-800 bg-white dark:bg-slate-900 flex flex-wrap items-center gap-x-6 gap-y-1.5 text-xs text-slate-600 dark:text-slate-400">
        <span className="font-semibold text-slate-800 dark:text-slate-200">Legenda de Linhas:</span>
        <span className="inline-flex items-center gap-2">
          <span className="w-5 h-0.5 bg-amber-700 inline-block" aria-hidden="true" />
          Cana / Bagaço / Torta / Melaço
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-5 h-0.5 bg-emerald-700 inline-block" aria-hidden="true" />
          Caldo / Xarope / Açúcar Bruto
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-5 h-0.5 bg-rose-700 inline-block" aria-hidden="true" />
          Vapor Vivo (Alta Pressão)
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-5 h-0.5 bg-sky-700 inline-block" aria-hidden="true" />
          Vapor de Escape / Sangria V1
        </span>
        <span className="inline-flex items-center gap-2">
          <span className="w-5 h-0.5 bg-cyan-700 inline-block" aria-hidden="true" />
          Água de Injeção / Condensado / BFW
        </span>
      </div>
    </div>
  );
};
