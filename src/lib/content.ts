export type ParsedLesson = {
  paragraphs: string[];
  keyPoints: string[];
};

/**
 * Lesson bodies are stored as plain text: paragraphs separated by blank
 * lines, optionally ending with a "Key points:" block of "- item" lines.
 */
export function parseLessonBody(body: string): ParsedLesson {
  const paragraphs: string[] = [];
  const keyPoints: string[] = [];
  const blocks = body.split(/\n\s*\n/);

  for (const block of blocks) {
    const trimmed = block.trim();
    if (!trimmed) continue;
    if (/^key\s*points\s*:?\s*$/i.test(trimmed) || /^key\s*points\s*:/i.test(trimmed)) {
      const rest = trimmed.replace(/^key\s*points\s*:?\s*/i, "");
      for (const line of rest.split("\n")) {
        const t = line.trim().replace(/^[-•]\s*/, "");
        if (t) keyPoints.push(t);
      }
    } else {
      paragraphs.push(trimmed);
    }
  }

  return { paragraphs, keyPoints };
}
