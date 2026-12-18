export type LicenseType =
  | "own_content"
  | "creative_commons"
  | "licensed"
  | "fair_use_commentary";

export type AspectLayout = "center_crop" | "blur_fit" | "split_reaction";

export interface TranscriptSegment {
  startSec: number;
  endSec: number;
  text: string;
}

export interface VideoChapter {
  title: string;
  startSec: number;
  endSec: number;
}

export interface VideoMetadata {
  videoId: string;
  url: string;
  title: string;
  channelName: string;
  durationSec: number;
  thumbnailUrl: string;
  licenseDetected: string;
  sourceMode: "yt-dlp" | "oembed" | "manual";
  chapters: VideoChapter[];
  transcriptSegments: TranscriptSegment[];
}

export interface ClipCandidate {
  id: string;
  title: string;
  startSec: number;
  endSec: number;
  hookLine: string;
  commentaryScript: string;
  captionsText: string;
  overlayBanner: string;
  hashtags: string[];
  pinnedComment: string;
  viralScore: number;
  layout: AspectLayout;
}

export interface AuditCheck {
  id: string;
  label: string;
  passed: boolean;
  weight: number;
  tip: string;
}

export interface MonetizationAudit {
  score: number;
  status: "ready" | "needs_work" | "high_risk";
  summary: string;
  checks: AuditCheck[];
  attributionText: string;
}

export interface ChannelScheduleItem {
  day: string;
  clipTitle: string;
  format: "YouTube Short" | "Instagram Reel" | "Both";
  hook: string;
  bestTime: string;
}

export interface ChannelBlueprint {
  channelName: string;
  alternateNames: string[];
  handle: string;
  niche: string;
  bio: string;
  contentPillars: string[];
  postingCadence: string;
  monetizationStrategy: string;
  schedule: ChannelScheduleItem[];
}
