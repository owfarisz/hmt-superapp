/** Mesin wajah di browser: MediaPipe Face Landmarker untuk titik wajah, SFace (OpenCV Zoo) untuk pola wajah. Dimuat hanya saat kamera wajah dibuka. */
import type { FaceLandmarker, NormalizedLandmark } from '@mediapipe/tasks-vision';
import type { InferenceSession } from 'onnxruntime-web/wasm';
import { luruskan, type Bingkai } from './wajah';

export interface Baca extends Bingkai { titik?: [number, number][] }
export interface Mesin { baca: (v: HTMLVideoElement | HTMLCanvasElement, kini: number) => Baca; pola: (v: HTMLVideoElement | HTMLCanvasElement, titik: [number, number][]) => Promise<Float32Array> }

let janji: Promise<Mesin> | null = null;
export const siapkanMesin = () => (janji ??= muat().catch((e) => { janji = null; throw e; }));

async function muat(): Promise<Mesin> {
  const [{ FaceLandmarker, FilesetResolver }, ort] = await Promise.all([import('@mediapipe/tasks-vision'), import('onnxruntime-web/wasm')]);
  ort.env.wasm.wasmPaths = '/biometrik/wasm/'; ort.env.wasm.numThreads = 1; ort.env.logLevel = 'error';
  const opsi = (delegate: 'GPU' | 'CPU') => ({ baseOptions: { modelAssetPath: '/biometrik/v1/face_landmarker.task', delegate }, runningMode: 'VIDEO' as const, numFaces: 2, outputFaceBlendshapes: true });
  const [lm, sesi] = await Promise.all([
    FilesetResolver.forVisionTasks('/biometrik/wasm').then((f) => FaceLandmarker.createFromOptions(f, opsi('GPU')).catch(() => FaceLandmarker.createFromOptions(f, opsi('CPU')))),
    ort.InferenceSession.create('/biometrik/v1/sface_int8.onnx', { executionProviders: ['wasm'], logSeverityLevel: 3 }) as Promise<InferenceSession>,
  ]);
  const wajah = document.createElement('canvas'); wajah.width = wajah.height = 112; const g = wajah.getContext('2d', { willReadFrequently: true })!; let akhir = 0;
  const ukuran = (v: HTMLVideoElement | HTMLCanvasElement): [number, number] => v instanceof HTMLVideoElement ? [v.videoWidth, v.videoHeight] : [v.width, v.height];
  const potong = (v: HTMLVideoElement | HTMLCanvasElement, titik: [number, number][]) => { g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, 112, 112); g.imageSmoothingQuality = 'high'; g.setTransform(...luruskan(titik)); g.drawImage(v, 0, 0); g.setTransform(1, 0, 0, 1, 0, 0); return g.getImageData(0, 0, 112, 112).data; };
  return {
    baca: (v, kini) => bacaWajah(lm, v, (akhir = Math.max(akhir + 1, Math.round(kini))), ukuran(v), potong),
    pola: async (v, titik) => {
      const d = potong(v, titik), N = 112 * 112, x = new Float32Array(3 * N); for (let i = 0; i < N; i++) { x[i] = d[i * 4]; x[N + i] = d[i * 4 + 1]; x[2 * N + i] = d[i * 4 + 2]; }
      const o = await sesi.run({ [sesi.inputNames[0]]: new ort.Tensor('float32', x, [1, 3, 112, 112]) }); return Float32Array.from(o[sesi.outputNames[0]].data as Float32Array);
    },
  };
}

function bacaWajah(lm: FaceLandmarker, v: HTMLVideoElement | HTMLCanvasElement, kini: number, [w, h]: [number, number], potong: (v: HTMLVideoElement | HTMLCanvasElement, t: [number, number][]) => Uint8ClampedArray): Baca {
  const r = lm.detectForVideo(v, kini), n = r.faceLandmarks.length, kosong: Baca = { wajah: n, toleh: 0, tunduk: 0.55, kedip: 0, lebar: 0, geser: 0, terang: 128 }; if (n !== 1) return kosong;
  const p: NormalizedLandmark[] = r.faceLandmarks[0], px = (i: number): [number, number] => [p[i].x * w, p[i].y * h];
  const urut = (a: [number, number], b: [number, number]) => (a[0] <= b[0] ? [a, b] : [b, a]); const [m1, m2] = urut(px(468), px(473)), [b1, b2] = urut(px(61), px(291)), titik = [m1, m2, px(1), b1, b2];
  const [kiri, kanan] = urut(px(234), px(454)), lebar = kanan[0] - kiri[0], atas = p[10].y, bawah = p[152].y, skor = (k: string) => r.faceBlendshapes?.[0]?.categories.find((c) => c.categoryName === k)?.score ?? 0;
  const d = potong(v, titik); let terang = 0; for (let i = 0; i < d.length; i += 16) terang += 0.299 * d[i] + 0.587 * d[i + 1] + 0.114 * d[i + 2];
  return { wajah: 1, titik, toleh: ((px(1)[0] - kiri[0]) / lebar - 0.5) * 2, tunduk: (p[1].y - atas) / (bawah - atas), kedip: (skor('eyeBlinkLeft') + skor('eyeBlinkRight')) / 2, lebar: lebar / Math.min(w, h), geser: Math.hypot((kiri[0] + kanan[0]) / 2 / w - 0.5, ((atas + bawah) / 2 - 0.5) * 0.8), terang: terang / (d.length / 16) };
}
