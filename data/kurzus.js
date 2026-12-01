// A „kurzusoldal” felépítése és a kvízek beállításai.
// forras: kérdésbankok listája ("moodle:gyakorlo", "uj:sz6" …, "*" = az összes)
// viselkedes: "azonnali" (Ellenőrzés gomb kérdésenként) vagy "halasztott" (visszajelzés csak a végén)
window.KURZUS = {
  cim: "Nyelvtechnológia alapjai",
  rovid: "NYTECH 2026/27/1 – ZH2 gyakorló",
  szekciok: [
    {
      cim: "Általános",
      leiras: "Gyakorlóoldal a 2. ZH-hoz (6–8. előadás, 9–14. gyakorlat). A válaszaid és eredményeid csak a saját böngésződben tárolódnak.",
      elemek: [
        { tip: "fajl", cim: "2. ZH összefoglaló", href: "files/ZH2_osszefoglalo.pdf", leiras: "PDF, 22 oldal" },
        { tip: "adatbazis", cim: "Kérdésbank (adatbázis)", href: "#/kerdesbank", leiras: "Az összes kérdés böngészése és szűrése megoldásokkal, teszt indítása nélkül" },
        { tip: "kviz", id: "zh2proba" },
        { tip: "kviz", id: "hibaim" },
      ],
    },
    {
      cim: "Moodle gyakorlótesztek",
      leiras: "A kurzus Moodle-oldalán található eredeti gyakorló kérdések.",
      elemek: [{ tip: "kviz", id: "moodle" }, { tip: "kviz", id: "moodle2" }],
    },
    {
      cim: "Előadások (6–8.)",
      elemek: [{ tip: "kviz", id: "sz6" }, { tip: "kviz", id: "sz7" }, { tip: "kviz", id: "sz8" }],
    },
    {
      cim: "Gyakorlatok (9–14.)",
      elemek: [{ tip: "kviz", id: "gy911" }, { tip: "kviz", id: "gy12" }, { tip: "kviz", id: "gy13" }, { tip: "kviz", id: "gy14" }],
    },
  ],
  kvizek: {
    moodle: { cim: "Gyakorlófeladatok", leiras: "A Moodle-ön található eredeti gyakorló teszt.", forras: ["moodle:gyakorlo"], viselkedes: "azonnali", oldalankent: 1,
      // a Moodle-teszt szakaszai (a 41–52. kérdés szakaszcímei a képernyőképen nem látszottak, ezek becsültek)
      szakaszok: [
        { tol: 1, cim: "Fordítómemóriák - Figyelem! Időnként lehet több jó válasz a feleletválasztós kérdéseknél" },
        { tol: 4, cim: "Szövegszinkronizálás" },
        { tol: 6, cim: "Gépi fordítás" },
        { tol: 13, cim: "Szótárak" },
        { tol: 18, cim: "Szemantika" },
        { tol: 20, cim: "Montague-nyelvtan" },
        { tol: 23, cim: "Szóbeágyazások" },
        { tol: 26, cim: "Többértelműség" },
        { tol: 29, cim: "Fogalmi reprezentációk" },
        { tol: 34, cim: "Jelentés-egyértelműsítés és ontológiák" },
        { tol: 44, cim: "Igaz vagy hamis?" },
        { tol: 52, cim: "Pontosság, fedés" },
      ] },
    moodle2: { cim: "További gyakorlófeladatok", leiras: "Kitöltős feladatok: véges átalakító, lemmák, függőségi elemzés (Moodle).", forras: ["moodle:tovabbi"], viselkedes: "azonnali", oldalankent: 1 },
    sz6: { cim: "6. Számítógépes szemantika", leiras: "Többértelműség, WSD, szemantikus hálók, WordNet, ontológiák, Montague, fogalmi gráfok, fogalmi függőség, forgatókönyvek.", forras: ["uj:sz6"], viselkedes: "azonnali", oldalankent: 5 },
    sz7: { cim: "7. Fordítástámogatás: szótárak", leiras: "Szótártípusok, szótárszerkezet, elektronikus szótárak, keresés, LMF, intelligens szótárak problémái.", forras: ["uj:sz7"], viselkedes: "azonnali", oldalankent: 5 },
    sz8: { cim: "8. Fordítómemóriák, gépi fordítás", leiras: "Szövegszinkronizáció, fordítómemória, TMX, BLEU, szabályalapú, példaalapú és statisztikai gépi fordítás.", forras: ["uj:sz8"], viselkedes: "azonnali", oldalankent: 5 },
    gy911: { cim: "9–11. gyakorlat: pontosság–fedés, kétszintes morfológia, unifikáció", leiras: "Számolós és XFST-feladatok, Levenshtein-távolság.", forras: ["uj:gy911"], viselkedes: "azonnali", oldalankent: 3 },
    gy12: { cim: "12. gyakorlat: szintaktikai elemzés, UD", leiras: "Közvetlen összetevős és függőségi elemzés, UD-címkék.", forras: ["uj:gy12"], viselkedes: "azonnali", oldalankent: 4 },
    gy13: { cim: "13. gyakorlat: szemantika és ontológiák", leiras: "ELIZA, tematikus szerepek, WSD, WordNet, SUMO/KIF, disztribúciós szemantika.", forras: ["uj:gy13"], viselkedes: "azonnali", oldalankent: 5 },
    gy14: { cim: "14. gyakorlat: szóbeágyazás, figyelem, transzformer", leiras: "word2vec, tokenizálás, önfigyelem, pozícióvektorok, maszkolás, többfejű figyelem.", forras: ["uj:gy14"], viselkedes: "azonnali", oldalankent: 5 },
    zh2proba: { cim: "ZH2 próbadolgozat", leiras: "30 véletlenszerűen választott kérdés az összes kérdésbankból, 45 perces időkorláttal. A visszajelzés csak a beküldés után jelenik meg, mint egy valódi ZH-n.", forras: ["*"], darab: 30, kever: true, idokorlat: 45, viselkedes: "halasztott", oldalankent: 5 },
    hibaim: { cim: "Hibáim gyakorlása", leiras: "Azok a kérdések, amelyeket a legutóbbi alkalommal nem teljesen jól válaszoltál meg (legfeljebb 30).", forras: ["hibak"], darab: 30, kever: true, viselkedes: "azonnali", oldalankent: 5 },
  },
};
