import * as React from "react";
import { Skeleton } from "@/components/wensity/skeleton";
import "@/app/daylight.css";

export default function Loading() {
  return (
    <div className="daylight min-h-screen flex flex-col bg-white">
      <div className="mx-auto w-[min(92%,1160px)] flex-1 py-24 space-y-10">
        <div className="space-y-3 max-w-[640px]">
          <Skeleton className="h-4 w-24 rounded-md bg-[#eef4fa]" />
          <Skeleton className="h-10 w-2/3 rounded-lg bg-[#eef4fa]" />
          <Skeleton className="h-5 w-full max-w-[480px] rounded-md bg-[#eef4fa]" />
        </div>
        <div className="space-y-4">
          <Skeleton className="h-4 w-full max-w-[720px] rounded-md bg-[#eef4fa]" />
          <Skeleton className="h-4 w-5/6 max-w-[680px] rounded-md bg-[#eef4fa]" />
          <Skeleton className="h-4 w-4/6 max-w-[600px] rounded-md bg-[#eef4fa]" />
        </div>
      </div>
    </div>
  );
}
