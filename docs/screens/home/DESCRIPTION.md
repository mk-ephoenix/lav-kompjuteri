# Home Screen

Not a module screen: of [COMMON.md](../COMMON.md) only *Navigation* applies; everything else is described here.

This file describes the screen **as it is built now** (`frontend/src/screens/HomeScreen.tsx`), detailed enough to build it again from scratch. The screenshots next to it show the old app; every place where the new screen differs from them is listed under [Differences from the Old App](#differences-from-the-old-app). Open questions are marked `TODO`.

## Navigation

* The app starts on this screen (route `''`, i.e. no `#/…` in the address).
* Every tile and menu item has an English id (listed below). Clicking it opens the screen with that route if the screen exists: today `suppliers` (`#/suppliers`) and `packaging` (`#/packaging`). All other tiles and items do nothing yet.
* `KRAJ` (the center tile and `Ostalo` → `KRAJ`, id `exit`) closes the desktop app.

## Window Chrome

* **Title Bar:** the desktop window's own title bar (title `Lav Kompjuteri`, standard minimize / maximize / close).

## Top Menu

A desktop-style menu bar across the top. Click a menu to open its dropdown; while one is open, hovering another menu switches to it. Items with a submenu show `▸` and open it on hover or click. Escape closes everything and returns focus to the menu; a click outside closes it.

| Menu | Items (label → id) |
|---|---|
| `Šifarnik` | `Ambalaza` → `packaging`, `Voće` → `fruit`, `Dobavljači` → `suppliers`, `Porezi` → `taxes` |
| `Obrada` | `Prijemni list` → `receipt-note`, `Isplate` → `payouts`, `Račun - otpremnica` → `invoice-delivery-note` |
| `Izveštaji` | `Robni izveštaj` → `goods-report`, `Finansijski izveštaj` → `financial-report`, `Kartica dobavljača` → `supplier-ledger`, `Stanje dobavljača` → `supplier-balance`, `Pregled zaduženja ambalaže` → `packaging-balance`, `Sumarni izveštaj` ▸ (submenu: `Količina otkupljenog voća` → `purchased-quantity`, `Vrednost otkupljenog voća` → `purchased-value`, `Isplaćeno do sada` → `paid-to-date`), `Količine po cenama` → `quantities-by-price` |
| `Ugovori` | `Ugovor o pružanju usluga` → `service-contract`, `Ugovor o zakupu vozila` → `vehicle-lease-contract`, `Ugovor o otkupu` → `purchase-contract` |
| `Ostalo` | `Podaci o firmi` → `company`, `Rezervna kopija` → `backup`, `O programu` → `about`, `Revizija` → `audit`, `Reindeks baza` → `reindex-database`, `KRAJ` → `exit` |

`Ambalaza` in the menu is written without `ž`, as in the old app; the tile says `Ambalaža`.

## Banner

* Dark red gradient strip under the menu.
* Left: title `Otkup voća i povrća` (large, white, with a soft shadow).
* Right: today's date as `<day> <date> <Month> <year>`, e.g. `utorak 15 Decembar 2026` (Serbian day names in lower case, month names capitalized), and a live analog clock that ticks every second.

## Main Area

Three columns: left tiles, center, right tiles. The page fills the window height and the tiles spread evenly over it; if the window is too short, the page scrolls.

All tiles are the same size (224 px wide; height and font scale with the window height, enough for a two-line label): orange gradient buttons with an icon on the left and the label.

* **Left tiles** (label → id): `Prijemni list` → `receipt-note`, `Izveštaji` → `reports`, `Isplate` → `payouts`, `Dobavljači` → `suppliers`, `Voće` → `fruit`, `Ambalaža` → `packaging`, `Otkupno mesto` → `purchase-point`, `KEP` → `kep`.
* **Right tiles**: `Formiranje paleta` → `pallet-forming`, `Zamrzavanje` → `freezing`, `Radni nalog` → `work-order`, `Paletni list (Presipanje)` → `pallet-sheet`, `Otpremnica (Lista utovara)` → `dispatch-note`, `Dnevna evidencija rada hladnjače` → `cold-storage-log`, `Sledljivost` → `traceability`, `Prenos u knjigovodstvo` → `accounting-export`.
* **Icons:** emoji or small drawn icons (gear, chart, safe, people, apple, crate, map, book; pallet, snowflake, clipboard, barcode, forklift, document, arrow ball, books).
* **Center:** a large picture that cross-fades to the next one every 5 seconds (`📋`, `🍓`, `🍎`, `🍒`, `🫐`). While the mouse is over a tile (or a tile has keyboard focus), the center shows that tile's icon large instead, with a short pop-in, and the rotation pauses. Animations are turned off when Windows asks for reduced motion.
* **`KRAJ`** tile below the picture, same size as the other tiles, no icon; closes the app.

## Company & Footer

* Below the tiles: the company's name (`Naziv firme`, e.g. `Z.A. FRUIT d.o.o.`; large, red, italic) and `Poštanski broj i mesto` (e.g. `14000 Valjevo`) under it, from `Podaci o firmi`.
* While no company name is saved (a new installation): `Unesite podatke o firmi:` and a link `Ostalo → Podaci o firmi` that opens that screen. Nothing is shown while the details are still loading.
* Footer: `Copyright Lav Kompjuteri` bottom-left, `Verzija:<version>` bottom-right, the running app's version (COMMON, Footer).

## Narrow Windows

* Up to 860 px wide: the picture goes on top, the tiles form two columns below it (left tiles, then right tiles), `KRAJ` comes last.
* Up to 520 px: one column of tiles.

## Differences from the Old App

* **Window title:** the old window was titled `Otkup` with its own icon; the new desktop window is titled `Lav Kompjuteri`.
* **Background:** the old app used a beach photo; the new one uses a warm orange gradient (no images, the app must work offline and the photo isn't ours).
* **Icons and center picture:** emoji and simple drawings instead of the old bitmaps; the center rotates through several pictures and shows the hovered tile's icon (the old app showed a clipboard or a strawberry).
* **`Sumarni izveštaj` submenu items** (`Količina otkupljenog voća`, `Vrednost otkupljenog voća`, `Isplaćeno do sada`) are not in the screenshots. TODO: confirm them against the old app.
* **Tile labels** `Paletni list (Presipanje)` and `Otpremnica (Lista utovara)` have a space before the bracket (the old app: `Otpremnica(Lista utovara)`).
* **Company name and address** come from `Podaci o firmi` (the old app had them built in).
* **Version** is the new app's own (`0.1.0`), not the old `2.3.94.1`.
