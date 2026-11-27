import Join from "@/components/Join";
import { APP_STORE_ID } from "@/lib/app-links";
import { invitationAppLinks } from "@/lib/invitation-app.mjs";
export async function generateMetadata({ params }) {
  const { code } = await params;
  const links = invitationAppLinks(code);
  return {
    title: "You're invited",
    robots: { index: false },
    ...(links ? { itunes: { appId: APP_STORE_ID, appArgument: links.web } } : {}),
  };
}
export default async function Page({ params }) { params = await params; return <div className="page"><Join code={params.code} /></div>; }
