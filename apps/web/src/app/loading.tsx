import * as React from "react";
import { Skeleton } from "@/components/wensity/skeleton";

export default function Loading() {
  return (
    <div className="relative z-10 min-h-screen mx-auto max-w-[1160px] px-4 sm:px-6 py-24 space-y-8">
      <div className="space-y-3 max-w-[560px] mx-auto text-center">
        <Skeleton className="h-10 w-3/4 mx-auto rounded-xl" />
        <Skeleton className="h-5 w-2/3 mx-auto rounded-lg" />
      </div>
      <div className="craft-frame frame-master">
        <div className="craft-inner p-6 sm:p-8 space-y-4">
          <Skeleton className="h-64 w-full rounded-2xl" />
        </div>
      </div>
    </div>
  );
}
