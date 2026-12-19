# Purchase Contract Screen

Status: UI preview (feature/ui-previews): layout only, sample data, no functionality; see COMMON, UI Previews.

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

Built as `frontend/src/screens/PurchaseContractScreen.tsx` (+ `.css`; sample fill-ins in `screens/purchase-contract/sampleData.ts`), on the shared contract frame and page from `screens/service-contract/` (see the [service contract](../service-contract/DESCRIPTION.md#layout-all-three-contracts) for the layout of all contract screens). The screenshot shows the old report preview `RPT_Ugovor_otkup` (two pages).

This is **not** the `Ugovor o kupoprodaji voća` printed from Dobavljači: they are two different kinds of contracts (confirmed by the user). The other one (`components/PurchaseContract.tsx`) has a farmer as seller. This contract is with a company (the *otkupljivač*) that buys up fruit for Z.A. FRUIT.

## Identity

* Id / route: `purchase-contract` / `#/purchase-contract`. Opened by the menu item `Ugovori` → `Ugovor o otkupu`.
* Header icon: 📝. Title: `Ugovor o otkupu`.
* Toolbar: `Štampaj` (prints the pages as typed, like the [service contract](../service-contract/DESCRIPTION.md)), `Nazad`.

## Document

Two A4 pages, serif font as in the old report. Blanks in **bold brackets**.

Page 1:

* Title `Ugovor o otkupu broj:` **[number]**.
* `Zaključen dana` **[date]** `godine u` **[place]** `između`
* `1.` `Z.A. FRUIT d.o.o., 14000 Valjevo, Branka Miljkovica 8/A koga zastupa Aleksandar Cupic kao direktor, sa jedne strane i`
* `2. Preduzeće` **[ ]**, `Mesto` **[ ]**, `Adresa` **[ ]**, `PIB` **[ ]**, `koga zastupa` **[ ]** (labels left of the blanks).
* `Član 1` – `Predmet ovog Ugovora je otkup sledećih kultura i to:` and a bordered table `Kultura` | `Orijentaciona količina`, 5 rows of blanks.
* `Član 2` reception in Valjevo by the quality specification; `Član 3` the otkupljivač organizes transport; `Član 4` crates: missing ones are paid `Cena gajbe 1` dinara (raspberry) / `Cena gajbe 2` dinara (sour cherry) per crate, from the settings (Formiranje paleta → Podešavanje; `300` / `500` if never saved; whole prices without decimals, others as `300.50`); `Član 5` price = daily purchase price, final settlement within 30 days.

Page 2:

* `Član 6` crates provided before the harvest, weight tolerance +5 %; `Član 7` – compensation per kg and a table `Kultura` | `Nadoknada po kg.`, 5 rows of blanks, then `Aneksom ovog Ugovora, pred početak sezone, biće regulisana visina naknade za ugovorene vrste voća`; `Član 8` payment guarantee by a solo promissory note; `Član 9` changes by annex; `Član 10` court in Belgrade; `Član 11` four copies.
* `Prilog: Specifikacija kvaliteta svežeg voća`.
* Signatures: left **[name]** and a line; right `Z.A. FRUIT d.o.o.` / `Aleksandar Cupic` and a line.
* Preview: the blanks start filled with an invented company and three crops.

## Data & Rules

* The company is picked from Dobavljači with 🔍 and fills `Preduzeće` / `Mesto` / `Adresa` / `PIB`; `Kultura` is picked from Voće. Both stay editable.
* Contract number: typed (contracts are not stored, so nothing is proposed).
* The crate prices (300 / 500 dinara) are the settings `Cena gajbe 1` / `2` with those defaults; the court is the shared `Nadležni sud` setting (see the service contract).
* Contracts are not stored; they are only printed.

## Overrides of COMMON

* Same as the [service contract](../service-contract/DESCRIPTION.md#overrides-of-common): no form panel, grid or action buttons; the printout is a document without `*** Kraj izveštaja ***`.

## Differences from the Old App

* Shown in the app window instead of a separate report-preview window.
* Obvious typing errors of the original are corrected, the wording is unchanged: `Poizvođač` → `Proizvođač`, `Neodstajuću` → `Nedostajuću`, `upustava` → `uputstava`, `o vrsti kvaliteti i količini` → `o vrsti, kvalitetu i količini`, `iznosio` → `iznosi`, `prepduzeća` → `preduzeća`, `predhodnih` → `prethodnih`, `anexom` → `aneksom`, `u vezo trealizacije` → `u vezi realizacije`.
