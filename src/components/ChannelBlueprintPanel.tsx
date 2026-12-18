"use client";

import { Calendar, Download, Tv, Video } from "lucide-react";
import type { ChannelBlueprint } from "@/types/studio";

interface ChannelBlueprintPanelProps {
  blueprint: ChannelBlueprint;
}

export function ChannelBlueprintPanel({ blueprint }: ChannelBlueprintPanelProps) {
  function downloadKit(format: "json" | "md") {
    const content =
      format === "json"
        ? JSON.stringify(blueprint, null, 2)
        : [
            `# ${blueprint.channelName} (${blueprint.handle})`,
            "",
            `**Niche:** ${blueprint.niche}`,
            `**Posting Cadence:** ${blueprint.postingCadence}`,
            "",
            "## Channel Bio",
            blueprint.bio,
            "",
            "## Monetization Strategy",
            blueprint.monetizationStrategy,
            "",
            "## Content Pillars",
            ...blueprint.contentPillars.map((p) => `- ${p}`),
            "",
            "## Weekly Shorts & Reels Schedule",
            ...blueprint.schedule.map(
              (s) => `- **${s.day} (${s.bestTime})** [${s.format}]: ${s.clipTitle} — Hook: "${s.hook}"`
            ),
          ].join("\n");

    const blob = new Blob([content], {
      type: format === "json" ? "application/json" : "text/markdown",
    });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${blueprint.handle.replace("@", "")}-channel-kit.${format}`;
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="space-y-4">
      <div className="rounded-xl border border-indigo-500/30 bg-indigo-500/10 p-3.5">
        <div className="flex items-center justify-between gap-2">
          <div>
            <div className="flex items-center gap-1.5 text-xs font-semibold text-indigo-300">
              <Video className="w-4 h-4" />
              Generated Channel Identity
            </div>
            <h3 className="text-base font-bold text-white mt-0.5">
              {blueprint.channelName}
            </h3>
            <p className="text-xs font-mono text-sky-300">{blueprint.handle}</p>
          </div>
        </div>
        <p className="text-xs text-zinc-300 mt-2 leading-relaxed">{blueprint.bio}</p>
        <div className="flex flex-wrap gap-1.5 mt-2.5">
          {blueprint.alternateNames.map((name) => (
            <span
              key={name}
              className="rounded-md bg-zinc-900/80 border border-zinc-700 px-2 py-0.5 text-[10px] text-zinc-300"
            >
              Alt: {name}
            </span>
          ))}
        </div>
      </div>

      {/* Monetization Plan */}
      <div className="rounded-xl border border-zinc-800 bg-zinc-900/60 p-3 space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold text-emerald-400">
          <Tv className="w-3.5 h-3.5" />
          Monetization & Growth Path
        </div>
        <p className="text-xs text-zinc-300 leading-relaxed">
          {blueprint.monetizationStrategy}
        </p>
        <div className="text-[11px] text-zinc-400 pt-1">
          Cadence: <span className="text-zinc-200">{blueprint.postingCadence}</span>
        </div>
      </div>

      {/* Content Pillars */}
      <div className="space-y-1.5">
        <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          Content Pillars
        </div>
        <ul className="space-y-1.5">
          {blueprint.contentPillars.map((pillar) => (
            <li
              key={pillar}
              className="rounded-lg border border-zinc-800 bg-zinc-900/60 px-3 py-2 text-xs text-zinc-200"
            >
              {pillar}
            </li>
          ))}
        </ul>
      </div>

      {/* Weekly Schedule */}
      <div className="space-y-1.5">
        <div className="flex items-center gap-1.5 text-xs font-semibold uppercase tracking-wider text-zinc-400">
          <Calendar className="w-3.5 h-3.5" />
          Launch Week Clip Schedule
        </div>
        <div className="space-y-1.5">
          {blueprint.schedule.map((item) => (
            <div
              key={`${item.day}-${item.clipTitle}`}
              className="rounded-lg border border-zinc-800 bg-zinc-950 p-2.5 space-y-1"
            >
              <div className="flex items-center justify-between text-[11px]">
                <span className="font-semibold text-sky-300">
                  {item.day} • {item.bestTime}
                </span>
                <span className="rounded bg-zinc-800 px-1.5 py-0.5 text-[10px] text-zinc-300">
                  {item.format}
                </span>
              </div>
              <div className="text-xs font-medium text-white truncate">
                {item.clipTitle}
              </div>
              <div className="text-[11px] text-zinc-400 truncate">
                Hook: &ldquo;{item.hook}&rdquo;
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Export Kit Buttons */}
      <div className="grid grid-cols-2 gap-2 pt-1">
        <button
          type="button"
          onClick={() => downloadKit("md")}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 px-3 py-2 text-xs font-medium text-zinc-200 transition"
        >
          <Download className="w-3.5 h-3.5" />
          Export Kit (.md)
        </button>
        <button
          type="button"
          onClick={() => downloadKit("json")}
          className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-zinc-700 bg-zinc-900 hover:bg-zinc-800 px-3 py-2 text-xs font-medium text-zinc-200 transition"
        >
          <Download className="w-3.5 h-3.5" />
          Export Kit (.json)
        </button>
      </div>
    </div>
  );
}
