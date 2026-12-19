# Vehicle Lease Contract Screen

Status: UI preview (feature/ui-previews): layout only, sample data, no functionality; see COMMON, UI Previews.

Uses [COMMON.md](../COMMON.md): everything not described here (header, footer, action buttons, selecting, grid behavior, context menu, printing, messages) works as described there. Exceptions are listed under [Overrides of COMMON](#overrides-of-common).

Built as `frontend/src/screens/VehicleLeaseContractScreen.tsx` (+ `.css`; sample fill-ins in `screens/vehicle-lease-contract/sampleData.ts`), on the shared contract frame and page from `screens/service-contract/` (see the [service contract](../service-contract/DESCRIPTION.md#layout-all-three-contracts) for the layout of all contract screens). The screenshot shows the old report preview `RPT_Ugovor_vozilo`.

## Identity

* Id / route: `vehicle-lease-contract` / `#/vehicle-lease-contract`. Opened by the menu item `Ugovori` → `Ugovor o zakupu vozila`.
* Header icon: 📝. Title: `Ugovor o zakupu vozila`.
* Toolbar: `Štampaj` (prints the pages as typed, like the [service contract](../service-contract/DESCRIPTION.md)), `Nazad`.

## Document

Title `UGOVOR` / `O ZAKUPU VOZILA`, one page. Blanks in **bold brackets**.

* `zaključen između:` `1.` **[lessor: name, address, ID]** `(dalje: zakupodavac) i` `2.` `Z.A. FRUIT d.o.o., Branka Miljkovica 8/A` `(dalje: zakupac).`
* `Član 1.` the lessor leases the following vehicle: `vrsta:` **[ ]**, `marka:` **[ ]**, `tip:` **[ ]**, `broj šasije:` **[ ]**, `broj motora:` **[ ]**, `god.proizvodnje:` **[ ]**, `snaga motora` **[ ]**, `zapremnine cm3:` **[ ]**, `oblik karoserije:` **[ ]**, `boja:` **[ ]**, `reg.oznake:` **[ ]**, `prema saobraćajnoj dozvoli` **[ ]**.
* `Član 2.` no rent; the lessee maintains the vehicle and pays fuel, parts, insurance, registration and repairs.
* `Član 3.` the lease starts **[date]** `godine`, for **[n]** `godina`, and ends **[date]** `godina`.
* `Član 4.` care of the vehicle, return in the state received; `Član 5.` four copies, two for each party.
* `U Loznici,` **[date]** `godine.`
* Signatures: left `Zakupodavac` with **[name]** and a line; right `Za Zakupca` / `Z.A. FRUIT d.o.o.` and a line.
* Preview: the blanks start filled with an invented lessor and vehicle.

## Data & Rules

* The lessor is picked from Dobavljači with 🔍 (still editable); the vehicle is typed (no list of vehicles).
* The place is the shared `Mesto ugovora` setting (see the service contract); the old document said `Loznici` here and `Subotici` on the service contract.
* Contracts are not stored; they are only printed.

## Overrides of COMMON

* Same as the [service contract](../service-contract/DESCRIPTION.md#overrides-of-common): no form panel, grid or action buttons; the printout is a document without `*** Kraj izveštaja ***`.

## Differences from the Old App

* Shown in the app window instead of a separate report-preview window.
