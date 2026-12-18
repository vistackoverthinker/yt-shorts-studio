import { NextResponse } from "next/server";
import { checkToolAvailability, fetchMetadataWithYtDlp } from "@/lib/system-tools";
import { extractYouTubeVideoId, generateClipCandidates } from "@/lib/youtube";
import type { VideoMetadata } from "@/types/studio";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as { url?: string };
    const rawUrl = (body.url ?? "").trim();
    const videoId = extractYouTubeVideoId(rawUrl);

    if (!videoId) {
      return NextResponse.json(
        { error: "Please enter a valid YouTube video URL (youtube.com/watch?v=... or youtu.be/...)." },
        { status: 400 }
      );
    }

    const canonicalUrl = `https://www.youtube.com/watch?v=${videoId}`;
    const tools = await checkToolAvailability();

    let metadata: VideoMetadata | null = null;

    if (tools.ytdlp) {
      metadata = await fetchMetadataWithYtDlp(canonicalUrl, videoId);
    }

    if (!metadata) {
      // Fallback to YouTube public oEmbed endpoint (no API key required)
      try {
        const oembedRes = await fetch(
          `https://www.youtube.com/oembed?url=${encodeURIComponent(canonicalUrl)}&format=json`,
          { signal: AbortSignal.timeout(6000) }
        );
        if (oembedRes.ok) {
          const oembed = (await oembedRes.json()) as {
            title?: string;
            author_name?: string;
            thumbnail_url?: string;
          };
          metadata = {
            videoId,
            url: canonicalUrl,
            title: oembed.title || `YouTube Video (${videoId})`,
            channelName: oembed.author_name || "YouTube Creator",
            durationSec: 600,
            thumbnailUrl:
              oembed.thumbnail_url || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
            licenseDetected: "Standard YouTube License (verify rights before monetizing)",
            sourceMode: "oembed",
            chapters: [],
            transcriptSegments: [],
          };
        }
      } catch {
        // Offline or network blocked fallback handled below
      }
    }

    if (!metadata) {
      metadata = {
        videoId,
        url: canonicalUrl,
        title: `YouTube Long-Form Video (${videoId})`,
        channelName: "Creator Channel",
        durationSec: 600,
        thumbnailUrl: `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
        licenseDetected: "Unverified (offline/manual mode)",
        sourceMode: "manual",
        chapters: [],
        transcriptSegments: [],
      };
    }

    const clips = generateClipCandidates(metadata);

    return NextResponse.json({
      metadata,
      clips,
      tools,
    });
  } catch {
    return NextResponse.json(
      { error: "Failed to parse YouTube video request." },
      { status: 500 }
    );
  }
}
