import Join from "@/components/Join";
// The dismissible bottom bar handles app discovery without a second Safari banner.
export const metadata = { title: "You're invited", robots: { index: false } };
export default async function Page({ params }) { params = await params; return <div className="page"><Join code={params.code} /></div>; }
