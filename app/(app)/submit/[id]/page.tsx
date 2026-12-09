import { QuestionEditor } from "@/components/content/QuestionEditor";
import { PageHeader } from "@/components/ui";
import { isModerator } from "@/lib/permissions";
import { getCtx } from "@/lib/server/auth/session";
import { orNotFound } from "@/lib/server/page";
import { appSetting } from "@/lib/server/services/context";
import { toEditorQuestion } from "@/lib/server/services/editor-view";
import { editorData } from "@/lib/server/services/explore";
import { getQuestionDetail } from "@/lib/server/services/questions";

export const metadata = { title: "Kérdés szerkesztése" };
export default async function Page(props: { params: Promise<{ id: string }> }) {
  const params = await props.params;
  const ctx = await getCtx();
  const [q, data, enabled] = await Promise.all([orNotFound(getQuestionDetail(ctx, params.id)), editorData(ctx), appSetting(ctx.store, "community_submissions_enabled", true)]);
  return (<><PageHeader eyebrow="Közösség" title="Kérdés szerkesztése" description={q.review_note ? `Moderátori megjegyzés: ${q.review_note}` : undefined} />
    <QuestionEditor {...data} initial={toEditorQuestion(q)} isModerator={isModerator(ctx.viewer)} submissionsEnabled={enabled} /></>);
}
