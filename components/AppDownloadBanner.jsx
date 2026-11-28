"use client";
import { useEffect, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { APP_STORE_URL } from "@/lib/app-links";
import { invitationAppLinks } from "@/lib/invitation-app.mjs";
import styles from "./AppDownloadBanner.module.css";

const DISMISS_KEY = "hatpull-app-banner-dismissed";
export default function AppDownloadBanner({ code }) {
  const [visible, setVisible] = useState(false);
  const [appleDevice, setAppleDevice] = useState(false);
  const [height, setHeight] = useState(100);
  const banner = useRef(null);
  const links = invitationAppLinks(code);

  useEffect(() => {
    const apple = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1);
    const installed = window.matchMedia("(display-mode: standalone)").matches || navigator.standalone === true;
    let dismissed = false;
    try { dismissed = sessionStorage.getItem(DISMISS_KEY) === "1"; } catch { /* Storage can be disabled. */ }
    setAppleDevice(apple);
    // Android stays in the working browser flow until its store release is public.
    setVisible(!dismissed && !installed && !/Android/i.test(navigator.userAgent));
  }, []);

  useEffect(() => {
    if (!visible || !banner.current) return;
    const node = banner.current;
    const root = document.documentElement;
    const previousScrollPadding = root.style.scrollPaddingBottom;
    const measure = () => {
      const measuredHeight = Math.ceil(node.getBoundingClientRect().height);
      setHeight(measuredHeight);
      root.style.scrollPaddingBottom = measuredHeight > 0
        ? `calc(${measuredHeight + 24}px + env(safe-area-inset-bottom, 0px))`
        : previousScrollPadding;
    };
    measure();
    const observer = new ResizeObserver(measure);
    observer.observe(node);
    return () => {
      observer.disconnect();
      root.style.scrollPaddingBottom = previousScrollPadding;
    };
  }, [visible]);

  function dismiss() {
    try { sessionStorage.setItem(DISMISS_KEY, "1"); } catch { /* Dismiss still works without storage. */ }
    setVisible(false);
    document.getElementById(links ? "choose-your-name" : "app")?.focus({ preventScroll: true });
  }

  if (!visible) return null;
  return createPortal(<>
    <aside ref={banner} className={styles.banner} aria-label="Download the Hatpull app">
      <button className={styles.close} type="button" aria-label="Dismiss app download banner" onClick={dismiss}>×</button>
      <img className={styles.icon} src="/icons/hatpull-192.png?v=20261113-redhat" width="48" height="48" alt="" />
      <div className={styles.copy}>
        <strong>Download the app</strong>
        <p>Everything you need for Secret Santa.</p>
        {appleDevice && links && <a className={styles.open} href={links.native}>Open invitation in app</a>}
      </div>
      <a className={styles.download} href={APP_STORE_URL} aria-label="Download Hatpull free from the US App Store for iPhone and iPad" title={links ? "After installing, reopen your invitation to join" : "Free for iPhone and iPad in the US App Store"}>Download</a>
    </aside>
    <div className={styles.spacer} style={{ height: `calc(${height + 16}px + env(safe-area-inset-bottom, 0px))` }} aria-hidden="true" />
  </>, document.body);
}
