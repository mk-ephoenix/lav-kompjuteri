import type { ReactNode } from 'react'
import { useCompany } from '../hooks/useCompany'
import { formatDecimal, parseDecimal } from '../utils/formatNumber'
import { Article, ContractFrame, Signatures } from './service-contract/ContractPaper'
import { useContractFields } from './service-contract/useContractFields'
import { SAMPLE_PURCHASE_CONTRACT, TABLE_ROWS, type PurchaseContractField } from './purchase-contract/sampleData'
import './PurchaseContractScreen.css'

// Spec: docs/screens/purchase-contract/DESCRIPTION.md and the screenshot next to it
// (old report RPT_Ugovor_otkup, two pages). Not the "Ugovor o kupoprodaji
// voća" printed from Dobavljači (components/PurchaseContract.tsx): this one
// is with a company that buys up fruit for Z.A. FRUIT (otkupljivač).
// UI preview: the blanks and table cells can be typed into; Štampaj prints
// the pages as filled in. Obvious typing errors of the original are corrected.

/**
 * A crate price as the contract writes it: "300", or "300.50" with decimals;
 * `fallback` (the setting's default) when it was never saved.
 */
function cratePrice(stored: string, fallback: string): string {
  const value = parseDecimal(stored) ?? parseDecimal(fallback) ?? 0
  return Number.isInteger(value) ? String(value) : formatDecimal(value)
}

export function PurchaseContractScreen({ onBack }: { onBack: () => void }) {
  const company = useCompany()
  const blank = useContractFields<PurchaseContractField>(SAMPLE_PURCHASE_CONTRACT)

  const table = (headers: [string, string], cell: (n: (typeof TABLE_ROWS)[number]) => [ReactNode, ReactNode]) => (
    <table className="contract-paper__table purchase-contract__table">
      <thead>
        <tr>
          <th>{headers[0]}</th>
          <th>{headers[1]}</th>
        </tr>
      </thead>
      <tbody>
        {TABLE_ROWS.map((n) => {
          const [a, b] = cell(n)
          return (
            <tr key={n}>
              <td>{a}</td>
              <td>{b}</td>
            </tr>
          )
        })}
      </tbody>
    </table>
  )

  return (
    <ContractFrame title="Ugovor o otkupu" onBack={onBack}>
      <article className="contract-paper__page purchase-contract" aria-label="Ugovor o otkupu, strana 1">
        <h2 className="purchase-contract__title">
          Ugovor o otkupu broj: {blank('number', 6, 'Broj ugovora')}
        </h2>

        <p>
          Zaključen dana {blank('date', 6, 'Datum zaključenja')} godine u {blank('place', 6, 'Mesto zaključenja')}{' '}
          između
        </p>
        <p>
          1. {company.name}, {company.address}, {company.street} koga zastupa {company.director} kao direktor, sa
          jedne strane i
        </p>

        <div className="purchase-contract__party">
          <span>2. Preduzeće</span>
          {blank('company', 22, 'Preduzeće')}
          <span>Mesto</span>
          {blank('city', 22, 'Mesto')}
          <span>Adresa</span>
          {blank('address', 22, 'Adresa')}
          <span>PIB</span>
          {blank('taxId', 22, 'PIB')}
          <span>koga zastupa</span>
          {blank('representative', 22, 'Koga zastupa')}
        </div>

        <Article title="Član 1">
          <p>Predmet ovog Ugovora je otkup sledećih kultura i to:</p>
          {table(['Kultura', 'Orijentaciona količina'], (n) => [
            blank(`crop${n}` as const, 12, `Kultura ${n}`),
            blank(`quantity${n}` as const, 8, `Orijentaciona količina ${n}`),
          ])}
        </Article>
        <Article title="Član 2">
          <p>
            Kvantitativni i kvalitativni prijem svežeg voća se vrši u {company.name} {company.address} u momentu
            predaje robe, a na osnovu Specifikacije kvaliteta za sveže voće koja je data kao prilog ovog ugovora. Voće
            koje ne odgovara specifikaciji kvaliteta ne može biti preuzeto.
          </p>
        </Article>
        <Article title="Član 3">
          <p>
            Otkupljivač je obavezan da organizuje transport ugovorenih proizvoda do dogovorenog mesta za preuzimanje
            a na osnovu uputstava {company.name}
          </p>
        </Article>
        <Article title="Član 4">
          <p>
            Prilikom preuzimanja ambalaže otkupljivač se obavezuje da izvrši kvalitativni i kvantitativni prijem.
            Proizvođač je dužan da vrati ispravnu ambalažu. Nedostajuću ambalažu nakon izvršenog konačnog obračuna
            proizvođač je dužan da plati {company.name} po ceni od {cratePrice(company.cratePrice1, '300')} dinara
            za gajbu za malinu i {cratePrice(company.cratePrice2, '500')} dinara za gajbu za višnju.
          </p>
        </Article>
        <Article title="Član 5">
          <p>
            Cena preuzetog voća konačnog obračuna je dnevna otkupna cena fco {company.name}. Za svaku isporuku
            otkupljivač će dobiti urednu prijemnicu koja sadrži sve potrebne podatke o vrsti, kvalitetu i količini
            predate robe. Konačni obračun će biti izvršen najkasnije u roku od 30 dana od isteka zadnjeg dana za
            predaju voća.
          </p>
        </Article>
      </article>

      <article className="contract-paper__page purchase-contract" aria-label="Ugovor o otkupu, strana 2">
        <Article title="Član 6">
          <p>
            Obaveza {company.name} je da pre početka berbe obezbedi dogovoreni broj gajbica za jagodičasto voće, a
            obaveza otkupljivača je da težina gajbice sa voćem ne prelazi težinu iz specifikacije kvaliteta.
            Dozvoljena maksimalna tolerancija je do +5%.
          </p>
          <p>U slučaju da gajbice sa voćem prelaze ugovorenu težinu sveže voće se neće računati kao I klasa.</p>
        </Article>
        <Article title="Član 7">
          <p>Nadoknada za otkup je utvrđena kao nadoknada po količini za svaku predatu vrstu voća i iznosi:</p>
          {table(['Kultura', 'Nadoknada po kg.'], (n) => [
            blank(`feeCrop${n}` as const, 12, `Kultura ${n}, nadoknada`),
            blank(`fee${n}` as const, 7, `Nadoknada po kg ${n}`),
          ])}
          <p className="purchase-contract__plain">
            Aneksom ovog Ugovora, pred početak sezone, biće regulisana visina naknade za ugovorene vrste voća
          </p>
        </Article>
        <Article title="Član 8">
          <p>
            Garancija plaćanja za preuzete gajbe i eventualni avans za voće će biti solo menica bez protesta uz
            menično ovlašćenje. Solo menica može biti upotrebljena od strane preduzeća {company.name} bez ikakvih
            prethodnih saglasnosti otkupljivača.
          </p>
        </Article>
        <Article title="Član 9">
          <p>Sve eventualne izmene ovog ugovora moraju biti regulisane posebnim aneksom.</p>
        </Article>
        <Article title="Član 10">
          <p>
            Sve probleme koji nastanu u vezi realizacije ovog Ugovora partneri će nastojati da reše dogovorom. U
            slučaju da dođe do sudskog spora, partneri priznaju nadležnost Suda u Beogradu.
          </p>
        </Article>
        <Article title="Član 11">
          <p>
            Ovaj Ugovor je rađen u 4 (četiri) istovetna primerka, od kojih svakoj ugovorenoj strani pripada po dva.
          </p>
        </Article>
        <p className="purchase-contract__plain purchase-contract__annex">Prilog: Specifikacija kvaliteta svežeg voća</p>

        <Signatures
          left={
            <>
              {blank('signature', 12, 'Potpisnik za otkupljivača')}
              <span className="contract-paper__sign-line" />
            </>
          }
          right={
            <>
              <p>{company.name}</p>
              <p>{company.director}</p>
              <span className="contract-paper__sign-line" />
            </>
          }
        />
      </article>
    </ContractFrame>
  )
}
