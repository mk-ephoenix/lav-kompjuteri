# Company Screen

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

This file describes the screen **as it is built now** (`frontend/src/screens/CompanyScreen.tsx`). The old app had no such screen: its company details were built into the program. This one lets every client enter their own, so nothing about the company is fixed in the code.

## Identity

* Id / route: `company` / `#/company`. Opened by: home menu `Ostalo` → `Podaci o firmi`, and the link on the home screen while no company name is entered.
* Header icon: 🏢. Title: `Podaci o firmi`.
* Toolbar: `Nazad`.

## Form

One centered column, label left, field right; a grey hint under some fields. Loaded from the settings when the screen opens (`Učitavanje…`; on failure `Podaci o firmi nisu učitani.` with `Pokušaj ponovo`).

| Label | Max | Hint | Used on |
|---|---|---|---|
| `Naziv firme` | 60 | `Na dokumentima i početnom ekranu.` | home screen, company blocks of reports and documents, contracts, ID-card watermark, Otpremnica heading |
| `Kratak naziv` | 30 | `U zaglavlju ekrana.` | module screens' header (red italic) |
| `Lokacija` | 30 | `U zaglavlju ekrana, ispod kratkog naziva.` | module screens' header, under the short name |
| `Ulica i broj` | 60 | | documents, contracts, KEP |
| `Poštanski broj i mesto` | 60 | | home screen, documents, contracts, KEP |
| `Telefon/fax` | 40 | | document header (`Telefon/fax:`) |
| `Matični broj` | 13 | | Ugovor o kupoprodaji voća (Dobavljači) |
| `PIB` | 9 | | reports, documents, Ugovor o pružanju usluga, KEP |
| `Tekući račun` | 25 | | reports and documents that show it, Ugovor o pružanju usluga |
| `Delatnost` | 80 | `Šifra i naziv, npr. 1039 Ostala prerada i konzervisanje voća i povrća.` | document header (`Delatnost:`) |
| `Opis delatnosti` | 80 | `Red ispod naziva firme na izveštajima.` | company report block |
| `Direktor` | 50 | | contracts |
| `Mesto zaključenja ugovora` | 40 | `U lokativu, bez „u” (ugovor piše „u Subotici”): Subotici.` | contracts (`zaključen u …`) |
| `Voće u ugovoru o otkupu` | 60 | `Naziv i opis voća; godina berbe se dodaje.` | Ugovor o kupoprodaji voća (`Naziv i opis voća:`) |

## Action Buttons

* `Snimi` only (no list, so no `Novi` / `Briši`), centered under the fields, with the status line beside it.
* Checks: `Naziv firme` empty → `Unesite naziv firme.` Every other field may be empty; text is trimmed.
* Saved → `Podaci o firmi su sačuvani.` Every open screen and the next printout use the new details at once. A save error shows the message (`Čuvanje nije uspelo.`); fields stored before the error are kept.

## Data & Rules

* Stored in the app settings (`settings` table), one key per field: `company.name`, `company.shortName`, `company.site`, `company.street`, `company.address`, `company.phone`, `company.registrationNumber`, `company.taxId`, `company.bankAccount`, `company.activityCode`, `company.activity`, `company.director`, `company.contractPlace`, `company.contractFruit`. A key never saved is empty.
* The details are read once when the app starts (`hooks/useCompany.ts`) and shared by every screen and printout; until then, or if reading fails, they are empty.
* The company's `Rešenje` is still edited on Formiranje paleta → `Podešavanje` (`company.decisionNumber`) and printed after `PIB:` on reports and documents; the crate prices for Ugovor o otkupu (`Cena gajbe 1` / `2`) are there too. They are shared through the same `hooks/useCompany.ts`.
* Sample data (`wails dev` only): the details of Z.A. FRUIT d.o.o., Valjevo, stored once; changes made on the screen are kept. A shipped exe starts empty.

## Overrides of COMMON

* **Action buttons** (COMMON: `Novi` / `Snimi` / `Briši`): only `Snimi`, because there is one record.

## Differences from the Old App

* New screen: the old app had the company details built in.
