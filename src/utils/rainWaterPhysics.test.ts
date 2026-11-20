import assert from 'node:assert/strict';
import test from 'node:test';
import {
  FULL_SUBMERSION_MS,
  INITIAL_PUDDLE_RATIO,
  computeWaterFillRatio,
  sampleWaveSurfaceY,
} from './rainWaterPhysics';

test('computeWaterFillRatio rises smoothly from initial puddle to 100% over 30 minutes', () => {
  assert.equal(FULL_SUBMERSION_MS, 30 * 60 * 1000);
  assert.equal(computeWaterFillRatio(0), INITIAL_PUDDLE_RATIO);
  assert.equal(computeWaterFillRatio(-500), INITIAL_PUDDLE_RATIO);

  const at5Min = computeWaterFillRatio(5 * 60 * 1000);
  const at15Min = computeWaterFillRatio(15 * 60 * 1000);
  const at25Min = computeWaterFillRatio(25 * 60 * 1000);
  const at30Min = computeWaterFillRatio(30 * 60 * 1000);
  const at45Min = computeWaterFillRatio(45 * 60 * 1000);

  assert.ok(at5Min > INITIAL_PUDDLE_RATIO && at5Min < 0.25);
  assert.ok(Math.abs(at15Min - (INITIAL_PUDDLE_RATIO + (1 - INITIAL_PUDDLE_RATIO) * 0.5)) < 0.01);
  assert.ok(at25Min > 0.8 && at25Min < 0.99);
  assert.equal(at30Min, 1);
  assert.equal(at45Min, 1);
});

test('sampleWaveSurfaceY oscillates naturally around baseSurfaceY and flattens at full submersion', () => {
  const base = 420;
  const yA = sampleWaveSurfaceY(80, base, 1.2, 0.4);
  const yB = sampleWaveSurfaceY(240, base, 1.2, 0.4);
  assert.ok(Math.abs(yA - base) < 10);
  assert.ok(Math.abs(yB - base) < 10);
  assert.notEqual(yA, yB);

  const submergedY = sampleWaveSurfaceY(160, 0, 2.5, 1.0);
  assert.equal(submergedY, 0);
});
