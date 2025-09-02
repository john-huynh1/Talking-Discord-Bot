import prism from "prism-media";

// Decode Opus → PCM 48kHz stereo 16-bit
export function createOpusDecoderStream() {
  return new prism.opus.Decoder({
    rate: 48000,
    channels: 2, // stereo (safe default)
    frameSize: 960,
  });
}
