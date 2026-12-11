import test from 'node:test';
import assert from 'node:assert/strict';
import {
  DEFAULT_FREQUENCY,
  findNextActiveFrequency,
  frequencyToPercent,
  isValidFrequencyInput,
  normalizeFrequency,
  parseFrequencyFromSearch,
  stepFrequency,
} from './frequency';

test('normalizeFrequency clamps bounds and snaps to 0.1 MHz', () => {
  assert.equal(normalizeFrequency('98.54'), '98.5');
  assert.equal(normalizeFrequency('98.56'), '98.6');
  assert.equal(normalizeFrequency(60), '76.0');
  assert.equal(normalizeFrequency(120), '108.0');
  assert.equal(normalizeFrequency('invalid'), DEFAULT_FREQUENCY);
});

test('isValidFrequencyInput validates numeric ranges cleanly', () => {
  assert.equal(isValidFrequencyInput('98.5'), true);
  assert.equal(isValidFrequencyInput('76.0'), true);
  assert.equal(isValidFrequencyInput('108.0'), true);
  assert.equal(isValidFrequencyInput('75.9'), false);
  assert.equal(isValidFrequencyInput('108.1'), false);
  assert.equal(isValidFrequencyInput('abc'), false);
});

test('stepFrequency increments and decrements without floating-point drift', () => {
  assert.equal(stepFrequency('98.5', 1), '98.6');
  assert.equal(stepFrequency('98.5', -1), '98.4');
  assert.equal(stepFrequency('108.0', 5), '108.0');
  assert.equal(stepFrequency('76.0', -5), '76.0');
});

test('frequencyToPercent maps bounds accurately', () => {
  assert.equal(frequencyToPercent('76.0'), 0);
  assert.equal(frequencyToPercent('108.0'), 100);
  assert.equal(frequencyToPercent('92.0'), 50);
});

test('parseFrequencyFromSearch extracts valid ?freq query param', () => {
  assert.equal(parseFrequencyFromSearch('?freq=101.3'), '101.3');
  assert.equal(parseFrequencyFromSearch('?freq=999'), DEFAULT_FREQUENCY);
  assert.equal(parseFrequencyFromSearch(''), DEFAULT_FREQUENCY);
});

test('findNextActiveFrequency scans upward and wraps around', () => {
  assert.equal(findNextActiveFrequency('90.0', ['88.0', '94.5', '102.3']), '94.5');
  assert.equal(findNextActiveFrequency('102.3', ['88.0', '94.5', '102.3']), '88.0');
  assert.equal(findNextActiveFrequency('94.5', ['94.5']), null);
  assert.equal(findNextActiveFrequency('94.5', []), null);
});
