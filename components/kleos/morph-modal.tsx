'use client';

import React, {
  createContext,
  useCallback,
  useContext,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
} from 'react';
import * as DialogPrimitive from '@radix-ui/react-dialog';
import { AnimatePresence, motion } from 'motion/react';
import { X } from 'lucide-react';

export interface MorphModalSpring {
  stiffness?: number;
  damping?: number;
  mass?: number;
}

interface TriggerSnapshot {
  left: number;
  top: number;
  width: number;
  height: number;
  borderRadius: number;
}

interface MorphModalContextValue {
  open: boolean;
  setOpen: (next: boolean) => void;
  isPresenting: boolean;
  onExitFinished: () => void;
  triggerRef: React.RefObject<HTMLElement | null>;
  snapshotRef: React.MutableRefObject<TriggerSnapshot | null>;
  captureTrigger: () => TriggerSnapshot | null;
  closeOnEscape: boolean;
  closeOnOutsideClick: boolean;
  backdropBlur: number;
  spring: Required<MorphModalSpring>;
  depth: number;
}

const MorphModalDepthContext = createContext<number>(0);
const MorphModalContext = createContext<MorphModalContextValue | null>(null);

/**
 * Passed via spread instead of a JSX `asChild` attribute so the shadcn CLI's
 * Base UI transform does not strip it or rewrite Radix primitives to `render`.
 */
const slotProps = { asChild: true } as const;

function useMorphModalContext(): MorphModalContextValue {
  const ctx = useContext(MorphModalContext);
  if (!ctx) {
    throw new Error('MorphModal sub-components must be used within <MorphModal>.');
  }
  return ctx;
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

function cx(...parts: Array<string | false | null | undefined>): string {
  return parts.filter(Boolean).join(' ');
}

function clamp(v: number, min: number, max: number): number {
  return Math.min(max, Math.max(min, v));
}

function readSnapshot(el: HTMLElement | null): TriggerSnapshot | null {
  if (!el || typeof window === 'undefined') return null;
  const rect = el.getBoundingClientRect();
  if (rect.width <= 0 || rect.height <= 0) return null;
  const computed = window.getComputedStyle(el);
  const parsedRadius = parseFloat(computed.borderRadius);
  const maxRadius = Math.min(rect.width, rect.height) / 2;
  const borderRadius = Number.isFinite(parsedRadius)
    ? clamp(parsedRadius, 0, maxRadius)
    : 12;
  return {
    left: rect.left,
    top: rect.top,
    width: rect.width,
    height: rect.height,
    borderRadius,
  };
}

export interface MorphModalProps {
  /** Controlled open state. */
  open?: boolean;
  /** Uncontrolled initial open state. */
  defaultOpen?: boolean;
  /** Callback fired when open state changes. */
  onOpenChange?: (open: boolean) => void;
  /** Allow dismissing the modal with the Escape key. */
  closeOnEscape?: boolean;
  /** Allow dismissing the modal by clicking the backdrop outside. */
  closeOnOutsideClick?: boolean;
  /** Backdrop blur radius in pixels. */
  backdropBlur?: number;
  /** Spring physics for the shared-geometry morph transition. */
  spring?: MorphModalSpring;
  children: React.ReactNode;
}

export function MorphModal({
  open,
  defaultOpen = false,
  onOpenChange,
  closeOnEscape = true,
  closeOnOutsideClick = true,
  backdropBlur = 8,
  spring,
  children,
}: MorphModalProps) {
  const parentDepth = useContext(MorphModalDepthContext);
  const depth = parentDepth + 1;

  const isControlled = open !== undefined;
  const [uncontrolledOpen, setUncontrolledOpen] = useState<boolean>(defaultOpen);
  const isOpen = isControlled ? open : uncontrolledOpen;
  const [isExiting, setIsExiting] = useState<boolean>(false);
  const isPresenting = isOpen || isExiting;

  const triggerRef = useRef<HTMLElement | null>(null);
  const snapshotRef = useRef<TriggerSnapshot | null>(null);

  const captureTrigger = useCallback(() => {
    const snap = readSnapshot(triggerRef.current);
    if (snap) snapshotRef.current = snap;
    return snap;
  }, []);

  const handleOpenChange = useCallback(
    (next: boolean) => {
      captureTrigger();
      if (!next) {
        setIsExiting(true);
      } else {
        setIsExiting(false);
      }
      if (!isControlled) setUncontrolledOpen(next);
      onOpenChange?.(next);
    },
    [captureTrigger, isControlled, onOpenChange],
  );

  const onExitFinished = useCallback(() => {
    setIsExiting(false);
  }, []);

  // Capture trigger geometry when toggled via controlled open prop
  useLayoutEffect(() => {
    captureTrigger();
  }, [isOpen, captureTrigger]);

  const resolvedSpring = useMemo<Required<MorphModalSpring>>(
    () => ({
      stiffness: spring?.stiffness ?? 360,
      damping: spring?.damping ?? 30,
      mass: spring?.mass ?? 0.85,
    }),
    [spring?.stiffness, spring?.damping, spring?.mass],
  );

  const value = useMemo<MorphModalContextValue>(
    () => ({
      open: isOpen,
      setOpen: handleOpenChange,
      isPresenting,
      onExitFinished,
      triggerRef,
      snapshotRef,
      captureTrigger,
      closeOnEscape,
      closeOnOutsideClick,
      backdropBlur,
      spring: resolvedSpring,
      depth,
    }),
    [
      isOpen,
      handleOpenChange,
      isPresenting,
      onExitFinished,
      captureTrigger,
      closeOnEscape,
      closeOnOutsideClick,
      backdropBlur,
      resolvedSpring,
      depth,
    ],
  );

  return (
    <MorphModalDepthContext.Provider value={depth}>
      <MorphModalContext.Provider value={value}>
        <DialogPrimitive.Root open={isOpen} onOpenChange={handleOpenChange} modal>
          {children}
        </DialogPrimitive.Root>
      </MorphModalContext.Provider>
    </MorphModalDepthContext.Provider>
  );
}

export interface MorphModalTriggerProps
  extends React.ButtonHTMLAttributes<HTMLButtonElement> {
  /** Render the trigger as its single child element instead of a default button. */
  asChild?: boolean;
  children: React.ReactNode;
}

export function MorphModalTrigger({
  asChild = false,
  className,
  onClick,
  children,
  ...rest
}: MorphModalTriggerProps) {
  const { triggerRef, isPresenting, captureTrigger } = useMorphModalContext();
  const reducedMotion = useHydratedReducedMotion();

  const assignRef = useCallback(
    (node: HTMLElement | null) => {
      triggerRef.current = node;
    },
    [triggerRef],
  );

  const hiddenDuringMorph = !reducedMotion && isPresenting;

  if (asChild) {
    return (
      <DialogPrimitive.Trigger
        {...slotProps}
        ref={assignRef as React.Ref<HTMLButtonElement>}
        onClick={(e) => {
          captureTrigger();
          onClick?.(e);
        }}
        className={cx(
          hiddenDuringMorph && 'pointer-events-none opacity-0',
          className,
        )}
        {...rest}
      >
        {children}
      </DialogPrimitive.Trigger>
    );
  }

  return (
    <DialogPrimitive.Trigger
      ref={assignRef as React.Ref<HTMLButtonElement>}
      type="button"
      onClick={(e) => {
        captureTrigger();
        onClick?.(e);
      }}
      className={cx(
        'inline-flex cursor-pointer items-center justify-center rounded-xl border border-neutral-200 bg-white px-4 py-2.5 text-sm font-medium text-neutral-950 shadow-[0_1px_2px_rgba(0,0,0,0.06)] transition-[opacity,background-color,border-color] duration-150 hover:border-neutral-400 hover:bg-neutral-50 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-50 dark:shadow-none dark:hover:border-neutral-600 dark:hover:bg-neutral-900 dark:focus-visible:outline-white',
        hiddenDuringMorph && 'pointer-events-none opacity-0',
        className,
      )}
      {...rest}
    >
      {children}
    </DialogPrimitive.Trigger>
  );
}

export interface MorphModalContentProps {
  /** Additional CSS classes for the centered modal surface. */
  className?: string;
  /** Additional CSS classes for the blurred backdrop overlay. */
  overlayClassName?: string;
  /** Show the built-in accessible top-right close button. */
  showCloseButton?: boolean;
  /** Accessible label for the built-in close button. */
  closeLabel?: string;
  /** Final corner radius in pixels for the expanded panel. */
  panelRadius?: number;
  children: React.ReactNode;
}

interface MorphVector {
  x: number;
  y: number;
  scaleX: number;
  scaleY: number;
  borderRadius: number;
}

function computeMorphVector(
  snap: TriggerSnapshot | null,
  panelRect: DOMRect | null,
  panelRadius: number,
): MorphVector {
  if (!snap || !panelRect || panelRect.width <= 0 || panelRect.height <= 0) {
    return { x: 0, y: 10, scaleX: 0.94, scaleY: 0.94, borderRadius: panelRadius };
  }
  const triggerCx = snap.left + snap.width / 2;
  const triggerCy = snap.top + snap.height / 2;
  const panelCx = panelRect.left + panelRect.width / 2;
  const panelCy = panelRect.top + panelRect.height / 2;
  return {
    x: triggerCx - panelCx,
    y: triggerCy - panelCy,
    scaleX: clamp(snap.width / panelRect.width, 0.16, 1.4),
    scaleY: clamp(snap.height / panelRect.height, 0.12, 1.4),
    borderRadius: snap.borderRadius,
  };
}

export function MorphModalContent({
  className,
  overlayClassName,
  showCloseButton = true,
  closeLabel = 'Close dialog',
  panelRadius = 20,
  children,
}: MorphModalContentProps) {
  const {
    open,
    onExitFinished,
    snapshotRef,
    captureTrigger,
    closeOnEscape,
    closeOnOutsideClick,
    backdropBlur,
    spring,
    depth,
  } = useMorphModalContext();
  const reducedMotion = useHydratedReducedMotion();

  const panelRef = useRef<HTMLDivElement | null>(null);
  const [vector, setVector] = useState<MorphVector>({
    x: 0,
    y: 10,
    scaleX: 0.94,
    scaleY: 0.94,
    borderRadius: panelRadius,
  });

  // Measure natural centered panel geometry before paint to compute exact FLIP vector
  useLayoutEffect(() => {
    if (!open) return;
    const panel = panelRef.current;
    if (!panel) return;
    const prevTransform = panel.style.transform;
    panel.style.transform = 'none';
    const rect = panel.getBoundingClientRect();
    panel.style.transform = prevTransform;
    const snap = snapshotRef.current ?? captureTrigger();
    setVector(computeMorphVector(snap, rect, panelRadius));
  }, [open, snapshotRef, captureTrigger, panelRadius]);

  const zIndex = 50 + depth * 10;

  return (
    <DialogPrimitive.Portal forceMount>
      <AnimatePresence onExitComplete={onExitFinished}>
        {open ? (
          <React.Fragment key="morph-modal-layer">
            <DialogPrimitive.Overlay {...slotProps} forceMount>
              <motion.div
                style={{
                  zIndex,
                  backdropFilter:
                    backdropBlur > 0 ? `blur(${backdropBlur}px)` : undefined,
                  WebkitBackdropFilter:
                    backdropBlur > 0 ? `blur(${backdropBlur}px)` : undefined,
                }}
                className={cx(
                  'fixed inset-0 bg-black/40 dark:bg-black/65',
                  overlayClassName,
                )}
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                transition={
                  reducedMotion
                    ? { duration: 0.12 }
                    : { duration: 0.22, ease: [0.22, 1, 0.36, 1] }
                }
              />
            </DialogPrimitive.Overlay>

            <div
              style={{ zIndex: zIndex + 1 }}
              className="pointer-events-none fixed inset-0 flex items-center justify-center p-4 sm:p-6"
            >
              <DialogPrimitive.Content
                {...slotProps}
                forceMount
                onEscapeKeyDown={(event) => {
                  if (!closeOnEscape) {
                    event.preventDefault();
                  } else {
                    captureTrigger();
                  }
                }}
                onPointerDownOutside={(event) => {
                  if (!closeOnOutsideClick) {
                    event.preventDefault();
                  } else {
                    captureTrigger();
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
                  className={cx(
                    'pointer-events-auto relative max-h-[88vh] w-full max-w-md overflow-hidden border border-neutral-200 bg-white text-neutral-950 shadow-[0_24px_64px_rgba(0,0,0,0.18),0_2px_10px_rgba(0,0,0,0.08)] outline-none dark:border-neutral-800 dark:bg-neutral-950 dark:text-neutral-50 dark:shadow-[0_24px_64px_rgba(0,0,0,0.7)]',
                    className,
                  )}
                  initial={
                    reducedMotion
                      ? { opacity: 0, borderRadius: panelRadius }
                      : {
                          opacity: 0.85,
                          x: vector.x,
                          y: vector.y,
                          scaleX: vector.scaleX,
                          scaleY: vector.scaleY,
                          borderRadius: vector.borderRadius,
                        }
                  }
                  animate={
                    reducedMotion
                      ? { opacity: 1, borderRadius: panelRadius }
                      : {
                          opacity: 1,
                          x: 0,
                          y: 0,
                          scaleX: 1,
                          scaleY: 1,
                          borderRadius: panelRadius,
                        }
                  }
                  exit={
                    reducedMotion
                      ? { opacity: 0, transition: { duration: 0.12 } }
                      : {
                          opacity: 0,
                          x: vector.x,
                          y: vector.y,
                          scaleX: vector.scaleX,
                          scaleY: vector.scaleY,
                          borderRadius: vector.borderRadius,
                          transition: {
                            type: 'spring',
                            stiffness: spring.stiffness * 1.08,
                            damping: spring.damping * 1.08,
                            mass: spring.mass,
                            opacity: { duration: 0.16, delay: 0.06 },
                          },
                        }
                  }
                  transition={
                    reducedMotion
                      ? { duration: 0.14 }
                      : {
                          type: 'spring',
                          stiffness: spring.stiffness,
                          damping: spring.damping,
                          mass: spring.mass,
                          opacity: { duration: 0.14 },
                        }
                  }
                >
                  <motion.div
                    className="flex max-h-[88vh] flex-col overflow-y-auto"
                    initial={reducedMotion ? { opacity: 1 } : { opacity: 0 }}
                    animate={{ opacity: 1 }}
                    exit={{
                      opacity: 0,
                      transition: { duration: reducedMotion ? 0.08 : 0.1 },
                    }}
                    transition={
                      reducedMotion
                        ? { duration: 0.1 }
                        : { duration: 0.18, delay: 0.06 }
                    }
                  >
                    {children}
                  </motion.div>

                  {showCloseButton ? (
                    <DialogPrimitive.Close
                      type="button"
                      aria-label={closeLabel}
                      onClick={() => captureTrigger()}
                      className="absolute top-3.5 right-3.5 inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-full text-neutral-500 transition-colors hover:bg-neutral-100 hover:text-neutral-950 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-neutral-950 dark:text-neutral-400 dark:hover:bg-neutral-800 dark:hover:text-white dark:focus-visible:outline-white"
                    >
                      <X className="h-4 w-4" />
                    </DialogPrimitive.Close>
                  ) : null}
                </motion.div>
              </DialogPrimitive.Content>
            </div>
          </React.Fragment>
        ) : null}
      </AnimatePresence>
    </DialogPrimitive.Portal>
  );
}

export function MorphModalHeader({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx('flex flex-col gap-1.5 px-6 pt-6 pr-12 pb-2', className)}
      {...props}
    />
  );
}

export function MorphModalTitle({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Title>) {
  return (
    <DialogPrimitive.Title
      className={cx(
        'text-lg leading-snug font-semibold tracking-[-0.025em] text-neutral-950 dark:text-neutral-50',
        className,
      )}
      {...props}
    />
  );
}

export function MorphModalDescription({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Description>) {
  return (
    <DialogPrimitive.Description
      className={cx('text-sm leading-relaxed text-neutral-600 dark:text-neutral-400', className)}
      {...props}
    />
  );
}

export function MorphModalBody({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return <div className={cx('px-6 py-3', className)} {...props} />;
}

export function MorphModalFooter({
  className,
  ...props
}: React.HTMLAttributes<HTMLDivElement>) {
  return (
    <div
      className={cx(
        'flex items-center justify-end gap-2 border-t border-neutral-200 bg-neutral-50/80 px-6 py-3.5 dark:border-neutral-800 dark:bg-neutral-900/60',
        className,
      )}
      {...props}
    />
  );
}

export function MorphModalClose({
  className,
  ...props
}: React.ComponentPropsWithoutRef<typeof DialogPrimitive.Close>) {
  const { captureTrigger } = useMorphModalContext();
  return (
    <DialogPrimitive.Close
      onClick={(e) => {
        captureTrigger();
        props.onClick?.(e);
      }}
      className={className}
      {...props}
    />
  );
}
