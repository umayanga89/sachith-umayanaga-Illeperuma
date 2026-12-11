export const AUDIO_FRAME_TYPE_PCM = 0x01;
export const TARGET_SAMPLE_RATE = 16000;

/**
 * Downsamples Float32 audio from sourceRate to targetRate using linear interpolation.
 */
export function resampleFloat32(
  input: Float32Array,
  sourceRate: number,
  targetRate: number,
): Float32Array {
  if (sourceRate === targetRate || input.length === 0) {
    return input;
  }
  const ratio = sourceRate / targetRate;
  const outputLength = Math.max(1, Math.floor(input.length / ratio));
  const output = new Float32Array(outputLength);
  for (let i = 0; i < outputLength; i++) {
    const pos = i * ratio;
    const idx = Math.floor(pos);
    const frac = pos - idx;
    const s0 = input[idx] ?? 0;
    const s1 = input[Math.min(idx + 1, input.length - 1)] ?? s0;
    output[i] = s0 + (s1 - s0) * frac;
  }
  return output;
}

/**
 * Converts Float32 samples [-1, 1] to Int16 PCM.
 */
export function float32ToInt16(input: Float32Array): Int16Array {
  const out = new Int16Array(input.length);
  for (let i = 0; i < input.length; i++) {
    const clamped = Math.max(-1, Math.min(1, input[i]));
    out[i] = clamped < 0 ? Math.round(clamped * 0x8000) : Math.round(clamped * 0x7fff);
  }
  return out;
}

/**
 * Converts Int16 PCM back to Float32 [-1, 1].
 */
export function int16ToFloat32(input: Int16Array): Float32Array {
  const out = new Float32Array(input.length);
  for (let i = 0; i < input.length; i++) {
    out[i] = input[i] / (input[i] < 0 ? 0x8000 : 0x7fff);
  }
  return out;
}

/**
 * Computes normalized RMS audio level [0, 1] for VU meters.
 */
export function computeRmsLevel(samples: Float32Array): number {
  if (samples.length === 0) return 0;
  let sum = 0;
  for (let i = 0; i < samples.length; i++) {
    sum += samples[i] * samples[i];
  }
  const rms = Math.sqrt(sum / samples.length);
  return Math.min(1, Number((rms * 2.8).toFixed(3)));
}

/**
 * Packs a binary audio frame:
 * [0]: frameType (0x01)
 * [1]: senderId byte length (uint8)
 * [2..2+len): UTF-8 senderId bytes
 * [2+len..): Int16 PCM little-endian payload
 */
export function packAudioFrame(senderId: string, pcm: Int16Array): Uint8Array {
  const encoder = new TextEncoder();
  const idBytes = encoder.encode(senderId).slice(0, 255);
  const headerLen = 2 + idBytes.length;
  // Ensure even byte offset for Int16 alignment by copying bytes directly
  const buffer = new Uint8Array(headerLen + pcm.byteLength);
  buffer[0] = AUDIO_FRAME_TYPE_PCM;
  buffer[1] = idBytes.length;
  buffer.set(idBytes, 2);
  const pcmBytes = new Uint8Array(pcm.buffer, pcm.byteOffset, pcm.byteLength);
  buffer.set(pcmBytes, headerLen);
  return buffer;
}

/**
 * Unpacks a binary audio frame into senderId and Int16Array PCM samples.
 */
export function unpackAudioFrame(
  packet: Uint8Array,
): { senderId: string; pcm: Int16Array } | null {
  if (packet.byteLength < 4 || packet[0] !== AUDIO_FRAME_TYPE_PCM) {
    return null;
  }
  const idLen = packet[1];
  const headerLen = 2 + idLen;
  if (packet.byteLength <= headerLen) {
    return null;
  }
  const decoder = new TextDecoder();
  const senderId = decoder.decode(packet.subarray(2, headerLen));
  const payloadBytes = packet.subarray(headerLen);
  const sampleCount = Math.floor(payloadBytes.byteLength / 2);
  if (sampleCount === 0) {
    return null;
  }
  const alignedCopy = new Uint8Array(sampleCount * 2);
  alignedCopy.set(payloadBytes.subarray(0, sampleCount * 2));
  const pcm = new Int16Array(alignedCopy.buffer);
  return { senderId, pcm };
}
