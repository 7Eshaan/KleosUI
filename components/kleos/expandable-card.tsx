'use client';

import React, {
  useCallback,
  useEffect,
  useId,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import {
  AnimatePresence,
  animate,
  motion,
  useMotionValue,
} from 'motion/react';
import { X } from 'lucide-react';

export interface ExpandableCardMedia {
  /** Cover image source URL. */
  src: string;
  /** Accessible alternative text for the cover image. */
  alt: string;
  /** CSS object-position focal anchor, e.g. '50% 42%'. */
  objectPosition?: string;
}

export interface ExpandableCardSpring {
  stiffness?: number;
  damping?: number;
  mass?: number;
}

export interface ExpandableCardProps {
  /** Cover media image descriptor or custom visual node. */
  media?: ExpandableCardMedia | React.ReactNode;
  /** Heading rendered on the card and as the accessible modal title. */
  title: React.ReactNode;
  /** Optional editorial summary rendered on the card and modal header. */
  description?: React.ReactNode;
  /** Optional author portrait or emblem rendered alongside metadata. */
  avatar?: React.ReactNode;
  /** Optional metadata row (location, date, coordinates, or read time). */
  meta?: React.ReactNode;
  /** Optional status label with vertical rolling transition and polite live announcement. */
  status?: string;
  /** Optional custom hex color for the status pill badge. */
  statusColor?: string;
  /** Isolated interactive action (e.g. bookmark button) kept outside the card trigger. */
  action?: React.ReactNode;
  /** Optional body content rendered inside the collapsed card. */
  children?: React.ReactNode;
  /** Optional expanded modal content. When supplied, the card opens an accessible dialog. */
  details?: React.ReactNode;
  /** Controlled expanded state. */
  open?: boolean;
  /** Initial expanded state when uncontrolled. */
  defaultOpen?: boolean;
  /** Callback fired when expanded state changes. */
  onOpenChange?: (open: boolean) => void;
  /** Accessible label for the whole-card trigger button. */
  triggerLabel?: string;
  /** Accessible label for the expanded modal close button. */
  closeLabel?: string;
  /** Whether pressing Escape dismisses the modal. */
  closeOnEscape?: boolean;
  /** Whether clicking the backdrop dismisses the modal. */
  closeOnOutsideClick?: boolean;
  /** CSS aspect-ratio for the collapsed cover media frame. */
  mediaAspect?: string;
  /** CSS aspect-ratio for the expanded hero media frame. */
  expandedMediaAspect?: string;
  /** Corner radius in pixels for the collapsed card. */
  radius?: number;
  /** Corner radius in pixels for the expanded modal panel. */
  expandedRadius?: number;
  /** Backdrop blur radius in pixels. */
  backdropBlur?: number;
  /** Spring physics for the shared-layout expansion and return. */
  spring?: ExpandableCardSpring;
  /** Additional classes for the collapsed card surface. */
  className?: string;
  /** Additional classes for the expanded modal panel. */
  modalClassName?: string;
}

interface RectSnapshot {
  left: number;
  top: number;
  width: number;
  height: number;
  borderRadius: number;
  mediaHeight: number;
}

/**
 * Passed via spread instead of a JSX `asChild` attribute so the shadcn CLI's
 * Base UI transform does not strip it or rewrite Radix primitives to `render`.
 */
const slotProps = { asChild: true } as const;

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

function clamp(value: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, value));
}

function isDarkHexColor(color: string): boolean {
  const hex = color.trim().replace(/^#/, '');
  const normalized =
    hex.length === 3
      ? hex
          .split('')
          .map((c) => c + c)
          .join('')
      : hex.length === 6
        ? hex
        : null;
  if (!normalized || !/^[0-9a-fA-F]{6}$/.test(normalized)) return true;
  const r = parseInt(normalized.slice(0, 2), 16) / 255;
  const g = parseInt(normalized.slice(2, 4), 16) / 255;
  const b = parseInt(normalized.slice(4, 6), 16) / 255;
  const toLinear = (c: number) =>
    c <= 0.03928 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4);
  const luminance =
    0.2126 * toLinear(r) + 0.7152 * toLinear(g) + 0.0722 * toLinear(b);
  return luminance < 0.179;
}

function parseAspectRatio(ratio: string | undefined, fallback: number): number {
  if (!ratio) return fallback;
  const cleaned = ratio.trim();
  const sep = cleaned.includes('/') ? '/' : cleaned.includes(':') ? ':' : null;
  if (sep) {
    const [wStr, hStr] = cleaned.split(sep);
    const w = Number(wStr);
    const h = Number(hStr);
    if (Number.isFinite(w) && Number.isFinite(h) && w > 0 && h > 0) {
      return w / h;
    }
    return fallback;
  }
  const numeric = Number(cleaned);
  return Number.isFinite(numeric) && numeric > 0 ? numeric : fallback;
}

function isMediaDescriptor(
  media: ExpandableCardMedia | React.ReactNode,
): media is ExpandableCardMedia {
  return (
    typeof media === 'object' &&
    media !== null &&
    !React.isValidElement(media) &&
    'src' in media &&
    typeof (media as ExpandableCardMedia).src === 'string' &&
    'alt' in media &&
    typeof (media as ExpandableCardMedia).alt === 'string'
  );
}

function extractText(node: React.ReactNode): string {
  if (typeof node === 'string' || typeof node === 'number') {
    return String(node);
  }
  if (Array.isArray(node)) {
    return node.map(extractText).filter(Boolean).join(' ');
  }
  if (React.isValidElement<{ children?: React.ReactNode }>(node)) {
    return extractText(node.props.children);
  }
  return '';
}

function subscribeReducedMotion(cb: () => void): () => void {
  if (typeof window === 'undefined' || !window.matchMedia) return () => {};
  const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
  mq.addEventListener('change', cb);
  return () => mq.removeEventListener('change', cb);
}

function getReducedMotionSnapshot(): boolean {
  return (
    typeof window !== 'undefined' &&
    Boolean(window.matchMedia?.('(prefers-reduced-motion: reduce)').matches)
  );
}

function useHydratedReducedMotion(): boolean {
  return useSyncExternalStore(
    subscribeReducedMotion,
    getReducedMotionSnapshot,
    () => false,
  );
}

function readCardSnapshot(
  cardEl: HTMLElement | null,
  mediaEl: HTMLElement | null,
  fallbackRadius: number,
): RectSnapshot | null {
  if (!cardEl || typeof window === 'undefined') return null;
  const rect = cardEl.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;

  const computed = window.getComputedStyle(cardEl);
  const parsedRadius = parseFloat(computed.borderRadius);
  const borderRadius = Number.isFinite(parsedRadius)
    ? clamp(parsedRadius, 0, Math.min(rect.width, rect.height) / 2)
    : fallbackRadius;

  const mediaRect = mediaEl?.getBoundingClientRect();
  const mediaHeight =
    mediaRect && mediaRect.height > 0 ? mediaRect.height : 0;

  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
    borderRadius,
    mediaHeight,
  };
}

function isRectInViewport(snap: RectSnapshot): boolean {
  if (typeof window === 'undefined') return false;
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  return (
    snap.top + snap.height > -40 &&
    snap.top < vh + 40 &&
    snap.left + snap.width > -40 &&
    snap.left < vw + 40
  );
}

interface RollingStatusProps {
  status: string;
  reducedMotion: boolean;
  announce?: boolean;
  className?: string;
}

function RollingStatus({
  status,
  reducedMotion,
  announce = true,
  className,
}: RollingStatusProps) {
  return (
    <span
      className={cx(
        'relative inline-flex items-center overflow-hidden align-middle',
        className,
      )}
    >
      {announce ? (
        <span className="sr-only" aria-live="polite" aria-atomic="true">
          {status}
        </span>
      ) : null}
      <span
        aria-hidden="true"
        className="relative inline-grid overflow-hidden leading-tight"
      >
        <AnimatePresence mode="popLayout" initial={false}>
          <motion.span
            key={status}
            initial={
              reducedMotion
                ? { opacity: 0 }
                : { y: '100%', opacity: 0, filter: 'blur(2px)' }
            }
            animate={
              reducedMotion
                ? { opacity: 1 }
                : { y: '0%', opacity: 1, filter: 'blur(0px)' }
            }
            exit={
              reducedMotion
                ? { opacity: 0 }
                : { y: '-100%', opacity: 0, filter: 'blur(2px)' }
            }
            transition={
              reducedMotion
                ? { duration: 0.1 }
                : { type: 'spring', stiffness: 420, damping: 32, mass: 0.7 }
            }
            className="col-start-1 row-start-1 whitespace-nowrap"
          >
            {status}
          </motion.span>
        </AnimatePresence>
      </span>
    </span>
  );
}

function renderMediaContent(media: ExpandableCardMedia | React.ReactNode) {
  if (isMediaDescriptor(media)) {
    return (
      <img
        src={media.src}
        alt={media.alt}
        draggable={false}
        style={{ objectPosition: media.objectPosition ?? '50% 50%' }}
        className="h-full w-full object-cover select-none"
      />
    );
  }
  return media;
}

export function ExpandableCard({
  media,
  title,
  description,
  avatar,
  meta,
  status,
  statusColor,
  action,
  children,
  details,
  open,
  defaultOpen = false,
  onOpenChange,
  triggerLabel,
  closeLabel = 'Close details',
  closeOnEscape = true,
  closeOnOutsideClick = true,
  mediaAspect = '16/10',
  expandedMediaAspect = '16/9',
  radius = 20,
  expandedRadius = 24,
  backdropBlur = 10,
  spring,
  className,
  modalClassName,
}: ExpandableCardProps) {
  const reducedMotion = useHydratedReducedMotion();
  const titleId = useId();

  const hasDetails = details !== undefined && details !== null;
  const hasMedia = media !== undefined && media !== null;
  const isControlled = open !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = useState<boolean>(
    hasDetails ? defaultOpen : false,
  );
  const isOpen = hasDetails ? (isControlled ? open : uncontrolledOpen) : false;

  const [portalMounted, setPortalMounted] = useState<boolean>(isOpen);
  const [isSettledOpen, setIsSettledOpen] = useState<boolean>(false);

  const cardRef = useRef<HTMLElement | null>(null);
  const cardMediaRef = useRef<HTMLDivElement | null>(null);
  const panelRef = useRef<HTMLDivElement | null>(null);
  const scrollBodyRef = useRef<HTMLDivElement | null>(null);
  const modalMediaRef = useRef<HTMLDivElement | null>(null);
  const triggerRef = useRef<HTMLButtonElement | null>(null);
  const snapshotRef = useRef<RectSnapshot | null>(null);
  const animTokenRef = useRef<number>(0);
  const activeAnimsRef = useRef<Array<ReturnType<typeof animate>>>([]);
  const isTransitioningRef = useRef<boolean>(false);
  const wasOpenRef = useRef<boolean>(false);
  const prevStatusRef = useRef<string | undefined>(status);
  const [liveStatusAnnouncement, setLiveStatusAnnouncement] =
    useState<string>('');

  useEffect(() => {
    if (status !== prevStatusRef.current) {
      prevStatusRef.current = status;
      setLiveStatusAnnouncement(status ?? '');
    }
  }, [status]);

  const safeRadius = clamp(Number.isFinite(radius) ? radius : 20, 0, 36);
  const safeExpandedRadius = clamp(
    Number.isFinite(expandedRadius) ? expandedRadius : 24,
    0,
    40,
  );
  const safeBlur = clamp(Number.isFinite(backdropBlur) ? backdropBlur : 10, 0, 24);
  const expandedRatio = parseAspectRatio(expandedMediaAspect, 16 / 9);

  const resolvedSpring = useMemo(
    () => ({
      stiffness: clamp(spring?.stiffness ?? 340, 120, 700),
      damping: clamp(spring?.damping ?? 31, 14, 60),
      mass: clamp(spring?.mass ?? 0.88, 0.4, 2),
    }),
    [spring?.stiffness, spring?.damping, spring?.mass],
  );

  // Motion values driving the zero-distortion shared-layout portal panel
  const mvX = useMotionValue(0);
  const mvY = useMotionValue(0);
  const mvW = useMotionValue(360);
  const mvH = useMotionValue(420);
  const mvRadius = useMotionValue(safeRadius);
  const mvMediaH = useMotionValue(220);
  const mvPanelOpacity = useMotionValue(1);
  const mvOverlayOpacity = useMotionValue(0);
  const mvDetailsOpacity = useMotionValue(0);
  const mvDetailsY = useMotionValue(12);

  const stopAllAnims = useCallback(() => {
    for (const ctrl of activeAnimsRef.current) {
      ctrl.stop();
    }
    activeAnimsRef.current = [];
  }, []);

  const captureCard = useCallback(() => {
    const snap = readCardSnapshot(
      cardRef.current,
      cardMediaRef.current,
      safeRadius,
    );
    if (snap) snapshotRef.current = snap;
    return snap;
  }, [safeRadius]);

  const computeExpandedTarget = useCallback(() => {
    const vw = typeof window !== 'undefined' ? window.innerWidth : 1024;
    const vh = typeof window !== 'undefined' ? window.innerHeight : 768;
    const marginX = vw < 640 ? 12 : 28;
    const marginY = vh < 640 ? 16 : 32;
    const maxW = Math.min(640, Math.max(200, vw - marginX * 2));
    const maxH = Math.max(220, vh - marginY * 2);
    const targetMediaH = hasMedia
      ? Math.round(
          clamp(maxW / expandedRatio, 130, Math.min(350, vh * 0.42)),
        )
      : 0;

    let measuredH = Math.min(maxH, Math.max(360, targetMediaH + 280));
    const panel = panelRef.current;
    const mediaBox = modalMediaRef.current;
    const scrollBody = scrollBodyRef.current;

    if (panel) {
      const prevW = panel.style.width;
      const prevH = panel.style.height;
      const prevMediaH = mediaBox ? mediaBox.style.height : '';
      const prevOverflow = scrollBody ? scrollBody.style.overflow : '';

      panel.style.width = `${maxW}px`;
      panel.style.height = 'auto';
      if (mediaBox && hasMedia) {
        mediaBox.style.height = `${targetMediaH}px`;
      }
      if (scrollBody) {
        scrollBody.style.overflow = 'visible';
      }

      const naturalH = panel.scrollHeight;
      if (naturalH > 0) {
        measuredH = Math.min(maxH, naturalH);
      }

      panel.style.width = prevW;
      panel.style.height = prevH;
      if (mediaBox) {
        mediaBox.style.height = prevMediaH;
      }
      if (scrollBody) {
        scrollBody.style.overflow = prevOverflow;
      }
    }

    return {
      x: Math.round((vw - maxW) / 2),
      y: Math.round((vh - measuredH) / 2),
      width: Math.round(maxW),
      height: Math.round(measuredH),
      mediaHeight: targetMediaH,
    };
  }, [expandedRatio, hasMedia]);

  const handleOpenChange = useCallback(
    (next: boolean) => {
      if (!hasDetails && next) return;
      captureCard();
      if (next) {
        setPortalMounted(true);
      }
      if (!isControlled) {
        setUncontrolledOpen(next);
      }
      onOpenChange?.(next);
    },
    [captureCard, hasDetails, isControlled, onOpenChange],
  );

  // Ensure portal mounts immediately when controlled `open` turns true
  useLayoutEffect(() => {
    if (isOpen && !portalMounted) {
      captureCard();
      setPortalMounted(true);
    }
  }, [captureCard, isOpen, portalMounted]);

  // Reset portal state cleanly if details are removed dynamically while mounted
  useEffect(() => {
    if (!hasDetails) {
      stopAllAnims();
      isTransitioningRef.current = false;
      wasOpenRef.current = false;
      setPortalMounted(false);
      setIsSettledOpen(false);
    }
  }, [hasDetails, stopAllAnims]);

  // Core shared-layout open & close choreography
  useLayoutEffect(() => {
    if (!portalMounted) return;

    const token = ++animTokenRef.current;
    stopAllAnims();

    if (isOpen) {
      const target = computeExpandedTarget();
      const wasAlreadyOpen = wasOpenRef.current;
      const wasMidClose = isTransitioningRef.current && !wasAlreadyOpen;
      wasOpenRef.current = true;
      isTransitioningRef.current = true;

      // If already open and only layout props updated, smoothly adjust in place
      if (wasAlreadyOpen) {
        if (reducedMotion) {
          mvX.jump(target.x);
          mvY.jump(target.y);
          mvW.jump(target.width);
          mvH.jump(target.height);
          mvRadius.jump(safeExpandedRadius);
          mvMediaH.jump(target.mediaHeight);
          isTransitioningRef.current = false;
          setIsSettledOpen(true);
          return;
        }
        const adjustSpring = {
          type: 'spring' as const,
          stiffness: resolvedSpring.stiffness,
          damping: resolvedSpring.damping,
          mass: resolvedSpring.mass,
        };
        const anims = [
          animate(mvX, target.x, adjustSpring),
          animate(mvY, target.y, adjustSpring),
          animate(mvW, target.width, adjustSpring),
          animate(mvH, target.height, adjustSpring),
          animate(mvRadius, safeExpandedRadius, adjustSpring),
          animate(mvMediaH, target.mediaHeight, adjustSpring),
        ];
        activeAnimsRef.current = anims;
        Promise.all(anims.map((a) => a.then(() => undefined))).then(() => {
          if (animTokenRef.current !== token) return;
          isTransitioningRef.current = false;
          setIsSettledOpen(true);
        });
        return;
      }

      setIsSettledOpen(false);

      if (reducedMotion) {
        mvX.jump(target.x);
        mvY.jump(target.y);
        mvW.jump(target.width);
        mvH.jump(target.height);
        mvRadius.jump(safeExpandedRadius);
        mvMediaH.jump(target.mediaHeight);
        mvPanelOpacity.jump(0);
        mvOverlayOpacity.jump(0);
        mvDetailsOpacity.jump(1);
        mvDetailsY.jump(0);

        const anims = [
          animate(mvPanelOpacity, 1, { duration: 0.14 }),
          animate(mvOverlayOpacity, 1, { duration: 0.14 }),
        ];
        activeAnimsRef.current = anims;
        Promise.all(anims.map((a) => a.then(() => undefined))).then(() => {
          if (animTokenRef.current !== token) return;
          isTransitioningRef.current = false;
          setIsSettledOpen(true);
        });
        return;
      }

      if (!wasMidClose) {
        const snap = captureCard() ?? snapshotRef.current;
        if (snap) {
          mvX.jump(snap.left);
          mvY.jump(snap.top);
          mvW.jump(snap.width);
          mvH.jump(snap.height);
          mvRadius.jump(snap.borderRadius);
          mvMediaH.jump(snap.mediaHeight);
          mvPanelOpacity.jump(1);
          mvOverlayOpacity.jump(0);
          mvDetailsOpacity.jump(0);
          mvDetailsY.jump(12);
        } else {
          mvX.jump(target.x);
          mvY.jump(target.y + 18);
          mvW.jump(target.width);
          mvH.jump(target.height);
          mvRadius.jump(safeExpandedRadius);
          mvMediaH.jump(target.mediaHeight);
          mvPanelOpacity.jump(0);
          mvOverlayOpacity.jump(0);
          mvDetailsOpacity.jump(0);
          mvDetailsY.jump(12);
        }
      }

      const springOpts = {
        type: 'spring' as const,
        stiffness: resolvedSpring.stiffness,
        damping: resolvedSpring.damping,
        mass: resolvedSpring.mass,
      };

      const anims = [
        animate(mvX, target.x, springOpts),
        animate(mvY, target.y, springOpts),
        animate(mvW, target.width, springOpts),
        animate(mvH, target.height, springOpts),
        animate(mvRadius, safeExpandedRadius, springOpts),
        animate(mvMediaH, target.mediaHeight, springOpts),
        animate(mvPanelOpacity, 1, { duration: 0.12 }),
        animate(mvOverlayOpacity, 1, {
          duration: 0.24,
          ease: [0.22, 1, 0.36, 1],
        }),
        animate(mvDetailsOpacity, 1, {
          duration: 0.22,
          delay: 0.07,
          ease: [0.22, 1, 0.36, 1],
        }),
        animate(mvDetailsY, 0, {
          type: 'spring',
          stiffness: 380,
          damping: 32,
          delay: 0.05,
        }),
      ];
      activeAnimsRef.current = anims;

      Promise.all(anims.map((a) => a.then(() => undefined))).then(() => {
        if (animTokenRef.current !== token) return;
        isTransitioningRef.current = false;
        setIsSettledOpen(true);
      });
    } else {
      wasOpenRef.current = false;
      isTransitioningRef.current = true;
      setIsSettledOpen(false);

      if (scrollBodyRef.current && scrollBodyRef.current.scrollTop > 0) {
        scrollBodyRef.current.scrollTop = 0;
      }

      // Re-measure live card rect so return works even after page/container scroll
      const liveSnap = captureCard();

      if (reducedMotion || !liveSnap || !isRectInViewport(liveSnap)) {
        const anims = [
          animate(mvPanelOpacity, 0, { duration: reducedMotion ? 0.12 : 0.18 }),
          animate(mvOverlayOpacity, 0, { duration: reducedMotion ? 0.12 : 0.18 }),
          animate(mvDetailsOpacity, 0, { duration: 0.08 }),
          ...(reducedMotion
            ? []
            : [animate(mvY, mvY.get() + 14, { duration: 0.18 })]),
        ];
        activeAnimsRef.current = anims;
        Promise.all(anims.map((a) => a.then(() => undefined))).then(() => {
          if (animTokenRef.current !== token) return;
          isTransitioningRef.current = false;
          setPortalMounted(false);
        });
        return;
      }

      const returnSpring = {
        type: 'spring' as const,
        stiffness: resolvedSpring.stiffness * 1.12,
        damping: resolvedSpring.damping * 1.06,
        mass: resolvedSpring.mass,
      };

      const anims = [
        animate(mvDetailsOpacity, 0, { duration: 0.1 }),
        animate(mvDetailsY, 8, { duration: 0.1 }),
        animate(mvOverlayOpacity, 0, {
          duration: 0.2,
          ease: [0.22, 1, 0.36, 1],
        }),
        animate(mvX, liveSnap.left, returnSpring),
        animate(mvY, liveSnap.top, returnSpring),
        animate(mvW, liveSnap.width, returnSpring),
        animate(mvH, liveSnap.height, returnSpring),
        animate(mvRadius, liveSnap.borderRadius, returnSpring),
        animate(mvMediaH, liveSnap.mediaHeight, returnSpring),
      ];
      activeAnimsRef.current = anims;

      Promise.all(anims.map((a) => a.then(() => undefined))).then(() => {
        if (animTokenRef.current !== token) return;
        isTransitioningRef.current = false;
        setPortalMounted(false);
      });
    }
  }, [
    captureCard,
    computeExpandedTarget,
    isOpen,
    mvDetailsOpacity,
    mvDetailsY,
    mvH,
    mvMediaH,
    mvOverlayOpacity,
    mvPanelOpacity,
    mvRadius,
    mvW,
    mvX,
    mvY,
    portalMounted,
    reducedMotion,
    resolvedSpring,
    safeExpandedRadius,
    stopAllAnims,
  ]);

  // Keep expanded panel centered & fitted on viewport resize
  useEffect(() => {
    if (!isOpen || !portalMounted) return;
    const onResize = () => {
      const target = computeExpandedTarget();
      mvX.jump(target.x);
      mvY.jump(target.y);
      mvW.jump(target.width);
      mvH.jump(target.height);
      mvMediaH.jump(target.mediaHeight);
    };
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, [
    computeExpandedTarget,
    isOpen,
    mvH,
    mvMediaH,
    mvW,
    mvX,
    mvY,
    portalMounted,
  ]);

  // Stop animations cleanly on unmount
  useEffect(() => stopAllAnims, [stopAllAnims]);

  const titleText = useMemo(() => extractText(title).trim(), [title]);
  const resolvedTriggerLabel =
    triggerLabel ?? (titleText ? `Open details for ${titleText}` : 'Expand card details');

  const hideCollapsedCard = portalMounted && !reducedMotion;
  const hasCustomStatusColor = Boolean(statusColor);
  const darkStatusBadge = statusColor ? isDarkHexColor(statusColor) : true;
  const customStatusStyle: React.CSSProperties | undefined = statusColor
    ? {
        backgroundColor: statusColor,
        color: darkStatusBadge ? '#ffffff' : '#000000',
        borderColor: darkStatusBadge
          ? 'rgba(255, 255, 255, 0.22)'
          : 'rgba(0, 0, 0, 0.14)',
      }
    : undefined;

  const cardSurface = (
    <article
      ref={cardRef}
      style={{ borderRadius: `${safeRadius}px` }}
      className={cx(
        'group/card relative w-full min-w-0 overflow-hidden border border-black/10 bg-white text-neutral-950 shadow-[0_8px_28px_-14px_rgba(0,0,0,0.18),0_2px_6px_-2px_rgba(0,0,0,0.08)] transition-[opacity,box-shadow,border-color] duration-200 dark:border-white/12 dark:bg-neutral-950 dark:text-white dark:shadow-[0_14px_34px_-16px_rgba(0,0,0,0.65),0_2px_8px_-2px_rgba(0,0,0,0.4)]',
        hasDetails &&
          'hover:border-black/20 hover:shadow-[0_14px_34px_-14px_rgba(0,0,0,0.24),0_4px_10px_-4px_rgba(0,0,0,0.1)] dark:hover:border-white/25',
        hideCollapsedCard && 'opacity-0',
        className,
      )}
    >
      {/* Stretched sibling trigger keeps action slot 100% isolated with no nested interactive elements */}
      {hasDetails ? (
        <DialogPrimitive.Trigger
          ref={triggerRef}
          type="button"
          aria-label={resolvedTriggerLabel}
          onClick={() => captureCard()}
          className="absolute inset-0 z-10 cursor-pointer rounded-[inherit] bg-transparent outline-none focus-visible:ring-2 focus-visible:ring-inset focus-visible:ring-neutral-950 dark:focus-visible:ring-white"
        />
      ) : null}

      {/* Isolated action slot floats cleanly above trigger layer */}
      {action ? (
        <div
          className={cx(
            'pointer-events-auto absolute top-3 right-3 z-20 flex items-center gap-1.5',
            isOpen && 'pointer-events-none',
          )}
        >
          {action}
        </div>
      ) : null}

      <div className="pointer-events-none flex w-full flex-col">
        {hasMedia ? (
          <div
            ref={cardMediaRef}
            style={{ aspectRatio: mediaAspect }}
            className="relative w-full shrink-0 overflow-hidden bg-neutral-100 dark:bg-neutral-900"
          >
            {renderMediaContent(media)}
            <div
              aria-hidden="true"
              className="pointer-events-none absolute inset-x-0 bottom-0 h-14 bg-gradient-to-t from-black/28 to-transparent"
            />
            {status ? (
              <div className="absolute bottom-2.5 left-3 z-10">
                <span
                  style={customStatusStyle}
                  className={cx(
                    'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium tracking-[0.01em]',
                    !hasCustomStatusColor &&
                      'border-white/20 bg-black/55 text-white backdrop-blur-md',
                  )}
                >
                  <span
                    aria-hidden="true"
                    className={cx(
                      'h-1.5 w-1.5 shrink-0 rounded-full',
                      hasCustomStatusColor
                        ? 'bg-current opacity-85'
                        : 'bg-white/90',
                    )}
                  />
                  <RollingStatus
                    status={status}
                    reducedMotion={reducedMotion}
                    announce={false}
                  />
                </span>
              </div>
            ) : null}
          </div>
        ) : null}

        <div className="flex min-w-0 flex-col gap-2 p-4">
          {!hasMedia && status ? (
            <div className="flex items-center justify-between gap-2 pr-9">
              <span
                style={customStatusStyle}
                className={cx(
                  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium',
                  !hasCustomStatusColor &&
                    'border-black/10 bg-black/[0.04] text-neutral-800 dark:border-white/12 dark:bg-white/[0.06] dark:text-neutral-200',
                )}
              >
                <span
                  aria-hidden="true"
                  className={cx(
                    'h-1.5 w-1.5 shrink-0 rounded-full',
                    hasCustomStatusColor
                      ? 'bg-current opacity-85'
                      : 'bg-neutral-950 dark:bg-white',
                  )}
                />
                <RollingStatus
                  status={status}
                  reducedMotion={reducedMotion}
                  announce={false}
                />
              </span>
            </div>
          ) : null}

          <div
            className={cx(
              'min-w-0',
              !hasMedia && !status && action ? 'pr-9' : undefined,
            )}
          >
            <h3
              id={titleId}
              className="text-[19px] leading-snug font-medium tracking-[-0.02em] text-neutral-950 dark:text-white"
            >
              {title}
            </h3>
            {description ? (
              <p className="mt-1 text-[13px] leading-relaxed text-neutral-600 dark:text-neutral-400">
                {description}
              </p>
            ) : null}
          </div>

          {children ? <div className="min-w-0">{children}</div> : null}

          {avatar || meta ? (
            <div className="mt-0.5 flex min-w-0 items-center justify-between gap-2.5 border-t border-black/8 pt-2.5 dark:border-white/10">
              <div className="flex min-w-0 items-center gap-2">
                {avatar ? <div className="shrink-0">{avatar}</div> : null}
                {meta ? (
                  <div className="min-w-0 truncate text-[12px] text-neutral-600 dark:text-neutral-400">
                    {meta}
                  </div>
                ) : null}
              </div>
              {hasDetails ? (
                <span
                  aria-hidden="true"
                  className="shrink-0 text-[11px] font-medium text-neutral-950 transition-transform duration-200 group-hover/card:translate-x-0.5 dark:text-white"
                >
                  Read →
                </span>
              ) : null}
            </div>
          ) : null}
        </div>
      </div>
    </article>
  );

  const liveRegion = (
    <span className="sr-only" aria-live="polite" aria-atomic="true">
      {liveStatusAnnouncement}
    </span>
  );

  if (!hasDetails) {
    return (
      <>
        {liveRegion}
        {cardSurface}
      </>
    );
  }

  return (
    <>
      {liveRegion}
      <DialogPrimitive.Root open={isOpen} onOpenChange={handleOpenChange} modal>
        {cardSurface}

      {portalMounted ? (
        <DialogPrimitive.Portal forceMount>
          <DialogPrimitive.Overlay {...slotProps} forceMount>
            <motion.div
              style={{
                opacity: mvOverlayOpacity,
                backdropFilter:
                  safeBlur > 0 ? `blur(${safeBlur}px)` : undefined,
                WebkitBackdropFilter:
                  safeBlur > 0 ? `blur(${safeBlur}px)` : undefined,
              }}
              className={cx(
                'fixed inset-0 z-50 bg-black/45 dark:bg-black/72',
                !isOpen && 'pointer-events-none',
              )}
            />
          </DialogPrimitive.Overlay>

          <DialogPrimitive.Content
            {...slotProps}
            forceMount
            onEscapeKeyDown={(event) => {
              if (!closeOnEscape) {
                event.preventDefault();
              } else {
                captureCard();
              }
            }}
            onPointerDownOutside={(event) => {
              if (!closeOnOutsideClick) {
                event.preventDefault();
              } else {
                captureCard();
              }
            }}
            onInteractOutside={(event) => {
              if (!closeOnOutsideClick) {
                event.preventDefault();
              }
            }}
          >
            <motion.div
              ref={panelRef}
              style={{
                x: mvX,
                y: mvY,
                width: mvW,
                height: mvH,
                borderRadius: mvRadius,
                opacity: mvPanelOpacity,
              }}
              className={cx(
                'fixed top-0 left-0 z-50 flex flex-col overflow-hidden border border-black/12 bg-white text-neutral-950 shadow-[0_30px_80px_-20px_rgba(0,0,0,0.34),0_8px_24px_-8px_rgba(0,0,0,0.16)] outline-none dark:border-white/14 dark:bg-neutral-950 dark:text-white dark:shadow-[0_32px_90px_-18px_rgba(0,0,0,0.85)]',
                !isOpen && 'pointer-events-none',
                modalClassName,
              )}
            >
              {/* Floating top-right modal controls (isolated action + close) */}
              <div className="pointer-events-auto absolute top-3.5 right-3.5 z-30 flex items-center gap-2">
                {action ? <div>{action}</div> : null}
                <DialogPrimitive.Close
                  type="button"
                  aria-label={closeLabel}
                  onClick={() => captureCard()}
                  className={cx(
                    'inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full backdrop-blur-md transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:focus-visible:outline-white',
                    hasMedia
                      ? 'border border-white/25 bg-black/50 text-white hover:bg-black/70'
                      : 'border border-black/12 bg-white/90 text-neutral-700 hover:bg-black/8 hover:text-neutral-950 dark:border-white/14 dark:bg-neutral-900/90 dark:text-neutral-200 dark:hover:bg-white/14',
                  )}
                >
                  <X className="h-4 w-4" aria-hidden="true" />
                </DialogPrimitive.Close>
              </div>

              <div
                ref={scrollBodyRef}
                className={cx(
                  'flex h-full w-full flex-col',
                  isSettledOpen ? 'overflow-y-auto overscroll-contain' : 'overflow-hidden',
                )}
              >
                {hasMedia ? (
                  <motion.div
                    ref={modalMediaRef}
                    style={{ height: mvMediaH }}
                    className="relative w-full shrink-0 overflow-hidden bg-neutral-100 dark:bg-neutral-900"
                  >
                    {renderMediaContent(media)}
                    <div
                      aria-hidden="true"
                      className="pointer-events-none absolute inset-x-0 bottom-0 h-20 bg-gradient-to-t from-black/38 via-black/10 to-transparent"
                    />
                    {status ? (
                      <div className="absolute bottom-3.5 left-5 z-10">
                        <span
                          style={customStatusStyle}
                          className={cx(
                            'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-[11.5px] font-medium tracking-[0.01em]',
                            !hasCustomStatusColor &&
                              'border-white/20 bg-black/55 text-white backdrop-blur-md',
                          )}
                        >
                          <span
                            aria-hidden="true"
                            className={cx(
                              'h-1.5 w-1.5 shrink-0 rounded-full',
                              hasCustomStatusColor
                                ? 'bg-current opacity-85'
                                : 'bg-white/90',
                            )}
                          />
                          <RollingStatus
                            status={status}
                            reducedMotion={reducedMotion}
                            announce={false}
                          />
                        </span>
                      </div>
                    ) : null}
                  </motion.div>
                ) : null}

                <div className="flex min-w-0 flex-col gap-3 px-5 pt-5 pb-6 sm:px-6">
                  {!hasMedia && status ? (
                    <div className="pr-20">
                      <span
                        style={customStatusStyle}
                        className={cx(
                          'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-medium',
                          !hasCustomStatusColor &&
                            'border-black/10 bg-black/[0.05] text-neutral-800 dark:border-white/12 dark:bg-white/[0.08] dark:text-neutral-200',
                        )}
                      >
                        <span
                          aria-hidden="true"
                          className={cx(
                            'h-1.5 w-1.5 shrink-0 rounded-full',
                            hasCustomStatusColor
                              ? 'bg-current opacity-85'
                              : 'bg-neutral-950 dark:bg-white',
                          )}
                        />
                        <RollingStatus
                          status={status}
                          reducedMotion={reducedMotion}
                          announce={false}
                        />
                      </span>
                    </div>
                  ) : null}

                  <div className={cx('min-w-0', !hasMedia && !status && 'pr-20')}>
                    <DialogPrimitive.Title className="text-[24px] leading-tight font-medium tracking-[-0.025em] text-neutral-950 sm:text-[28px] dark:text-white">
                      {title}
                    </DialogPrimitive.Title>
                    {description ? (
                      <DialogPrimitive.Description className="mt-1.5 text-[14px] leading-relaxed text-neutral-600 dark:text-neutral-400">
                        {description}
                      </DialogPrimitive.Description>
                    ) : (
                      <DialogPrimitive.Description className="sr-only">
                        Expanded details for {titleText || 'card'}
                      </DialogPrimitive.Description>
                    )}
                  </div>

                  {avatar || meta ? (
                    <div className="flex flex-wrap items-center gap-2.5 border-b border-black/8 pb-3.5 dark:border-white/10">
                      {avatar ? <div className="shrink-0">{avatar}</div> : null}
                      {meta ? (
                        <div className="min-w-0 text-[12.5px] text-neutral-600 dark:text-neutral-400">
                          {meta}
                        </div>
                      ) : null}
                    </div>
                  ) : null}

                  <motion.div
                    style={{
                      opacity: mvDetailsOpacity,
                      y: mvDetailsY,
                    }}
                    className="min-w-0"
                  >
                    {details}
                  </motion.div>
                </div>
              </div>
            </motion.div>
          </DialogPrimitive.Content>
        </DialogPrimitive.Portal>
      ) : null}
      </DialogPrimitive.Root>
    </>
  );
}
