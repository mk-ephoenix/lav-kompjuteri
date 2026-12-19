import { useCompany } from '../hooks/useCompany'
import { Article, ContractFrame, Signatures } from './service-contract/ContractPaper'
import { useContractFields } from './service-contract/useContractFields'
import { SAMPLE_VEHICLE_LEASE, type VehicleLeaseField } from './vehicle-lease-contract/sampleData'
import './VehicleLeaseContractScreen.css'

// Spec: docs/screens/vehicle-lease-contract/DESCRIPTION.md and the screenshot next
// to it (old report RPT_Ugovor_vozilo). UI preview: the blanks can be typed
// into; Štampaj prints the pages as filled in.

export function VehicleLeaseContractScreen({ onBack }: { onBack: () => void }) {
  const company = useCompany()
  const blank = useContractFields<VehicleLeaseField>(SAMPLE_VEHICLE_LEASE)

  return (
    <ContractFrame title="Ugovor o zakupu vozila" onBack={onBack}>
      <article className="contract-paper__page" aria-label="Ugovor o zakupu vozila">
        <h2 className="contract-paper__title">
          UGOVOR
          <br />O ZAKUPU VOZILA
        </h2>

        <p>zaključen između:</p>
        <p>
          1. {blank('lessor', 34, 'Zakupodavac')}
          <br />
          (dalje: zakupodavac) i
        </p>
        <p>
          2. {company.name}, {company.street}
          <br />
          (dalje: zakupac).
        </p>

        <Article title="Član 1.">
          <p>
            Ovim Ugovorom Zakupodavac daje u zakup, odnosno na korišćenje, a Zakupac uzima u zakup, odnosno na
            korišćenje, sledeća vozila:
          </p>
          <p>
            vrsta: {blank('kind', 7, 'Vrsta vozila')}, marka: {blank('make', 7, 'Marka')}, tip:{' '}
            {blank('model', 6, 'Tip')}, broj šasije: {blank('chassisNumber', 11, 'Broj šasije')}, broj motora:{' '}
            {blank('engineNumber', 7, 'Broj motora')}, god.proizvodnje: {blank('year', 4, 'Godina proizvodnje')}, snaga
            motora {blank('enginePower', 5, 'Snaga motora')}, zapremnine cm3: {blank('displacement', 4, 'Zapremina')},
            oblik karoserije: {blank('bodyType', 6, 'Oblik karoserije')}, boja: {blank('color', 6, 'Boja')},
            reg.oznake: {blank('plate', 7, 'Registarska oznaka')}, prema saobraćajnoj dozvoli{' '}
            {blank('registration', 8, 'Saobraćajna dozvola')}.
          </p>
        </Article>
        <Article title="Član 2.">
          <p>
            Za korišćenje navedenog vozila Zakupac Zakupodavcu neće plaćati nikakvu zakupninu, ali je obavezan da
            vozilo održava u ispravnom stanju i o njemu se stara sa pažnjom dobrog domaćina.
          </p>
          <p>
            Zakupac je obavezan da plaća i sve troškove goriva, maziva, rezervne delove, potrošne delove,
            osiguranje, registraciju, popravke, kao i ostale troškove neophodne za upotrebu vozila.
          </p>
        </Article>
        <Article title="Član 3.">
          <p>
            Ugovarači su saglasni da zakup počinje da teče {blank('startDate', 6, 'Početak zakupa')} godine, da je na
            određeno vreme na period od {blank('period', 3, 'Period zakupa u godinama')} godina, odnosno zakup ističe{' '}
            {blank('endDate', 6, 'Kraj zakupa')} godina.
          </p>
        </Article>
        <Article title="Član 4.">
          <p>
            Zakupac je obavezan da se o vozilu stara sa pažnjom dobrog domaćina, da ga uredno servisira i održava, da
            uredno menja potrošne delove i da plaća sve popravke koje su neophodne dok je vozilo kod njega, a po
            isteku zakupa obavezan je da vozilo vrati u stanju u kakvom je i primljeno.
          </p>
          <p>
            Zakupac je obavezan da plaća rezervne delove, popravke, troškove goriva i maziva, a snosi i troškove
            osiguranja i registracije vozila.
          </p>
        </Article>
        <Article title="Član 5.">
          <p>Ovaj Ugovor sačinjen je u 4 (četiri) istovetna primerka, po 2 (dva) za svakog ugovorača.</p>
        </Article>

        <p className="vehicle-lease__place">
          U Loznici, {blank('signedOn', 6, 'Datum potpisivanja')} godine.
        </p>

        <Signatures
          left={
            <>
              <p>Zakupodavac</p>
              {blank('signature', 12, 'Potpisnik, zakupodavac')}
              <span className="contract-paper__sign-line" />
            </>
          }
          right={
            <>
              <p>Za Zakupca</p>
              <p>{company.name}</p>
              <span className="contract-paper__sign-line" />
            </>
          }
        />
      </article>
    </ContractFrame>
  )
}
