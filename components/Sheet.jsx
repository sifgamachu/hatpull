"use client";
import { useEffect, useRef } from "react";
// Modal sheet: named by its first heading for screen readers, closes on Escape, focus moves inside and returns after.
export function Sheet({ children, onClose, className = "" }) {
  const ref = useRef(null), close = useRef(onClose);
  close.current = onClose;
  useEffect(() => {
    const el = ref.current, prev = document.activeElement, previousOverflow = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    // The visual viewport shrinks above a phone keyboard. Keep every sheet's
    // controls inside that visible area without disabling pinch-to-zoom.
    const viewport = window.visualViewport;
    const fitViewport = () => {
      if (!el) return;
      if (!viewport || viewport.scale !== 1) {
        el.style.removeProperty("--sheet-height");
        el.style.removeProperty("--sheet-top");
        return;
      }
      el.style.setProperty("--sheet-height", `${viewport.height}px`);
      el.style.setProperty("--sheet-top", `${viewport.offsetTop}px`);
    };
    fitViewport();
    viewport?.addEventListener("resize", fitViewport);
    viewport?.addEventListener("scroll", fitViewport);
    const h = el?.querySelector("h1,h2,h3"); if (h) { if (!h.id) h.id = "sheet-" + Math.random().toString(36).slice(2, 8); el.setAttribute("aria-labelledby", h.id); }
    el?.querySelector("button, input, select, textarea, a[href]")?.focus({ preventScroll: true });
    const k = e => {
      if ([...document.querySelectorAll('[role="dialog"]')].at(-1) !== el) return;
      if (e.key === "Escape") { e.preventDefault(); close.current?.(); }
      if (e.key === "Tab") {
        const controls = [...el.querySelectorAll('button:not([disabled]), input:not([disabled]), select:not([disabled]), textarea:not([disabled]), a[href], [tabindex="0"]')].filter(n => n.getClientRects().length);
        const first = controls[0], last = controls.at(-1);
        if (!first) { e.preventDefault(); return; }
        if (e.shiftKey && (document.activeElement === first || !el.contains(document.activeElement))) { e.preventDefault(); last.focus(); }
        else if (!e.shiftKey && (document.activeElement === last || !el.contains(document.activeElement))) { e.preventDefault(); first.focus(); }
      }
    };
    addEventListener("keydown", k);
    return () => { document.body.style.overflow = previousOverflow; removeEventListener("keydown", k); viewport?.removeEventListener("resize", fitViewport); viewport?.removeEventListener("scroll", fitViewport); prev?.focus?.({ preventScroll: true }); };
  }, []); // eslint-disable-line react-hooks/exhaustive-deps
  return <div className={`sheet ${className}`} role="dialog" aria-modal="true" ref={ref} onClick={e => { if (e.target === e.currentTarget) onClose?.(); }}><div className="panel stack">{children}</div></div>;
}
