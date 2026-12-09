import { PracticeClient } from "@/components/PracticeClient";
import { loadCatalog, loadQuestions } from "@/lib/data";
import { Notice } from "@/components/Notice";
export default async function Page({ searchParams }: { searchParams: { country?: string } }) {
  const [{ countries, categories, error: e1 }, { questions, error: e2 }] = await Promise.all([loadCatalog(), loadQuestions()]);
  const loadError = e1 ?? e2;
  return (<><h1 className="mb-6 text-2xl font-semibold">Gyakorlás</h1>
    {loadError && <div className="mb-4"><Notice kind="error">{loadError}</Notice></div>}
    <PracticeClient countries={countries} categories={categories} questions={questions} initialMode={searchParams.country ? "single" : "random"} initialCountry={searchParams.country} /></>);
}
