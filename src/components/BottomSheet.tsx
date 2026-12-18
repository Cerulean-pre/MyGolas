import { useEffect, useRef, useState } from "react";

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
  const sheetRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!open) {
      setDragY(0);
      setDragging(false);
      startYRef.current = null;
    }
  }, [open]);

  if (!open) return null;

  function handleTouchStart(e: React.TouchEvent) {
    if (e.touches.length !== 1) return;
    const sheetEl = sheetRef.current;
    if (sheetEl && sheetEl.scrollTop > 0) return;
    startYRef.current = e.touches[0].clientY;
    setDragging(true);
  }

  function handleTouchMove(e: React.TouchEvent) {
    if (startYRef.current === null || e.touches.length !== 1) return;
    const dy = e.touches[0].clientY - startYRef.current;
    if (dy > 0) {
      setDragY(dy);
    } else {
      setDragY(0);
    }
  }

  function handleTouchEnd() {
    if (startYRef.current === null) return;
    startYRef.current = null;
    setDragging(false);
    if (dragY > 75) {
      setDragY(0);
      onClose();
    } else {
      setDragY(0);
    }
  }

  return (
    <div
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      className="ios-backdrop fixed inset-0 z-50 bg-slate-900/25 backdrop-blur-sm flex items-end sm:items-center justify-center p-3.5"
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
        className={`ios-sheet glass-card w-full max-w-md max-h-[88vh] overflow-y-auto rounded-[30px] bg-white/94 ${className}`}
      >
        <div className="pt-2.5 pb-1 flex justify-center">
          <div className="w-10 h-1.5 rounded-full bg-slate-300/80" />
        </div>
        {children}
      </div>
    </div>
  );
}
