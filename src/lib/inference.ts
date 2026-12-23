import * as ort from 'onnxruntime-web/wasm';
import type { FruitClass } from './fruitMeta';
import type { ClassProbability, ClassificationResult } from './types';

const INPUT_SIZE = 224;
const MEAN: [number, number, number] = [0.485, 0.456, 0.406];
const STD: [number, number, number] = [0.229, 0.224, 0.225];
const LOW_CONFIDENCE_THRESHOLD = 0.6;

let sessionPromise: Promise<{
  session: ort.InferenceSession;
  classes: FruitClass[];
}> | null = null;

let canvasEl: HTMLCanvasElement | null = null;

function getProcessingCanvas(): HTMLCanvasElement {
  if (!canvasEl) {
    canvasEl = document.createElement('canvas');
    canvasEl.width = INPUT_SIZE;
    canvasEl.height = INPUT_SIZE;
  }
  return canvasEl;
}

async function fetchModelBuffer(
  url: string,
  onProgress?: (loadedBytes: number, totalBytes: number) => void
): Promise<ArrayBuffer> {
  const response = await fetch(url);
  if (!response.ok) {
    throw new Error(`Không thể tải tệp mô hình (${response.status})`);
  }

  const contentLength = Number(response.headers.get('content-length') ?? 0);
  if (!response.body || !onProgress) {
    const buffer = await response.arrayBuffer();
    if (onProgress) {
      onProgress(buffer.byteLength, buffer.byteLength);
    }
    return buffer;
  }

  const reader = response.body.getReader();
  const chunks: Uint8Array[] = [];
  let loaded = 0;

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;
    if (value) {
      chunks.push(value);
      loaded += value.byteLength;
      onProgress(loaded, contentLength);
    }
  }

  const merged = new Uint8Array(loaded);
  let offset = 0;
  for (const chunk of chunks) {
    merged.set(chunk, offset);
    offset += chunk.byteLength;
  }

  return merged.buffer;
}

export async function loadModel(
  onProgress?: (loadedBytes: number, totalBytes: number) => void
): Promise<{ session: ort.InferenceSession; classes: FruitClass[] }> {
  if (!sessionPromise) {
    sessionPromise = (async () => {
      ort.env.wasm.wasmPaths = '/ort/';
      ort.env.wasm.numThreads = 1;

      const [classesResponse, modelBuffer] = await Promise.all([
        fetch('/models/classes.json'),
        fetchModelBuffer('/models/fruit_classifier.onnx', onProgress),
      ]);

      if (!classesResponse.ok) {
        throw new Error(`Không thể tải danh sách nhãn (${classesResponse.status})`);
      }

      const classes = (await classesResponse.json()) as FruitClass[];
      const session = await ort.InferenceSession.create(modelBuffer, {
        executionProviders: ['wasm'],
        graphOptimizationLevel: 'all',
      });

      return { session, classes };
    })().catch((err) => {
      sessionPromise = null;
      throw err;
    });
  }

  return sessionPromise;
}

export function preprocessImage(
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement
): Float32Array {
  const srcWidth =
    source instanceof HTMLVideoElement
      ? source.videoWidth
      : source instanceof HTMLImageElement
        ? source.naturalWidth
        : source.width;
  const srcHeight =
    source instanceof HTMLVideoElement
      ? source.videoHeight
      : source instanceof HTMLImageElement
        ? source.naturalHeight
        : source.height;

  if (srcWidth === 0 || srcHeight === 0) {
    throw new Error('Ảnh hoặc khung hình camera chưa sẵn sàng để phân tích.');
  }

  const cropSide = Math.min(srcWidth, srcHeight);
  const sx = (srcWidth - cropSide) / 2;
  const sy = (srcHeight - cropSide) / 2;

  const canvas = getProcessingCanvas();
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Trình duyệt không hỗ trợ Canvas 2D.');
  }

  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(source, sx, sy, cropSide, cropSide, 0, 0, INPUT_SIZE, INPUT_SIZE);

  const { data } = ctx.getImageData(0, 0, INPUT_SIZE, INPUT_SIZE);
  const area = INPUT_SIZE * INPUT_SIZE;
  const tensorData = new Float32Array(3 * area);

  for (let i = 0; i < area; i++) {
    const pixelIdx = i * 4;
    const r = data[pixelIdx] / 255;
    const g = data[pixelIdx + 1] / 255;
    const b = data[pixelIdx + 2] / 255;

    tensorData[i] = (r - MEAN[0]) / STD[0];
    tensorData[area + i] = (g - MEAN[1]) / STD[1];
    tensorData[2 * area + i] = (b - MEAN[2]) / STD[2];
  }

  return tensorData;
}

function softmax(logits: Float32Array): number[] {
  let maxVal = -Infinity;
  for (let i = 0; i < logits.length; i++) {
    if (logits[i] > maxVal) maxVal = logits[i];
  }

  const exps = new Array<number>(logits.length);
  let sum = 0;
  for (let i = 0; i < logits.length; i++) {
    const v = Math.exp(logits[i] - maxVal);
    exps[i] = v;
    sum += v;
  }

  for (let i = 0; i < exps.length; i++) {
    exps[i] /= sum;
  }

  return exps;
}

export async function classifyImage(
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement
): Promise<ClassificationResult> {
  const { session, classes } = await loadModel();

  const t0 = performance.now();
  const inputData = preprocessImage(source);
  const inputTensor = new ort.Tensor('float32', inputData, [1, 3, INPUT_SIZE, INPUT_SIZE]);

  const inputName = session.inputNames[0] ?? 'input';
  const outputName = session.outputNames[0] ?? 'logits';
  const outputs = await session.run({ [inputName]: inputTensor });
  const logits = outputs[outputName].data as Float32Array;
  const latencyMs = performance.now() - t0;

  const probs = softmax(logits);
  const probabilities: ClassProbability[] = classes
    .map((className, index) => ({
      className,
      probability: probs[index] ?? 0,
    }))
    .sort((a, b) => b.probability - a.probability);

  const top = probabilities[0];
  const isFresh = top.className.startsWith('fresh');

  return {
    topClass: top.className,
    topScore: top.probability,
    isFresh,
    isLowConfidence: top.probability < LOW_CONFIDENCE_THRESHOLD,
    latencyMs,
    probabilities,
  };
}

export function createThumbnailDataUrl(
  source: HTMLImageElement | HTMLVideoElement | HTMLCanvasElement,
  size = 112
): string {
  const srcWidth =
    source instanceof HTMLVideoElement
      ? source.videoWidth
      : source instanceof HTMLImageElement
        ? source.naturalWidth
        : source.width;
  const srcHeight =
    source instanceof HTMLVideoElement
      ? source.videoHeight
      : source instanceof HTMLImageElement
        ? source.naturalHeight
        : source.height;

  const cropSide = Math.min(srcWidth, srcHeight);
  const sx = (srcWidth - cropSide) / 2;
  const sy = (srcHeight - cropSide) / 2;

  const thumb = document.createElement('canvas');
  thumb.width = size;
  thumb.height = size;
  const ctx = thumb.getContext('2d');
  if (!ctx || cropSide === 0) return '';

  ctx.drawImage(source, sx, sy, cropSide, cropSide, 0, 0, size, size);
  return thumb.toDataURL('image/jpeg', 0.72);
}
