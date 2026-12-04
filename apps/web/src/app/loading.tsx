import * as React from "react";
import { Skeleton } from "@/components/wensity/skeleton";

export default function Loading() {
  return (
    <div className="relative z-10 min-h-screen flex flex-col">
      <div className="mx-auto w-full max-w-[1160px] flex-1 px-4 sm:px-6 pt-32 pb-20 space-y-10">
        <div className="space-y-3 max-w-[640px]">
          <Skeleton className="h-4 w-24 rounded-md" />
          <Skeleton className="h-9 w-2/3 rounded-lg" />
          <Skeleton className="h-5 w-full max-w-[480px] rounded-md" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-4 w-full max-w-[720px] rounded-md" />
          <Skeleton className="h-4 w-5/6 max-w-[680px] rounded-md" />
          <Skeleton className="h-4 w-4/6 max-w-[600px] rounded-md" />
        </div>
      </div>
    </div>
  );
}
