// Runs next to the browser's sound engine and hands over what the microphone picks up, in small pieces.
class Microphone extends AudioWorkletProcessor {
  piece = new Float32Array(2048);
  size = 0;

  process([[samples]]) {
    if (!samples) return true;
    this.piece.set(samples, this.size);
    this.size += samples.length;
    if (this.size === this.piece.length) {
      this.port.postMessage(this.piece); // Sends a copy.
      this.size = 0;
    }
    return true;
  }
}
registerProcessor("microphone", Microphone);
