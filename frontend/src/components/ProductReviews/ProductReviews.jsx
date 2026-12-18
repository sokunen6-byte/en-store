import React, { useEffect, useRef, useState } from "react";
import { Link } from "react-router-dom";
import {
  AlertCircle,
  CheckCircle2,
  Edit3,
  LogIn,
  MessageSquare,
  RefreshCw,
  Star,
  Trash2,
} from "lucide-react";
import {
  createProductReview,
  deleteProductReview,
  getProductReviews,
  updateProductReview,
} from "../../services/reviewsApi";
import { useAuthStore } from "../../store/authStore";
import { toast } from "../../store/toastStore";
import { useTranslation } from "../../hooks/useTranslation";

const RATING_LEVELS = [5, 4, 3, 2, 1];
const RATING_LABELS = {
  1: "Poor",
  2: "Fair",
  3: "Good",
  4: "Very good",
  5: "Excellent",
};

function StarDisplay({ rating = 0, size = "sm" }) {
  const rounded = Math.round(Number(rating) || 0);
  const cls = size === "lg" ? "h-5 w-5" : "h-3.5 w-3.5";
  return (
    <span
      className="inline-flex items-center gap-0.5"
      aria-label={`${Number(rating || 0).toFixed(1)} out of 5 stars`}
    >
      {[1, 2, 3, 4, 5].map((star) => (
        <Star
          key={star}
          aria-hidden="true"
          className={`${cls} ${
            star <= rounded
              ? "fill-(--accent-highlight) text-(--accent-highlight)"
              : "text-(--border-strong)"
          }`}
        />
      ))}
    </span>
  );
}

function StarSelector({ value, onChange, disabled = false }) {
  const [hovered, setHovered] = useState(0);
  const display = hovered || value;

  const handleKeyDown = (e, star) => {
    if (disabled) return;
    if (e.key === "ArrowRight" || e.key === "ArrowUp") {
      e.preventDefault();
      onChange(Math.min(5, (value || star) + 1));
    } else if (e.key === "ArrowLeft" || e.key === "ArrowDown") {
      e.preventDefault();
      onChange(Math.max(1, (value || star) - 1));
    } else if (e.key === " " || e.key === "Enter") {
      e.preventDefault();
      onChange(star);
    }
  };

  return (
    <div className="flex flex-wrap items-center gap-3">
      <div
        role="radiogroup"
        aria-label="Product rating"
        className="inline-flex items-center gap-1"
        onMouseLeave={() => setHovered(0)}
      >
        {[1, 2, 3, 4, 5].map((star) => {
          const active = star <= display;
          const isChecked = value === star;
          return (
            <button
              key={star}
              type="button"
              role="radio"
              aria-checked={isChecked}
              aria-label={`${star} ${star === 1 ? "star" : "stars"} — ${RATING_LABELS[star]}`}
              tabIndex={isChecked || (value === 0 && star === 5) ? 0 : -1}
              disabled={disabled}
              onClick={() => onChange(star)}
              onMouseEnter={() => setHovered(star)}
              onKeyDown={(e) => handleKeyDown(e, star)}
              className="rounded-lg p-1 transition-transform hover:scale-110 focus-visible:outline-2 focus-visible:outline-(--accent-highlight) disabled:cursor-not-allowed disabled:opacity-50"
            >
              <Star
                aria-hidden="true"
                className={`h-6 w-6 transition-colors ${
                  active
                    ? "fill-(--accent-highlight) text-(--accent-highlight)"
                    : "text-(--border-strong)"
                }`}
              />
            </button>
          );
        })}
      </div>
      {display > 0 && (
        <span className="text-xs font-bold text-(--text-secondary)">
          {display}/5 · {RATING_LABELS[display]}
        </span>
      )}
    </div>
  );
}

function formatReviewDate(isoString) {
  if (!isoString) return "";
  const date = new Date(isoString);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString(undefined, {
    year: "numeric",
    month: "short",
    day: "numeric",
  });
}

function extractApiError(err, fallback) {
  const data = err?.response?.data;
  if (!data) return fallback;
  if (typeof data === "string") return data;
  return (
    data.detail ||
    data.error ||
    data.rating?.[0] ||
    data.title?.[0] ||
    data.comment?.[0] ||
    data.non_field_errors?.[0] ||
    fallback
  );
}

export default function ProductReviews({ productId, onSummaryChange }) {
  const { t } = useTranslation();
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const onSummaryChangeRef = useRef(onSummaryChange);
  useEffect(() => {
    onSummaryChangeRef.current = onSummaryChange;
  }, [onSummaryChange]);

  const [data, setData] = useState({
    average_rating: 0,
    review_count: 0,
    rating_breakdown: { 5: 0, 4: 0, 3: 0, 2: 0, 1: 0 },
    user_review: null,
    results: [],
  });
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);
  const [retryCount, setRetryCount] = useState(0);

  // Form state (used for both create and inline edit)
  const [editing, setEditing] = useState(false);
  const [rating, setRating] = useState(5);
  const [title, setTitle] = useState("");
  const [comment, setComment] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [formError, setFormError] = useState(null);

  // Inline delete confirmation
  const [confirmingDelete, setConfirmingDelete] = useState(false);
  const [deleting, setDeleting] = useState(false);

  // Reset UI state when productId changes
  const [prevProductId, setPrevProductId] = useState(productId);
  if (productId !== prevProductId) {
    setPrevProductId(productId);
    setLoading(true);
    setError(null);
    setEditing(false);
    setConfirmingDelete(false);
    setFormError(null);
    setRating(5);
    setTitle("");
    setComment("");
  }

  useEffect(() => {
    if (!productId) return;
    let cancelled = false;

    async function loadReviews() {
      try {
        const res = await getProductReviews(productId);
        if (cancelled) return;
        setData(res);
        onSummaryChangeRef.current?.({
          average_rating: res.average_rating ?? 0,
          review_count: res.review_count ?? 0,
        });
      } catch (err) {
        console.error("Failed to load product reviews:", err);
        if (!cancelled) {
          setError("We couldn't load customer reviews right now.");
        }
      } finally {
        if (!cancelled) setLoading(false);
      }
    }

    loadReviews();
    return () => {
      cancelled = true;
    };
  }, [productId, retryCount, isAuthenticated]);

  const refreshReviews = async () => {
    const res = await getProductReviews(productId);
    setData(res);
    onSummaryChangeRef.current?.({
      average_rating: res.average_rating ?? 0,
      review_count: res.review_count ?? 0,
    });
  };

  const handleRetry = () => {
    setLoading(true);
    setError(null);
    setRetryCount((c) => c + 1);
  };

  const startEditing = () => {
    if (!data.user_review) return;
    setRating(data.user_review.rating || 5);
    setTitle(data.user_review.title || "");
    setComment(data.user_review.comment || "");
    setFormError(null);
    setConfirmingDelete(false);
    setEditing(true);
  };

  const cancelEditing = () => {
    setEditing(false);
    setFormError(null);
    setRating(5);
    setTitle("");
    setComment("");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFormError(null);

    const trimmedComment = comment.trim();
    const trimmedTitle = title.trim();

    if (rating < 1 || rating > 5) {
      setFormError("Please select a star rating between 1 and 5.");
      return;
    }
    if (!trimmedComment) {
      setFormError("Please write a short comment about your experience.");
      return;
    }

    setSubmitting(true);
    try {
      const payload = {
        rating,
        title: trimmedTitle,
        comment: trimmedComment,
      };

      if (editing && data.user_review) {
        await updateProductReview(productId, data.user_review.id, payload);
        await refreshReviews();
        setEditing(false);
        toast.success("Review updated", "Your changes have been saved.");
      } else {
        await createProductReview(productId, payload);
        await refreshReviews();
        setRating(5);
        setTitle("");
        setComment("");
        toast.success("Review posted", "Thank you for sharing your thoughts.");
      }
    } catch (err) {
      const msg = extractApiError(
        err,
        editing
          ? "Could not update your review. Please try again."
          : "Could not submit your review. Please try again."
      );
      setFormError(msg);
      toast.error(editing ? "Update failed" : "Submission failed", msg);
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async () => {
    if (!data.user_review || deleting) return;
    setDeleting(true);
    try {
      await deleteProductReview(productId, data.user_review.id);
      await refreshReviews();
      setConfirmingDelete(false);
      setEditing(false);
      setRating(5);
      setTitle("");
      setComment("");
      toast.info("Review deleted", "Your review has been removed.");
    } catch (err) {
      const msg = extractApiError(
        err,
        "Could not delete your review. Please try again."
      );
      toast.error("Delete failed", msg);
    } finally {
      setDeleting(false);
    }
  };

  const averageRating = Number(data.average_rating || 0);
  const reviewCount = Number(data.review_count || 0);
  const breakdown = data.rating_breakdown || {};
  const userReview = data.user_review || null;
  const otherReviews = (data.results || []).filter(
    (rev) => !userReview || rev.id !== userReview.id
  );
  const loginRedirect = `/login?redirect=${encodeURIComponent(
    `/products/${productId}`
  )}`;

  return (
    <section
      id="reviews"
      aria-labelledby="product-reviews-heading"
      className="mt-10 border-t border-(--border-subtle) pt-8 sm:mt-12 sm:pt-10"
    >
      <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
        <div>
          <span className="eyebrow">{t("reviews.eyebrow")}</span>
          <h2
            id="product-reviews-heading"
            className="mt-1.5 text-2xl font-semibold tracking-[-0.025em] text-(--text-primary) sm:text-3xl"
          >
            {t("reviews.heading")}
          </h2>
        </div>
        {!loading && !error && (
          <p className="text-xs font-bold text-(--text-secondary)">
            {t("reviews.totalReviews", { count: reviewCount })}
          </p>
        )}
      </div>

      {loading ? (
        <div className="grid gap-6 lg:grid-cols-[0.85fr_1.15fr]">
          <div className="skeleton h-64 rounded-[1.5rem]" />
          <div className="space-y-4">
            <div className="skeleton h-40 rounded-[1.5rem]" />
            <div className="skeleton h-32 rounded-[1.5rem]" />
          </div>
        </div>
      ) : error ? (
        <div
          role="alert"
          className="surface-card flex flex-col items-center justify-center rounded-[1.5rem] border-dashed px-6 py-14 text-center"
        >
          <span className="flex h-12 w-12 items-center justify-center rounded-full bg-(--danger-soft) text-(--danger)">
            <AlertCircle className="h-6 w-6" />
          </span>
          <h3 className="mt-4 text-lg font-semibold text-(--text-primary)">
            {t("reviews.unableToLoad")}
          </h3>
          <p className="mt-1.5 max-w-sm text-sm text-(--text-secondary)">
            {error}
          </p>
          <button
            type="button"
            onClick={handleRetry}
            className="btn btn-primary btn-sm mt-5"
          >
            <RefreshCw className="h-3.5 w-3.5" />
            {t("common.tryAgain")}
          </button>
        </div>
      ) : (
        <div className="grid items-start gap-6 lg:grid-cols-[0.82fr_1.18fr] lg:gap-8">
          {/* ── Left Column: Summary + Distribution ───────── */}
          <aside className="rounded-[1.5rem] border border-(--border-subtle) bg-(--bg-surface) p-5 shadow-(--shadow-card) sm:p-6">
            <div className="flex items-center gap-4 border-b border-(--border-subtle) pb-5">
              <div className="text-center">
                <p className="font-heading text-4xl font-semibold leading-none tracking-[-0.03em] text-(--text-primary) sm:text-5xl">
                  {reviewCount > 0 ? averageRating.toFixed(1) : "—"}
                </p>
                <p className="mt-1.5 text-[11px] font-bold text-(--text-secondary)">
                  {t("reviews.outOf5")}
                </p>
              </div>
              <div className="min-w-0">
                <StarDisplay rating={averageRating} size="lg" />
                <p className="mt-1.5 text-xs font-semibold text-(--text-secondary)">
                  {reviewCount > 0
                    ? t("reviews.basedOn", { count: reviewCount })
                    : t("reviews.noRatingsYet")}
                </p>
              </div>
            </div>

            {/* 5 -> 1 star distribution bars */}
            <div className="mt-5 space-y-2.5">
              {RATING_LEVELS.map((stars) => {
                const count = Number(breakdown[String(stars)] ?? breakdown[stars] ?? 0);
                const pct =
                  reviewCount > 0 ? Math.round((count / reviewCount) * 100) : 0;
                return (
                  <div
                    key={stars}
                    className="flex items-center gap-2.5 text-xs"
                  >
                    <span className="inline-flex w-10 shrink-0 items-center gap-1 font-bold text-(--text-secondary)">
                      {stars}
                      <Star
                        aria-hidden="true"
                        className="h-3 w-3 fill-(--accent-highlight) text-(--accent-highlight)"
                      />
                    </span>
                    <div
                      className="h-2 flex-1 overflow-hidden rounded-full bg-(--bg-surface-elevated)"
                      aria-hidden="true"
                    >
                      <div
                        className="h-full rounded-full bg-(--accent-highlight) transition-all duration-300"
                        style={{ width: `${pct}%` }}
                      />
                    </div>
                    <span className="w-8 shrink-0 text-right font-semibold text-(--text-secondary)">
                      {count}
                    </span>
                  </div>
                );
              })}
            </div>
          </aside>

          {/* ── Right Column: Form / User Review + Reviews List ── */}
          <div className="space-y-5">
            {/* Guest callout, Own review card, or Write/Edit form */}
            {!isAuthenticated ? (
              <div className="flex flex-col items-start justify-between gap-4 rounded-[1.5rem] border border-(--border-subtle) bg-(--bg-surface) p-5 shadow-(--shadow-card) sm:flex-row sm:items-center sm:p-6">
                <div>
                  <h3 className="text-base font-semibold text-(--text-primary)">
                    {t("reviews.shareTitle")}
                  </h3>
                  <p className="mt-1 text-xs leading-relaxed text-(--text-secondary)">
                    {t("reviews.shareDesc")}
                  </p>
                </div>
                <Link
                  to={loginRedirect}
                  className="btn btn-primary btn-sm shrink-0"
                >
                  <LogIn className="h-3.5 w-3.5" />
                  {t("reviews.signInToReview")}
                </Link>
              </div>
            ) : userReview && !editing ? (
              <article className="rounded-[1.5rem] border-2 border-(--accent-soft-border) bg-(--bg-surface) p-5 shadow-(--shadow-card) sm:p-6">
                <div className="flex flex-wrap items-start justify-between gap-3">
                  <div>
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="badge badge-accent">{t("reviews.yourReview")}</span>
                      {userReview.verified_purchase && (
                        <span className="badge badge-success">
                          <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                          {t("reviews.verifiedPurchase")}
                        </span>
                      )}
                    </div>
                    <div className="mt-2.5 flex items-center gap-2.5">
                      <StarDisplay rating={userReview.rating} />
                      <span className="text-xs font-semibold text-(--text-secondary)">
                        {formatReviewDate(userReview.created_at)}
                      </span>
                    </div>
                  </div>

                  <div className="flex items-center gap-2">
                    <button
                      type="button"
                      onClick={startEditing}
                      className="btn btn-outline btn-sm"
                    >
                      <Edit3 className="h-3.5 w-3.5" />
                      {t("reviews.edit")}
                    </button>
                    <button
                      type="button"
                      onClick={() => setConfirmingDelete((v) => !v)}
                      className="btn btn-sm border-(--danger)/30 bg-(--danger-soft) text-(--danger) hover:bg-(--danger) hover:text-white"
                    >
                      <Trash2 className="h-3.5 w-3.5" />
                      {t("reviews.delete")}
                    </button>
                  </div>
                </div>

                {confirmingDelete && (
                  <div
                    role="alert"
                    className="mt-4 flex flex-wrap items-center justify-between gap-3 rounded-xl border border-(--danger)/30 bg-(--danger-soft) px-4 py-3 text-xs"
                  >
                    <span className="font-bold text-(--text-primary)">
                      {t("reviews.confirmDeletePrompt")}
                    </span>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => setConfirmingDelete(false)}
                        disabled={deleting}
                        className="btn btn-outline btn-sm"
                      >
                        {t("common.cancel")}
                      </button>
                      <button
                        type="button"
                        onClick={handleDelete}
                        disabled={deleting}
                        className="btn btn-sm bg-(--danger) text-white hover:opacity-90"
                      >
                        {deleting ? t("reviews.deleting") : t("reviews.confirmDelete")}
                      </button>
                    </div>
                  </div>
                )}

                {userReview.title && (
                  <h3 className="mt-3 text-base font-semibold text-(--text-primary)">
                    {userReview.title}
                  </h3>
                )}
                <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-(--text-secondary)">
                  {userReview.comment}
                </p>
              </article>
            ) : (
              <form
                onSubmit={handleSubmit}
                className="rounded-[1.5rem] border border-(--border-subtle) bg-(--bg-surface) p-5 shadow-(--shadow-card) sm:p-6 space-y-4"
              >
                <div className="flex items-center justify-between gap-3">
                  <div>
                    <h3 className="text-base font-semibold text-(--text-primary)">
                      {editing ? t("reviews.editTitle") : t("reviews.writeTitle")}
                    </h3>
                    <p className="mt-0.5 text-xs text-(--text-secondary)">
                      {editing ? t("reviews.editSub") : t("reviews.writeSub")}
                    </p>
                  </div>
                  {editing && (
                    <button
                      type="button"
                      onClick={cancelEditing}
                      className="btn btn-ghost btn-sm"
                    >
                      {t("common.cancel")}
                    </button>
                  )}
                </div>

                {formError && (
                  <div
                    role="alert"
                    className="flex items-center gap-2 rounded-xl border border-(--danger)/30 bg-(--danger-soft) px-3.5 py-2.5 text-xs font-semibold text-(--danger)"
                  >
                    <AlertCircle className="h-4 w-4 shrink-0" />
                    <span>{formError}</span>
                  </div>
                )}

                <div>
                  <span className="field-label">{t("reviews.yourRating")}</span>
                  <StarSelector
                    value={rating}
                    onChange={setRating}
                    disabled={submitting}
                  />
                </div>

                <div>
                  <label htmlFor="review-title" className="field-label">
                    {t("reviews.titleLabel")} <span className="font-medium lowercase text-(--text-muted)">({t("common.optional")})</span>
                  </label>
                  <input
                    id="review-title"
                    type="text"
                    maxLength={120}
                    value={title}
                    onChange={(e) => setTitle(e.target.value)}
                    placeholder={t("reviews.titlePlaceholder")}
                    disabled={submitting}
                    className="input-field"
                  />
                </div>

                <div>
                  <div className="mb-1.5 flex items-center justify-between">
                    <label htmlFor="review-comment" className="field-label !mb-0">
                      {t("reviews.reviewLabel")}
                    </label>
                    <span className="text-[11px] font-semibold text-(--text-secondary)">
                      {comment.length}/2000
                    </span>
                  </div>
                  <textarea
                    id="review-comment"
                    required
                    rows={4}
                    maxLength={2000}
                    value={comment}
                    onChange={(e) => setComment(e.target.value)}
                    placeholder={t("reviews.commentPlaceholder")}
                    disabled={submitting}
                    className="input-field resize-y"
                  />
                </div>

                <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                  {editing && (
                    <button
                      type="button"
                      onClick={cancelEditing}
                      disabled={submitting}
                      className="btn btn-outline btn-sm"
                    >
                      {t("common.cancel")}
                    </button>
                  )}
                  <button
                    type="submit"
                    disabled={submitting}
                    className="btn btn-primary btn-sm"
                  >
                    {submitting
                      ? t("reviews.submitting")
                      : editing
                      ? t("reviews.update")
                      : t("reviews.submit")}
                  </button>
                </div>
              </form>
            )}

            {/* Reviews list or empty state */}
            {reviewCount === 0 ? (
              <div className="rounded-[1.5rem] border border-dashed border-(--border-strong) bg-(--bg-surface-muted) px-6 py-12 text-center">
                <span className="mx-auto flex h-12 w-12 items-center justify-center rounded-full bg-(--bg-surface) text-(--text-secondary) shadow-(--shadow-card)">
                  <MessageSquare className="h-5 w-5" />
                </span>
                <p className="mt-3 text-sm font-semibold text-(--text-primary)">
                  {t("reviews.noCustomerReviews")}
                </p>
              </div>
            ) : otherReviews.length > 0 ? (
              <div className="space-y-3.5">
                {otherReviews.map((review) => (
                  <article
                    key={review.id}
                    className="rounded-[1.35rem] border border-(--border-subtle) bg-(--bg-surface) p-5 shadow-(--shadow-card)"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex flex-wrap items-center gap-2.5">
                        <StarDisplay rating={review.rating} />
                        <span className="text-xs font-bold text-(--text-primary)">
                          {review.author_name || "Customer"}
                        </span>
                        {review.verified_purchase && (
                          <span className="badge badge-success">
                            <CheckCircle2 className="h-3 w-3" aria-hidden="true" />
                            {t("reviews.verifiedPurchase")}
                          </span>
                        )}
                      </div>
                      <time
                        dateTime={review.created_at}
                        className="text-xs font-semibold text-(--text-secondary)"
                      >
                        {formatReviewDate(review.created_at)}
                      </time>
                    </div>

                    {review.title && (
                      <h3 className="mt-2.5 text-sm font-semibold text-(--text-primary)">
                        {review.title}
                      </h3>
                    )}
                    <p className="mt-1.5 whitespace-pre-line text-sm leading-relaxed text-(--text-secondary)">
                      {review.comment}
                    </p>
                  </article>
                ))}
              </div>
            ) : null}
          </div>
        </div>
      )}
    </section>
  );
}
