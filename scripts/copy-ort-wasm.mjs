import { cpSync, existsSync, mkdirSync, readdirSync } from 'node:fs';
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

mkdirSync(targetDir, { recursive: true });

const files = readdirSync(ortDistDir).filter(
  (name) => name.startsWith('ort-wasm') && (name.endsWith('.wasm') || name.endsWith('.mjs'))
);

for (const file of files) {
  cpSync(join(ortDistDir, file), join(targetDir, file));
}

console.log(`Copied ${files.length} ONNX Runtime WASM files to public/ort/`);
