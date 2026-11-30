import React from "react";
import styles from "./ProductDetailSkeleton.module.css";

export default function ProductDetailSkeleton() {
  return (
    <div className={`container-page py-10 ${styles["product-detail-skeleton-wrap"]}`}>
      {/* Breadcrumb */}
      <div className="skeleton mb-8 h-3.5 w-52 rounded" />

      <div className="grid items-start gap-10 lg:grid-cols-[1.06fr_0.94fr] lg:gap-14">
        {/* Gallery */}
        <div className="space-y-4">
          <div className="rounded-[1.75rem] border border-(--border-subtle) bg-(--bg-surface) p-6 shadow-(--shadow-card) sm:p-9">
            <div className="skeleton aspect-square w-full rounded-[1.25rem]" />
          </div>
          <div className="flex gap-2.5">
            {[1, 2, 3, 4].map((i) => (
              <div key={i} className="skeleton h-[4.75rem] w-[4.75rem] rounded-2xl" />
            ))}
          </div>
        </div>

        {/* Info */}
        <div className="space-y-5">
          <div className="flex gap-2">
            <div className="skeleton h-5 w-16 rounded-full" />
            <div className="skeleton h-5 w-20 rounded-full" />
          </div>
          <div className="space-y-2.5">
            <div className="skeleton h-9 w-4/5 rounded-lg" />
            <div className="skeleton h-9 w-1/2 rounded-lg" />
          </div>
          <div className="flex items-center gap-4">
            <div className="skeleton h-9 w-28 rounded-lg" />
            <div className="skeleton h-5 w-24 rounded-full" />
          </div>
          <div className="skeleton h-36 w-full rounded-2xl" />
          <div className="skeleton h-12 w-full rounded-full" />
          <div className="skeleton h-14 w-full rounded-full" />
          <div className="grid gap-2.5 pt-3 sm:grid-cols-3">
            {[1, 2, 3].map((i) => (
              <div key={i} className="skeleton h-14 rounded-xl" />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
