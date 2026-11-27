import Link from "next/link";
import { APP_STORE_URL } from "@/lib/app-links";
import { SITE } from "@/lib/core";
import styles from "./AppDownloadBanner.module.css";

export default function AppDownloadBanner() {
  return (
    <aside className={styles.banner} aria-label="Download the Hatpull app">
      <div className={styles.identity}>
        <img className={styles.icon} src="/icons/hatpull-192.png?v=20261113-redhat" width="56" height="56" alt="" />
        <div>
          <strong className={styles.title}>Your Secret Santa, in your pocket.</strong>
          <p className={styles.description}>Get the free Hatpull app for iPhone &amp; iPad.</p>
        </div>
      </div>
      <div className={styles.actions}>
        <a className={styles.download} href={APP_STORE_URL}>
          Download on the App Store <span aria-hidden="true">↗</span>
        </a>
        <p className={styles.details}>US App Store <span aria-hidden="true">·</span> <Link href={`${SITE.santa}/app`}>Android &amp; other devices</Link></p>
      </div>
    </aside>
  );
}
