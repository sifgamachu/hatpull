"use client";
import { useEffect, useState } from "react";
import { APP_STORE_URL } from "@/lib/app-links";
import { invitationAppLinks } from "@/lib/invitation-app.mjs";
import styles from "./InvitationAppCard.module.css";

export default function InvitationAppCard({ code }) {
  const [appleDevice, setAppleDevice] = useState(false);
  useEffect(() => {
    setAppleDevice(/iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === "MacIntel" && navigator.maxTouchPoints > 1));
  }, []);
  const links = invitationAppLinks(code);
  if (!links) return null;
  return (
    <aside className={styles.card} aria-label="Join with the Hatpull app">
      <div className={styles.intro}>
        <img src="/icons/hatpull-192.png?v=20261113-redhat" width="40" height="40" alt="" />
        <div><strong>Your celebration, in your pocket.</strong><p>Free Hatpull app · iPhone &amp; iPad · US App Store</p></div>
      </div>
      <div className={styles.actions}>
        <a className={styles.download} href={APP_STORE_URL}>Get the free app <span aria-hidden="true">↗</span></a>
        <a className={styles.browser} href="#choose-your-name">Continue in browser <span aria-hidden="true">↓</span></a>
      </div>
      <p className={styles.note}>After installing, reopen this invitation to join your group.
        {appleDevice && <> Already have Hatpull? <a href={links.native}>Open this invitation in the app</a>.</>}
      </p>
    </aside>
  );
}
