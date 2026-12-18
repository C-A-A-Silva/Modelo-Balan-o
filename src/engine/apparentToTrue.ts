/**
 * Hoekstra / Love correlation for estimating true solids, sucrose, and true purity
 * from refractometer Brix and apparent purity.
 * Direct TypeScript port of apparent_to_true.py from the reference repository.
 *
 * Equations (Love 2002, Proc S Afr Sug Technol Ass 76:526-532; Guest 2018, Sec 3.8):
 *   DS = Brix * (1 - 0.00066 * (Brix - Pol))
 *   Sucrose = Pol + H * (DS - Pol)
 */

export const DEFAULT_H = 0.0636;

export interface TruePurityResult {
  pol: number;
  estimated_ds: number;
  dry_solids: number;
  sucrose: number;
  true_purity: number;
  sucrose_on_rds: number;
  nonsucrose: number;
  water: number;
  purity_delta: number;
}

export function apparentToTrue(
  brix: number,
  apparentPurity: number,
  h: number = DEFAULT_H,
  measuredDs: number | null = null
): TruePurityResult {
  if (![brix, apparentPurity, h].every((x) => Number.isFinite(x))) {
    throw new Error('As entradas devem ser números finitos.');
  }
  if (!(brix > 0 && brix <= 100)) {
    throw new Error('O Brix refratométrico deve ser maior que 0 e no máximo 100.');
  }
  if (!(apparentPurity >= 0 && apparentPurity <= 100)) {
    throw new Error('A pureza aparente deve estar entre 0 e 100%.');
  }
  if (!(h >= 0 && h <= 1)) {
    throw new Error('O fator H deve estar entre 0 e 1.');
  }

  const pol = (brix * apparentPurity) / 100;
  const estimated_ds = brix * (1 - 0.00066 * (brix - pol));
  const dry_solids = measuredDs === null ? estimated_ds : measuredDs;

  if (!Number.isFinite(dry_solids) || !(dry_solids > 0 && dry_solids <= 100)) {
    throw new Error('Sólidos secos devem ser maiores que 0 e no máximo 100% m/m.');
  }
  if (dry_solids < pol) {
    throw new Error('Sólidos secos estão abaixo da Pol; correlação inadequada para estas entradas.');
  }

  const sucrose = pol + h * (dry_solids - pol);
  const true_purity = (100 * sucrose) / dry_solids;

  return {
    pol,
    estimated_ds,
    dry_solids,
    sucrose,
    true_purity,
    sucrose_on_rds: (100 * sucrose) / brix,
    nonsucrose: dry_solids - sucrose,
    water: 100 - dry_solids,
    purity_delta: true_purity - apparentPurity,
  };
}

export interface PurityCurvePoint {
  apparentPurity: number;
  truePurityBrix15: number;
  truePurityBrix80: number;
  truePurityCustom: number;
}

export function generatePurityCurves(
  customBrix: number,
  h: number = DEFAULT_H
): PurityCurvePoint[] {
  const points: PurityCurvePoint[] = [];
  for (let ap = 25; ap <= 95; ap += 2.5) {
    const p15 = apparentToTrue(15, ap, h);
    const p80 = apparentToTrue(80, ap, h);
    const pCustom = apparentToTrue(Math.min(Math.max(customBrix, 1), 99), ap, h);
    points.push({
      apparentPurity: ap,
      truePurityBrix15: p15.true_purity,
      truePurityBrix80: p80.true_purity,
      truePurityCustom: pCustom.true_purity,
    });
  }
  return points;
}
