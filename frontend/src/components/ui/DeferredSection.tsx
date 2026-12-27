
import {
  useEffect,
  useRef,
  useState,
  type ReactNode,
} from "react";

interface DeferredSectionProps {
  children: ReactNode;
  fallback?: ReactNode;
  rootMargin?: string;
  minHeight?: number;
}

export default function DeferredSection({
  children,
  fallback,
  rootMargin = "200px",
  minHeight = 180,
}: DeferredSectionProps) {
  const containerRef =
    useRef<HTMLDivElement>(null);

  const [visible, setVisible] =
    useState(false);

  useEffect(() => {
    if (visible) return;

    const element = containerRef.current;

    if (!element) return;

    if (
      typeof IntersectionObserver ===
      "undefined"
    ) {
      const timer = window.setTimeout(
        () => setVisible(true),
        0
      );

      return () =>
        window.clearTimeout(timer);
    }

    const observer =
      new IntersectionObserver(
        ([entry]) => {
          if (entry.isIntersecting) {
            setVisible(true);
            observer.disconnect();
          }
        },
        {
          rootMargin,
          threshold: 0,
        }
      );

    observer.observe(element);

    return () => observer.disconnect();
  }, [visible, rootMargin]);

  return (
    <div
      ref={containerRef}
      style={{
        minHeight: visible
          ? undefined
          : minHeight,
      }}
    >
      {visible
        ? children
        : fallback ?? (
            <div
              className="kb-card"
              aria-busy="true"
            >
              <p className="kb-muted">
                Section loading...
              </p>
            </div>
          )}
    </div>
  );
}
