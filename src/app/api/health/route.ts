import { NextResponse } from "next/server";
import { checkToolAvailability } from "@/lib/system-tools";

export async function GET() {
  const tools = await checkToolAvailability();
  return NextResponse.json({
    ...tools,
    nodeVersion: process.version,
    installCommand: "brew install yt-dlp ffmpeg",
  });
}
