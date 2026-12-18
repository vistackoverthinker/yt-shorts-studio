"use client";

import { AlertTriangle, CheckCircle2, Copy, ShieldCheck } from "lucide-react";
import { useState } from "react";
import type { LicenseType, MonetizationAudit } from "@/types/studio";

interface MonetizationPanelProps {
  licenseType: LicenseType;
  onLicenseChange: (license: LicenseType) => void;
  hasAttribution: boolean;
  onAttributionToggle: (val: boolean) => void;
  audit: MonetizationAudit;
}

const LICENSE_OPTIONS: { value: LicenseType; label: string; desc: string }[] = [
  {
    value: "own_content",
    label: "My Own Long-Form Video",
    desc: "100% original rights — safe for AdSense & Shorts Fund.",
  },
  {
    value: "fair_use_commentary",
    label: "Transformative Commentary / Reaction",
    desc: "Requires original voiceover/critique + visual editing for YPP.",
  },
  {
    value: "creative_commons",
    label: "Creative Commons (CC-BY)",
    desc: "Requires proper creator attribution + transformative value.",
  },
  {
    value: "licensed",
    label: "Licensed / Creator Permission",
    desc: "Written permission or commercial license from creator.",
  },
];

export function MonetizationPanel({
  licenseType,
  onLicenseChange,
  hasAttribution,
  onAttributionToggle,
  audit,
}: MonetizationPanelProps) {
  const [copied, setCopied] = useState(false);

  const badgeStyles =
    audit.status === "ready"
      ? "bg-emerald-500/15 text-emerald-300 border-emerald-500/30"
      : audit.status === "needs_work"
        ? "bg-amber-500/15 text-amber-300 border-amber-500/30"
        : "bg-rose-500/15 text-rose-300 border-rose-500/30";

  async function handleCopyAttribution() {
    await navigator.clipboard.writeText(audit.attributionText);
    setCopied(true);
    setTimeout(() => setCopied(false), 1800);
  }

  return (
    <div className="space-y-4">
      {/* Score Header */}
      <div className={`rounded-xl border p-3.5 ${badgeStyles}`}>
        <div className="flex items-center justify-between mb-1.5">
          <div className="flex items-center gap-2 font-semibold text-sm">
            <ShieldCheck className="w-4 h-4" />
            YPP Monetization Score
          </div>
          <span className="text-lg font-bold font-mono">{audit.score}/100</span>
        </div>
        <p className="text-xs opacity-90 leading-relaxed">{audit.summary}</p>
      </div>

      {/* License Basis */}
      <div className="space-y-2">
        <label className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          1. Source Rights Basis
        </label>
        <div className="grid grid-cols-1 gap-2">
          {LICENSE_OPTIONS.map((opt) => (
            <button
              key={opt.value}
              type="button"
              onClick={() => onLicenseChange(opt.value)}
              className={`text-left rounded-lg border p-2.5 transition ${
                licenseType === opt.value
                  ? "border-sky-500 bg-sky-500/10 text-white"
                  : "border-zinc-800 bg-zinc-900/60 text-zinc-300 hover:border-zinc-700"
              }`}
            >
              <div className="text-xs font-semibold">{opt.label}</div>
              <div className="text-[11px] text-zinc-400 mt-0.5">{opt.desc}</div>
            </button>
          ))}
        </div>
      </div>

      {/* Attribution toggle */}
      <label className="flex items-center justify-between rounded-lg border border-zinc-800 bg-zinc-900/60 p-2.5 cursor-pointer">
        <span className="text-xs text-zinc-200 font-medium">
          Include creator attribution & source link
        </span>
        <input
          type="checkbox"
          checked={hasAttribution}
          onChange={(e) => onAttributionToggle(e.target.checked)}
          className="h-4 w-4 accent-sky-500"
        />
      </label>

      {/* Checklist */}
      <div className="space-y-2">
        <div className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
          2. Reused Content Policy Checks
        </div>
        <div className="space-y-1.5">
          {audit.checks.map((check) => (
            <div
              key={check.id}
              className="flex items-start gap-2 rounded-lg bg-zinc-900/70 border border-zinc-800/80 p-2"
            >
              {check.passed ? (
                <CheckCircle2 className="w-4 h-4 text-emerald-400 shrink-0 mt-0.5" />
              ) : (
                <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0 mt-0.5" />
              )}
              <div>
                <div className="text-xs font-medium text-zinc-200">
                  {check.label}
                </div>
                <div className="text-[11px] text-zinc-400">{check.tip}</div>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Ready-to-paste Attribution */}
      <div className="space-y-1.5">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-zinc-400">
            3. Compliant Description Block
          </span>
          <button
            type="button"
            onClick={handleCopyAttribution}
            className="inline-flex items-center gap-1 text-[11px] text-sky-400 hover:text-sky-300"
          >
            <Copy className="w-3 h-3" />
            {copied ? "Copied!" : "Copy"}
          </button>
        </div>
        <pre className="whitespace-pre-wrap rounded-lg border border-zinc-800 bg-zinc-950 p-2.5 text-[11px] text-zinc-300 font-mono leading-relaxed">
          {audit.attributionText}
        </pre>
      </div>
    </div>
  );
}
