import type { AspectLayout, TranscriptSegment } from "@/types/studio";

function parseVttTimestamp(ts: string): number | null {
  const clean = ts.trim().replace(",", ".");
  const parts = clean.split(":").map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n) || n < 0)) return null;

  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}

function stripVttTags(line: string): string {
  return line
    .replace(/<[^>]+>/g, "")
    .replace(/&nbsp;/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/\s+/g, " ")
    .trim();
}

/**
 * Parses YouTube WebVTT (.vtt) subtitles into clean, deduplicated TranscriptSegments.
 */
export function parseVttToSegments(vttContent: string): TranscriptSegment[] {
  const lines = vttContent.split(/\r?\n/);
  const segments: TranscriptSegment[] = [];

  let i = 0;
  while (i < lines.length) {
    const line = lines[i].trim();
    const match = line.match(
      /^(\d{1,2}:?\d{2}:\d{2}[.,]\d{3})\s+-->\s+(\d{1,2}:?\d{2}:\d{2}[.,]\d{3})/
    );

    if (!match) {
      i += 1;
      continue;
    }

    const startSec = parseVttTimestamp(match[1]);
    const endSec = parseVttTimestamp(match[2]);
    i += 1;

    const textLines: string[] = [];
    while (i < lines.length && lines[i].trim() !== "") {
      const cleaned = stripVttTags(lines[i]);
      if (cleaned) textLines.push(cleaned);
      i += 1;
    }

    const text = textLines.join(" ").replace(/\s+/g, " ").trim();
    if (
      startSec !== null &&
      endSec !== null &&
      endSec > startSec &&
      text.length > 0
    ) {
      const prev = segments[segments.length - 1];
      // YouTube auto-captions often repeat the previous line in rolling windows
      if (!prev || prev.text !== text) {
        segments.push({ startSec, endSec, text });
      }
    }
  }

  return segments;
}

/**
 * Slices transcript segments to [startSec, endSec], shifts timestamps to clip-relative (0-based),
 * and splits long lines into punchy 3-5 word Shorts/Reels cues.
 */
export function sliceAndChunkCaptions(
  segments: TranscriptSegment[],
  startSec: number,
  endSec: number
): TranscriptSegment[] {
  const clipDuration = Math.max(1, endSec - startSec);
  const overlapping = segments.filter(
    (s) => s.endSec > startSec && s.startSec < endSec
  );

  const cues: TranscriptSegment[] = [];

  for (const seg of overlapping) {
    const relStart = Math.max(0, seg.startSec - startSec);
    const relEnd = Math.min(clipDuration, seg.endSec - startSec);
    const span = relEnd - relStart;
    if (span <= 0.1) continue;

    const words = seg.text.split(/\s+/).filter(Boolean);
    if (words.length <= 5) {
      cues.push({ startSec: relStart, endSec: relEnd, text: seg.text });
      continue;
    }

    const chunkSize = 4;
    const numChunks = Math.ceil(words.length / chunkSize);
    const chunkDuration = span / numChunks;

    for (let idx = 0; idx < numChunks; idx++) {
      const chunkWords = words.slice(idx * chunkSize, (idx + 1) * chunkSize);
      const cStart = relStart + idx * chunkDuration;
      const cEnd = idx === numChunks - 1 ? relEnd : relStart + (idx + 1) * chunkDuration;
      cues.push({
        startSec: cStart,
        endSec: cEnd,
        text: chunkWords.join(" "),
      });
    }
  }

  return cues;
}

function formatAssTime(seconds: number): string {
  const safe = Math.max(0, seconds);
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = Math.floor(safe % 60);
  const centis = Math.floor((safe - Math.floor(safe)) * 100);
  return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}.${String(centis).padStart(2, "0")}`;
}

function sanitizeAssText(text: string): string {
  return text.replace(/\r?\n/g, " ").replace(/[{}]/g, "").trim();
}

/**
 * Generates an Advanced SubStation Alpha (.ass) subtitle file sized for 1080x1920 Shorts/Reels.
 */
export function buildAssSubtitles(
  cues: TranscriptSegment[],
  layout: AspectLayout
): string {
  const marginV = layout === "split_reaction" ? 420 : 280;

  const header = [
    "[Script Info]",
    "ScriptType: v4.00+",
    "PlayResX: 1080",
    "PlayResY: 1920",
    "WrapStyle: 0",
    "",
    "[V4+ Styles]",
    "Format: Name, Fontname, Fontsize, PrimaryColour, SecondaryColour, OutlineColour, BackColour, Bold, Italic, Underline, StrikeOut, ScaleX, ScaleY, Spacing, Angle, BorderStyle, Outline, Shadow, Alignment, MarginL, MarginR, MarginV, Encoding",
    `Style: Default,DejaVu Sans,58,&H00FFFFFF,&H0000FFFF,&H00000000,&H96000000,-1,0,0,0,100,100,0,0,1,5,2,2,60,60,${marginV},1`,
    "",
    "[Events]",
    "Format: Layer, Start, End, Style, Name, MarginL, MarginR, MarginV, Effect, Text",
  ];

  const events = cues
    .filter((c) => c.endSec > c.startSec && c.text.trim().length > 0)
    .map(
      (c) =>
        `Dialogue: 0,${formatAssTime(c.startSec)},${formatAssTime(c.endSec)},Default,,0,0,0,,${sanitizeAssText(c.text)}`
    );

  return [...header, ...events, ""].join("\n");
}
