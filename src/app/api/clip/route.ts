import { NextResponse } from "next/server";
import { checkToolAvailability, exportVerticalClip } from "@/lib/system-tools";
import { extractYouTubeVideoId } from "@/lib/youtube";
import type { AspectLayout } from "@/types/studio";

export async function POST(request: Request) {
  try {
    const body = (await request.json()) as {
      url?: string;
      startSec?: number;
      endSec?: number;
      layout?: AspectLayout;
      overlayBanner?: string;
      hookLine?: string;
    };

    const videoId = extractYouTubeVideoId(body.url ?? "");
    if (!videoId) {
      return NextResponse.json({ error: "Invalid YouTube URL." }, { status: 400 });
    }

    const startSec = Math.max(0, Math.floor(Number(body.startSec ?? 0)));
    const endSec = Math.floor(Number(body.endSec ?? 0));
    if (endSec <= startSec || endSec - startSec > 60) {
      return NextResponse.json(
        { error: "Clip duration must be between 1 and 60 seconds for Shorts & Reels." },
        { status: 400 }
      );
    }

    const tools = await checkToolAvailability();
    if (!tools.ytdlp || !tools.ffmpeg) {
      const missing = [
        !tools.ytdlp ? "yt-dlp" : null,
        !tools.ffmpeg ? "ffmpeg" : null,
      ].filter(Boolean);

      return NextResponse.json(
        {
          error: `Local MP4 export requires ${missing.join(" and ")}. Install them with Homebrew and retry.`,
          missingTools: missing,
          installCommand: "brew install yt-dlp ffmpeg",
        },
        { status: 422 }
      );
    }

    const layout: AspectLayout =
      body.layout === "center_crop" ||
      body.layout === "blur_fit" ||
      body.layout === "split_reaction"
        ? body.layout
        : "split_reaction";

    const result = await exportVerticalClip({
      url: `https://www.youtube.com/watch?v=${videoId}`,
      videoId,
      startSec,
      endSec,
      layout,
      overlayBanner: (body.overlayBanner ?? "SHORTS BREAKDOWN").slice(0, 64),
      hookLine: (body.hookLine ?? "Original Commentary").slice(0, 64),
    });

    return NextResponse.json(result);
  } catch (err) {
    const message = err instanceof Error ? err.message : "Failed to render vertical clip.";
    return NextResponse.json({ error: message }, { status: 500 });
  }
}
