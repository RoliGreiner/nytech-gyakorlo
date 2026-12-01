# Nyelvtechnológia alapjai – ZH2 gyakorló (Moodle-stílusú kvízoldal)

**Élő oldal:** https://roligreiner.github.io/nytech-gyakorlo/

Statikus weboldal, build lépés és szerver nélkül. A böngészőben fut, az eredményeket a `localStorage` tárolja.
Világos és sötét téma: a jobb felső gombbal váltható; alapból a rendszer beállítását követi, a választást megjegyzi.

**Adatbázis (kérdésbank):** a felső menü „Adatbázis” fülén minden kérdés böngészhető teszt indítása nélkül.
Szűrhető kategóriára, típusra, szövegre (ékezet nélkül is), a hibásan megválaszoltakra és a megjelöltekre.
Kérdésenként: kipróbálás (Ellenőrzés), „Megoldás mutatása” magyarázattal, „Újra”; vagy egyszerre minden megoldás.

## Kipróbálás a saját gépen
Nyisd meg az `index.html`-t böngészőben (dupla kattintás), vagy indíts egy helyi szervert:

```bash
cd gyakorlo_weboldal
python3 -m http.server 8000      # majd: http://localhost:8000
```

## Feltöltés GitHub Pages-re
1. Hozz létre egy új repót a GitHubon (pl. `nytech-gyakorlo`).
2. Töltsd fel ennek a mappának a **tartalmát** a repó gyökerébe (az `index.html` legyen a gyökérben).
3. A repóban: **Settings → Pages → Build and deployment → Source: Deploy from a branch → Branch: `main` / `(root)` → Save**.
4. Pár perc múlva elérhető: `https://<felhasználónév>.github.io/nytech-gyakorlo/`

Parancssorból ugyanez (ha a `gh` be van jelentkezve):

```bash
cd gyakorlo_weboldal
git init -b main && git add . && git commit -m "ZH2 gyakorló oldal"
gh repo create nytech-gyakorlo --public --source=. --push
gh api -X POST repos/{owner}/nytech-gyakorlo/pages -f "source[branch]=main" -f "source[path]=/"
```

## Felépítés
| Fájl | Tartalom |
|---|---|
| `index.html` | az oldal váza |
| `assets/moodle.css` | Moodle 4 (Boost) hangulatú stílus, világos és sötét téma (CSS-változók) |
| `assets/app.js` | kvízmotor: oldalak, javítás, kvíznavigáció, időzítő, áttekintés |
| `data/kurzus.js` | szekciók és kvízbeállítások (kérdésszám, időkorlát, visszajelzés módja) |
| `data/moodle.js` | a Moodle-exportból generált kérdések (`../forras/moodle2kviz.py`) |
| `data/uj.js` | új gyakorlókérdések témakörönként |
| `img/`, `files/` | ábrák és a ZH2-összefoglaló PDF |

## Kérdéstípusok (`data/uj.js`)
- `mc` – feleletválasztós (`c`: a helyes válaszok indexei, `m: true` = több jó válasz)
- `tf` – igaz/hamis (`c: true/false`)
- `cloze` – kitöltős; a szövegben `[[1]]`, `[[2]]`… helyőrzők, a `p` lista részei: `text`, `num`, `expr` (kifejezés is írható, pl. `32/(32+18)`), `sel` (legördülő), `multi` (jelölőnégyzetek)
- `match` – párosítós (`r`: [bal, jobb] párok, `x`: zavaró jobb oldali elemek)

Minden kérdéshez tartozhat `fb` (általános visszajelzés), ami ellenőrzés után jelenik meg.
