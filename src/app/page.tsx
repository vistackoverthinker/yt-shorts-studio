"use client";

import {
  CheckCircle2,
  Clapperboard,
  Download,
  Film,
  Loader2,
  Plus,
  Scissors,
  ShieldCheck,
  Sparkles,
  Terminal,
  Video,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { ChannelBlueprintPanel } from "@/components/ChannelBlueprintPanel";
import { MonetizationPanel } from "@/components/MonetizationPanel";
import { VerticalPreview } from "@/components/VerticalPreview";
import { sliceAndChunkCaptions } from "@/lib/captions";
import { generateChannelBlueprint } from "@/lib/channel-generator";
import { auditClipMonetization } from "@/lib/monetization";
import { formatTimestamp } from "@/lib/youtube";
import type {
  AspectLayout,
  ClipCandidate,
  LicenseType,
  VideoMetadata,
} from "@/types/studio";

interface HealthState {
  ytdlp: boolean;
  ffmpeg: boolean;
  installCommand: string;
}

const DEMO_METADATA: VideoMetadata = {
  videoId: "dQw4w9WgXcQ",
  url: "https://www.youtube.com/watch?v=dQw4w9WgXcQ",
  title: "How Top Creators Turn 1-Hour Podcasts Into 30 Viral Shorts",
  channelName: "Creator Systems Lab",
  durationSec: 1840,
  thumbnailUrl: "https://i.ytimg.com/vi/dQw4w9WgXcQ/hqdefault.jpg",
  licenseDetected: "Standard YouTube License",
  sourceMode: "manual",
  chapters: [
    { title: "Why Raw Clips Fail Monetization", startSec: 45, endSec: 95 },
    { title: "The 3-Second Visual Hook Formula", startSec: 320, endSec: 368 },
    { title: "Adding Commentary That Passes YPP", startSec: 780, endSec: 830 },
    { title: "Turning Shorts Into a Full Channel", startSec: 1210, endSec: 1260 },
  ],
  transcriptSegments: [],
};

const DEMO_CLIPS: ClipCandidate[] = [
  {
    id: "clip-1",
    title: "Why Raw Clips Fail Monetization",
    startSec: 45,
    endSec: 90,
    hookLine: "90% of clip channels get demonetized for this exact mistake...",
    commentaryScript:
      "YouTube rejects raw re-uploads under Reused Content. Notice how adding a 9:16 split-screen commentary layer + captions turns a passive clip into original analysis.",
    captionsText: "Why raw clips fail YPP (and how to fix it)",
    overlayBanner: "WHY RAW CLIPS FAIL YPP",
    hashtags: ["#shorts", "#reels", "#youtubecreator", "#monetization"],
    pinnedComment: "Have you ever been hit by Reused Content? Comment below 👇",
    viralScore: 95,
    layout: "split_reaction",
  },
  {
    id: "clip-2",
    title: "The 3-Second Visual Hook Formula",
    startSec: 320,
    endSec: 362,
    hookLine: "Stop scrolling — your first 3 seconds decide 80% of reach.",
    commentaryScript:
      "Look at the pacing shift at 5:20: pairing a bold top banner with a direct question keeps viewers past the 3-second swipe threshold.",
    captionsText: "The 3-second hook formula for Shorts & Reels",
    overlayBanner: "3-SECOND HOOK FORMULA",
    hashtags: ["#shorts", "#reels", "#contentstrategy", "#editing"],
    pinnedComment: "Save this hook template for your next Short 🔖",
    viralScore: 91,
    layout: "blur_fit",
  },
  {
    id: "clip-3",
    title: "Adding Commentary That Passes YPP",
    startSec: 780,
    endSec: 824,
    hookLine: "Here is the exact checklist YouTube reviewers look for...",
    commentaryScript:
      "Always pair source footage with original voiceover, visual callouts, and clear creator attribution in the description.",
    captionsText: "Pass YouTube Partner Program Reused Content",
    overlayBanner: "PASS YPP MONETIZATION",
    hashtags: ["#shorts", "#youtube", "#fairuse", "#creator"],
    pinnedComment: "Full attribution & rights checklist in description!",
    viralScore: 88,
    layout: "split_reaction",
  },
];

export default function Home() {
  const [urlInput, setUrlInput] = useState(
    "https://www.youtube.com/watch?v=dQw4w9WgXcQ"
  );
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const [health, setHealth] = useState<HealthState | null>(null);
  const [metadata, setMetadata] = useState<VideoMetadata>(DEMO_METADATA);
  const [clips, setClips] = useState<ClipCandidate[]>(DEMO_CLIPS);
  const [selectedClipId, setSelectedClipId] = useState<string>(DEMO_CLIPS[0].id);

  const [licenseType, setLicenseType] = useState<LicenseType>("fair_use_commentary");
  const [hasAttribution, setHasAttribution] = useState(true);
  const [showCaptions, setShowCaptions] = useState(true);
  const [rightTab, setRightTab] = useState<"monetization" | "channel">("monetization");

  const [rendering, setRendering] = useState(false);
  const [renderError, setRenderError] = useState<string | null>(null);
  const [renderedUrl, setRenderedUrl] = useState<string | null>(null);

  useEffect(() => {
    fetch("/api/health")
      .then((r) => r.json())
      .then((data: HealthState) => setHealth(data))
      .catch(() => undefined);
  }, []);

  const selectedClip = useMemo(
    () => clips.find((c) => c.id === selectedClipId) ?? clips[0],
    [clips, selectedClipId]
  );

  const syncedCaptionCues = useMemo(
    () =>
      sliceAndChunkCaptions(
        metadata.transcriptSegments,
        selectedClip.startSec,
        selectedClip.endSec
      ),
    [metadata.transcriptSegments, selectedClip.startSec, selectedClip.endSec]
  );

  const exportCaptionCues = useMemo(() => {
    if (syncedCaptionCues.length > 0) return syncedCaptionCues;
    const duration = Math.max(1, selectedClip.endSec - selectedClip.startSec);
    const fallbackText = (selectedClip.captionsText || selectedClip.hookLine).trim();
    return fallbackText
      ? [{ startSec: 0, endSec: duration, text: fallbackText }]
      : [];
  }, [syncedCaptionCues, selectedClip]);

  const audit = useMemo(
    () =>
      auditClipMonetization({
        licenseType,
        hasCommentary: selectedClip.commentaryScript.trim().length >= 20,
        hasCaptions: showCaptions && selectedClip.captionsText.trim().length > 0,
        hasVisualTransform:
          selectedClip.layout === "split_reaction" ||
          selectedClip.layout === "blur_fit" ||
          selectedClip.overlayBanner.trim().length > 0,
        hasAttribution,
        clipDurationSec: Math.max(1, selectedClip.endSec - selectedClip.startSec),
        sourceTitle: metadata.title,
        sourceChannel: metadata.channelName,
        sourceUrl: metadata.url,
      }),
    [licenseType, selectedClip, showCaptions, hasAttribution, metadata]
  );

  const channelBlueprint = useMemo(
    () => generateChannelBlueprint(metadata, clips, licenseType),
    [metadata, clips, licenseType]
  );

  function updateSelectedClip(patch: Partial<ClipCandidate>) {
    setClips((prev) =>
      prev.map((c) => (c.id === selectedClip.id ? { ...c, ...patch } : c))
    );
    setRenderedUrl(null);
  }

  function handleAddCustomClip() {
    const newId = `clip-${Date.now()}`;
    const startSec = 0;
    const endSec = Math.min(45, Math.max(15, metadata.durationSec));
    const newClip: ClipCandidate = {
      id: newId,
      title: `Custom Clip #${clips.length + 1}`,
      startSec,
      endSec,
      hookLine: "Add a punchy 3-second hook...",
      commentaryScript:
        "Add your original commentary or reaction here so this clip provides clear transformative value.",
      captionsText: "Key takeaway from this moment",
      overlayBanner: "KEY TAKEAWAY",
      hashtags: ["#shorts", "#reels", "#breakdown"],
      pinnedComment: "What do you think? Let me know below!",
      viralScore: 85,
      layout: "split_reaction",
    };
    setClips((prev) => [...prev, newClip]);
    setSelectedClipId(newId);
    setRenderedUrl(null);
  }

  async function handleAnalyzeVideo(e: React.FormEvent) {
    e.preventDefault();
    setLoading(true);
    setError(null);
    setRenderedUrl(null);
    setRenderError(null);

    try {
      const res = await fetch("/api/youtube", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ url: urlInput }),
      });
      const data = await res.json();
      if (!res.ok) {
        setError(data.error || "Could not analyze YouTube link.");
        return;
      }
      setMetadata(data.metadata);
      setClips(data.clips);
      if (data.clips?.[0]?.id) {
        setSelectedClipId(data.clips[0].id);
      }
      if (data.tools) {
        setHealth((prev) => ({
          ytdlp: data.tools.ytdlp,
          ffmpeg: data.tools.ffmpeg,
          installCommand: prev?.installCommand || "brew install yt-dlp ffmpeg",
        }));
      }
    } catch {
      setError("Network error while analyzing YouTube URL.");
    } finally {
      setLoading(false);
    }
  }

  async function handleRenderClip() {
    setRendering(true);
    setRenderError(null);
    setRenderedUrl(null);

    try {
      const res = await fetch("/api/clip", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          url: metadata.url,
          startSec: selectedClip.startSec,
          endSec: selectedClip.endSec,
          layout: selectedClip.layout,
          overlayBanner: selectedClip.overlayBanner,
          hookLine: selectedClip.hookLine,
          burnCaptions: showCaptions,
          captionCues: exportCaptionCues,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        setRenderError(data.error || "Failed to render MP4 clip.");
        return;
      }
      setRenderedUrl(data.downloadUrl);
    } catch {
      setRenderError("Failed to connect to local clipping API.");
    } finally {
      setRendering(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-950 text-zinc-100 flex flex-col">
      {/* Top Header */}
      <header className="border-b border-zinc-800/80 bg-zinc-950/90 backdrop-blur sticky top-0 z-30">
        <div className="max-w-[1440px] mx-auto px-4 sm:px-6 h-14 flex items-center justify-between gap-4">
          <div className="flex items-center gap-2.5">
            <div className="w-8 h-8 rounded-lg bg-gradient-to-br from-rose-500 to-amber-500 flex items-center justify-center shadow">
              <Clapperboard className="w-4 h-4 text-white" />
            </div>
            <div>
              <span className="font-bold text-sm tracking-tight text-white">
                ShortsForge Studio
              </span>
              <span className="hidden sm:inline-block ml-2 text-[11px] text-zinc-400">
                Long-Form YouTube → Monetizable Shorts, Reels & Channel Kit
              </span>
            </div>
          </div>

          <div className="flex items-center gap-2 text-[11px]">
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 ${
                health?.ytdlp
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-300"
              }`}
            >
              <Terminal className="w-3 h-3" />
              yt-dlp: {health ? (health.ytdlp ? "ready" : "missing") : "..."}
            </span>
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 ${
                health?.ffmpeg
                  ? "border-emerald-500/30 bg-emerald-500/10 text-emerald-300"
                  : "border-amber-500/30 bg-amber-500/10 text-amber-300"
              }`}
            >
              <Film className="w-3 h-3" />
              ffmpeg: {health ? (health.ffmpeg ? "ready" : "missing") : "..."}
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 max-w-[1440px] w-full mx-auto px-4 sm:px-6 py-5 space-y-5">
        {/* Missing Local Binaries Notice */}
        {health && (!health.ytdlp || !health.ffmpeg) && (
          <div className="rounded-xl border border-amber-500/30 bg-amber-500/10 px-4 py-3 flex flex-col sm:flex-row sm:items-center justify-between gap-2 text-xs text-amber-200">
            <div>
              <strong className="font-semibold">Local MP4 Export Setup:</strong>{" "}
              To download and render real 1080×1920 MP4 clips on your Mac, install{" "}
              <code className="bg-black/40 px-1.5 py-0.5 rounded">yt-dlp</code> and{" "}
              <code className="bg-black/40 px-1.5 py-0.5 rounded">ffmpeg</code>. The
              clipper preview, YPP monetization audit, and channel generator work
              immediately.
            </div>
            <code className="shrink-0 rounded-lg bg-zinc-950 border border-amber-500/30 px-3 py-1.5 font-mono text-[11px] text-amber-300">
              {health.installCommand}
            </code>
          </div>
        )}

        {/* YouTube URL Bar */}
        <form
          onSubmit={handleAnalyzeVideo}
          className="rounded-2xl border border-zinc-800 bg-zinc-900/60 p-3 sm:p-4 flex flex-col sm:flex-row gap-3 items-stretch sm:items-center"
        >
          <div className="flex-1 relative">
            <Video className="w-4 h-4 text-rose-400 absolute left-3.5 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={urlInput}
              onChange={(e) => setUrlInput(e.target.value)}
              placeholder="Paste long-form YouTube link (e.g. https://www.youtube.com/watch?v=...)"
              className="w-full rounded-xl border border-zinc-700 bg-zinc-950 pl-10 pr-4 py-2.5 text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-sky-500"
            />
          </div>
          <button
            type="submit"
            disabled={loading}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-sky-500 hover:bg-sky-400 disabled:opacity-60 px-5 py-2.5 text-sm font-semibold text-zinc-950 transition cursor-pointer"
          >
            {loading ? (
              <>
                <Loader2 className="w-4 h-4 animate-spin" />
                Analyzing...
              </>
            ) : (
              <>
                <Sparkles className="w-4 h-4" />
                Analyze & Find Clips
              </>
            )}
          </button>
        </form>

        {error && (
          <div className="rounded-xl border border-rose-500/40 bg-rose-500/10 px-4 py-2.5 text-xs text-rose-200">
            {error}
          </div>
        )}

        {/* 3-Column Workspace */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-5 items-start">
          {/* LEFT: Source Info + Clip Candidates */}
          <section className="lg:col-span-4 space-y-4">
            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3.5 flex gap-3 items-center">
              <img
                src={metadata.thumbnailUrl}
                alt={metadata.title}
                className="w-24 h-14 rounded-lg object-cover border border-zinc-700 shrink-0"
              />
              <div className="min-w-0">
                <h2 className="text-xs font-bold text-white line-clamp-2">
                  {metadata.title}
                </h2>
                <p className="text-[11px] text-zinc-400 mt-0.5 truncate">
                  {metadata.channelName} • {formatTimestamp(metadata.durationSec)}
                </p>
              </div>
            </div>

            <div className="rounded-2xl border border-zinc-800 bg-zinc-900/50 p-3.5 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-zinc-400 flex items-center gap-1.5">
                  <Scissors className="w-3.5 h-3.5 text-sky-400" />
                  Clip Candidates ({clips.length})
                </h3>
                <button
                  type="button"
                  onClick={handleAddCustomClip}
                  className="inline-flex items-center gap-1 rounded-lg border border-zinc-700 bg-zinc-800 hover:bg-zinc-700 px-2.5 py-1 text-[11px] font-medium text-zinc-200"
                >
                  <Plus className="w-3 h-3" />
                  Custom Clip
                </button>
              </div>

              <div className="space-y-2 max-h-[420px] overflow-y-auto pr-1">
                {clips.map((clip) => {
                  const active = clip.id === selectedClip.id;
                  const len = Math.max(1, clip.endSec - clip.startSec);
                  return (
                    <button
                      key={clip.id}
                      type="button"
                      onClick={() => {
                        setSelectedClipId(clip.id);
                        setRenderedUrl(null);
                      }}
                      className={`w-full text-left rounded-xl border p-3 transition ${
                        active
                          ? "border-sky-500 bg-sky-500/10"
                          : "border-zinc-800 bg-zinc-950/70 hover:border-zinc-700"
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2">
                        <span className="text-xs font-semibold text-white truncate">
                          {clip.title}
                        </span>
                        <span className="shrink-0 rounded-full bg-emerald-500/15 px-2 py-0.5 text-[10px] font-semibold text-emerald-300">
                          {clip.viralScore} Viral
                        </span>
                      </div>
                      <div className="mt-1 flex items-center justify-between text-[11px] text-zinc-400 font-mono">
                        <span>
                          {formatTimestamp(clip.startSec)} → {formatTimestamp(clip.endSec)}
                        </span>
                        <span>{len}s</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              {/* Timestamp Range Editor */}
              <div className="pt-2 border-t border-zinc-800 grid grid-cols-2 gap-2.5">
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Start (sec)
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={Math.max(0, selectedClip.endSec - 1)}
                    value={selectedClip.startSec}
                    onChange={(e) =>
                      updateSelectedClip({
                        startSec: Math.max(0, Number(e.target.value) || 0),
                      })
                    }
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs font-mono text-white"
                  />
                </div>
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    End (sec, max +60s)
                  </label>
                  <input
                    type="number"
                    min={selectedClip.startSec + 1}
                    max={selectedClip.startSec + 60}
                    value={selectedClip.endSec}
                    onChange={(e) =>
                      updateSelectedClip({
                        endSec: Math.min(
                          selectedClip.startSec + 60,
                          Math.max(selectedClip.startSec + 1, Number(e.target.value) || 1)
                        ),
                      })
                    }
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-2.5 py-1.5 text-xs font-mono text-white"
                  />
                </div>
              </div>
            </div>
          </section>

          {/* CENTER: 9:16 Preview + Transformative Editor + Export */}
          <section className="lg:col-span-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-4">
            <VerticalPreview
              metadata={metadata}
              clip={selectedClip}
              showCaptions={showCaptions}
            />

            {/* Layout Selector */}
            <div className="space-y-1.5">
              <label className="text-xs font-semibold text-zinc-300">
                9:16 Format Layout
              </label>
              <div className="grid grid-cols-3 gap-1.5">
                {(
                  [
                    { id: "split_reaction", label: "Split Reaction" },
                    { id: "blur_fit", label: "Blur Fit" },
                    { id: "center_crop", label: "Center Crop" },
                  ] as { id: AspectLayout; label: string }[]
                ).map((mode) => (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => updateSelectedClip({ layout: mode.id })}
                    className={`rounded-lg border px-2 py-1.5 text-[11px] font-medium transition ${
                      selectedClip.layout === mode.id
                        ? "border-sky-500 bg-sky-500/15 text-sky-200"
                        : "border-zinc-800 bg-zinc-950 text-zinc-400 hover:text-zinc-200"
                    }`}
                  >
                    {mode.label}
                  </button>
                ))}
              </div>
            </div>

            {/* Banner & Commentary */}
            <div className="space-y-2.5">
              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">
                  Top Hook Banner (Burned-in)
                </label>
                <input
                  type="text"
                  value={selectedClip.overlayBanner}
                  onChange={(e) =>
                    updateSelectedClip({ overlayBanner: e.target.value })
                  }
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-white"
                />
              </div>

              <div>
                <label className="block text-[11px] text-zinc-400 mb-1">
                  Transformative Commentary / Voiceover Script
                </label>
                <textarea
                  rows={3}
                  value={selectedClip.commentaryScript}
                  onChange={(e) =>
                    updateSelectedClip({ commentaryScript: e.target.value })
                  }
                  className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-white leading-relaxed"
                />
              </div>

              <label className="flex items-center justify-between text-xs text-zinc-300 cursor-pointer">
                <span>
                  Burned-in auto-captions{" "}
                  <span className="text-[10px] text-sky-400 font-mono">
                    (
                    {syncedCaptionCues.length > 0
                      ? `${syncedCaptionCues.length} synced cues`
                      : "fallback banner"}
                    )
                  </span>
                </span>
                <input
                  type="checkbox"
                  checked={showCaptions}
                  onChange={(e) => setShowCaptions(e.target.checked)}
                  className="h-4 w-4 accent-sky-500"
                />
              </label>

              {showCaptions && syncedCaptionCues.length === 0 && (
                <div>
                  <label className="block text-[11px] text-zinc-400 mb-1">
                    Caption Overlay Text (no YouTube transcript found)
                  </label>
                  <input
                    type="text"
                    value={selectedClip.captionsText}
                    onChange={(e) =>
                      updateSelectedClip({ captionsText: e.target.value })
                    }
                    className="w-full rounded-lg border border-zinc-700 bg-zinc-950 px-3 py-1.5 text-xs text-white"
                  />
                </div>
              )}
            </div>

            {/* Render MP4 Action */}
            <div className="pt-1 space-y-2">
              <button
                type="button"
                disabled={rendering}
                onClick={handleRenderClip}
                className="w-full inline-flex items-center justify-center gap-2 rounded-xl bg-emerald-500 hover:bg-emerald-400 disabled:opacity-60 px-4 py-2.5 text-sm font-semibold text-zinc-950 transition cursor-pointer"
              >
                {rendering ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    Rendering 1080×1920 MP4...
                  </>
                ) : (
                  <>
                    <Film className="w-4 h-4" />
                    Render 9:16 Short / Reel (.mp4)
                  </>
                )}
              </button>

              {renderError && (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-2.5 text-[11px] text-amber-200">
                  {renderError}
                </div>
              )}

              {renderedUrl && (
                <a
                  href={renderedUrl}
                  download
                  className="w-full inline-flex items-center justify-center gap-2 rounded-xl border border-emerald-500/40 bg-emerald-500/15 px-4 py-2 text-xs font-semibold text-emerald-300 hover:bg-emerald-500/25"
                >
                  <CheckCircle2 className="w-4 h-4" />
                  Ready! Download 9:16 MP4
                  <Download className="w-3.5 h-3.5" />
                </a>
              )}
            </div>
          </section>

          {/* RIGHT: Monetization Audit & YouTube Channel Generator */}
          <section className="lg:col-span-4 rounded-2xl border border-zinc-800 bg-zinc-900/50 p-4 space-y-4">
            <div className="grid grid-cols-2 gap-1.5 rounded-xl bg-zinc-950 p-1 border border-zinc-800">
              <button
                type="button"
                onClick={() => setRightTab("monetization")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                  rightTab === "monetization"
                    ? "bg-zinc-800 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                Monetization ({audit.score})
              </button>
              <button
                type="button"
                onClick={() => setRightTab("channel")}
                className={`inline-flex items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-semibold transition ${
                  rightTab === "channel"
                    ? "bg-zinc-800 text-white"
                    : "text-zinc-400 hover:text-zinc-200"
                }`}
              >
                <Video className="w-3.5 h-3.5 text-rose-400" />
                Channel Generator
              </button>
            </div>

            {rightTab === "monetization" ? (
              <MonetizationPanel
                licenseType={licenseType}
                onLicenseChange={setLicenseType}
                hasAttribution={hasAttribution}
                onAttributionToggle={setHasAttribution}
                audit={audit}
              />
            ) : (
              <ChannelBlueprintPanel blueprint={channelBlueprint} />
            )}
          </section>
        </div>
      </main>
    </div>
  );
}
