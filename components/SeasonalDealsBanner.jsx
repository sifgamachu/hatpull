"use client";
import { useEffect, useState } from "react";
import { usePathname } from "next/navigation";
import { amazonGiftHref } from "@/lib/amazon-links.mjs";
import { AFF_REL } from "@/lib/core";
import { blackFridayActive, DEAL_END } from "@/lib/seasonal-promotion.mjs";
import styles from "./SeasonalDealsBanner.module.css";

export default function SeasonalDealsBanner({ initiallyActive }) {
  const path = usePathname();
  const [active, setActive] = useState(initiallyActive);
  useEffect(() => {
    const refresh = () => setActive(blackFridayActive(Date.now()));
    refresh();
    const remaining = DEAL_END - Date.now();
    const timer = remaining > 0 && remaining < 2147483647 ? setTimeout(refresh, remaining) : null;
    document.addEventListener("visibilitychange", refresh);
    return () => { if (timer !== null) clearTimeout(timer); document.removeEventListener("visibilitychange", refresh); };
  }, []);
  if (!active || !["/", "/secret-santa-generator", "/name-picker"].includes(path)) return null;
  return <aside className={styles.banner} aria-label="Amazon Black Friday deals">
    <a className={styles.link} href={amazonGiftHref("https://www.amazon.com/blackfriday", process.env.NEXT_PUBLIC_AMAZON_TAG)} target="_blank" rel={AFF_REL}>
      <span><strong>Black Friday deals through Nov. 30</strong><small>Browse gifts on Amazon <span aria-hidden="true">·</span> Affiliate link</small></span>
      <span className={styles.arrow} aria-hidden="true">›</span>
    </a>
  </aside>;
}
