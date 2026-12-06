import { NextResponse } from "next/server";

// One canonical website:
//  - hatpull.com -> Secret Santa at "/", name picker at "/name-picker"
//  - onlinenamepickertool.com -> corresponding pages on hatpull.com
//  - secretsantageneratorapp.com -> permanent redirect to hatpull.com
//  - drawnamesonlinetool.com   -> 301 to the Secret Santa site
export const SANTA_HOST = "hatpull.com";
export const LEGACY_HOST = "secretsantageneratorapp.com";
export const PICKER_HOST = "onlinenamepickertool.com";

export function middleware(req) {
  const host = (req.headers.get("host") || "").toLowerCase().replace(/^www\./, "").split(":")[0];
  const url = req.nextUrl.clone();
  const santaSite = host === SANTA_HOST;
  // Serve mobile association files directly on every associated domain.
  if (santaSite && ["/.well-known/apple-app-site-association", "/.well-known/assetlinks.json"].includes(url.pathname)) return NextResponse.next();


  // Keep original paths and invitation queries. API callbacks retain their
  // registered legacy URL through the matcher exclusion below.
  if (host === LEGACY_HOST) {
    // Older visitors may have cached the previous opposite-direction 301.
    // A fresh URL bypasses it; the app removes this marker after arrival.
    url.searchParams.set('__hatpull_moved', '1');
    return NextResponse.redirect(`https://${SANTA_HOST}${url.pathname}${url.search}`, 308);
  }

  if (host === "drawnamesonlinetool.com") {
    return NextResponse.redirect(`https://${SANTA_HOST}${url.pathname === "/" ? "" : url.pathname}${url.search}`, 301);
  }
  if (host === PICKER_HOST) {
    // Keep a noindex recovery page on the old origin so people can copy their
    // browser-saved picker list. No names or account credentials cross domains.
    if (url.pathname === "/recover-picker-list") {
      if (req.headers.get("host")?.startsWith("www.")) {
        return NextResponse.redirect(`https://${PICKER_HOST}${url.pathname}${url.search}`, 308);
      }
      return NextResponse.next();
    }
    if (url.pathname === "/") url.pathname = "/name-picker";
    // Break a browser-cached previous redirect from Hatpull back to the picker.
    if (["/name-picker", "/random-name-picker-guide"].includes(url.pathname)) {
      url.searchParams.set("__hatpull_moved", "1");
    }
    return NextResponse.redirect(`https://${SANTA_HOST}${url.pathname}${url.search}`, 308);
  }
  if (santaSite && req.headers.get("host")?.startsWith("www.")) {
    return NextResponse.redirect(`https://${SANTA_HOST}${url.pathname}${url.search}`, 308);
  }
  if (santaSite && url.pathname === "/secret-santa-generator") {
    return NextResponse.redirect(`https://${SANTA_HOST}/${url.search}`, 308);
  }
  if (santaSite && url.pathname === "/") {
    url.pathname = "/secret-santa-generator";
    return NextResponse.rewrite(url);
  }
  return NextResponse.next();
}

export const config = { matcher: ["/((?!_next/|api/|favicon.ico|icon|apple-icon|manifest).*)"] };
