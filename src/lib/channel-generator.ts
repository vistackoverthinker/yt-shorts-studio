import type {
  ChannelBlueprint,
  ClipCandidate,
  LicenseType,
  VideoMetadata,
} from "@/types/studio";

const STOP_WORDS = new Set([
  "with",
  "this",
  "that",
  "from",
  "your",
  "about",
  "what",
  "when",
  "where",
  "which",
  "their",
  "into",
  "how",
  "why",
  "the",
  "and",
  "for",
  "you",
]);

/**
 * Generates a cohesive, monetizable YouTube Shorts + Instagram Reels channel blueprint
 * derived from the source long-form video and generated clip candidates.
 */
export function generateChannelBlueprint(
  metadata: VideoMetadata,
  clips: ClipCandidate[],
  licenseType: LicenseType
): ChannelBlueprint {
  const keywords = metadata.title
    .replace(/[^\w\s]/g, "")
    .split(/\s+/)
    .filter((w) => w.length > 3 && !STOP_WORDS.has(w.toLowerCase()))
    .slice(0, 3);

  const primaryTopic = keywords[0] || "Creator";
  const secondaryTopic = keywords[1] || "Insights";
  const cleanBrand = `${primaryTopic} ${secondaryTopic} Lab`;
  const handle = `@${primaryTopic.toLowerCase()}${secondaryTopic.toLowerCase()}shorts`;

  const monetizationStrategy =
    licenseType === "own_content"
      ? "Repurpose your own long-form videos into daily Shorts + funnel viewers back to your main long-form videos using Related Video links for dual AdSense + Shorts revenue."
      : licenseType === "creative_commons" || licenseType === "licensed"
        ? "Curate licensed/CC-BY long-form insights with added commentary, burned-in captions, and clear attribution; monetize via Shorts Ad Revenue Sharing + affiliate links."
        : "Operate strictly as a transformative commentary/breakdown channel: pair every clip with original voiceover, visual callouts, and educational analysis to satisfy YouTube Partner Program (YPP) Reused Content guidelines.";

  const days = ["Monday", "Wednesday", "Friday", "Sunday"];
  const schedule = clips.slice(0, 4).map((clip, idx) => ({
    day: days[idx % days.length],
    clipTitle: clip.title,
    format: (idx % 2 === 0 ? "Both" : "YouTube Short") as
      | "YouTube Short"
      | "Instagram Reel"
      | "Both",
    hook: clip.hookLine,
    bestTime: idx % 2 === 0 ? "11:30 AM (Lunch Scroll)" : "6:00 PM (Evening Peak)",
  }));

  return {
    channelName: cleanBrand,
    alternateNames: [
      `${primaryTopic} Breakdown`,
      `Daily ${primaryTopic} Clips`,
      `${primaryTopic} Explained in 60s`,
    ],
    handle,
    niche: `${primaryTopic} & ${secondaryTopic} — 60-Second Breakdowns & Commentary`,
    bio: `Breaking down the sharpest ideas in ${primaryTopic} & ${secondaryTopic} into 45-second visual Shorts with original commentary and actionable takeaways. New Shorts every Mon/Wed/Fri/Sun.`,
    contentPillars: [
      `60-Second ${primaryTopic} Breakdowns (Hook -> Insight -> Takeaway)`,
      `Myth-Busting & Reaction Commentary on Trending ${secondaryTopic} Clips`,
      `Weekly Long-Form Recap (Connecting Shorts viewers to deep-dive episodes)`,
    ],
    postingCadence: "4 Shorts/Reels per week + 1 Long-form compilation/commentary video",
    monetizationStrategy,
    schedule,
  };
}
