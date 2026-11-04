import { EmbeddingModel, FlagEmbedding } from "fastembed";

export const EMBEDDING_DIM = 384;

let modelPromise: Promise<FlagEmbedding> | null = null;

function getModel(): Promise<FlagEmbedding> {
  if (!modelPromise) {
    modelPromise = FlagEmbedding.init({
      model: EmbeddingModel.BGESmallENV15,
      showDownloadProgress: true,
    }).catch(error => {
      modelPromise = null;
      throw error;
    });
  }
  return modelPromise;
}

async function collect(
  generator: AsyncGenerator<number[][], void, unknown>,
): Promise<number[][]> {
  const out: number[][] = [];
  for await (const batch of generator) {
    out.push(...batch);
  }
  return out;
}

export async function embedPassages(texts: string[]): Promise<number[][]> {
  if (texts.length === 0) return [];
  const model = await getModel();
  return collect(model.passageEmbed(texts, 16));
}

export async function embedQuery(text: string): Promise<number[]> {
  const model = await getModel();
  return model.queryEmbed(text);
}

export function toBlob(vector: number[]): Buffer {
  return Buffer.from(new Float32Array(vector).buffer);
}

export function fromBlob(blob: Buffer): Float32Array {
  return new Float32Array(
    blob.buffer.slice(blob.byteOffset, blob.byteOffset + blob.byteLength),
  );
}

export function cosineSimilarity(a: Float32Array, b: Float32Array): number {
  const len = Math.min(a.length, b.length);
  let dot = 0;
  let normA = 0;
  let normB = 0;
  for (let i = 0; i < len; i++) {
    dot += a[i] * b[i];
    normA += a[i] * a[i];
    normB += b[i] * b[i];
  }
  if (normA === 0 || normB === 0) return 0;
  return dot / (Math.sqrt(normA) * Math.sqrt(normB));
}
