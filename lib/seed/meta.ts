/**
 * GeoGuessr-meta bővítés: a Street View által lefedett Európán kívüli országok alapadatai, országos és regionális
 * felismerési jegyek. Minden szöveg SAJÁT megfogalmazás; a Plonkit-útmutatók csak további olvasnivalóként vannak
 * hivatkozva (tartalmuk nincs átvéve). Csak széles körben ismert, ellenőrizhető jegyek szerepelnek; ahol a jel nem
 * kizárólagos, a certainty "indicator", és a magyarázat megnevezi a hasonló országokat. Kiadás előtt lektorálandó.
 */
export type Continent = "Európa" | "Ázsia" | "Afrika" | "Észak-Amerika" | "Dél-Amerika" | "Óceánia";

/** [ISO2, nemzetközi gépjárműjelzés (null: nincs/bizonytalan), ccTLD, hívószám (null: több országgal közös), kontinens] */
export const WORLD_COUNTRY_FACTS: [string, string | null, string, string | null, Continent][] = [
  ["US", "USA", ".us", null, "Észak-Amerika"], ["CA", "CDN", ".ca", null, "Észak-Amerika"], ["MX", "MEX", ".mx", "+52", "Észak-Amerika"],
  ["GT", "GCA", ".gt", "+502", "Észak-Amerika"], ["CR", "CR", ".cr", "+506", "Észak-Amerika"], ["PA", "PA", ".pa", "+507", "Észak-Amerika"],
  ["DO", "DOM", ".do", null, "Észak-Amerika"], ["PR", null, ".pr", null, "Észak-Amerika"],
  ["BR", "BR", ".br", "+55", "Dél-Amerika"], ["AR", "RA", ".ar", "+54", "Dél-Amerika"], ["CL", "RCH", ".cl", "+56", "Dél-Amerika"],
  ["PE", "PE", ".pe", "+51", "Dél-Amerika"], ["CO", "CO", ".co", "+57", "Dél-Amerika"], ["EC", "EC", ".ec", "+593", "Dél-Amerika"],
  ["BO", "BOL", ".bo", "+591", "Dél-Amerika"], ["UY", "ROU", ".uy", "+598", "Dél-Amerika"],
  ["JP", "J", ".jp", "+81", "Ázsia"], ["KR", "ROK", ".kr", "+82", "Ázsia"], ["TW", "RC", ".tw", "+886", "Ázsia"], ["HK", null, ".hk", "+852", "Ázsia"],
  ["TH", "T", ".th", "+66", "Ázsia"], ["MY", "MAL", ".my", "+60", "Ázsia"], ["SG", "SGP", ".sg", "+65", "Ázsia"], ["ID", "RI", ".id", "+62", "Ázsia"],
  ["PH", "RP", ".ph", "+63", "Ázsia"], ["KH", "K", ".kh", "+855", "Ázsia"], ["LA", "LAO", ".la", "+856", "Ázsia"], ["IN", "IND", ".in", "+91", "Ázsia"],
  ["BD", "BD", ".bd", "+880", "Ázsia"], ["LK", "CL", ".lk", "+94", "Ázsia"], ["BT", null, ".bt", "+975", "Ázsia"], ["MN", "MGL", ".mn", "+976", "Ázsia"],
  ["KZ", "KZ", ".kz", null, "Ázsia"], ["KG", "KS", ".kg", "+996", "Ázsia"], ["IL", "IL", ".il", "+972", "Ázsia"], ["JO", "HKJ", ".jo", "+962", "Ázsia"],
  ["AE", "UAE", ".ae", "+971", "Ázsia"], ["QA", "Q", ".qa", "+974", "Ázsia"],
  ["ZA", "ZA", ".za", "+27", "Afrika"], ["BW", "RB", ".bw", "+267", "Afrika"], ["LS", "LS", ".ls", "+266", "Afrika"], ["SZ", null, ".sz", "+268", "Afrika"],
  ["NA", "NAM", ".na", "+264", "Afrika"], ["KE", "EAK", ".ke", "+254", "Afrika"], ["UG", "EAU", ".ug", "+256", "Afrika"], ["RW", "RWA", ".rw", "+250", "Afrika"],
  ["GH", "GH", ".gh", "+233", "Afrika"], ["NG", "WAN", ".ng", "+234", "Afrika"], ["SN", "SN", ".sn", "+221", "Afrika"], ["TN", "TN", ".tn", "+216", "Afrika"],
  ["AU", "AUS", ".au", "+61", "Óceánia"], ["NZ", "NZ", ".nz", "+64", "Óceánia"]
];

/** Bal oldali közlekedésű országok az adatbázisban (a többi jobb oldali). */
export const LEFT_HAND = new Set(["GB", "IE", "MT", "CY", "JP", "HK", "TH", "MY", "SG", "ID", "IN", "BD", "LK", "BT", "ZA", "BW", "LS", "SZ", "NA", "KE", "UG", "AU", "NZ", "BM", "CX", "IM", "JE", "MO", "NP", "PK", "TZ", "VI", "FJ", "WS", "TO", "CK", "PG", "JM", "BB", "TT", "BS", "SR", "GY", "FK", "PN", "MU", "CC"]);

/**
 * Országos jegyek: [ISO2, kategória-slug, nehézség, jel leírása, 3 rossz válasz (ISO2, vesszővel), certainty, illusztráció (public/meta/*.svg)].
 * A rossz válaszok szándékosan olyan országok, ahol ez a jel NEM jellemző.
 */
export type MetaClue = [string, string, number, string, string, ("fact" | "indicator")?, string?];
export const META_CLUES: MetaClue[] = [
  ["FR", "bollards", 2, "Fehér útszéli terelőoszlop ferde fekete sávval és kis vörös prizmával.", "IT,ES,PL", "indicator", "bollard-fr"],
  ["NL", "road-markings", 1, "Az út mellett élénkvörös aszfaltburkolatú, külön kerékpárút fut.", "FR,IT,ES", "indicator"],
  ["IE", "road-markings", 1, "Az út szélén szaggatott SÁRGA szegélyvonal, a figyelmeztető táblák sárga rombusz alakúak.", "GB,FR,NL", "indicator", "road-yellow-edge"],
  ["IE", "signs", 1, "Sárga, rombusz alakú figyelmeztető tábla Európában, bal oldali közlekedéssel.", "GB,MT,CY", "indicator", "sign-diamond"],
  ["NO", "road-markings", 2, "Európai ország, ahol a kétirányú utak felezővonala SÁRGA.", "SE,DK,DE", "indicator", "road-yellow-center"],
  ["SE", "signs", 2, "A háromszög alakú figyelmeztető táblák alapszíne SÁRGA, vörös szegéllyel (Skandináviában).", "DK,DE,NL", "indicator", "sign-yellow-triangle"],
  ["PL", "signs", 2, "Sárga alapú, vörös szegélyű figyelmeztető háromszög Közép-Európában.", "CZ,SK,DE", "indicator", "sign-yellow-triangle"],
  ["RU", "license-plates", 2, "Fehér rendszám, jobb szélén külön mezőben régiószám, alatta „RUS” felirat és zászló.", "UA,BY,KZ", "indicator", "plate-ru"],
  ["UA", "license-plates", 2, "Fehér rendszám, bal szélén kék sávban kék-sárga zászló és „UA” betűk.", "RU,BY,PL", "indicator", "plate-ua"],
  ["GB", "signs", 1, "Kör alakú, vörös szegélyű sebességkorlátozó tábla, mértékegység mérföld/óra, bal oldali közlekedés.", "IE,MT,CY", "indicator"],
  ["US", "signs", 1, "Fehér, álló téglalap alakú tábla „SPEED LIMIT” felirattal és mérföldben megadott értékkel.", "CA,AU,GB", "indicator", "sign-speed-us"],
  ["US", "road-markings", 1, "Sárga felezővonal, fehér szegélyvonal, sárga rombusz figyelmeztető táblák és mérföldes sebességkorlát.", "MX,CA,AU", "indicator", "road-yellow-center"],
  ["CA", "signs", 2, "Nyolcszögletű stoptáblán „ARRÊT” felirat Amerikában.", "FR,BE,US", "indicator", "sign-stop"],
  ["MX", "signs", 1, "Nyolcszögletű stoptáblán „ALTO” felirat.", "BR,AR,CL", "indicator", "sign-stop"],
  ["BR", "license-plates", 1, "Mercosur-rendszám (fehér, felül kék sáv) „BRASIL” felirattal.", "AR,UY,PE", "fact", "plate-mercosur"],
  ["AR", "license-plates", 1, "Mercosur-rendszám (fehér, felül kék sáv) „ARGENTINA” felirattal.", "BR,UY,CL", "fact", "plate-mercosur"],
  ["CO", "license-plates", 1, "Dél-amerikai ország, ahol az autók rendszáma SÁRGA alapú, fekete betűkkel.", "EC,PE,BR", "indicator", "plate-yellow"],
  ["JP", "utility-poles", 2, "Villanyoszlopok alján sárga-fekete csíkos védőburkolat, bal oldali közlekedés.", "KR,TW,TH", "indicator", "pole-stripes"],
  ["JP", "language-script", 1, "Táblákon kandzsi mellett kerek hiragana és szögletes katakana írásjelek.", "KR,TW,TH", "fact"],
  ["KR", "language-script", 1, "Táblákon a hangul írás kis „körökből és vonalakból” álló szótagtömbjei.", "JP,TW,TH", "fact"],
  ["TW", "language-script", 2, "Hagyományos kínai írásjegyek a táblákon, JOBB oldali közlekedés.", "HK,JP,SG", "indicator"],
  ["HK", "driving-side", 2, "Hagyományos kínai írásjegyek és angol feliratok, BAL oldali közlekedés, sűrű felhőkarcolók.", "TW,KR,JP", "indicator"],
  ["TH", "language-script", 1, "Hurkos, kerekded thai írás a táblákon, bal oldali közlekedés.", "KH,LA,MY", "fact"],
  ["KH", "language-script", 2, "Khmer írás a táblákon, jobb oldali közlekedés Délkelet-Ázsiában.", "TH,LA,MY", "fact"],
  ["LA", "language-script", 3, "Lao írás (a thaihoz hasonló, de egyszerűbb, kerekebb betűk), jobb oldali közlekedés.", "TH,KH,MY", "fact"],
  ["LK", "language-script", 2, "Szingaléz írás erősen kerek, „buborékos” betűkkel, bal oldali közlekedés.", "IN,BD,TH", "fact"],
  ["BD", "language-script", 2, "Bengáli írás (vízszintes felső vonallal), bal oldali közlekedés, sok riksa.", "IN,LK,TH", "fact"],
  ["IN", "language-script", 2, "Dévanágari írás (felső vízszintes vonal, a betűk „lógnak” róla), bal oldali közlekedés.", "BD,LK,TH", "indicator"],
  ["IL", "language-script", 1, "Héber írás jobbról balra, gyakran arab és angol felirattal együtt.", "JO,AE,QA", "fact"],
  ["PH", "driving-side", 2, "Délkelet-ázsiai szigetország JOBB oldali közlekedéssel, angol nyelvű táblákkal.", "MY,ID,TH", "fact"],
  ["MN", "language-script", 2, "Cirill betűs táblák Kelet-Ázsiában, végtelen füves sztyeppével.", "KR,JP,KH", "indicator"],
  ["ZA", "road-markings", 1, "Afrikai ország bal oldali közlekedéssel és SÁRGA útszéli szegélyvonallal.", "KE,GH,NG", "indicator", "road-yellow-edge"],
  ["RW", "driving-side", 2, "Kelet-afrikai ország JOBB oldali közlekedéssel, dombos, zöld tájjal.", "UG,KE,ZA", "fact"],
  ["GH", "driving-side", 2, "Nyugat-afrikai, angol nyelvű ország JOBB oldali közlekedéssel, vörös földutakkal.", "KE,UG,ZA", "indicator"],
  ["SN", "language-script", 2, "Francia nyelvű táblák Nyugat-Afrikában, száraz szavannával.", "GH,NG,KE", "indicator"],
  ["TN", "language-script", 2, "Arab és francia kétnyelvű táblák Észak-Afrikában.", "JO,AE,SN", "indicator"],
  ["AU", "signs", 1, "Sárga rombusz figyelmeztető tábla kenguru sziluettel, bal oldali közlekedés.", "NZ,ZA,US", "indicator", "sign-diamond"],
  ["NZ", "language-script", 2, "Maori helynevek „Wh-” és „-nga” betűkapcsolatokkal, bal oldali közlekedés.", "AU,ZA,GB", "indicator"],
  ["FI", "road-markings", 2, "Kétirányú úton SÁRGA felezővonal, nyírfa- és fenyőerdő, finn és svéd nyelvű táblák.", "SE,EE,DK", "indicator", "road-yellow-center"]
];

/**
 * Regionális jegyek (országon belül): szöveges feleletválasztós kérdések.
 * [kulcs, ISO2, nehézség, kérdés, helyes, rossz válaszok (|-vel), magyarázat]
 */
export const REGIONAL_CLUES: [string, string, number, string, string, string, string][] = [
  ["us-tx-fm", "US", 2, "Egy útjelző táblán „FM 1960” jelölés áll (Farm to Market út). Melyik amerikai államban jársz?", "Texas", "Kalifornia|Florida|Ohio",
    "A „Farm to Market” (FM) és „Ranch to Market” (RM) utak Texas saját úthálózatának jelölései."],
  ["us-az-saguaro", "US", 2, "Magas, oszlopszerű, karos saguaro kaktuszok szegélyezik az utat. Melyik amerikai állam a legvalószínűbb?", "Arizona", "Florida|Maine|Oregon",
    "A saguaro a Szonora-sivatag jellegzetes növénye; az USA-ban szinte csak Arizona déli részén (és egy kis kaliforniai sávban) nő."],
  ["us-pa-keystone", "US", 3, "Az állami út számozása zárókő (keystone) alakú pajzsban látható. Melyik államban vagy?", "Pennsylvania", "Texas|Kansas|Oregon",
    "Pennsylvania becenevéből („Keystone State”) ered a zárókő alakú útszámpajzs."],
  ["ca-qc-arret", "CA", 1, "Kanadában egy stoptáblán „ARRÊT” felirat áll, a többi tábla is franciául szól. Melyik tartományban vagy?", "Québec", "Ontario|Brit Columbia|Alberta",
    "Québec hivatalos nyelve a francia, ezért ott a stoptáblákon ARRÊT (néha ARRÊT/STOP) olvasható."],
  ["br-araucaria", "BR", 3, "Brazíliában ernyős koronájú araukária-fenyők állnak a domboldalon. Melyik állam a legvalószínűbb?", "Paraná", "Amazonas|Bahia|Pará",
    "Az araukária (Paraná-fenyő) Dél-Brazília hűvösebb fennsíkjainak fája: Paraná, Santa Catarina és Rio Grande do Sul."],
  ["es-ca-carrer", "ES", 2, "Spanyolországban az utcanévtáblákon „Carrer de …” áll. Melyik autonóm közösségben vagy?", "Katalónia", "Andalúzia|Madrid|Galícia",
    "A „carrer” katalánul utcát jelent; Katalóniában (és a Baleári-szigeteken, Valenciában) használják."],
  ["es-pv-kalea", "ES", 2, "Az utcanévtáblán „… kalea” felirat látható. Melyik spanyol régióban jársz?", "Baszkföld", "Katalónia|Andalúzia|Kasztília és León",
    "A „kalea” baszkul utcát jelent; Baszkföldön és Navarra északi részén kétnyelvűek a táblák."],
  ["it-bz", "IT", 2, "Olaszországban a táblák kétnyelvűek: német és olasz. Melyik régióban vagy?", "Trentino-Dél-Tirol", "Szicília|Lazio|Toszkána",
    "Dél-Tirolban (Bolzano autonóm megye) a német és az olasz egyaránt hivatalos nyelv."],
  ["be-flanders", "BE", 1, "Belgiumban minden tábla hollandul szól (pl. „Uitrit”). Melyik országrészben vagy?", "Flandria", "Vallónia|Luxembourg tartomány|Liège tartomány",
    "Flandria hivatalos nyelve a holland; Vallóniában franciául (keleten részben németül) írnak."],
  ["ch-ti", "CH", 2, "Svájcban a táblák és üzletfeliratok olaszul szólnak, pálmafák is látszanak. Melyik kantonban vagy?", "Ticino", "Zürich|Bern|Genf",
    "Ticino Svájc olasz nyelvű kantonja, a mediterrán hatású éghajlat miatt pálmák is nőnek."],
  ["gb-wales", "GB", 1, "Az Egyesült Királyságban az úttesten „ARAF – SLOW” felirat áll. Melyik országrészben vagy?", "Wales", "Skócia|Anglia|Észak-Írország",
    "Az „araf” walesiül lassút jelent; Walesben a táblák és útfeliratok kétnyelvűek."],
  ["gb-scotland", "GB", 2, "A táblákon angol mellett skót gael nyelvű helynevek is állnak, a táj kopár hegyvidék. Melyik országrész?", "Skócia", "Wales|Anglia|Észak-Írország",
    "A skót gael kétnyelvű táblák főleg a Felföldön és a Hebridákon jellemzők."],
  ["jp-hokkaido", "JP", 3, "Japánban az út szélei fölött lefelé mutató piros-fehér nyilak jelzik az útpadkát (hó esetére). Melyik régióban vagy a legvalószínűbben?", "Hokkaidó", "Okinava|Kjúsú|Sikoku",
    "A havas utakon az útszél jelzésére használt lefelé mutató nyilak Hokkaidón a legjellemzőbbek (Észak-Honsúban is előfordulnak)."]
];

const SLUG: Record<string, string> = { US: "united-states", GB: "united-kingdom", KR: "south-korea", CZ: "czechia", RU: "russia", TW: "taiwan", HK: "hong-kong", NL: "netherlands", AE: "united-arab-emirates", ZA: "south-africa", NZ: "new-zealand", DO: "dominican-republic", CR: "costa-rica", PR: "puerto-rico", LK: "sri-lanka" };
/** Plonkit országútmutató (további olvasnivaló). */
export const plonkitUrl = (iso2: string, en: string) => `https://www.plonkit.net/${SLUG[iso2] ?? en.toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "").replace(/[^a-z]+/g, "-").replace(/^-|-$/g, "")}`;
