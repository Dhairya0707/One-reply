interface PostMedia {
  hasVideo?: boolean;
  isGif?: boolean;
  videoUrl?: string | null;
  videoTranscript?: string | null;
  imageAlt?: string | null;
}

// Apply before enrichment so neither X resolution nor a poster-image request runs.
export function applyVideoPolicy<T extends PostMedia>(input: T, enabled?: string) {
  if (enabled === "true" || !(input.hasVideo || input.isGif || input.videoUrl)) {
    return { body: input, videoNote: "" };
  }
  const videoNote = [
    "Video playback is unavailable. Use only the written context. Never claim to have watched or heard the clip.",
    input.videoTranscript?.trim() && "Quoted captions: " + JSON.stringify(input.videoTranscript.slice(0, 600)),
    input.imageAlt?.trim() && "Quoted description: " + JSON.stringify(input.imageAlt.slice(0, 500)),
  ].filter(Boolean).join("\n");
  return {
    body: { ...input, hasVideo: false, isGif: false, videoUrl: null, videoDurationSec: null,
      hasImage: false, imageUrl: null, imageUrls: [] },
    videoNote,
  };
}
