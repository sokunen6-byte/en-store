import React from "react";
import styles from "./ProductDetailSkeleton.module.css";

export default function ProductDetailSkeleton() {
  return (
    <div className={`container-page py-4 sm:py-6 ${styles["product-detail-skeleton-wrap"]}`}>
      {/* Breadcrumb */}
      <div className="skeleton mb-4 h-3.5 w-52 rounded" />

      <div className="grid items-start gap-6 lg:grid-cols-[1.08fr_0.92fr] lg:gap-10">
        {/* Gallery */}
        <div className="rounded-[1.5rem] border border-(--border-subtle) bg-(--bg-surface) p-3.5 shadow-(--shadow-card) sm:p-5">
          <div className="flex flex-col gap-3 sm:flex-row sm:items-stretch">
            <div className="skeleton aspect-[4/3] w-full flex-1 rounded-[1.15rem] sm:aspect-square lg:aspect-auto lg:h-[clamp(420px,62vh,640px)]" />
            <div className="flex flex-row gap-2 sm:w-[4.15rem] sm:flex-col">
              {[1, 2, 3, 4].map((i) => (
                <div key={i} className="skeleton h-13 w-13 rounded-xl sm:w-full sm:flex-1 sm:max-h-[3.85rem]" />
              ))}
            </div>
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
