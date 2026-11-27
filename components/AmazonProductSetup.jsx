"use client";
import QuickWish from './QuickWish';
import { AFF_REL } from '@/lib/core';
import styles from './AmazonProductSetup.module.css';

export default function AmazonProductSetup({ href, target, disabled, onBusy, onSaved }) {
  return <section className="amazon-product-setup panel stack" aria-label="Add an Amazon gift">
    <div><p className="eyebrow">Amazon finds. Your Hatpull gift list.</p><h2>Pick it. Paste it. Wish for it.</h2><p>Keep each gift in your Hatpull list so your Secret Santa can open the product and buy it on Amazon.</p></div>
    <ol className="amazon-product-steps"><li><b>Browse Amazon</b><span>Choose the product, size and color you want.</span></li><li><b>Copy its link</b><span>Use Share → Copy link, or copy the product’s web address.</span></li><li><b>Paste & save here</b><span>Your Secret Santa sees the saved gift on your wish list.</span></li></ol>
    <div className={styles.browseAction}><a className="btn amazon-browse-button" href={disabled?undefined:href} aria-disabled={disabled||undefined} target="_blank" rel={AFF_REL}>Browse gifts on Amazon ↗</a><a className={styles.disclosure} href="#affiliate-disclosure" aria-label="Paid link — read our shopping disclosure">Paid link</a></div>
    <QuickWish bare target={target} disabled={disabled} onBusy={onBusy} onSaved={onSaved}/>
    <p className="tiny muted">No extension needed. Photos, current prices and checkout are on Amazon.</p>
  </section>;
}
