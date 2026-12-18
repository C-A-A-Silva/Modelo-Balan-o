import test from 'node:test';
import assert from 'node:assert/strict';
import {
  PLANT_PRESETS,
  computePlant,
  createDefaultConfig,
} from './plantRunner';
import { apparentToTrue, generatePurityCurves } from './apparentToTrue';
import { SteamStream, convert_psig_to_psia } from './caneEngine.js';
import { cvMassFlow, cvTemp, cvPsig } from './units';

test('default 15,000 TPD reference mill solves cleanly with valid mass balances', () => {
  const cfg = createDefaultConfig();
  const plant = computePlant(cfg);

  // Mill extraction should be realistic (~94-96%)
  assert.ok(plant.mill.mill_extraction_pct > 92 && plant.mill.mill_extraction_pct < 98);
  assert.ok(plant.mill.mixed_juice_stream.flow_lb_per_hr > 1_000_000);
  assert.ok(plant.mill.bagasse_stream.flowrate_lb_hr > 300_000);

  // Clarification mass closure difference must be near zero (< 1 lb/hr)
  assert.ok(Math.abs(plant.clar.balance_check.difference.lb_per_hr) < 1.0);
  assert.ok(Math.abs(plant.clar.balance_check.difference.brix_lb_per_hr) < 1.0);

  // Evaporation reaches target syrup Brix
  assert.ok(Math.abs(plant.evapSummary.avgSyrupBrix - cfg.evap.target_brix_out) < 0.2);

  // Pan floor produces raw sugar & molasses with positive pol recovery
  assert.ok(plant.panFloor.total_raw_sugar.flow_lb_per_hr > 100_000);
  assert.ok(plant.panFloor.total_raw_sugar.purity > 99);

  // Boiler & steam balances finite and positive
  assert.ok(plant.boiler.steam_availabe_lb_hr > 500_000);
  assert.ok(plant.exhaust.total_exhaust_required > 300_000);
  assert.ok(plant.alerts.length > 0);
});

test('all 4 boiling schemes and all presets compute without errors', () => {
  const schemes = [
    'twoBoiling',
    'threeBoiling',
    'threeDoubleMagma',
    'fourDoubleMagma',
  ] as const;

  for (const scheme of schemes) {
    const cfg = createDefaultConfig();
    cfg.pan.scheme = scheme;
    const plant = computePlant(cfg);
    assert.ok(
      Number.isFinite(plant.panFloor.total_raw_sugar.flow_lb_per_hr) &&
        plant.panFloor.total_raw_sugar.flow_lb_per_hr > 0,
      `Scheme ${scheme} should produce positive raw sugar`
    );
    assert.ok(plant.panStations.pans.length >= 3);
  }

  for (const preset of PLANT_PRESETS) {
    const plant = computePlant(preset.build());
    assert.ok(plant.evapSets.length >= 1);
    assert.ok(plant.boiler.steam_availabe_lb_hr > 0);
  }
});

test('IAPWS-IF97 SteamStream reproduces saturated steam at atmospheric pressure', () => {
  const s = new SteamStream({ P: convert_psig_to_psia(0), x: 1 });
  // Normal boiling point of water at 14.696 psia is ~212°F, h_g ~1150.4 BTU/lb
  assert.ok(Math.abs(s.T - 212.0) < 0.2, `Expected ~212°F, got ${s.T}`);
  assert.ok(Math.abs(s.h - 1150.4) < 1.5, `Expected ~1150.4 BTU/lb, got ${s.h}`);
});

test('Hoekstra/Love apparentToTrue matches reference equations and rejects invalid inputs', () => {
  const res = apparentToTrue(81.8, 35.5, 0.0636, null);
  assert.ok(Math.abs(res.pol - (81.8 * 35.5) / 100) < 1e-9);
  assert.ok(res.true_purity > 35.5 && res.true_purity < 45);
  assert.ok(Math.abs(res.dry_solids + res.water - 100) < 1e-9);

  const curves = generatePurityCurves(81.8, 0.0636);
  assert.ok(curves.length > 20);

  assert.throws(() => apparentToTrue(0, 50), /Brix/);
  assert.throws(() => apparentToTrue(80, 120), /pureza/i);
});

test('unit conversions between US Imperial and SI are exact', () => {
  assert.ok(Math.abs(cvTemp(212, 'SI') - 100) < 1e-9);
  assert.ok(Math.abs(cvTemp(32, 'SI') - 0) < 1e-9);
  assert.ok(Math.abs(cvMassFlow(2204.62262185, 'SI') - 1.0) < 1e-5);
  assert.ok(Math.abs(cvPsig(14.5037738, 'SI') - 1.0) < 1e-4);
});
