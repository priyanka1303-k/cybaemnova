import { useState, useCallback, useRef, useEffect } from 'react';

interface Position {
  x: number;
  y: number;
}

const STORAGE_KEY = 'chat-button-position';

const getStoredPosition = (): Position | null => {
  try {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) return JSON.parse(stored);
  } catch {}
  return null;
};

export const useDraggable = (defaultPosition?: Position) => {
  const [position, setPosition] = useState<Position>(
    getStoredPosition() || defaultPosition || { x: window.innerWidth - 80, y: window.innerHeight - 80 }
  );
  const [isDragging, setIsDragging] = useState(false);
  const dragRef = useRef<{ startX: number; startY: number; startPosX: number; startPosY: number } | null>(null);
  const hasMoved = useRef(false);

  const clamp = useCallback((pos: Position): Position => {
    return {
      x: Math.max(8, Math.min(pos.x, window.innerWidth - 64)),
      y: Math.max(8, Math.min(pos.y, window.innerHeight - 64)),
    };
  }, []);

  const onPointerDown = useCallback((e: React.PointerEvent) => {
    e.preventDefault();
    hasMoved.current = false;
    dragRef.current = { startX: e.clientX, startY: e.clientY, startPosX: position.x, startPosY: position.y };
    setIsDragging(true);
    (e.target as HTMLElement).setPointerCapture(e.pointerId);
  }, [position]);

  const onPointerMove = useCallback((e: React.PointerEvent) => {
    if (!dragRef.current) return;
    const dx = e.clientX - dragRef.current.startX;
    const dy = e.clientY - dragRef.current.startY;
    if (Math.abs(dx) > 3 || Math.abs(dy) > 3) hasMoved.current = true;
    const newPos = clamp({ x: dragRef.current.startPosX + dx, y: dragRef.current.startPosY + dy });
    setPosition(newPos);
  }, [clamp]);

  const onPointerUp = useCallback((e: React.PointerEvent) => {
    if (dragRef.current) {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(position));
    }
    dragRef.current = null;
    setIsDragging(false);
  }, [position]);

  // Recalculate on resize
  useEffect(() => {
    const handleResize = () => {
      setPosition(prev => clamp(prev));
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, [clamp]);

  return {
    position,
    isDragging,
    hasMoved,
    handlers: { onPointerDown, onPointerMove, onPointerUp },
  };
};
