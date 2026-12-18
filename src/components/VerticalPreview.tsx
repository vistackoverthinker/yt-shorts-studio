"use client";

import { Play, Sparkles } from "lucide-react";
import { formatTimestamp } from "@/lib/youtube";
import type { ClipCandidate, VideoMetadata } from "@/types/studio";

interface VerticalPreviewProps {
  metadata: VideoMetadata;
  clip: ClipCandidate;
  showCaptions: boolean;
}

export function VerticalPreview({
  metadata,
  clip,
  showCaptions,
}: VerticalPreviewProps) {
  const duration = Math.max(1, clip.endSec - clip.startSec);

  return (
    <div className="flex flex-col items-center gap-3">
      <div className="flex items-center justify-between w-full max-w-[290px] text-xs text-zinc-400">
        <span className="font-medium text-zinc-200">9:16 Shorts / Reels Preview</span>
        <span className="rounded-full bg-zinc-800 px-2 py-0.5 font-mono text-[11px] text-sky-300">
          1080×1920 • {duration}s
        </span>
      </div>

      {/* 9:16 Phone Frame */}
      <div className="relative w-[280px] h-[498px] rounded-[28px] border-4 border-zinc-800 bg-zinc-950 overflow-hidden shadow-2xl flex flex-col justify-between">
        {/* Top Hook Banner */}
        <div className="relative z-20 px-4 pt-5 text-center">
          <div className="inline-block rounded-lg bg-black/80 border border-white/15 px-3 py-1.5 text-[11px] font-bold tracking-wide text-white uppercase shadow">
            {clip.overlayBanner || "SHORTS BREAKDOWN"}
          </div>
        </div>

        {/* Video Area based on layout */}
        {clip.layout === "split_reaction" ? (
          <div className="flex-1 flex flex-col justify-center gap-2 px-2 my-2">
            <div className="relative w-full aspect-video rounded-xl overflow-hidden border border-white/10 bg-black">
              <img
                src={metadata.thumbnailUrl}
                alt={metadata.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute inset-0 bg-black/25 flex items-center justify-center">
                <span className="inline-flex items-center gap-1 rounded-full bg-red-600/90 px-2.5 py-1 text-[11px] font-semibold text-white">
                  <Play className="w-3 h-3 fill-current" />
                  {formatTimestamp(clip.startSec)} – {formatTimestamp(clip.endSec)}
                </span>
              </div>
            </div>

            {/* Bottom Transformative Commentary Card */}
            <div className="rounded-xl bg-slate-900/95 border border-sky-500/30 p-3 text-left">
              <div className="flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-sky-400 mb-1">
                <Sparkles className="w-3 h-3" />
                Your Commentary / Reaction Layer
              </div>
              <p className="text-[11px] leading-relaxed text-zinc-200 line-clamp-4">
                {clip.commentaryScript}
              </p>
            </div>
          </div>
        ) : clip.layout === "blur_fit" ? (
          <div className="relative flex-1 flex items-center justify-center my-2 overflow-hidden">
            <img
              src={metadata.thumbnailUrl}
              alt=""
              aria-hidden="true"
              className="absolute inset-0 w-full h-full object-cover blur-xl scale-125 opacity-50"
            />
            <div className="relative z-10 w-full px-2">
              <div className="relative aspect-video rounded-lg overflow-hidden border border-white/15 shadow-lg">
                <img
                  src={metadata.thumbnailUrl}
                  alt={metadata.title}
                  className="w-full h-full object-cover"
                />
                <div className="absolute bottom-2 right-2 rounded bg-black/75 px-1.5 py-0.5 font-mono text-[10px] text-white">
                  {formatTimestamp(clip.startSec)}–{formatTimestamp(clip.endSec)}
                </div>
              </div>
            </div>
          </div>
        ) : (
          <div className="relative flex-1 my-2 overflow-hidden">
            <img
              src={metadata.thumbnailUrl}
              alt={metadata.title}
              className="w-full h-full object-cover"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/70 via-transparent to-black/30" />
          </div>
        )}

        {/* Burned-in Captions & Bottom Shorts UI */}
        <div className="relative z-20 px-4 pb-5 space-y-2.5 bg-gradient-to-t from-black via-black/80 to-transparent pt-6">
          {showCaptions && (
            <div className="rounded-lg bg-amber-400 text-zinc-950 px-2.5 py-1.5 text-center text-[11px] font-extrabold leading-tight shadow">
              {clip.captionsText || clip.hookLine}
            </div>
          )}
          <div className="text-[11px] text-zinc-200 font-medium truncate">
            {clip.title}
          </div>
          <div className="text-[10px] text-sky-300 truncate">
            {clip.hashtags.join(" ")}
          </div>
        </div>
      </div>
    </div>
  );
}
