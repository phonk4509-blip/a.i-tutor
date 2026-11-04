export type TextChunk = {
  idx: number;
  text: string;
};

const PARAGRAPH_SPLIT = /\r?\n\s*\r?\n/;
const SENTENCE_SPLIT = /(?<=[.!?])\s+(?=[A-Z0-9"'(\[])/;

function splitLong(
  text: string,
  maxChars: number,
  overlap: number,
): string[] {
  if (text.length <= maxChars) return [text];
  const pieces: string[] = [];
  let start = 0;
  while (start < text.length) {
    let end = Math.min(start + maxChars, text.length);
    if (end < text.length) {
      const window = text.slice(start, end);
      const lastBreak = Math.max(
        window.lastIndexOf(". "),
        window.lastIndexOf(" "),
      );
      if (lastBreak > maxChars * 0.5) {
        end = start + lastBreak + 1;
      }
    }
    pieces.push(text.slice(start, end).trim());
    if (end >= text.length) break;
    start = Math.max(end - overlap, start + 1);
  }
  return pieces.filter(Boolean);
}

export function chunkText(
  text: string,
  maxChars = 1000,
  overlap = 150,
): TextChunk[] {
  const normalized = text.replace(/\r\n/g, "\n").trim();
  if (!normalized) return [];

  const paragraphs = normalized
    .split(PARAGRAPH_SPLIT)
    .map(p => p.trim())
    .filter(Boolean);

  const pieces: string[] = [];
  let current = "";

  const flush = () => {
    if (current.trim()) pieces.push(current.trim());
    current = "";
  };

  for (const paragraph of paragraphs) {
    if (paragraph.length > maxChars) {
      flush();
      for (const piece of splitLong(paragraph, maxChars, overlap)) {
        pieces.push(piece);
      }
      continue;
    }
    const candidate = current ? `${current}\n\n${paragraph}` : paragraph;
    if (candidate.length > maxChars) {
      flush();
      current = paragraph;
    } else {
      current = candidate;
    }
  }
  flush();

  const sentences: string[] = [];
  for (const piece of pieces) {
    if (piece.length <= maxChars) {
      sentences.push(piece);
      continue;
    }
    let buffer = "";
    for (const sentence of piece.split(SENTENCE_SPLIT)) {
      if (buffer && `${buffer} ${sentence}`.length > maxChars) {
        sentences.push(buffer.trim());
        buffer = sentence;
      } else {
        buffer = buffer ? `${buffer} ${sentence}` : sentence;
      }
    }
    if (buffer.trim()) sentences.push(buffer.trim());
  }

  return sentences.map((t, idx) => ({ idx, text: t }));
}
