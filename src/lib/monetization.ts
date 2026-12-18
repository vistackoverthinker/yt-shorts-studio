import type { AuditCheck, LicenseType, MonetizationAudit } from "@/types/studio";

export interface AuditInput {
  licenseType: LicenseType;
  hasCommentary: boolean;
  hasCaptions: boolean;
  hasVisualTransform: boolean;
  hasAttribution: boolean;
  clipDurationSec: number;
  sourceTitle: string;
  sourceChannel: string;
  sourceUrl: string;
}

/**
 * Evaluates a Short/Reel clip against YouTube Partner Program (YPP) Reused Content
 * and copyright compliance guidelines.
 */
export function auditClipMonetization(input: AuditInput): MonetizationAudit {
  const hasRightsBasis =
    input.licenseType === "own_content" ||
    input.licenseType === "creative_commons" ||
    input.licenseType === "licensed" ||
    (input.licenseType === "fair_use_commentary" && input.hasCommentary);

  const checks: AuditCheck[] = [
    {
      id: "rights_basis",
      label: "Valid Rights / Transformative Basis",
      passed: hasRightsBasis,
      weight: 30,
      tip:
        input.licenseType === "fair_use_commentary"
          ? "Fair Use requires original commentary, critique, or educational analysis — never raw re-uploads."
          : "Source rights verified as own content, Creative Commons (CC-BY), or licensed.",
    },
    {
      id: "commentary",
      label: "Original Commentary / Voiceover Added",
      passed: input.hasCommentary,
      weight: 25,
      tip: "Add your own voiceover, reaction, or analytical script so YouTube sees clear original value.",
    },
    {
      id: "visual_transform",
      label: "Visual Transformation (9:16 + Layout/Banner)",
      passed: input.hasVisualTransform,
      weight: 20,
      tip: "Use Split-Screen Reaction or Blur-Fit + Hook Banner instead of a plain cropped re-upload.",
    },
    {
      id: "captions",
      label: "Dynamic Captions / Subtitles Enabled",
      passed: input.hasCaptions,
      weight: 10,
      tip: "Burned-in captions improve retention and signal editorial editing effort.",
    },
    {
      id: "attribution",
      label: "Source Attribution & Context Included",
      passed: input.hasAttribution,
      weight: 10,
      tip: "Credit the original creator and link the source video in your description/pinned comment.",
    },
    {
      id: "duration",
      label: "Shorts & Reels Duration (<= 60s)",
      passed: input.clipDurationSec > 0 && input.clipDurationSec <= 60,
      weight: 5,
      tip: "Keep clips between 15s and 60s for YouTube Shorts & Instagram Reels compatibility.",
    },
  ];

  const score = checks.reduce((sum, c) => sum + (c.passed ? c.weight : 0), 0);

  let status: MonetizationAudit["status"] = "high_risk";
  let summary =
    "High risk of YouTube Reused Content rejection or copyright claim. Add commentary or verify license.";

  if (score >= 80 && hasRightsBasis) {
    status = "ready";
    summary =
      "Monetization-ready structure: strong transformative signals and attribution for YPP & Reels.";
  } else if (score >= 55) {
    status = "needs_work";
    summary =
      "Partially compliant. Add original commentary and visual transformation before publishing.";
  }

  const licenseNote =
    input.licenseType === "creative_commons"
      ? "Licensed under Creative Commons Attribution (CC-BY)."
      : input.licenseType === "own_content"
        ? "Original content repurposed from my long-form channel."
        : input.licenseType === "licensed"
          ? "Clipped with creator permission / commercial license."
          : "Transformative commentary & educational breakdown under Fair Use principles.";

  const attributionText = [
    `Original Video: "${input.sourceTitle}" by ${input.sourceChannel}`,
    `Source Link: ${input.sourceUrl}`,
    `Rights & Context: ${licenseNote}`,
    `Disclaimer: This Short adds original commentary, visual editing, and educational context.`,
  ].join("\n");

  return {
    score,
    status,
    summary,
    checks,
    attributionText,
  };
}
