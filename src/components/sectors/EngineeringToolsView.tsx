import React, { useMemo, useState } from 'react';
import { SteamStream, convert_psig_to_psia } from '../../engine/caneEngine.js';
import { DEFAULT_H, apparentToTrue, generatePurityCurves } from '../../engine/apparentToTrue';
import type { UnitSystem } from '../../engine/types';
import {
  cvEnthalpy,
  cvEntropy,
  cvPsia,
  cvTemp,
  fmtNum,
  invPsig,
  invTemp,
  unitEnthalpy,
  unitEntropy,
  unitPsia,
  unitPsig,
  unitTemp,
} from '../../engine/units';
import { KpiMetric, ParamField, SectionHeader } from '../ui/EngineeringPrimitives';

interface EngineeringToolsViewProps {
  unitSys: UnitSystem;
}

type SteamMode = 'Px' | 'PT' | 'Ph' | 'Ps';

export const EngineeringToolsView: React.FC<EngineeringToolsViewProps> = ({ unitSys }) => {
  // ---- IAPWS-IF97 Steam Calculator State ----
  const [steamMode, setSteamMode] = useState<SteamMode>('Px');
  const [pressPsig, setPressPsig] = useState<number>(15);
  const [qualityX, setQualityX] = useState<number>(1.0);
  const [tempF, setTempF] = useState<number>(450);
  const [enthBtu, setEnthBtu] = useState<number>(1180);
  const [entrBtu, setEntrBtu] = useState<number>(1.65);

  const steamState = useMemo(() => {
    try {
      const P = Math.max(0.5, convert_psig_to_psia(pressPsig));
      if (steamMode === 'Px') {
        const s = new SteamStream({ P, x: Math.max(0, Math.min(1, qualityX)) });
        return { s, error: null as string | null };
      }
      if (steamMode === 'PT') {
        const s = new SteamStream({ P, T: tempF });
        return { s, error: null as string | null };
      }
      if (steamMode === 'Ph') {
        const s = new SteamStream({ P, h: enthBtu });
        return { s, error: null as string | null };
      }
      const s = new SteamStream({ P, s: entrBtu });
      return { s, error: null as string | null };
    } catch (err) {
      return { s: null, error: err instanceof Error ? err.message : 'Estado fora do envelope IAPWS-IF97.' };
    }
  }, [steamMode, pressPsig, qualityX, tempF, enthBtu, entrBtu]);

  // ---- True Purity Estimation (Hoekstra / Love) State ----
  const [brix, setBrix] = useState<number>(81.8);
  const [appPurity, setAppPurity] = useState<number>(35.5);
  const [hFactor, setHFactor] = useState<number>(DEFAULT_H);
  const [useMeasuredDs, setUseMeasuredDs] = useState<boolean>(false);
  const [measuredDs, setMeasuredDs] = useState<number>(80.9);

  const purityCalc = useMemo(() => {
    try {
      const res = apparentToTrue(brix, appPurity, hFactor, useMeasuredDs ? measuredDs : null);
      const curves = generatePurityCurves(brix, hFactor);
      return { res, curves, error: null as string | null };
    } catch (err) {
      return {
        res: null,
        curves: [],
        error: err instanceof Error ? err.message : 'Entradas inválidas para correlação.',
      };
    }
  }, [brix, appPurity, hFactor, useMeasuredDs, measuredDs]);

  const uTemp = unitTemp(unitSys);
  const uPsia = unitPsia(unitSys);
  const uPsig = unitPsig(unitSys);
  const uH = unitEnthalpy(unitSys);
  const uS = unitEntropy(unitSys);

  const phaseLabel = (s: { x: number; is_superheated: boolean }) => {
    if (s.is_superheated) return 'Vapor Superaquecido (Região 2)';
    if (s.x <= 0.0001) return 'Líquido Saturado / Sub-resfriado (Região 1)';
    if (s.x >= 0.9999) return 'Vapor Saturado Seco (x = 1,00)';
    return `Mistura Bifásica Úmida (Título x = ${fmtNum(s.x, 3)})`;
  };

  return (
    <div className="space-y-8">
      {/* ====================================================================
          TOOL 1: IAPWS-IF97 STEAM TABLES CALCULATOR
      ==================================================================== */}
      <section className="space-y-4">
        <SectionHeader
          title="Tabelas de Vapor IAPWS-IF97 (Regiões 1, 2 e 4)"
          subtitle="Cálculo termodinâmico exato de água e vapor industrial no envelope de usinas de cana (até 950 psia / 800 °F)."
          meta={['IAPWS-IF97', `Unidades ${unitSys}`]}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-4">
            <div className="flex flex-wrap gap-1 p-1 bg-slate-100 dark:bg-slate-800 rounded-md" role="group" aria-label="Par de variáveis de entrada do vapor">
              {(
                [
                  ['Px', 'P + Título (x)'],
                  ['PT', 'P + Temp (T)'],
                  ['Ph', 'P + Entalpia (h)'],
                  ['Ps', 'P + Entropia (s)'],
                ] as [SteamMode, string][]
              ).map(([m, label]) => (
                <button
                  key={m}
                  type="button"
                  onClick={() => setSteamMode(m)}
                  className={`flex-1 px-2 py-1 text-xs font-medium rounded transition-colors cursor-pointer whitespace-nowrap ${
                    steamMode === m
                      ? 'bg-white dark:bg-slate-950 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400'
                  }`}
                >
                  {label}
                </button>
              ))}
            </div>

            <div className="grid grid-cols-2 gap-3">
              <ParamField
                id="st-press"
                label="Pressão Manométrica"
                value={Math.round(cvPsia(pressPsig, unitSys) * 100) / 100}
                unit={uPsig}
                step={0.5}
                onChange={(v) => setPressPsig(invPsig(v, unitSys))}
              />
              {steamMode === 'Px' && (
                <ParamField
                  id="st-x"
                  label="Título do Vapor (x)"
                  value={qualityX}
                  unit="0–1"
                  step={0.05}
                  min={0}
                  max={1}
                  onChange={setQualityX}
                />
              )}
              {steamMode === 'PT' && (
                <ParamField
                  id="st-t"
                  label="Temperatura"
                  value={Math.round(cvTemp(tempF, unitSys) * 10) / 10}
                  unit={uTemp}
                  step={5}
                  onChange={(v) => setTempF(invTemp(v, unitSys))}
                />
              )}
              {steamMode === 'Ph' && (
                <ParamField
                  id="st-h"
                  label="Entalpia Específica"
                  value={enthBtu}
                  unit="BTU/lb"
                  step={10}
                  onChange={setEnthBtu}
                />
              )}
              {steamMode === 'Ps' && (
                <ParamField
                  id="st-s"
                  label="Entropia Específica"
                  value={entrBtu}
                  unit="BTU/lb·R"
                  step={0.05}
                  onChange={setEntrBtu}
                />
              )}
            </div>

            {steamState.s && (
              <div className="pt-2 border-t border-slate-100 dark:border-slate-800 text-xs text-slate-600 dark:text-slate-300">
                <span className="font-semibold text-sky-700 dark:text-sky-400">Região:</span>{' '}
                {phaseLabel(steamState.s)}
              </div>
            )}
            {steamState.error && (
              <p className="text-xs text-rose-700 dark:text-rose-400 font-medium">{steamState.error}</p>
            )}
          </div>

          <div className="lg:col-span-8 grid grid-cols-2 sm:grid-cols-3 gap-3">
            {steamState.s ? (
              <>
                <KpiMetric label="Temperatura (T)" value={fmtNum(cvTemp(steamState.s.T, unitSys), 2)} unit={uTemp} tag="TI-901" tone="steam" />
                <KpiMetric label="Pressão Absoluta (P)" value={fmtNum(cvPsia(steamState.s.P, unitSys), 3)} unit={uPsia} tag="PI-902" />
                <KpiMetric label="Entalpia (h)" value={fmtNum(cvEnthalpy(steamState.s.h, unitSys), 2)} unit={uH} tag="HI-903" tone="process" />
                <KpiMetric label="Entropia (s)" value={fmtNum(cvEntropy(steamState.s.s, unitSys), 4)} unit={uS} tag="SI-904" />
                <KpiMetric label="Calor Latente (h_fg)" value={fmtNum(cvEnthalpy(steamState.s.h_fg, unitSys), 2)} unit={uH} tag="QI-905" />
                <KpiMetric
                  label="Volume Específico (v)"
                  value={fmtNum(unitSys === 'SI' ? steamState.s.v * 0.06242796 : steamState.s.v, 4)}
                  unit={unitSys === 'SI' ? 'm³/kg' : 'ft³/lb'}
                  tag="VI-906"
                />
              </>
            ) : (
              <div className="col-span-full bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-6 text-sm text-slate-500">
                Ajuste pressão ou propriedade de entrada dentro do envelope IAPWS-IF97 (Regiões 1, 2 e 4).
              </div>
            )}
          </div>
        </div>
      </section>

      {/* ====================================================================
          TOOL 2: TRUE PURITY ESTIMATION (HOEKSTRA / LOVE CORRELATION)
      ==================================================================== */}
      <section className="space-y-4">
        <SectionHeader
          title="Estimativa de Pureza Real (Correlação Hoekstra / Love)"
          subtitle="Conversão de Brix refratométrico e Pureza Aparente para Sólidos Secos (DS), Sacarose e Pureza Real sem recalcular o balanço global."
          meta={['DS = Brix·(1 − 0,00066·(Brix − Pol))', 'Sacarose = Pol + H·(DS − Pol)']}
        />

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          <div className="lg:col-span-4 bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4 space-y-3">
            <div className="grid grid-cols-2 gap-3">
              <ParamField id="tp-brix" label="Brix Refratométrico" value={brix} unit="°Bx" step={0.2} min={1} max={99} onChange={setBrix} />
              <ParamField id="tp-ap" label="Pureza Aparente" value={appPurity} unit="%" step={0.5} min={0} max={100} onChange={setAppPurity} />
              <ParamField id="tp-h" label="Fator de Correção H" value={hFactor} unit="adim." step={0.001} min={0} max={1} onChange={setHFactor} />
              {useMeasuredDs && (
                <ParamField id="tp-mds" label="Sólidos Secos Medidos" value={measuredDs} unit="% m/m" step={0.1} min={1} max={100} onChange={setMeasuredDs} />
              )}
            </div>

            <label className="flex items-center gap-2 text-xs text-slate-700 dark:text-slate-300 pt-1 cursor-pointer">
              <input
                type="checkbox"
                checked={useMeasuredDs}
                onChange={(e) => setUseMeasuredDs(e.target.checked)}
                className="rounded border-slate-300 text-sky-600 focus:ring-sky-600"
              />
              Usar Sólidos Secos (DS) medidos em laboratório
            </label>

            {purityCalc.error && (
              <p className="text-xs text-rose-700 dark:text-rose-400 font-medium">{purityCalc.error}</p>
            )}
          </div>

          <div className="lg:col-span-8 space-y-4">
            {purityCalc.res && (
              <>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3">
                  <KpiMetric label="Pureza Real Estimada" value={fmtNum(purityCalc.res.true_purity, 2)} unit="%" tone="process" sublabel={`Δ +${fmtNum(purityCalc.res.purity_delta, 2)} pp`} />
                  <KpiMetric label="Sólidos Secos (DS)" value={fmtNum(purityCalc.res.dry_solids, 2)} unit="%" sublabel={`Est.: ${fmtNum(purityCalc.res.estimated_ds, 2)}%`} />
                  <KpiMetric label="Sacarose Estimada" value={fmtNum(purityCalc.res.sucrose, 2)} unit="%" sublabel={`Pol: ${fmtNum(purityCalc.res.pol, 2)}%`} />
                  <KpiMetric label="Não-Sacarose / Água" value={fmtNum(purityCalc.res.nonsucrose, 2)} unit="%" sublabel={`Água: ${fmtNum(purityCalc.res.water, 2)}%`} />
                </div>

                {/* SVG Curve Chart: True Purity vs Apparent Purity for Brix 15, Brix 80, and Sample Brix */}
                <div className="bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-lg p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                    <h3 className="text-xs font-semibold text-slate-800 dark:text-slate-200">
                      Curvas de Pureza Real × Pureza Aparente (Brix 15, Brix 80 e Amostra Atual)
                    </h3>
                    <span className="text-[11px] font-mono text-slate-500">
                      H = {fmtNum(hFactor, 4)}
                    </span>
                  </div>
                  <svg viewBox="0 0 640 210" className="w-full h-auto" role="img" aria-label="Curvas de pureza real versus pureza aparente">
                    {/* Grid lines */}
                    {[20, 40, 60, 80, 100].map((v) => {
                      const y = 175 - ((v - 20) / 80) * 145;
                      return (
                        <g key={v}>
                          <line x1="48" y1={y} x2="610" y2={y} stroke="currentColor" className="text-slate-200 dark:text-slate-800" strokeWidth="1" />
                          <text x="40" y={y + 3} textAnchor="end" className="fill-slate-400 text-[9px] font-mono">
                            {v}%
                          </text>
                        </g>
                      );
                    })}
                    {[25, 45, 65, 85, 95].map((ap) => {
                      const x = 48 + ((ap - 25) / 70) * 562;
                      return (
                        <text key={ap} x={x} y="192" textAnchor="middle" className="fill-slate-400 text-[9px] font-mono">
                          {ap}%
                        </text>
                      );
                    })}
                    {/* 1:1 Identity reference line */}
                    <line x1="48" y1={175 - ((25 - 20) / 80) * 145} x2="610" y2={175 - ((95 - 20) / 80) * 145} stroke="#94A3B8" strokeWidth="1.2" strokeDasharray="4 4" />

                    {/* Curves */}
                    {(() => {
                      const mapX = (ap: number) => 48 + ((ap - 25) / 70) * 562;
                      const mapY = (tp: number) => 175 - ((Math.min(100, Math.max(20, tp)) - 20) / 80) * 145;
                      const pts15 = purityCalc.curves.map((p) => `${mapX(p.apparentPurity)},${mapY(p.truePurityBrix15)}`).join(' ');
                      const pts80 = purityCalc.curves.map((p) => `${mapX(p.apparentPurity)},${mapY(p.truePurityBrix80)}`).join(' ');
                      const ptsCur = purityCalc.curves.map((p) => `${mapX(p.apparentPurity)},${mapY(p.truePurityCustom)}`).join(' ');
                      const px = mapX(Math.min(95, Math.max(25, appPurity)));
                      const py = mapY(purityCalc.res.true_purity);
                      return (
                        <g>
                          <polyline points={pts15} fill="none" stroke="#0284C7" strokeWidth="1.8" />
                          <polyline points={pts80} fill="none" stroke="#B45309" strokeWidth="1.8" />
                          <polyline points={ptsCur} fill="none" stroke="#047857" strokeWidth="2.4" />
                          <circle cx={px} cy={py} r="5" fill="#047857" stroke="#FFFFFF" strokeWidth="2" />
                          <text x={Math.min(545, px + 10)} y={Math.max(22, py - 6)} className="fill-emerald-800 dark:fill-emerald-300 text-[10px] font-mono font-bold">
                            Amostra ({fmtNum(appPurity, 1)}% → {fmtNum(purityCalc.res.true_purity, 1)}%)
                          </text>
                        </g>
                      );
                    })()}

                    {/* Legend */}
                    <line x1="66" y1="16" x2="86" y2="16" stroke="#0284C7" strokeWidth="2" />
                    <text x="92" y="19" className="fill-slate-600 dark:fill-slate-300 text-[9.5px] font-mono">Brix 15 (Caldo)</text>
                    <line x1="205" y1="16" x2="225" y2="16" stroke="#B45309" strokeWidth="2" />
                    <text x="231" y="19" className="fill-slate-600 dark:fill-slate-300 text-[9.5px] font-mono">Brix 80 (Mel)</text>
                    <line x1="330" y1="16" x2="350" y2="16" stroke="#047857" strokeWidth="2.4" />
                    <text x="356" y="19" className="fill-slate-600 dark:fill-slate-300 text-[9.5px] font-mono">Amostra ({fmtNum(brix, 1)}°Bx)</text>
                  </svg>
                </div>
              </>
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
