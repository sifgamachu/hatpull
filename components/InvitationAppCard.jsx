import AppDownloadBanner from "./AppDownloadBanner";

// Keep the public invitation handoff in the bottom bar, outside the join steps.
export default function InvitationAppCard({ code }) {
  return <AppDownloadBanner code={code} />;
}
