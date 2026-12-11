import test from 'node:test';
import assert from 'node:assert/strict';
import {
  computeRmsLevel,
  float32ToInt16,
  int16ToFloat32,
  packAudioFrame,
  resampleFloat32,
  unpackAudioFrame,
} from './audioCodec';

test('float32ToInt16 and int16ToFloat32 round-trip within quantization tolerance', () => {
  const original = new Float32Array([-1, -0.5, 0, 0.5, 1]);
  const encoded = float32ToInt16(original);
  const decoded = int16ToFloat32(encoded);
  for (let i = 0; i < original.length; i++) {
    assert.ok(Math.abs(original[i] - decoded[i]) < 0.001);
  }
});

test('resampleFloat32 downsamples 48kHz to 16kHz at 1/3 length', () => {
  const input = new Float32Array(480).fill(0.25);
  const output = resampleFloat32(input, 48000, 16000);
  assert.equal(output.length, 160);
  assert.ok(Math.abs(output[0] - 0.25) < 0.0001);
});

test('packAudioFrame and unpackAudioFrame preserve senderId and PCM samples', () => {
  const pcm = new Int16Array([120, -450, 16000, -32000]);
  const packed = packAudioFrame('user-alpha-7', pcm);
  const unpacked = unpackAudioFrame(packed);
  assert.ok(unpacked);
  assert.equal(unpacked.senderId, 'user-alpha-7');
  assert.deepEqual(Array.from(unpacked.pcm), [120, -450, 16000, -32000]);
});

test('unpackAudioFrame rejects malformed packets', () => {
  assert.equal(unpackAudioFrame(new Uint8Array([0x02, 1, 65, 0, 0])), null);
  assert.equal(unpackAudioFrame(new Uint8Array([0x01])), null);
});

test('computeRmsLevel returns bounded level [0, 1]', () => {
  assert.equal(computeRmsLevel(new Float32Array([])), 0);
  assert.equal(computeRmsLevel(new Float32Array([0, 0, 0])), 0);
  assert.equal(computeRmsLevel(new Float32Array([1, -1, 1, -1])), 1);
});
