import type { FruitClass } from './fruitMeta';

export interface ClassProbability {
  className: FruitClass;
  probability: number;
}

export interface ClassificationResult {
  topClass: FruitClass;
  topScore: number;
  isFresh: boolean;
  isLowConfidence: boolean;
  latencyMs: number;
  probabilities: ClassProbability[];
}

export interface ScanLogEntry {
  id: string;
  timestamp: number;
  source: 'upload' | 'camera' | 'paste';
  thumbnailDataUrl: string;
  topClass: FruitClass;
  topScore: number;
  isFresh: boolean;
  isLowConfidence: boolean;
  latencyMs: number;
}
