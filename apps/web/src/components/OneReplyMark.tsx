import * as React from "react";
import { cn } from "@/lib/utils";

export interface OneReplyMarkProps extends React.SVGProps<SVGSVGElement> {
  size?: number;
}

/**
 * Official OneReply editorial quotation + reply-hook brand mark
 * derived from docs/branding/icon.svg.
 */
export function OneReplyMark({
  size = 18,
  className,
  ...props
}: OneReplyMarkProps) {
  return (
    <svg
      xmlns="http://www.w3.org/2000/svg"
      viewBox="0 0 122 126"
      width={size}
      height={size}
      fill="currentColor"
      aria-hidden="true"
      className={cn("shrink-0", className)}
      {...props}
    >
      <path d="M 33.5 0 C 15 0 0 13 0 29 L 0 56 L 34 56 L 34 29 L 19 29 C 19 20 25 10 33.5 0 Z" />
      <path d="M 81.5 0 C 63 0 48 13 48 29 L 48 56 L 82 56 L 82 29 L 67 29 C 67 20 73 10 81.5 0 Z" />
      <path d="M 42 71 L 122 64 L 122 99 L 95 126 L 95 85 L 42 85 Z" />
    </svg>
  );
}
