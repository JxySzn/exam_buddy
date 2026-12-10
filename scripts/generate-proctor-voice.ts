/**
 * Regenerates the pre-rendered proctoring voice clips.
 *
 *   bun scripts/generate-proctor-voice.ts
 *
 * Uses Kokoro-82M (Apache-2.0) with the `af_heart` voice, then encodes to MP3
 * with ffmpeg. The output is committed so the exam never downloads a model or
 * waits for inference while it is running.
 */
import { execFile } from "node:child_process";
import { mkdir, mkdtemp, rm, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { promisify } from "node:util";

import { KokoroTTS } from "kokoro-js";

const exec = promisify(execFile);

const OUTPUT_DIR = "public/audio/proctor";
const MODEL_ID = "onnx-community/Kokoro-82M-v1.0-ONNX";
const VOICE = "af_heart";

const ONES = [
  "zero", "one", "two", "three", "four", "five", "six", "seven", "eight",
  "nine", "ten", "eleven", "twelve", "thirteen", "fourteen", "fifteen",
  "sixteen", "seventeen", "eighteen", "nineteen",
];
const TENS = ["", "", "twenty", "thirty", "forty", "fifty", "sixty"];

function numberWords(value: number) {
  if (value < 20) return ONES[value];
  const tens = TENS[Math.floor(value / 10)];
  const ones = value % 10;
  return ones === 0 ? tens : `${tens}-${ONES[ones]}`;
}

const CLIPS: Record<string, string> = {
  "warning-1": "Do not look away. Warning one of three.",
  "warning-2": "Do not look away. Warning two of three.",
  "warning-3": "Do not look away. Final warning.",
  "countdown-intro": "Do not look away.",
  "return-intro":
    "Warning! Return to the exam now. Your exam will be submitted when the countdown ends.",
};

for (let value = 1; value <= 60; value += 1) {
  const words = numberWords(value);
  CLIPS[`count-${value}`] = `${words[0].toUpperCase()}${words.slice(1)}.`;
}

const NUMBERS = new Set(
  Object.keys(CLIPS).filter((name) => name.startsWith("count-")),
);

const TRIM_SILENCE =
  "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05," +
  "areverse," +
  "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05," +
  "areverse," +
  "volume=5dB";

async function main() {
  await mkdir(OUTPUT_DIR, { recursive: true });
  const workDir = await mkdtemp(join(tmpdir(), "proctor-voice-"));

  console.log(`Loading ${MODEL_ID}…`);
  const tts = await KokoroTTS.from_pretrained(MODEL_ID, {
    dtype: "q8",
    device: "cpu",
    progress_callback: (progress) => {
      if (progress.status === "progress" && progress.progress != null) {
        process.stdout.write(`\r  model ${Math.round(progress.progress)}%   `);
      }
    },
  });
  console.log("\nModel ready.");

  try {
    for (const [name, text] of Object.entries(CLIPS)) {
      const speed = NUMBERS.has(name) ? 1.15 : 0.98;
      const audio = await tts.generate(text, { voice: VOICE, speed });
      const wavPath = join(workDir, `${name}.wav`);
      await writeFile(wavPath, Buffer.from(audio.toWav()));
      await exec("ffmpeg", [
        "-y",
        "-loglevel",
        "error",
        "-i",
        wavPath,
        "-af",
        TRIM_SILENCE,
        "-codec:a",
        "libmp3lame",
        "-q:a",
        "4",
        "-ar",
        "24000",
        "-ac",
        "1",
        join(OUTPUT_DIR, `${name}.mp3`),
      ]);
      console.log(`✓ ${name}.mp3`);
    }
  } finally {
    await rm(workDir, { recursive: true, force: true });
  }

  console.log(`\nWrote ${Object.keys(CLIPS).length} clips to ${OUTPUT_DIR}.`);
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
