"use client";

import React, { useState, useEffect, useRef } from "react";

interface MascotPipProps {
  size?: number; // size in px (e.g. 96, 128, 160)
  interactive?: boolean; // track cursor or idle
  reaction?: "neutral" | "happy" | "thinking" | "surprised" | "sleepy" | "wink";
  className?: string;
  speechBubble?: string;
}

/**
 * Pip the Finch — OneReply Interactive Brand Mascot
 * Uses authentic 3x3 sprite sheets:
 * - /mascots/pip-directions.webp (direction matrix: 3 cols x 3 rows)
 * - /mascots/pip-reactions.webp (reaction matrix: 3 cols x 3 rows)
 */
export function MascotPip({
  size = 112,
  interactive = true,
  reaction = "neutral",
  className = "",
  speechBubble,
}: MascotPipProps) {
  // Grid coordinate: [col (0..2), row (0..2)]
  const [directionFrame, setDirectionFrame] = useState<{ col: number; row: number }>({
    col: 1,
    row: 1, // center
  });
  const [currentReaction, setCurrentReaction] = useState<string>(reaction);
  const [bubbleText, setBubbleText] = useState<string | undefined>(speechBubble);
  const mascotRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    setCurrentReaction(reaction);
  }, [reaction]);

  useEffect(() => {
    setBubbleText(speechBubble);
  }, [speechBubble]);

  // Cursor tracking for directional gaze
  useEffect(() => {
    if (!interactive) return;

    const handleMouseMove = (e: MouseEvent) => {
      if (!mascotRef.current) return;
      const rect = mascotRef.current.getBoundingClientRect();
      const centerX = rect.left + rect.width / 2;
      const centerY = rect.top + rect.height / 2;

      const dx = e.clientX - centerX;
      const dy = e.clientY - centerY;

      // Map dx into col: 0 (left), 1 (center), 2 (right)
      let col = 1;
      if (dx < -60) col = 0;
      else if (dx > 60) col = 2;

      // Map dy into row: 0 (up), 1 (center), 2 (down)
      let row = 1;
      if (dy < -60) row = 0;
      else if (dy > 60) row = 2;

      setDirectionFrame({ col, row });
    };

    window.addEventListener("mousemove", handleMouseMove, { passive: true });
    return () => window.removeEventListener("mousemove", handleMouseMove);
  }, [interactive]);

  const handleMascotClick = () => {
    // Play celebratory reaction animation on click
    setCurrentReaction("happy");
    const phrases = [
      "No generic praise here! ✍️",
      "Drafting with your voice!",
      "Zero em dashes guaranteed 🚫",
      "Ready to reply on X! 🚀",
      "Hooking into specifics!",
    ];
    const randomPhrase = phrases[Math.floor(Math.random() * phrases.length)];
    setBubbleText(randomPhrase);

    setTimeout(() => {
      setCurrentReaction(reaction);
    }, 2400);
  };

  // Background position offset in 3x3 sprite (0%, 50%, 100%)
  const posX = directionFrame.col * 50;
  const posY = directionFrame.row * 50;

  return (
    <div
      ref={mascotRef}
      onClick={handleMascotClick}
      className={`relative inline-flex flex-col items-center select-none cursor-pointer group ${className}`}
      style={{ width: size, height: size }}
      title="Pip the Finch — Click for a thought!"
    >
      {/* Dynamic Speech Bubble */}
      {bubbleText && (
        <div
          className="absolute -top-10 left-1/2 -translate-x-1/2 whitespace-nowrap bg-zinc-900 text-white text-[11px] font-medium py-1 px-2.5 rounded-full shadow-lg border border-zinc-800 pointer-events-none animate-in fade-in slide-in-from-bottom-1 duration-200 z-20"
        >
          {bubbleText}
          <div className="absolute -bottom-1 left-1/2 -translate-x-1/2 w-2 h-2 bg-zinc-900 border-r border-b border-zinc-800 rotate-45" />
        </div>
      )}

      {/* Mascot Sprite Container */}
      <div
        className="w-full h-full rounded-2xl relative overflow-hidden transition-transform duration-200 group-hover:scale-105 active:scale-95"
      >
        {currentReaction === "neutral" ? (
          <div
            className="w-full h-full"
            style={{
              backgroundImage: "url('/mascots/pip-directions.webp')",
              backgroundSize: "300% 300%",
              backgroundPosition: `${posX}% ${posY}%`,
              imageRendering: "crisp-edges",
            }}
          />
        ) : (
          <div
            className="w-full h-full"
            style={{
              backgroundImage: "url('/mascots/pip-reactions.webp')",
              backgroundSize: "300% 300%",
              backgroundPosition: currentReaction === "happy" ? "50% 50%" : "0% 0%",
              imageRendering: "crisp-edges",
            }}
          />
        )}
      </div>
    </div>
  );
}
