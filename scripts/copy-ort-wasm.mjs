import { cpSync, existsSync, mkdirSync, rmSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const rootDir = resolve(__dirname, '..');
const ortDistDir = join(rootDir, 'node_modules', 'onnxruntime-web', 'dist');
const targetDir = join(rootDir, 'public', 'ort');

if (!existsSync(ortDistDir)) {
  console.error('Missing node_modules/onnxruntime-web/dist. Run npm install first.');
  process.exit(1);
}

rmSync(targetDir, { recursive: true, force: true });
mkdirSync(targetDir, { recursive: true });

// The app uses only the WASM execution provider, so it needs this pair only.
const files = ['ort-wasm-simd-threaded.mjs', 'ort-wasm-simd-threaded.wasm'];

for (const file of files) {
  if (!existsSync(join(ortDistDir, file))) {
    throw new Error(`Missing ONNX Runtime asset: ${file}`);
  }
  cpSync(join(ortDistDir, file), join(targetDir, file));
}

console.log(`Copied ${files.length} ONNX Runtime WASM files to public/ort/`);
