export const metadata = { title: "Adatvédelmi tájékoztató (tervezet)" };
export default function Page() {
  return (
    <>
      <h1 className="mb-4 text-3xl font-semibold">Adatvédelmi tájékoztató (tervezet)</h1>
      <h2>Milyen adatokat tárolunk?</h2>
      <ul>
        <li>Fiókadatok: e-mail-cím (vendégfióknál nincs), megjelenített név, szerepkörök.</li>
        <li>Gyakorlási adatok: körök, válaszok, válaszidő, magabiztossági jelölés, ismétlési ütemterv.</li>
        <li>Beküldött kérdések, hibajelentések, osztálytagság, kedvencek, beállítások.</li>
        <li>Biztonsági napló (audit log) az adminisztratív és moderátori műveletekről.</li>
      </ul>
      <h2>Mire használjuk?</h2>
      <p>Kizárólag a tanulási funkciók működtetésére: kérdésválogatás, statisztikák, ajánlások, osztályfeladatok. Hirdetési célú profilozás nincs.</p>
      <h2>Ki látja az adataidat?</h2>
      <p>A gyakorlási adataidat csak te látod. Ha egy osztályhoz csatlakozol, a tanár kizárólag a kiosztott feladatokra adott eredményeidet látja. Az adminisztrátorok sem látják automatikusan mások válaszait.</p>
      <p>A ranglistán csak akkor jelensz meg, ha ezt a Beállításokban kifejezetten bekapcsolod.</p>
      <h2>Jogaid</h2>
      <ul>
        <li>Adathordozhatóság: a Beállítások oldalon JSON-ban letöltheted az összes adatodat.</li>
        <li>Törlés: a fiókodat és a hozzá tartozó gyakorlási adatokat a Beállításokban véglegesen törölheted.</li>
      </ul>
      <h2>Külső szolgáltatások</h2>
      <p>Éles üzemben: Supabase (adatbázis, hitelesítés), opcionálisan Google/Discord bejelentkezés, Google Maps Platform (Street View) és – ha engedélyezett – mesterségesintelligencia-szolgáltató a tanulási asszisztenshez. A pontos lista és adatkezelési helyek az éles indulás előtt kerülnek véglegesítésre.</p>
    </>
  );
}
