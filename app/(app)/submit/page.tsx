import { redirect } from "next/navigation";
import { QuestionEditor } from "@/components/content/QuestionEditor";
import { PageHeader } from "@/components/ui";
import { isModerator } from "@/lib/permissions";
import { getCtx } from "@/lib/server/auth/session";
import { appSetting } from "@/lib/server/services/context";
import { editorData } from "@/lib/server/services/explore";

export const metadata = { title: "Kérdés beküldése" };
export default async function Page() {
  const ctx = await getCtx();
  if (ctx.viewer!.isGuest) redirect("/register?next=/submit");
  const [data, enabled] = await Promise.all([editorData(ctx), appSetting(ctx.store, "community_submissions_enabled", true)]);
  return (<><PageHeader eyebrow="Közösség" title="Új kérdés beküldése" description="Minden kérdés moderáláson megy át. Csak ellenőrizhető, forrással alátámasztott tartalmat küldj be – mások oldalainak szövegét vagy képeit ne másold." />
    <QuestionEditor {...data} isModerator={isModerator(ctx.viewer)} submissionsEnabled={enabled} /></>);
}
