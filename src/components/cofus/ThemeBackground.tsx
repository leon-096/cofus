"use client";
import { useUiStore } from "@/lib/stores/ui";
import { useAppearanceStore } from "@/lib/stores/appearance";
import { getTheme } from "@/lib/themes";

/**
 * Full-screen backdrop: theme gradients, optional animated layer,
 * optional custom image or YouTube video background (topmost).
 */
export default function ThemeBackground({ themeId, animated }: { themeId: string; animated: boolean }) {
  const mode = useUiStore((s) => s.mode);
  const customBg = useAppearanceStore((s) => s.customBg);
  const customBgMode = useAppearanceStore((s) => s.customBgMode);
  const appliedVideo = useAppearanceStore((s) => s.appliedVideo);
  const theme = getTheme(themeId);

  const showImage = Boolean(customBg) && customBgMode === mode;
  const showVideo = Boolean(appliedVideo) && !showImage;

  return (
    <div className="absolute inset-0 z-0" aria-hidden="true">
      <div className="absolute inset-0" style={{ background: theme.background }} />
      {animated && theme.animated === "forest" && (
        <div className="cofus-anim-layer">
          <div className="fog fog-1" />
          <div className="fog fog-2" />
          <div className="fog fog-3" />
        </div>
      )}
      {animated && theme.animated === "aurora" && (
        <div className="cofus-anim-layer">
          <div className="aurora" />
        </div>
      )}
      {animated && theme.animated === "rain" && (
        <div className="cofus-anim-layer">
          <div className="rain" />
        </div>
      )}
      {showVideo && (
        <iframe
          src={appliedVideo!}
          className="pointer-events-none absolute left-1/2 top-1/2 h-[135%] w-[135%] -translate-x-1/2 -translate-y-1/2 border-0"
          allow="autoplay; encrypted-media; picture-in-picture"
          title="Video background"
          tabIndex={-1}
        />
      )}
      {showImage && (
        <div
          className="absolute inset-0 bg-cover bg-center"
          style={{ backgroundImage: `url(${customBg})` }}
        />
      )}
      {(showImage || showVideo) && (
        <div className="absolute inset-0 bg-black/35" />
      )}
      {/* vignette for readability */}
      <div
        className="absolute inset-0"
        style={{ background: "radial-gradient(120% 120% at 50% 45%, transparent 55%, rgba(0,0,0,0.35) 100%)" }}
      />
    </div>
  );
}
