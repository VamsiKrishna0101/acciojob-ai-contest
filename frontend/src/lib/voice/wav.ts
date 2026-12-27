const RATE = 16_000;

/** Makes a WAV file of a recording: one channel at 16 kHz, which is what speech recognition works with. */
export function toWav(pieces: Float32Array[], recordedAt: number): Blob {
  const recorded = new Float32Array(pieces.reduce((size, piece) => size + piece.length, 0));
  let offset = 0;
  for (const piece of pieces) {
    recorded.set(piece, offset);
    offset += piece.length;
  }

  const step = recordedAt / RATE;
  const length = Math.floor(recorded.length / step);
  const file = new DataView(new ArrayBuffer(44 + length * 2));
  const word = (at: number, text: string) => [...text].forEach((c, i) => file.setUint8(at + i, c.charCodeAt(0)));
  word(0, "RIFF");
  file.setUint32(4, 36 + length * 2, true);
  word(8, "WAVEfmt ");
  file.setUint32(16, 16, true);
  file.setUint16(20, 1, true); // Not compressed.
  file.setUint16(22, 1, true); // One channel.
  file.setUint32(24, RATE, true);
  file.setUint32(28, RATE * 2, true);
  file.setUint16(32, 2, true);
  file.setUint16(34, 16, true);
  word(36, "data");
  file.setUint32(40, length * 2, true);
  for (let i = 0; i < length; i++) {
    // The average of the samples that become one. Leaving some out would add a hiss.
    const from = Math.floor(i * step);
    const to = Math.max(from + 1, Math.floor((i + 1) * step));
    let sum = 0;
    for (let j = from; j < to; j++) sum += recorded[j]!;
    file.setInt16(44 + i * 2, Math.max(-1, Math.min(1, sum / (to - from))) * 0x7fff, true);
  }
  return new Blob([file], { type: "audio/wav" });
}
