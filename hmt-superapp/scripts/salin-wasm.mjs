// Salin mesin WASM ke public supaya dilayani dari domain sendiri. Jalan otomatis sebelum dev dan build.
import { cpSync, mkdirSync } from 'node:fs';
const akar = new URL('../', import.meta.url), ke = new URL('public/biometrik/wasm/', akar); mkdirSync(ke, { recursive: true });
for (const f of ['@mediapipe/tasks-vision/wasm/vision_wasm_internal.js', '@mediapipe/tasks-vision/wasm/vision_wasm_internal.wasm', 'onnxruntime-web/dist/ort-wasm-simd-threaded.mjs', 'onnxruntime-web/dist/ort-wasm-simd-threaded.wasm']) cpSync(new URL('node_modules/' + f, akar), new URL(f.split('/').at(-1), ke));
