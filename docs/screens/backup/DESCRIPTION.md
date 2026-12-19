# Backup Screen

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

This file describes the screen **as it is built now** (`frontend/src/screens/BackupScreen.tsx`). The old app had no such screen.

## Identity

* Id / route: `backup` / `#/backup`. Opened by: home menu `Ostalo` → `Rezervna kopija`.
* Header icon: 💾. Title: `Rezervna kopija`.
* Toolbar: `Nazad` (disabled while a backup or restore runs).

## Content

One centered column, 560 px: two rows, each a large button with an explanation beside it, then the status line.

* `💾 Napravi rezervnu kopiju` – `Čuva sve podatke programa u jedan fajl (npr. na USB disk). Pravite je redovno, bar jednom nedeljno, i čuvajte je van ovog računara.`
  * Opens the Windows save dialog `Sačuvajte rezervnu kopiju` (filter `Rezervna kopija (*.db)`, proposing `LavKompjuteri-<yyyy-mm-dd>.db`). While it writes: `Pravljenje rezervne kopije…`.
  * Saved → `Rezervna kopija je sačuvana: <file name>`. Cancelled → nothing. Failed → `Rezervnu kopiju nije moguće napraviti.`
* `♻️ Vrati rezervnu kopiju` – `Zamenjuje sve sadašnje podatke podacima iz izabrane rezervne kopije. Sadašnji podaci se pre toga čuvaju kao sigurnosna kopija u folderu sa podacima programa (njenu putanju program prikaže posle vraćanja).`
  * First asks: `Svi sadašnji podaci biće zamenjeni podacima iz rezervne kopije koju izaberete. Sadašnji podaci se pre toga čuvaju kao sigurnosna kopija u folderu sa podacima programa.` / `Nastaviti?` (OK / Cancel).
  * Then the Windows open dialog `Izaberite rezervnu kopiju` (same filter). While it works: `Vraćanje rezervne kopije…`.
  * Done → the message `Podaci su vraćeni iz rezervne kopije <file name>.` / `Prethodni podaci su sačuvani u:` / `<full path of the safety copy>` / `Program se ponovo učitava.` (OK), then the app reloads on the home screen, so every screen shows the restored data.
  * Errors: `Izabrani fajl nije rezervna kopija ovog programa.` (not a database of this app, or damaged), `Rezervna kopija je napravljena novijom verzijom programa.`, `Vraćanje rezervne kopije nije uspelo.` In every error case the current data stays as it was.

## Data & Rules

* The backup is a complete, consistent copy of `app.db`, made while the app runs (SQLite `VACUUM INTO`).
* Restoring checks the chosen file first (a database of this app, not damaged, not from a newer version), copies the current data byte for byte to `app-pre-restore-<yyyy-mm-dd-hhmmss>.db` next to `app.db` (every restore keeps its own copy), then swaps the files and opens the restored database. A backup from an older version is upgraded on opening, like the app's own database after an update. If opening fails, the previous data is put back.
* Restoring also works when the app's own database can't be opened (damaged), which is when it is needed most; the screen opens as usual. With no previous database the `Prethodni podaci …` lines are left out.
* Sample data is never added to a restored database, also under `wails dev`.

## Overrides of COMMON

* **No form, grid or action buttons** (COMMON: Form Panel, Action Buttons, Grid): two service buttons only.

## Differences from the Old App

* New screen: the old app had no backup in the program.
