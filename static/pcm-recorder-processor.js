/**
 * PCMRecorderProcessor (AudioWorklet)
 * Captures microphone audio, resamples to 16,000 Hz PCM16 (little-endian),
 * and streams binary chunks to the main thread.
 */
class PCMRecorderProcessor extends AudioWorkletProcessor {
  constructor() {
    super();
    this.targetSampleRate = 16000;
    this.inputSampleRate = sampleRate;
    this.resampleRatio = this.inputSampleRate / this.targetSampleRate;
    this.bufferSize = 2048; // ~128ms chunks at 16kHz
    this.outputBuffer = new Int16Array(this.bufferSize);
    this.outputIndex = 0;
    this.resampleOffset = 0;
  }

  process(inputs, outputs, parameters) {
    const input = inputs[0];
    if (!input || !input[0]) return true;

    const channelData = input[0];
    const len = channelData.length;

    if (Math.abs(this.inputSampleRate - this.targetSampleRate) < 1) {
      for (let i = 0; i < len; i++) {
        const s = Math.max(-1, Math.min(1, channelData[i]));
        this.outputBuffer[this.outputIndex++] = s < 0 ? s * 0x8000 : s * 0x7FFF;
        if (this.outputIndex >= this.bufferSize) {
          this.flushBuffer();
        }
      }
    } else {
      while (this.resampleOffset < len - 1) {
        const i1 = Math.floor(this.resampleOffset);
        const i2 = Math.min(i1 + 1, len - 1);
        const frac = this.resampleOffset - i1;
        const s = (1 - frac) * channelData[i1] + frac * channelData[i2];
        const clamped = Math.max(-1, Math.min(1, s));

        this.outputBuffer[this.outputIndex++] = clamped < 0 ? clamped * 0x8000 : clamped * 0x7FFF;
        if (this.outputIndex >= this.bufferSize) {
          this.flushBuffer();
        }

        this.resampleOffset += this.resampleRatio;
      }
      this.resampleOffset -= len;
      if (this.resampleOffset < 0) this.resampleOffset = 0;
    }

    return true;
  }

  flushBuffer() {
    const copy = new Int16Array(this.outputBuffer);
    this.port.postMessage(copy.buffer, [copy.buffer]);
    this.outputIndex = 0;
  }
}

registerProcessor("pcm-recorder-processor", PCMRecorderProcessor);
