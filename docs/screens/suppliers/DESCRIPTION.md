# Suppliers Screen

## Window Chrome & Header

* **Title Bar:** Displays the application icon and standard window controls (minimize, maximize, close).

* **Header Banner:** Displays a portrait/user icon, hardcoded organization branding (`Z.A. FRUIT` and site/location label such as `Caric`), screen title (`Dobavljači`), and top-right action buttons:

  * `Kartica`

  * `Ugovor`

  * `Štampaj`

  * `Nazad`

## Footer & Metadata

* **Vendor Attribution:** Displays the vendor copyright credit (`Copyright R-Soft`) in the bottom-left corner.

* **Build / Version Indicator:** Dynamically reflects the running application version (shown as `Version 2.3.94.1` in the screenshot) rather than a hardcoded string.

## Supplier Form Panel

* `Sifra dob` input field

* `Ime` input field

* `Adresa` input field

* `Mesto` input field

* `Telefon` input field

* `Maticni broj` input field

* `Resenje` input field

* `Tekuci racun` input field

* `PIB` input field

* `BPG` input field

## Action Buttons

* `Novi`

* `Snimi`

* `Briši`

## Suppliers Grid

* Columns (with search/filter icons in headers):

  * `Šifra`

  * `IME`

  * `Adresa`

  * `Mesto`

  * `Telefon`

  * `Tekući račun`

  * `BPG`

  * `PIB`

  * `Broj rešenja`

  * `Matični broj`

  * `Sabirno mesto`

  * Grid tool icon on the right header edge.

  * Sorting & Interaction:

  * Clicking a column header sorts the table by that column (toggling ascending/descending order on repeated clicks).

  * Clicking a row selects that supplier and populates the Supplier Form Panel for viewing or editing.

* **Context Menu (Right-Click on Grid):**

  * `Cut`

  * `Copy row`

  * `Copy All`

  * `Paste`

  * `Export table to Excel...`

  * `Export table to Word...`

  * `Export table to XML...`

  * `Select columns...` (has submenu)

  * `Print...`

  * `Charts...`

  * `Background color` (has submenu)

## Generated Documents & Printouts

* **Supplier ID Cards (`RPT_Kartica`):** Printable multi-card sheet displaying `Z.A. FRUIT d.o.o.` watermark/branding, barcode, `ID`, `Matični`, `Resenj`, `Tekući`, supplier name, location/address, and `Šifra`.

* **Procurement Contract (`UGOVOR O KUPOPRODAJI VOĆA`):** Printable contract document populated with date, procurement location, supplier details (`Prodavac`), hardcoded company details (`Z.A. FRUIT d.o.o.`, `14000 Valjevo`, `Branka Miljkovica 8/A`), contract terms (`1. PREDMET UGOVORA` through `7. TRAJANJE I RASKID UGOVORA, REŠAVANJE SPOROVA I OSTALO`), and signature blocks (`Za kupca`, `M.P.`, `Za prodavca`).

* **Suppliers Table Export / Printout (`Dobavljači`):** Table view listing supplier fields (`Šifra`, `Ime i prezime`, `Adresa`, `Mesto`, `Telefon`, `Broj rešenja`, `Tekući račun`, `Matični broj`, `Sabirno mesto`).