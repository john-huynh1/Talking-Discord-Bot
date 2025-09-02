import { createAudioResource, StreamType } from "@discordjs/voice";
import fs from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import OpenAI from "openai";

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY });

/**
 * Write PCM buffer to a temporary WAV file for STT
 */
function writeTempWav(
  pcmBuffer,
  { sampleRate = 48000, channels = 2, bits = 16 } = {}
) {
  const wavPath = join(
    tmpdir(),
    `utt-${Date.now()}-${Math.random().toString(36).slice(2)}.wav`
  );
  const byteRate = (sampleRate * channels * bits) / 8;
  const blockAlign = (channels * bits) / 8;
  const dataSize = pcmBuffer.length;

  const header = Buffer.alloc(44);
  header.write("RIFF", 0);
  header.writeUInt32LE(36 + dataSize, 4);
  header.write("WAVE", 8);

  header.write("fmt ", 12);
  header.writeUInt32LE(16, 16);
  header.writeUInt16LE(1, 20);
  header.writeUInt16LE(channels, 22);
  header.writeUInt32LE(sampleRate, 24);
  header.writeUInt32LE(byteRate, 28);
  header.writeUInt16LE(blockAlign, 32);
  header.writeUInt16LE(bits, 34);

  header.write("data", 36);
  header.writeUInt32LE(dataSize, 40);

  fs.writeFileSync(wavPath, Buffer.concat([header, pcmBuffer]));
  return wavPath;
}

/**
 * Main pipeline: PCM → STT → Chat → TTS → AudioResource
 */
export async function handleUtterance({ pcmBuffer }) {
  if (!pcmBuffer || pcmBuffer.length < 32000) return null;

  let wavPath;
  try {
    // 1) STT
    wavPath = writeTempWav(pcmBuffer);
    const stt = await openai.audio.transcriptions.create({
      file: fs.createReadStream(wavPath),
      model: "gpt-4o-transcribe",
    });
    const userText = (stt.text || "").trim();
    if (!userText) return null;
    console.log("👂 STT:", userText);

    // 2) Chat
    const chat = await openai.chat.completions.create({
      model: "gpt-4o-mini",
      temperature: 0.7,
      messages: [
        {
          role: "system",
          content:
            "You are a concise, friendly assistant in a Discord voice channel.",
        },
        { role: "user", content: userText },
      ],
    });
    const reply = chat.choices?.[0]?.message?.content?.trim() || "Got it.";
    console.log("🤖 Chat:", reply);

    // 3) TTS (returns MP3/OGG/WAV, we’ll transcode with ffmpeg)
    const ttsResp = await openai.audio.speech.create({
      model: "gpt-4o-mini-tts",
      voice: "alloy",
      input: reply,
      format: "mp3",
    });
    const arrayBuf = await ttsResp.arrayBuffer();
    const mp3Buffer = Buffer.from(arrayBuf);

    return await containerToAudioResource(mp3Buffer);
  } catch (err) {
    if (err.status === 429) {
      console.error("⚠️ OpenAI API quota exceeded. Check billing/limits.");
      return null;
    }
    console.error("❌ handleUtterance failed:", err);
    return null;
  } finally {
    if (wavPath) {
      fs.promises.unlink(wavPath).catch(() => {});
    }
  }
}

/**
 * Convert MP3/OGG → PCM 48kHz stereo with ffmpeg
 */
import { PassThrough } from "node:stream";
import child_process from "node:child_process";

export async function containerToAudioResource(containerBuffer) {
  const input = new PassThrough();
  input.end(containerBuffer);

  const ff = child_process.spawn("ffmpeg", [
    "-hide_banner",
    "-loglevel",
    "error",
    "-i",
    "pipe:0",
    "-f",
    "s16le",
    "-ar",
    "48000",
    "-ac",
    "2",
    "pipe:1",
  ]);

  input.pipe(ff.stdin);

  const pcmOut = new PassThrough();
  ff.stdout.pipe(pcmOut);

  return createAudioResource(pcmOut, {
    inputType: StreamType.Raw,
  });
}
