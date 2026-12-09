import { PracticeClient } from "@/components/PracticeClient";
import { loadCatalog, loadQuestions } from "@/lib/data";
import { Notice } from "@/components/Notice";
export default async function Page() {
  const [{ countries, categories, error: e1 }, { questions, error: e2 }] = await Promise.all([loadCatalog(), loadQuestions()]);
  const loadError = e1 ?? e2;
  return (<><h1 className="mb-2 text-2xl font-semibold">Összehasonlítás</h1>
    <p className="mb-6 text-sm text-mute">Több országot gyakorolhatsz együtt; csak a kiválasztott országokhoz tartozó kérdések jelennek meg.</p>
    {loadError && <div className="mb-4"><Notice kind="error">{loadError}</Notice></div>}
    <PracticeClient countries={countries} categories={categories} questions={questions} initialMode="compare" /></>);
}
