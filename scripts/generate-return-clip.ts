/**
 * Generates only the leave-path proctoring clip (tab switch / window blur /
 * face lost), using the same voice and encoding as generate-proctor-voice.ts.
 *
 *   bun scripts/generate-return-clip.ts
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

const CLIPS: Record<string, string> = {
  "return-intro":
    "Warning! Return to the exam now. Your exam will be submitted when the countdown ends.",
};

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
      const audio = await tts.generate(text, { voice: VOICE, speed: 0.98 });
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
}

void main().catch((error) => {
  console.error(error);
  process.exitCode = 1;
});
