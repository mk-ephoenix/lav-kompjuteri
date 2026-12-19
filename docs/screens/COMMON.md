# Common Screen Rules

What every **module screen** has in common (a screen opened from the home screen to work on one kind of record, e.g. `Dobavljači`, `Ambalaža`). The home screen is not a module screen; only [Navigation](#navigation) applies to it.

A screen's `DESCRIPTION.md` starts with "Uses COMMON.md" and then describes only what is specific to it. Code: the shared parts live in `frontend/src/components/ScreenChrome.tsx` (+ `.css`; header, toolbar, action buttons, status line, grid area, footer, print styles), `frontend/src/components/DataGrid.tsx` (+ `.css`), `frontend/src/hooks/useRecordList.ts` (loading, selecting, `Novi` / `Snimi` / `Briši`, messages) and `frontend/src/hooks/usePrintJob.ts` (printing instead of the screen).

## How COMMON and a screen's description work together

* **The description is silent** about something → this file applies.
* **The description lists it under `## Overrides of COMMON`** → the description wins, for that screen only. Every override names the COMMON rule it replaces.
* **The description says something different without listing it as an override** → that's a contradiction, not an override. Don't guess: ask which one is right, then fix the description (`/update-description`) or this file.
* **Something appears in two or more descriptions** → it belongs here. `/update-description` moves it here on its own and leaves a reference plus the screen's own values in each description; only when the screens describe it differently, or moving it would change what a screen does, the user is asked first. (`/sync-common` audits all descriptions at once.)
* **Claude would recommend something different from what a description or this file says** (a better layout, another behavior, leaving something out) → ask before building, don't silently follow it or silently deviate.

**How to ask** (for contradictions, recommendations against the spec, and real gaps): before writing code, one question per decision, each naming the screen and the rule. Give the options side by side: what the description says, what COMMON says or what Claude recommends, with the recommended one first and a one-line reason, and what changes for the user with each. The answer goes into the description (or this file) so the question isn't asked again. Small details with an obvious default are not asked; they are listed in the report at the end.
* Placeholders below: `<Thing>` is the screen's record name in Serbian, in the form the sentence needs (`Dobavljač` / `dobavljača`, `Ambalaža` / `ambalažu`); `<code>` is the record's code or ID; `<Name>` its name.

## Navigation

* Each screen has an English id (e.g. `suppliers`, `packaging`). The route is `#/<id>`; the home screen is route `''`.
* The home tile and menu item with that id open the screen (`SCREEN_ROUTES` in `App.tsx`).
* `Nazad` returns to the home screen.

## Window

* One desktop window titled `Lav Kompjuteri` with the standard minimize / maximize / close. Screens have no title bar of their own.
* The page fills the window height; the grid takes the height that is left.
* **Small windows: scroll, never squeeze.** Fields, text boxes, framed boxes and buttons keep their own size in any window size, so nothing becomes too small to read. When a panel doesn't fit, that panel (or the page) gets a scrollbar instead. Only grids give up height, down to a minimum, because their rows scroll anyway. (In CSS: the parts of a flex column panel are `flex: none`; the panel has `overflow: auto`.)
* **Closing the app** (the window's X, Alt+F4, the taskbar, the home screen's `KRAJ`) first asks, in a Windows message box titled `Lav Kompjuteri`: `Zatvoriti program?` with Yes / No (`No` is the default, so Enter keeps the app open). The buttons are labelled in the language of Windows.
* **While the print preview is open** (it is drawn inside the window, so the window's X looks like it closes only the preview) the question is: `Otvoren je pregled štampe. Ovo zatvara ceo program, ne samo štampu.`, an empty line, then `Zatvoriti program?`

## Header Banner

* Light yellow gradient strip.
* Left: a screen icon (emoji or small drawing), then the company's short name (`Kratak naziv`, e.g. `Z.A. FRUIT`) in red italic with its site label (`Lokacija`, e.g. `Caric`) underneath.
* **Company details** everywhere (header, home screen, printouts, contracts) come from `Podaci o firmi` (docs/screens/company, `hooks/useCompany.ts`); a description that shows `Z.A. FRUIT d.o.o.`, `14000 Valjevo` and so on means those fields, with the sample company's values.
* Then the screen title, large (e.g. `Dobavljači`).
* Right: the toolbar, on the same row as the title. Each button is a large icon with a bold label beside it, in two lines: the first word, then the rest (`Štampaj` / `prijemni list`); a one-word label (`Nazad`) is one line. Disabled buttons are faded. The last button is always `Nazad` (red back arrow).
* A toolbar button that opens a menu shows it under the button; clicking the button again, Escape or a click outside closes it.
* `Štampaj` (printer icon), when the screen has it, is disabled until the list has loaded.

## Footer

* Bottom-left: `Copyright R-Soft`. Bottom-right: `Version <version>`.
* The version is the running app's (`wails.json` → `info.productVersion`, binding `Version`, hook `hooks/useAppVersion.ts`); empty until it has loaded.

## Tabs

* A screen with several parts has tabs under the header, as in the old app: grey tabs, the active one green; the first one opens with the screen. Each tab keeps its own status message. Built with `components/ScreenTabs`. A description lists its tabs and which opens first.

## Form Panel

* A rounded light panel with the record's fields: label left of each input.
* Labels are written exactly as in the old app, which often means without diacritics (`Tezina`, `Maticni broj`).
* Every text input has a maximum length (given per field in the description) and no browser autocomplete.
* Spaces at the start and end of text fields are removed when saving.
* Below 900 px window width the panel stacks into one column.
* **Dates:** every date field in the app is `components/DateField.tsx` (never a bare `<input type="date">`). It works like the browser's date field, in three parts `dd.mm.gggg`, plus a `📅` button (tooltip `Kalendar`) for the calendar. Clicking selects the part under the pointer (focus starts on the day); digits overwrite the selected part and jump on when it is full (two digits, or a day 4–9 / month 2–9 after one), so `17122026` fills `17.12.2026`; the year takes four digits. `.` `/` `-` or → go to the next part, ← back; ↑ / ↓ change the part; Backspace / Delete empty it (Backspace on an empty part goes back). A pasted `17.12.2026`, `17122026` or `2026-12-17` fills all parts. The browser's own date input is only used for the calendar, because in WebView2 typing into it lost digits (the year's first digit overwrote the month).
* **Date range** (`Od datuma` / `Do datuma`, e.g. a printout's or a report's period): starts at 1 January of the current year and today. When `Od` is after `Do`, the button that uses the period (`Štampaj`, `Prikaži`, `Stampa`) shows `Datum od ne može biti posle datuma do.` and does nothing else.
* **Proposed number:** a new record's number or code field (`Broj …`, `Šifra`) is proposed as the highest number in use + 1 (`1` when there are none), selected so typing replaces it, and stays editable. It must be unique unless the description says otherwise; the duplicate message is `<Thing> sa brojem … već postoji.` The description says which part counts (e.g. the digits before a `/`, or after a prefix).
* **Money:** every money field (prices, amounts, `Zaduzenje` / `Razduzenje`) has two decimals and starts at `0.00` in a new record. It is right-aligned. Entering it (click or Tab) selects its whole text, so typing replaces `0.00`. When the cursor leaves it, or on Enter, the typed value is rewritten with two decimals and no thousands separator (`22` → `22.00`, `1200,5` → `1200.50`, empty → `0.00`); text that isn't a number stays as typed so `Snimi` can report it. Built with `TextField`'s `amount` prop (spread `amountInputHandlers` from `utils/amountInput.ts` on a plain input). Grids and printouts show money as `1,200.00`.
* **Values from another list** (a dropdown such as `Sabirno mesto`, or a lookup field): while that list loads the field shows `Učitavanje…`; if it can't be loaded, the list's load error (given in the description) is shown at the field in red with a `Pokušaj ponovo` button, the field keeps its stored value and its 🔍 is disabled. A form loaded on its own (a screen with one record) does the same above its fields.
* A checkbox sits in a thin framed box. Fields come from `components/FormFields.tsx` (`TextField`, `CheckField`, `LookupButton`); numbers are right-aligned.
* **Compact:** the panel is as wide as its fields need (long text fields such as `Naziv` get a sensible fixed width, not the whole window) and centered above the grid; the action buttons are centered under it.
* **Centered column** (when the description asks for it, e.g. `Layout: centered column, 740 px`): the action buttons, the filter bar and the grid sit in one centered column of that width (narrower in a narrower window), with the compact form panel centered above, for screens with a small table. The grid's fill column stretches to the column's width.

## Filter Bar

* Some screens have radio buttons in a framed bar above the grid (below the action buttons, if the screen has them), as wide as its options (about 32 px between them) and centered above the grid (e.g. `Sve` / `Gajbe` / `Ambalaža zamrznute robe`). The first option shows everything and is selected at start; the others show the rows matching a yes/no field, or a value picked in a control next to the option (e.g. a year dropdown after `Isplate u godini:`; picking a value selects that option). The description lists the options and their rules.
* They decide which rows the grid shows and what `Štampaj` prints (see Printing). Column searches combine with them.
* Code: `FilterBar` (`components/FilterBar.tsx`).

## Action Buttons (`Novi` / `Snimi` / `Briši`)

* Three buttons: `Novi` (page icon), `Snimi` (green round checkmark), `Briši` (red X). Centered under the form panel; the status message appears to the right of `Briši` without moving them.
* All three are disabled while the list loads and while a save or delete is running.
* **`Novi`** clears the form for a new record and puts the cursor in the first field.
* **`Snimi`** saves the form; Enter in a form field does the same. Creates a new record after `Novi`, otherwise updates the record loaded into the form. It first checks the fields in the order the description gives, showing the first problem. On success: `<Thing> je sačuvan.` / `<Thing> je sačuvana.`; the saved record stays in the form and selected in the grid.
* **`Briši`** deletes the record loaded into the form, after the confirmation `Obrisati <thing> <code> <Name>?` (OK / Cancel). Nothing loaded: `Izaberite <thing> u tabeli.` On success: `<Thing> je obrisan.` / `<Thing> je obrisana.` and the form is cleared.
* Errors the user can't fix are shown as `Čuvanje nije uspelo.` / `Brisanje nije uspelo.`; a record that no longer exists gives `<Thing> sa <šifrom|ID> <code> ne postoji.`
* **Status message:** green for success, red for errors; it is replaced by the next action and cleared when another record is loaded or `Novi` is pressed.

## Selecting a Record

* Clicking a grid row, or moving with ↑ / ↓ / Home / End while the grid has focus, loads that record into the form (and highlights the row).
* Clicks are ignored while a save or delete runs.
* Unsaved changes in the form are discarded without asking when another row is loaded.

## Grid

Every table on a module screen is a `DataGrid` (`components/DataGrid.tsx`), never a plain `<table>`, so every table has everything below: the right-click menu, `⧉`, sorting and search. A screen adds what is its own through `DataGrid` props (e.g. checkbox columns, `render`), not by building another table. Printouts are not grids; they use `PrintedList`.

Look: thin frame, green gradient header row, white / light yellow striped rows, the selected row in grey-pink.

* **Main and detail grids:** a grid whose rows belong to a record chosen first somewhere else on the screen (the items of the note selected in another grid, or of the open record) is a *detail* grid: its header row is **red** instead of green (`DataGrid` prop `detail`), as in the old app, so the main table stands out. Everything else is the same. A description names its detail grids.
* **Results grids:** a read-only grid that shows the result of a button (`Prikaži`, `Sledi`) run on the fields above it, or the list of saved documents on a `Pregled <document>` tab (`Pregled računa`, `Pregled otpremnice`), has a **dark** header (black-grey, white labels; `DataGrid` prop `dark`), as in the old app. A results grid whose rows belong to a record chosen elsewhere is dark too, not red. A description names its results grids; a dark grid that isn't one is an override.
* **Totals row:** a grid can have a fixed row under its rows (`DataGrid` prop `totals`), e.g. `UKUPNO` in the first columns and the sum of `Iznos` under that column, as in the old app. It sums the rows shown after the column searches, keeps the column widths, follows sideways scrolling and doesn't scroll with the rows. A description names its totals.

* **Row groups:** a grid can group its rows (`DataGrid` prop `groupBy`), e.g. by supplier as in the old app: above each group a full-width heading row with a `−` / `+` button (keyboard: Tab to it, Enter or Space; `aria-expanded`) and the group's label; `−` collapses the group (its rows are hidden), `+` expands it again. Groups start expanded unless the description says otherwise and keep the order of their first row; sorting by a column sorts inside each group; column searches filter the rows and hide groups left empty; ↑ / ↓ skip collapsed rows. Collapsing only hides rows: the totals row, `Copy All`, the exports and `Print...` still take every row the searches leave, grouped. `Copy All`, Excel and Word put a heading line (the label in the first cell) above each group's rows; XML gives each row a first element `group` with the label. A description names its groups and their heading.

* **Columns** have fixed widths, given per column in the description. A column described as "fills" has no fixed width and takes the leftover width, so there is no empty space after the last column.
* **Header labels** are centered and wrap onto a second line at spaces when they don't fit (a third line would be cut off); the sort mark ▲ / ▼ goes onto the next line when it doesn't fit beside the label. Column widths leave room for the label on at most two lines next to its 🔍, with the sort mark. When a label still doesn't fit on two lines (e.g. a header taken from the data, such as a fruit name), the grid widens its column by up to 30 % to keep two lines; if that isn't enough, the column keeps its width and the label takes a third line (`utils/headerFit.ts`, applied by `DataGrid` to every column with a width).
* **Table options button `⧉`** (tooltip `Opcije tabele`) at the right end of the header row, directly above the rows' vertical scrollbar and as wide as it, as in the old app; opens the same menu as a right-click. The scrollbar starts below the header. When all rows fit (no scrollbar), the last column's data cells reach under the `⧉`, but its header label keeps its own width.
* **Width:** a grid with a column that fills is as wide as the window; otherwise its frame ends after the last column (and `⧉`), up to the window width.
* **Default order:** the order the screen loads its records in (given in the description) until a header is clicked.
* **Sorting:** clicking a header label sorts by that column; clicking it again reverses the order. The active column shows ▲ / ▼. Text sorts in Serbian alphabetical order, numbers inside text compare as numbers (`57` before `300084`); number columns sort by value.
* **Search:** each header has a 🔍 button that opens a search box under the label. Rows stay whose value in that column contains the typed text, ignoring capitals and Serbian diacritics (`č`/`ć` → `c`, `š` → `s`, `ž` → `z`, `đ` → `dj`). Several column searches combine. Escape or 🔍 again closes the box and clears that search.
* **Context menu** (right-click on the grid, or `⧉`):
  * `Cut` (disabled)
  * `Copy row` – the selected row, tab-separated → `Red je kopiran.`
  * `Copy All` – the rows shown, with a header line → `Tabela je kopirana.` (copying fails: `Kopiranje nije uspelo.`)
  * `Paste` (disabled)
  * `Export table to Excel...` → a Windows save dialog `Sačuvajte tabelu` (filter `Excel (*.xlsx)`, proposing `<export name>.xlsx`) and a real Excel file: one sheet named after the grid, a bold header row that stays in view, columns as wide as their text. Amounts with decimals in right-aligned columns (`1,200.50`) become numbers with thousands separators and the same decimals; every other cell stays text, whole numbers too, so codes and document numbers keep their leading zeros. Then `Tabela je sačuvana: <file name>`; nothing when cancelled; on failure `Tabelu nije moguće sačuvati. Ako je fajl otvoren u Excelu, zatvorite ga i pokušajte ponovo.`
  * `Export table to Word...` / `XML...` → files `<export name>.doc` / `.xml` (export name and XML element names given in the description)
  * `Select columns...` – submenu with a tick per column to hide / show it; the last visible column can't be hidden; a hidden column's search and sort are cleared
  * `Print...` – prints the rows the grid shows (after filters and searches) in the grid's current order, with the screen's list layout
  * `Charts...` (disabled), `Background color` (disabled)
  * Copy and export use the visible columns; checkbox columns become `Da` / `Ne`.
* **Checkbox columns** (yes/no fields) can be ticked right in the grid and **save immediately**: only that field of that row is saved (`<Thing> je sačuvan/a.`), the row is not loaded into the form; if it is the row in the form, the form's checkbox follows and other unsaved edits there are kept. If saving fails the box stays as it was and the error is shown. While a save runs, the grid's checkboxes are disabled. Centered in a column about 100–115 px wide.
* **States:** `Učitavanje…` while loading; on failure a message (`<Things> nisu učitani.` / `<Thing> nije učitana.`, given in the description) with a `Pokušaj ponovo` button; `Nema podataka.` when no row matches.

## Lookup (🔍 next to a field)

* A field whose value comes from another list (e.g. a supplier's code) has a 🔍 button after it; the value can also be typed.
* **The picked record is shown** next to or under the field as soon as the code matches (at least its name; the description says what else and where). A code that matches nothing shows `Nema <thing> sa tom šifrom.` in red italic (the same red as error messages), so it stands out; an empty field (or `0` where 0 means none) shows nothing.
* 🔍 opens the list over the screen, looking like a small module screen: header with the list's icon, title and `Nazad` (no company name, smaller title), then a grid (a `DataGrid`, so sorting, search and the right-click menu work), and the hint `Dvoklik ili Enter bira red.`
* Click selects a row; double-click or Enter picks it, fills the field and closes the list. `Nazad` or Escape closes it without picking.
* **Width:** the list is as wide as its grid's columns (at least 460 px, at most the window), so there is no wide half-empty column. A lookup's columns all have fixed widths; none fills.
* Code: `LookupDialog` (`components/LookupDialog.tsx`); the grid's `onActivate` handles double-click / Enter.

## Import (`Uvoz <things>`)

* A screen that can add many records from a table has a button `Uvoz <things>` (📥, after `Briši`). It opens the dialog `Uvoz <things>` over the screen. Code: `components/ImportDialog.tsx` (the screen passes its fields, the row check and the save); files are read in Go (`OpenImportFile`, `ParseImportText`).
* **Source:** `Otvori fajl…` (Windows open dialog `Izaberite tabelu`, filter `Tabele (*.xlsx, *.csv, *.txt)`; shows the file name) or a text area `Nalepite tabelu ovde (Ctrl+V)`. Hint: `Excel (.xlsx), .csv i .txt; stari .xls sačuvajte kao .xlsx ili nalepite.` Pasted tab-separated text (Excel, LibreOffice, Word, web pages); `.csv` / `.txt` (separator `;`, tab or `,`, whichever is most common in the first line; UTF-8 or Windows-1250); `.xlsx` (first sheet, values as Excel shows them). Old `.xls` / `.ods` are refused. Errors: `Format fajla nije podržan. Sačuvajte ga kao .xlsx ili .csv, ili nalepite tabelu.` / `Fajl nije moguće pročitati.` / `Tabela nema redova.`
* **Columns:** the first row is the header. Each column gets a dropdown of the screen's fields or `Preskoči`, matched by the header name (and the other names the description lists) ignoring capitals, diacritics, spaces and punctuation. Choosing a field for one column frees it from any other. Missing required columns: `Izaberite kolonu za: <fields>.`
* **Values:** codes formatted by Excel (`2,855`) are read as `2855`. Text is imported whole.
* **Preview:** a grid with `Red` (the row number in the file, header = 1), the matched fields and `Greška` in red (the row errors the description lists, in its order); `Isto kao red <n>.` marks a row that repeats an earlier one of the same file (the later one is skipped), and a record already saved is skipped, never overwritten. Status `Ispravnih redova: N, sa greškom: M.` The preview grid's `Print...` prints it as a list titled `Uvoz <things>`; its export name is `uvoz` (XML `import` / `row`).
* **`Uvezi`** saves all valid rows in one transaction (all or nothing); rows with errors are skipped. Then the count with Serbian plural forms, e.g. `Uvezena 1 isplata.`, `Uvezene 42 isplate, 3 reda preskočena.`, `Uvezeno 5 isplata, 1 red preskočen.` (the skipped part is left out when 0). A save error names the file row: `Red n: …`. `Otkaži` closes.

## Moving Rows Between Two Grids (`Dodaj` / `Skini`)

* When a screen puts rows of one grid onto the record in its form (e.g. pallets onto a freezing, receipt-note items onto a pallet sheet), two arrow buttons sit between the grids: **`Dodaj`** (→) moves the selected row of the left / source grid onto the record, **`Skini`** (←) moves the selected row of the record's grid back.
* Each move **saves at once** (`<Thing> je dodat/a.` / `<Thing> je skinut/a.`); there is no `Snimi` for it. The row leaves one grid and appears in the other; both grids keep their sorting, searches and scroll position.
* A button is disabled until the record is saved, and until a row is selected on its side; its tooltip says why (given in the description, e.g. `Najpre snimite <thing>.`) and also shows while it is disabled. The description lists any further reason (e.g. a locked record).
* Double-click / Enter on a row does the same as the button on its side.
* Code: `components/MoveButton.tsx`; `useLoadedList`'s `update` changes the rows in place.

## Printing

* Printed with the system print dialog; only the document is printed, not the screen. A4 portrait, 12 mm margins.
* **List printout layout** (every report / izveštaj): the screen title in a rounded box, then a table with a blue header row and alternating grey / light yellow rows; columns given in the description. The table always ends with the row `*** Kraj izveštaja ***`. Documents that are not lists (cards, contracts, labels) don't have it. Code: `PrintedList` in `ScreenChrome.tsx`.
* **Company report layout** (the old `RPT_…` reports, e.g. `Finansijski izveštaj zaduženja za dan`): the company block top left (`Z.A. FRUIT d.o.o.`, activity line, `PIB:…, rešenje:…` (the company's `Rešenje` setting), street and town) over a rule, a centered bold title with an underlined subtitle (e.g. the date), a table with black borders and a grey header row (repeated on every page), an `Ukupno:` row with grey boxed totals, and a signature line with its caption in brackets (e.g. `(dokument obradio)`). Code: `CompanyReport` / `CompanyBlock` in `components/CompanyReport.tsx`. Being a report, it ends with `*** Kraj izveštaja ***` after the table unless the screen's description overrides that.
* **Company document layout** (documents for one customer or one record: `Otpremnica`, `Račun`, `Radni nalog`, `Dnevna evidencija rada hladnjače`): the company block in bold top left (name, street and town, `Telefon/fax:`, `PIB:` with `, rešenje:` on the work documents, `Delatnost:`, `Tekući račun:` where the old printout has it), a rounded `Kupac:` box top right on customer documents, bordered tables with a grey header row, signature lines with captions. A document, so no `*** Kraj izveštaja ***`. Code: `DocumentCompanyBlock`, `PartyBox`, `DocumentTop`, `SignatureLine` and the `.document*` classes in `components/DocumentHeader.tsx`; the screen's description gives the layout.
* **`Štampaj`** prints the whole list in its default order; on a screen with a filter bar, only the rows its selected option shows (column searches and sorting don't affect it). The grid's `Print...` prints what the grid shows.

## Screens Without a List

* Some module screens work on no list of records: service screens (`Rezervna kopija`, `Reindeks baza`, `Revizija`), information (`O programu`) and documents filled in on the screen (the contracts). They have the header, footer and status messages, but **no form panel, grid or `Novi` / `Snimi` / `Briši`**; the description says what they have instead (buttons, a gauge, a panel, the document). This is not an override.
* What they print is a document, so it has no `*** Kraj izveštaja ***` (see Printing).

## Data

* Records are stored in the local SQLite database through Go bindings; messages from Go that the user sees are Serbian.
* **Sample data:** `wails dev` fills an empty table with sample records (`backend/devseed_dev.go`); the installed app starts empty. Sample data never contains real people's data.

## UI Previews

* A screen whose description says **Status: UI preview** is built for looks only (branch `feature/ui-previews`): the real layout with the shared components and sample rows kept in the screen's own folder (`src/screens/<id>/sampleData.ts`, never in `src/api`), and no data from Go. Under the header it shows `Prikaz – bez funkcija` (`components/PreviewNotice`); every button that would load, save, delete or print shows `Još nije urađeno.` in the status line instead. **Except printing where the old printout is in the screen's screenshots:** that button prints the sample rows in the old layout, so the printout can be checked too (a check it needs, e.g. a period or a supplier, still runs); a grid's `Print...` and printouts without a screenshot keep `Još nije urađeno.` Tabs, selecting rows, grid sorting / search / right-click menu, dialogs opening and closing, and typing into fields work, so the screen can be looked at as it will be.
* **Progress gauges** (a run that shows its progress, e.g. a round gauge or a bar): in a preview the button runs them from 0 to 100 in about 2.5 s (straight to 100 when Windows has animations turned off), the button is disabled meanwhile, then the status line shows `Još nije urađeno.`; clicking again starts from 0. Code: `hooks/useProgressAnimation.ts`.
* Implementing a preview screen later replaces the sample rows with bindings and removes the notice and the `Status` line.

## Differences from the Old App (all module screens)

* One desktop window titled `Lav Kompjuteri` instead of a window with its own icon per screen.
* Emoji / simple drawings instead of the old bitmap icons.
* The company / site label and every company detail on printouts come from `Podaci o firmi` instead of being built into the program. The version is the new app's own (`0.1.0`), not the old `2.3.94.1`.
* Messages (validation, saved / deleted, confirmations, loading / error texts) are not in the old app's screenshots; they were written for the new app following the patterns above.
