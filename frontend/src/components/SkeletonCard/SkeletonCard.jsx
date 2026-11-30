import React from "react";
import styles from "./SkeletonCard.module.css";

export default function SkeletonCard() {
  return (
    <div className={`flex h-full flex-col overflow-hidden rounded-[1.4rem] border border-(--border-subtle) bg-(--bg-surface) shadow-(--shadow-card) ${styles["skeleton-card"]}`}>
      <div className="p-3.5">
        {/* Title */}
        <div className="mb-3 space-y-2">
          <div className="skeleton h-4 w-4/5 rounded-md" />
          <div className="skeleton h-4 w-3/5 rounded-md" />
        </div>

        {/* Image */}
        <div className="skeleton aspect-[4/3] w-full rounded-[1.05rem]" />

        {/* Tags */}
        <div className="mt-3 flex gap-1.5">
          <div className="skeleton h-4 w-14 rounded-full" />
          <div className="skeleton h-4 w-16 rounded-full" />
        </div>
      </div>

      {/* Footer */}
      <div className="mt-auto flex items-center justify-between border-t border-(--border-subtle) bg-(--bg-surface-muted) px-3.5 py-3">
        <div className="space-y-1.5">
          <div className="skeleton h-2.5 w-10 rounded" />
          <div className="skeleton h-5 w-16 rounded" />
        </div>
        <div className="skeleton h-8 w-[4.75rem] rounded-full" />
      </div>
    </div>
  );
}
