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
  const tagged = (url) => amazonGiftHref(url, process.env.NEXT_PUBLIC_AMAZON_TAG);
  const deals = tagged("https://www.amazon.com/blackfriday");
  return <aside className={styles.banner} aria-label="Amazon Black Friday deals">
    <div className={styles.inner}>
      <div className={styles.copy}>
        <a className={styles.headline} href={deals} target="_blank" rel={AFF_REL}>Black Friday deals through Nov. 30</a>
        <p className={styles.offers}>
          <span>Prime: <a href={tagged("https://www.amazon.com/prime")} target="_blank" rel={AFF_REL}>30 days free*</a></span>
          <span aria-hidden="true"> · </span>
          <a href={tagged("https://www.amazon.com/youngadult")} target="_blank" rel={AFF_REL}>50% off ages 18–24*</a>
        </p>
        <p className={styles.terms}>*Eligible US customers. Trial renews paid. Affiliate links.</p>
      </div>
      <a className={styles.arrow} href={deals} target="_blank" rel={AFF_REL} aria-label="Shop Amazon Black Friday deals"><span aria-hidden="true">›</span></a>
    </div>
  </aside>;
}
