import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";

interface BottomSheetProps {
  open: boolean;
  onClose: () => void;
  children: React.ReactNode;
  className?: string;
}

export default function BottomSheet({
  open,
  onClose,
  children,
  className = "",
}: BottomSheetProps) {
  const [dragY, setDragY] = useState(0);
  const [dragging, setDragging] = useState(false);
  const startYRef = useRef<number | null>(null);
  const dragYRef = useRef(0);
  const sheetRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      setDragY(0);
      dragYRef.current = 0;
      setDragging(false);
      startYRef.current = null;
      return;
    }
    const prevOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    return () => {
      document.body.style.overflow = prevOverflow;
    };
  }, [open]);

  if (!open) return null;

  function handleTouchStart(e: React.TouchEvent) {
    if (e.touches.length !== 1) return;
    const sheetEl = sheetRef.current;
    if (sheetEl && sheetEl.scrollTop > 0) return;
    startYRef.current = e.touches[0].clientY;
    dragYRef.current = 0;
    setDragging(true);
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (startYRef.current === null || e.touches.length !== 1) return;
    const dy = e.touches[0].clientY - startYRef.current;
    const next = dy > 0 ? dy : 0;
    dragYRef.current = next;
    setDragY(next);
  }

  function handleTouchEnd() {
    if (startYRef.current === null) return;
    const finalDrag = dragYRef.current;
    startYRef.current = null;
    dragYRef.current = 0;
    setDragging(false);
    setDragY(0);
    if (finalDrag > 70) {
      onClose();
    }
  }

  return createPortal(
    <div
      data-no-swipe="true"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="ios-backdrop fixed inset-0 z-50 bg-slate-900/25 backdrop-blur-sm flex items-end sm:items-center justify-center p-3.5 touch-none"
    >
      <div
        ref={sheetRef}
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
        style={{
          transform: dragY > 0 ? `translate3d(0, ${dragY}px, 0)` : undefined,
          transition: dragging ? "none" : "transform 200ms cubic-bezier(0.22, 1, 0.36, 1)",
        }}
        className={`ios-sheet glass-sheet w-full max-w-md max-h-[88vh] overflow-y-auto overscroll-contain rounded-[30px] touch-pan-y ${className}`}
      >
        <div className="pt-3 pb-1.5 flex justify-center touch-none">
          <div className="w-10 h-1.5 rounded-full bg-slate-300/85" />
        </div>
        {children}
      </div>
    </div>,
    document.body
  );
}
