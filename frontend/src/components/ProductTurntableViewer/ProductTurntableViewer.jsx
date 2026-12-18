import React, { useEffect, useMemo, useRef, useState } from "react";
import {
  ChevronLeft,
  ChevronRight,
  Pause,
  Play,
  Rotate3d,
  RotateCcw,
  ZoomIn,
  ZoomOut,
} from "lucide-react";
import { useTranslation } from "../../hooks/useTranslation";
import styles from "./ProductTurntableViewer.module.css";

function wrapIndex(index, length) {
  if (length <= 0) return 0;
  return ((index % length) + length) % length;
}

export default function ProductTurntableViewer({
  images = [],
  activeIndex = 0,
  onIndexChange,
  alt = "",
}) {
  const { t } = useTranslation();
  const frames = useMemo(
    () =>
      images
        .map((img) => ({
          id: img?.id ?? img?.image_url ?? img?.thumbnail_url,
          src: img?.image_url || img?.thumbnail_url || "",
        }))
        .filter((f) => Boolean(f.src)),
    [images]
  );

  const count = frames.length;
  const safeIndex = wrapIndex(activeIndex, count);

  const [autoSpin, setAutoSpin] = useState(false);
  const [zoomed, setZoomed] = useState(false);
  const [hasInteracted, setHasInteracted] = useState(false);
  const [panOrigin, setPanOrigin] = useState({ x: 50, y: 50 });
  const [dragging, setDragging] = useState(false);

  const stageRef = useRef(null);
  const indexRef = useRef(safeIndex);
  const dragRef = useRef({
    active: false,
    startX: 0,
    accumulatedPx: 0,
    lastX: 0,
    lastTime: 0,
    velocity: 0,
  });
  const inertiaRafRef = useRef(0);

  useEffect(() => {
    indexRef.current = safeIndex;
  }, [safeIndex]);

  // Preload all angle frames into browser cache for instant zero-flicker scrubbing
  useEffect(() => {
    frames.forEach((f) => {
      const img = new Image();
      img.src = f.src;
    });
  }, [frames]);

  // Clean up inertia RAF on unmount
  useEffect(() => {
    return () => cancelAnimationFrame(inertiaRafRef.current);
  }, []);

  // Optional smooth auto-spin turntable
  useEffect(() => {
    if (!autoSpin || count < 2 || zoomed || dragging) return;
    const timer = setInterval(() => {
      onIndexChange?.(wrapIndex(indexRef.current + 1, count));
    }, 460);
    return () => clearInterval(timer);
  }, [autoSpin, count, zoomed, dragging, onIndexChange]);

  const stepBy = (delta) => {
    if (count < 2) return;
    setHasInteracted(true);
    setAutoSpin(false);
    onIndexChange?.(wrapIndex(indexRef.current + delta, count));
  };

  const getPxPerStep = () => {
    const width = stageRef.current?.clientWidth || 420;
    return Math.max(22, width / Math.max(8, count * 1.45));
  };

  const startInertia = (initialVelocity) => {
    cancelAnimationFrame(inertiaRafRef.current);
    let vel = initialVelocity;
    let carry = 0;
    let prevTime = performance.now();
    const pxPerStep = getPxPerStep();

    const tick = (now) => {
      const dt = Math.min(48, Math.max(8, now - prevTime));
      prevTime = now;

      carry += vel * dt;
      const steps = Math.trunc(carry / pxPerStep);
      if (steps !== 0) {
        carry -= steps * pxPerStep;
        const nextIdx = wrapIndex(indexRef.current + steps, count);
        indexRef.current = nextIdx;
        onIndexChange?.(nextIdx);
      }

      vel *= Math.pow(0.91, dt / 16);
      if (Math.abs(vel) > 0.06) {
        inertiaRafRef.current = requestAnimationFrame(tick);
      }
    };

    inertiaRafRef.current = requestAnimationFrame(tick);
  };

  const handlePointerDown = (e) => {
    if (count < 2 || zoomed) return;
    cancelAnimationFrame(inertiaRafRef.current);
    setHasInteracted(true);
    setAutoSpin(false);
    setDragging(true);

    dragRef.current = {
      active: true,
      startX: e.clientX,
      accumulatedPx: 0,
      lastX: e.clientX,
      lastTime: performance.now(),
      velocity: 0,
    };
    e.currentTarget.setPointerCapture?.(e.pointerId);
  };

  const handlePointerMove = (e) => {
    if (zoomed && stageRef.current) {
      const rect = stageRef.current.getBoundingClientRect();
      const px = Math.max(0, Math.min(100, ((e.clientX - rect.left) / Math.max(1, rect.width)) * 100));
      const py = Math.max(0, Math.min(100, ((e.clientY - rect.top) / Math.max(1, rect.height)) * 100));
      setPanOrigin({ x: px, y: py });
      return;
    }

    const d = dragRef.current;
    if (!d.active || count < 2) return;

    const now = performance.now();
    const dx = e.clientX - d.lastX;
    const dt = Math.max(1, now - d.lastTime);
    d.velocity = dx / dt;
    d.lastX = e.clientX;
    d.lastTime = now;
    d.accumulatedPx += dx;

    const pxPerStep = getPxPerStep();
    const steps = Math.trunc(d.accumulatedPx / pxPerStep);
    if (steps !== 0) {
      d.accumulatedPx -= steps * pxPerStep;
      const nextIdx = wrapIndex(indexRef.current + steps, count);
      indexRef.current = nextIdx;
      onIndexChange?.(nextIdx);
    }
  };

  const endDrag = () => {
    const d = dragRef.current;
    if (!d.active) return;
    d.active = false;
    setDragging(false);

    if (Math.abs(d.velocity) > 0.22 && count >= 2) {
      startInertia(d.velocity);
    }
  };

  const handleKeyDown = (e) => {
    if (e.key === "ArrowLeft") {
      e.preventDefault();
      stepBy(-1);
    } else if (e.key === "ArrowRight") {
      e.preventDefault();
      stepBy(1);
    }
  };

  const angleDeg = count > 0 ? Math.round((safeIndex / count) * 360) : 0;

  return (
    <div
      ref={stageRef}
      tabIndex={0}
      role="region"
      aria-label={t("turntable.regionAria", {
        name: alt,
        current: safeIndex + 1,
        total: count,
      })}
      onKeyDown={handleKeyDown}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={endDrag}
      onPointerCancel={endDrag}
      className={`${styles.viewerRoot} ${
        zoomed ? styles.cursorZoomed : dragging ? styles.cursorGrabbing : styles.cursorGrab
      }`}
    >
      {/* Preloaded studio image stack */}
      <div className={styles.stageViewport}>
        {frames.map((frame, idx) => {
          const isActive = idx === safeIndex;
          return (
            <img
              key={frame.id}
              src={frame.src}
              alt={isActive ? t("turntable.angleAlt", { name: alt, angle: angleDeg }) : ""}
              aria-hidden={!isActive}
              draggable={false}
              className={`${styles.frameImg} ${
                isActive ? styles.frameImgActive : styles.frameImgHidden
              }`}
              style={
                isActive && zoomed
                  ? {
                      transform: "scale(1.68)",
                      transformOrigin: `${panOrigin.x}% ${panOrigin.y}%`,
                    }
                  : undefined
              }
            />
          );
        })}
      </div>

      {/* Angle telemetry pill */}
      {count > 1 && (
        <div className={styles.anglePill}>
          <Rotate3d className="h-3.5 w-3.5 text-(--accent-highlight)" />
          <span>{angleDeg}°</span>
          <span className={styles.angleDivider} aria-hidden="true" />
          <span>
            {safeIndex + 1}/{count}
          </span>
        </div>
      )}

      {/* Scrub hint */}
      {count > 1 && (
        <div
          className={`${styles.hintPill} ${
            hasInteracted ? styles.hintPillHidden : ""
          }`}
        >
          <Rotate3d className="h-3 w-3 text-(--accent-highlight)" />
          {t("turntable.dragHint")}
        </div>
      )}

      {/* Turntable control dock */}
      <div
        className={styles.controlsDock}
        onPointerDown={(e) => e.stopPropagation()}
      >
        <button
          type="button"
          onClick={() => stepBy(-1)}
          title={t("turntable.prevAngle")}
          aria-label={t("turntable.prevAngle")}
          className={styles.iconBtn}
        >
          <ChevronLeft className="h-3.5 w-3.5" />
        </button>

        <button
          type="button"
          onClick={() => {
            setHasInteracted(true);
            setZoomed(false);
            setAutoSpin((v) => !v);
          }}
          title={autoSpin ? t("turntable.pauseSpin") : t("turntable.autoSpin")}
          aria-label={autoSpin ? t("turntable.pauseSpin") : t("turntable.autoSpin")}
          className={`${styles.spinBtn} ${
            autoSpin ? styles.spinBtnActive : ""
          }`}
        >
          {autoSpin ? (
            <Pause className="h-3 w-3" />
          ) : (
            <Play className="h-3 w-3" />
          )}
          <span>{autoSpin ? t("turntable.spinning") : t("turntable.spin360")}</span>
        </button>

        <button
          type="button"
          onClick={() => stepBy(1)}
          title={t("turntable.nextAngle")}
          aria-label={t("turntable.nextAngle")}
          className={styles.iconBtn}
        >
          <ChevronRight className="h-3.5 w-3.5" />
        </button>

        <span className={styles.divider} aria-hidden="true" />

        <button
          type="button"
          onClick={() => {
            setHasInteracted(true);
            setAutoSpin(false);
            setZoomed((v) => !v);
          }}
          title={zoomed ? t("turntable.resetZoom") : t("turntable.zoomInspect")}
          aria-label={zoomed ? t("turntable.resetZoom") : t("turntable.zoomInspect")}
          className={`${styles.iconBtn} ${zoomed ? styles.iconBtnActive : ""}`}
        >
          {zoomed ? (
            <ZoomOut className="h-3.5 w-3.5" />
          ) : (
            <ZoomIn className="h-3.5 w-3.5" />
          )}
        </button>

        <button
          type="button"
          onClick={() => {
            cancelAnimationFrame(inertiaRafRef.current);
            setAutoSpin(false);
            setZoomed(false);
            onIndexChange?.(0);
          }}
          title={t("turntable.resetFront")}
          aria-label={t("turntable.resetFront")}
          className={styles.iconBtn}
        >
          <RotateCcw className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
