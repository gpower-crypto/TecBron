
import React from 'react';
import { cn } from '../../lib/utils';

interface SkeletonProps {
  className?: string;
}

export const Skeleton: React.FC<SkeletonProps> = ({ className }) => {
  return (
    <div className={cn("animate-pulse bg-background-elevated rounded-lg", className)} />
  );
};

export const CardSkeleton = () => (
  <div className="bg-background-card border border-border rounded-xl p-6 space-y-4">
    <div className="flex justify-between">
      <Skeleton className="h-6 w-3/4" />
      <Skeleton className="h-6 w-6" />
    </div>
    <Skeleton className="h-4 w-1/2" />
    <div className="space-y-2 pt-4">
      <div className="flex justify-between">
        <Skeleton className="h-3 w-12" />
        <Skeleton className="h-3 w-8" />
      </div>
      <Skeleton className="h-1.5 w-full" />
    </div>
  </div>
);
