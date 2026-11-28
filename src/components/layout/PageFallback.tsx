import React from "react";
import { Skeleton, SkeletonGroup } from "@/components/ui";
import { PageContainer } from "./PageContainer";

/** Sayfa kodu yüklenirken görünen iskelet (React.lazy + Suspense) */
export const PageFallback: React.FC = () => (
  <PageContainer>
    <SkeletonGroup label="Sayfa yükleniyor…">
      <div className="space-y-3">
        <Skeleton className="h-8 w-1/3" />
        <Skeleton className="h-4 w-1/2" />
      </div>
      <div className="mt-8 grid items-start gap-6 lg:grid-cols-3">
        <div className="glass-panel rounded-panel p-5 lg:col-span-2">
          <div className="relative z-10 space-y-3">
            <Skeleton className="h-5 w-1/4" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-5/6" />
          </div>
        </div>
        <div className="glass-panel rounded-panel p-5">
          <div className="relative z-10 space-y-3">
            <Skeleton className="h-5 w-1/2" />
            <Skeleton className="h-4 w-3/4" />
            <Skeleton className="h-4 w-2/3" />
          </div>
        </div>
      </div>
    </SkeletonGroup>
  </PageContainer>
);
