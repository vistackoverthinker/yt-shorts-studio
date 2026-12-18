import { execFile } from "node:child_process";
import fs from "node:fs/promises";
import os from "node:os";
import path from "node:path";
import { promisify } from "node:util";
import { buildAssSubtitles, parseVttToSegments } from "@/lib/captions";
import type {
  AspectLayout,
  TranscriptSegment,
  VideoChapter,
  VideoMetadata,
} from "@/types/studio";

const execFileAsync = promisify(execFile);

const EXEC_ENV: NodeJS.ProcessEnv = {
  ...process.env,
  PATH: `/opt/homebrew/bin:/usr/local/bin:${process.env.PATH ?? "/usr/bin:/bin"}`,
};

export interface ToolAvailability {
  ytdlp: boolean;
  ffmpeg: boolean;
}

async function hasBinary(bin: string, flag: string): Promise<boolean> {
  try {
    await execFileAsync(bin, [flag], { timeout: 5000, env: EXEC_ENV });
    return true;
  } catch {
    return false;
  }
}

export async function checkToolAvailability(): Promise<ToolAvailability> {
  const [ytdlp, ffmpeg] = await Promise.all([
    hasBinary("yt-dlp", "--version"),
    hasBinary("ffmpeg", "-version"),
  ]);
  return { ytdlp, ffmpeg };
}

async function fetchSubtitlesWithYtDlp(url: string): Promise<TranscriptSegment[]> {
  const tempDir = await fs.mkdtemp(path.join(os.tmpdir(), "yt-subs-"));
  try {
    await execFileAsync(
      "yt-dlp",
      [
        "--no-playlist",
        "--skip-download",
        "--write-subs",
        "--write-auto-subs",
        "--sub-langs",
        "en.*,en",
        "--sub-format",
        "vtt",
        "-o",
        path.join(tempDir, "subs"),
        url,
      ],
      { timeout: 20000, env: EXEC_ENV }
    );

    const files = await fs.readdir(tempDir);
    const vttFile = files.find((f) => f.endsWith(".vtt"));
    if (!vttFile) return [];

    const vttContent = await fs.readFile(path.join(tempDir, vttFile), "utf8");
    return parseVttToSegments(vttContent);
  } catch {
    return [];
  } finally {
    await fs.rm(tempDir, { recursive: true, force: true }).catch(() => undefined);
  }
}

export async function fetchMetadataWithYtDlp(
  url: string,
  videoId: string
): Promise<VideoMetadata | null> {
  try {
    const [{ stdout }, transcriptSegments] = await Promise.all([
      execFileAsync(
        "yt-dlp",
        ["--dump-single-json", "--no-playlist", "--skip-download", url],
        { timeout: 20000, maxBuffer: 10 * 1024 * 1024, env: EXEC_ENV }
      ),
      fetchSubtitlesWithYtDlp(url),
    ]);
    const data = JSON.parse(stdout);
    const chapters: VideoChapter[] = Array.isArray(data.chapters)
      ? data.chapters.map((c: { title?: string; start_time?: number; end_time?: number }) => ({
          title: c.title || "Chapter",
          startSec: Math.floor(c.start_time ?? 0),
          endSec: Math.floor(c.end_time ?? 0),
        }))
      : [];

    return {
      videoId,
      url,
      title: data.title || `YouTube Video (${videoId})`,
      channelName: data.channel || data.uploader || "YouTube Creator",
      durationSec: Math.floor(data.duration ?? 300),
      thumbnailUrl:
        data.thumbnail || `https://i.ytimg.com/vi/${videoId}/hqdefault.jpg`,
      licenseDetected: data.license || "Standard YouTube License",
      sourceMode: "yt-dlp",
      chapters,
      transcriptSegments,
    };
  } catch {
    return null;
  }
}

function escapeDrawtext(text: string): string {
  return text
    .replace(/\\/g, "\\\\")
    .replace(/:/g, "\\:")
    .replace(/'/g, "\\'")
    .replace(/%/g, "\\%")
    .slice(0, 64);
}

function escapeFilterPath(filePath: string): string {
  return filePath.replace(/\\/g, "\\\\").replace(/:/g, "\\:").replace(/'/g, "\\'");
}

function buildFilterComplex(
  layout: AspectLayout,
  bannerText: string,
  hookLine: string,
  assPath: string | null
): string {
  const safeBanner = escapeDrawtext(bannerText || "SHORTS BREAKDOWN");
  const safeHook = escapeDrawtext(hookLine || "Original Commentary & Analysis");
  const assSuffix = assPath ? `,ass='${escapeFilterPath(assPath)}'` : "";

  if (layout === "blur_fit") {
    return [
      "[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,boxblur=24:6[bg]",
      "[0:v]scale=1080:-2:force_original_aspect_ratio=decrease[fg]",
      `[bg][fg]overlay=(W-w)/2:(H-h)/2,drawtext=text='${safeBanner}':fontcolor=white:fontsize=42:box=1:boxcolor=black@0.72:boxborderw=14:x=(w-text_w)/2:y=150${assSuffix}[vout]`,
    ].join(";");
  }

  if (layout === "split_reaction") {
    return [
      "color=c=#0f172a:s=1080x1920[canvas]",
      "[0:v]scale=1080:960:force_original_aspect_ratio=increase,crop=1080:960[top]",
      `[canvas][top]overlay=0:80,drawtext=text='${safeBanner}':fontcolor=#38bdf8:fontsize=40:x=(w-text_w)/2:y=1140,drawtext=text='${safeHook}':fontcolor=white:fontsize=34:x=(w-text_w)/2:y=1240${assSuffix}[vout]`,
    ].join(";");
  }

  // center_crop
  return [
    `[0:v]scale=1080:1920:force_original_aspect_ratio=increase,crop=1080:1920,drawtext=text='${safeBanner}':fontcolor=white:fontsize=42:box=1:boxcolor=black@0.7:boxborderw=14:x=(w-text_w)/2:y=150${assSuffix}[vout]`,
  ].join(";");
}

export async function exportVerticalClip(params: {
  url: string;
  videoId: string;
  startSec: number;
  endSec: number;
  layout: AspectLayout;
  overlayBanner: string;
  hookLine: string;
  burnCaptions?: boolean;
  captionCues?: TranscriptSegment[];
}): Promise<{ filename: string; downloadUrl: string; durationSec: number }> {
  const exportsDir = path.join(os.tmpdir(), "yt-shorts-exports");
  await fs.mkdir(exportsDir, { recursive: true });

  const stamp = Date.now();
  const rawPath = path.join(exportsDir, `${params.videoId}-${stamp}-raw.mp4`);
  const assPath = path.join(exportsDir, `${params.videoId}-${stamp}.ass`);
  const outFilename = `${params.videoId}-${params.startSec}-${params.endSec}-${stamp}.mp4`;
  const outPath = path.join(exportsDir, outFilename);

  const section = `*${params.startSec}-${params.endSec}`;
  const durationSec = Math.max(1, params.endSec - params.startSec);

  const hasCues = Boolean(
    params.burnCaptions && params.captionCues && params.captionCues.length > 0
  );

  try {
    if (hasCues && params.captionCues) {
      const assContent = buildAssSubtitles(params.captionCues, params.layout);
      await fs.writeFile(assPath, assContent, "utf8");
    }

    await execFileAsync(
      "yt-dlp",
      [
        "--no-playlist",
        "--download-sections",
        section,
        "-f",
        "bv*[height<=1080][vcodec^=avc1][ext=mp4]+ba[ext=m4a]/bv*[height<=1080][ext=mp4]+ba[ext=m4a]/b[height<=1080][ext=mp4]/b[height<=1080]/b",
        "--merge-output-format",
        "mp4",
        "-o",
        rawPath,
        params.url,
      ],
      { timeout: 300000, maxBuffer: 20 * 1024 * 1024, env: EXEC_ENV }
    );

    const filterComplex = buildFilterComplex(
      params.layout,
      params.overlayBanner,
      params.hookLine,
      hasCues ? assPath : null
    );

    await execFileAsync(
      "ffmpeg",
      [
        "-nostdin",
        "-loglevel",
        "warning",
        "-y",
        "-i",
        rawPath,
        "-filter_complex",
        filterComplex,
        "-map",
        "[vout]",
        "-map",
        "0:a?",
        "-c:v",
        "libx264",
        "-preset",
        "veryfast",
        "-crf",
        "23",
        "-c:a",
        "aac",
        "-movflags",
        "+faststart",
        "-t",
        String(durationSec),
        outPath,
      ],
      { timeout: 300000, maxBuffer: 20 * 1024 * 1024, env: EXEC_ENV }
    );

    return {
      filename: outFilename,
      downloadUrl: `/api/exports/${outFilename}`,
      durationSec,
    };
  } finally {
    await fs.unlink(rawPath).catch(() => undefined);
    await fs.unlink(assPath).catch(() => undefined);
  }
}
