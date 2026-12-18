import type { ClipCandidate, VideoMetadata } from "@/types/studio";

/**
 * Extracts a canonical 11-character YouTube video ID from common YouTube URL formats.
 */
export function extractYouTubeVideoId(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;

  try {
    const parsed = new URL(trimmed);
    const host = parsed.hostname.replace(/^www\./, "").toLowerCase();

    if (host === "youtu.be") {
      const id = parsed.pathname.split("/").filter(Boolean)[0] ?? "";
      return /^[a-zA-Z0-9_-]{11}$/.test(id) ? id : null;
    }

    if (host === "youtube.com" || host === "m.youtube.com" || host === "music.youtube.com") {
      const v = parsed.searchParams.get("v");
      if (v && /^[a-zA-Z0-9_-]{11}$/.test(v)) return v;

      const parts = parsed.pathname.split("/").filter(Boolean);
      if (
        parts.length >= 2 &&
        (parts[0] === "shorts" || parts[0] === "live" || parts[0] === "embed")
      ) {
        return /^[a-zA-Z0-9_-]{11}$/.test(parts[1]) ? parts[1] : null;
      }
    }
  } catch {
    if (/^[a-zA-Z0-9_-]{11}$/.test(trimmed)) {
      return trimmed;
    }
  }

  return null;
}

export function formatTimestamp(totalSeconds: number): string {
  const safe = Math.max(0, Math.floor(totalSeconds));
  const hrs = Math.floor(safe / 3600);
  const mins = Math.floor((safe % 3600) / 60);
  const secs = safe % 60;

  if (hrs > 0) {
    return `${hrs}:${String(mins).padStart(2, "0")}:${String(secs).padStart(2, "0")}`;
  }
  return `${mins}:${String(secs).padStart(2, "0")}`;
}

export function parseTimestamp(input: string): number | null {
  const clean = input.trim();
  if (!clean) return null;
  if (/^\d+$/.test(clean)) return Number(clean);

  const parts = clean.split(":").map((p) => Number(p));
  if (parts.some((n) => Number.isNaN(n) || n < 0)) return null;

  if (parts.length === 2) return parts[0] * 60 + parts[1];
  if (parts.length === 3) return parts[0] * 3600 + parts[1] * 60 + parts[2];
  return null;
}

/**
 * Generates high-retention Short/Reel clip candidates from chapters, transcript, or video duration.
 */
export function generateClipCandidates(metadata: VideoMetadata): ClipCandidate[] {
  const duration = Math.max(90, metadata.durationSec || 600);
  const topicWords = metadata.title
    .replace(/[^\w\s]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 3)
    .slice(0, 4);

  const baseTags = [
    "#shorts",
    "#reels",
    ...topicWords.map((w) => `#${w.toLowerCase()}`),
    "#explained",
  ].slice(0, 6);

  if (metadata.chapters.length >= 2) {
    return metadata.chapters.slice(0, 5).map((ch, idx) => {
      const startSec = Math.max(0, Math.floor(ch.startSec));
      const maxEnd = Math.min(duration, startSec + 45);
      const endSec = Math.max(startSec + 20, Math.min(maxEnd, Math.floor(ch.endSec) || maxEnd));
      return {
        id: `clip-${idx + 1}`,
        title: ch.title || `Key Moment #${idx + 1}`,
        startSec,
        endSec: Math.min(endSec, startSec + 58),
        hookLine: `Wait until you hear this part about ${ch.title}...`,
        commentaryScript: `Here is why "${ch.title}" actually matters: notice how ${metadata.channelName} frames this, and here is the practical takeaway you can apply today.`,
        captionsText: `${ch.title} — breakdown & key takeaway`,
        overlayBanner: ch.title.toUpperCase().slice(0, 36),
        hashtags: baseTags,
        pinnedComment: `Do you agree with this take on ${ch.title}? Drop your thoughts below 👇`,
        viralScore: 92 - idx * 4,
        layout: idx % 2 === 0 ? "split_reaction" : "blur_fit",
      };
    });
  }

  const anchors = [
    { ratio: 0.08, len: 38, label: "Opening Hook & Core Thesis", score: 94 },
    { ratio: 0.32, len: 42, label: "Surprising Insight / Turning Point", score: 89 },
    { ratio: 0.58, len: 45, label: "Actionable Framework Breakdown", score: 86 },
    { ratio: 0.82, len: 35, label: "Final Takeaway & Hot Take", score: 83 },
  ];

  return anchors.map((anchor, idx) => {
    const startSec = Math.min(
      Math.max(0, Math.floor(duration * anchor.ratio)),
      Math.max(0, duration - anchor.len)
    );
    const endSec = Math.min(duration, startSec + anchor.len);
    const transcriptSnippet = metadata.transcriptSegments
      .filter((seg) => seg.startSec >= startSec && seg.startSec <= endSec)
      .map((seg) => seg.text)
      .join(" ")
      .slice(0, 180);

    return {
      id: `clip-${idx + 1}`,
      title: `${anchor.label} (${formatTimestamp(startSec)})`,
      startSec,
      endSec,
      hookLine: `Most people miss this in "${metadata.title.slice(0, 42)}..."`,
      commentaryScript:
        transcriptSnippet ||
        `Pause and look at what happens at ${formatTimestamp(startSec)}: here is the 30-second breakdown and why this changes how you should approach it.`,
      captionsText: transcriptSnippet || `${anchor.label} — add your voiceover or captions here`,
      overlayBanner: anchor.label.toUpperCase().slice(0, 34),
      hashtags: baseTags,
      pinnedComment: `Want part 2 from "${metadata.title.slice(0, 35)}"? Comment PART 2 👇`,
      viralScore: anchor.score,
      layout: idx === 0 ? "split_reaction" : "blur_fit",
    };
  });
}
