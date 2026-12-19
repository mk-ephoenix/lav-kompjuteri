import type { ReactNode } from 'react'
import type { PurchaseContractData } from '../types/printouts'
import { useCompany } from '../hooks/useCompany'
import type { Company } from '../utils/company'
import { FillIn } from './FillIn'
import './PurchaseContract.css'

// Printed purchase contract ("Ugovor o kupoprodaji voća"), text transcribed
// from the original (docs/screens/suppliers/, screenshots 161344–161359).
// Obvious typing errors of the original are corrected; the wording is unchanged.
// Variable parts come from `data`; empty values print as blank lines.

interface Clause {
  number: string
  /** One or more paragraphs. */
  text: ReactNode[]
}

interface Section {
  number: string
  title: string
  clauses: Clause[]
}

function sections(data: PurchaseContractData, company: Company): Section[] {
  const fruit = data.fruit ? (
    <>
      {data.fruit} roda <FillIn value={data.harvestYear} width={3} />.
    </>
  ) : (
    <FillIn value="" width={24} />
  )
  const companyAddress = `${company.name} ${company.address}, ${company.street}`

  return [
    {
      number: '1.',
      title: 'PREDMET UGOVORA',
      clauses: [
        {
          number: '1.1.',
          text: [
            'Predmet ovog Ugovora je kupoprodaja voća od Prodavca, za potrebe Kupca, pod uslovima i u skladu sa međusobnim obavezama koje se utvrđuju ovim Ugovorom.',
          ],
        },
        { number: '1.2.', text: [<>Naziv i opis voća: {fruit} („<b>Voće</b>“)</>] },
        { number: '1.3.', text: [<>Orijentaciona količina: <FillIn value={data.quantity} width={24} /></>] },
      ],
    },
    {
      number: '2.',
      title: 'REPROMATERIJAL',
      clauses: [
        {
          number: '2.1.',
          text: [
            <>
              Repromaterijal i to: plastične gajbice za prihvat Voća koje služe za isporuku Voća obezbeđuje
              Kupac („<b>Gajbice</b>“).
            </>,
          ],
        },
        {
          number: '2.2.',
          text: ['Prodavac preuzima gajbice sa otkupnog mesta Kupca ili sa druge adrese koju odredi Kupac.'],
        },
        {
          number: '2.3.',
          text: [
            'Prilikom preuzimanja Gajbica Prodavac se obavezuje da izvrši kvalitativni i kvantitativni prijem Gajbica koje preuzima.',
          ],
        },
        {
          number: '2.4.',
          text: [
            'Nakon završetka otkupne kampanje Voća koje je predmet ovog Ugovora Prodavac je dužan da vrati ispravne Gajbice u količini i kvalitetu u kojem ih je i preuzeo.',
          ],
        },
        {
          number: '2.5.',
          text: [
            'Za nedostajuće i oštećene Gajbice, nakon izvršenog konačnog obračuna kako je navedeno u članu 4. ovog Ugovora Prodavac je dužan da plati Kupcu iznos po jediničnoj ceni od EUR 1,50 u dinarskoj protivvrednosti po srednjem kursu NBS na dan obračuna.',
          ],
        },
        {
          number: '2.6.',
          text: [
            'Ukoliko Prodavac nije u mogućnosti da vrati nedostajuće gajbice, saglasan je da se ukupan iznos duga po tom osnovu uključi u izradu KONAČNOG OBRAČUNA.',
          ],
        },
      ],
    },
    {
      number: '3.',
      title: 'AVANS',
      clauses: [
        {
          number: '3.1.',
          text: [
            <>
              Kupac prihvata da u periodu između datuma potpisivanja ovog Ugovora i početka berbe Voća
              (orijentacioni datum 15.06.) preda/isplati Prodavcu avans za Voće u robi ili novcu („<b>Avans</b>“).
              Avanse će pratiti faktura za robu ili aneks ovom Ugovoru u slučaju isplate avansa u novcu.
            </>,
          ],
        },
        {
          number: '3.2.',
          text: [
            'Prodavac prihvata da u periodu između početka berbe (orijentacioni datum 15.06.) i završetka berbe Voća (orijentacioni datum 15.08.) izvrši povrat avansnih sredstava u Voću ili novčanim sredstvima.',
            'Ukoliko Prodavac ne vrati avans u robi ili novcu do kraja berbe, iznos duga po tom osnovu biće uključen u izradu KONAČNOG OBRAČUNA.',
          ],
        },
      ],
    },
    {
      number: '4.',
      title: 'SPECIFIKACIJA, UPUTSTVO PRODAVCA I ROK ZA PREDAJU VOĆA',
      clauses: [
        {
          number: '4.1.',
          text: [
            <>
              Model Specifikacije Kupca nalazi se u Prilogu br. 1 ovog Ugovora i čini njegov sastavni deo
              („<b>Specifikacija</b>“).
            </>,
          ],
        },
        {
          number: '4.2.',
          text: [
            <>
              Uputstvo Kupca za uzgoj Voća („<b>Uputstvo</b>“) nalazi se u Prilogu br. 2 ovog Ugovora i čini
              njegov sastavni deo.
            </>,
          ],
        },
        {
          number: '4.3.',
          text: [
            <>
              Lista dozvoljenih sredstava za zaštitu voća („<b>Lista dozvoljenih pesticida</b>“) nalazi se u
              Prilogu br. 2 ovog Ugovora i čini njegov sastavni deo.
            </>,
          ],
        },
        {
          number: '4.4.',
          text: [
            'U preduzimanju svih radnji predviđenih ovim Ugovorom, Prodavac će poštovati odredbe svih važećih propisa i standarda Republike Srbije.',
          ],
        },
      ],
    },
    {
      number: '5.',
      title: 'ISPORUKA VOĆA, UZORKOVANJE I ODGOVORNOST ZA ISPRAVNOST PROIZVODA',
      clauses: [
        {
          number: '5.1.',
          text: [
            <>
              Prodavac o svom trošku isporučuje Voće do hladnjače Kupca na adresi: {companyAddress} ili na
              otkupno mesto Kupca, a prema instrukcijama Kupca. U trenutku isporuke za isporučeno Voće dobija
              Prijemnicu Kupca („<b>Prijemnica</b>“).
            </>,
          ],
        },
        {
          number: '5.2.',
          text: [
            'Svaka Prijemnica sadrži cenu i tačnu količinu Voća koja je izmerena na vagi u hladnjači Kupca na navedenoj lokaciji isporuke.',
          ],
        },
        {
          number: '5.3.',
          text: [
            'Svaka Prijemnica sadrži opis vrste kvaliteta i to: naziv klasnog razreda u kojem je primljeno Voće svrstano. Klasni razredi su prvi, drugi i van klase.',
          ],
        },
        {
          number: '5.4.',
          text: [
            'Prodavac je obavezan da u 1 (jednu) Gajbicu sa Voćem ne pakuje težinu veću od one koja je naznačena u Specifikaciji. U slučaju da Gajbice sa voćem prelaze težinu naznačenu u Specifikaciji to sveže voće automatski prelazi u nižu klasu u skladu sa razredima koji su navedeni u prethodnom članu ovog Ugovora.',
          ],
        },
        {
          number: '5.5.',
          text: [
            'Kvantitativni i kvalitativni prijem kao i uzorkovanje Voća se vrši u hladnjači Kupca, ili na otkupnom mestu Kupca na dogovorenim lokacijama i na osnovu Specifikacije. Kupac zadržava pravo da odbije prijem Voća koje ne odgovara Specifikaciji.',
            'Ukoliko Kupac nije odbio prijem isporučenog Voća usled neslaganja isporuke sa Specifikacijom, rizik u vezi Voća prelazi na Kupca, osim rizika korišćenja nedozvoljenih pesticida ili dozvoljenih pesticida koji su u nedozvoljenim količinama pronađeni u predatom voću, koji rizici ostaju na Prodavcu. Taj i takav rizik pripada Prodavcu svih 12 meseci po isporuci robe od strane Prodavca.',
          ],
        },
        {
          number: '5.6.',
          text: [
            'Uzorkovanje predatog voća se vrši u skladu sa procedurom uzorkovanja Kupca i služi za naknadnu kontrolu koja će biti izvršena od strane akreditovane laboratorije a u slučaju da postoji sumnja na prisustvo nedozvoljenih sredstava za zaštitu ili dozvoljenih sredstava u nedozvoljenim količinama.',
          ],
        },
        {
          number: '5.7.',
          text: [
            'U slučaju nastanka štete po Kupca koja je nastala zbog upotrebe od strane Prodavca nedozvoljenih sredstava za zaštitu ili dozvoljenih sredstava u nedozvoljenim količinama, Prodavac je saglasan da svu nastalu štetu nadoknadi Kupcu.',
          ],
        },
      ],
    },
    {
      number: '6.',
      title: 'NAKNADA ZA VOĆE',
      clauses: [
        {
          number: '6.1.',
          text: [
            'Za kupljeno voće Kupac određuje cenu (CENA) po jedinici mere (kg).',
            'CENA može biti DNEVNA ili AKONTACIONA.',
            'DNEVNU CENU Kupac formira svakog dana tokom trajanja berbe Voća i nju ističe na oglasnim tablama na prijemnim mestima u svojim objektima za prijem svežeg voća. DNEVNE CENE se kao takve uključuju u izradu KONAČNOG OBRAČUNA.',
            'AKONTACIONA CENA je cena koja nije konačna sve do samog kraja berbe voća, kada Kupac proglašava KONAČNU CENU za Voće i time se takva KONAČNA cena koristi umesto AKONTACIONE CENE. KONAČNA CENA se koristi pri izradi KONAČNOG OBRAČUNA.',
          ],
        },
        {
          number: '6.2.',
          text: [
            'Obračunavanje ukupne vrednosti isporučenog Voća vrši se prema isporučenoj količini i kvalitetu isporučene robe i uključuje primenjive poreze.',
          ],
        },
        {
          number: '6.3.',
          text: [
            'Uplaćeni/predati iznos Avansa odbija se od obračunate cene Voća tokom trajanja berbe ili pri sastavljanju KONAČNOG OBRAČUNA.',
          ],
        },
        {
          number: '6.4.',
          text: [
            'Konačni obračun za Voće Kupac će isplatiti Prodavcu u roku od 15 dana od dana sačinjavanja KONAČNOG OBRAČUNA kojem prisustvuju i predstavnik Kupca i Prodavca. KONAČNI OBRAČUN će biti sačinjen u skladu sa relevantnim Prijemnicama.',
          ],
        },
      ],
    },
    {
      number: '7.',
      title: 'TRAJANJE I RASKID UGOVORA, REŠAVANJE SPOROVA I OSTALO',
      clauses: [
        { number: '7.1.', text: ['Ovaj Ugovor se zaključuje na period od 12 meseci.'] },
        {
          number: '7.2.',
          text: [
            'Ovaj Ugovor može biti raskinut obostranom saglasnošću Strana, u pisanoj formi, u bilo kom momentu. U sporazumu o raskidu Strane će urediti međusobna prava i obaveze Strana nakon raskida Ugovora.',
          ],
        },
        {
          number: '7.3.',
          text: [
            'Kupac može raskinuti ovaj Ugovor pisanom izjavom ako Prodavac bitno povredi njegove odredbe, a posebno zbog odredbi u Članu 5 vezanih za probleme sa pesticidima.',
          ],
        },
        {
          number: '7.4.',
          text: [
            'U slučaju da između Strana nastane bilo kakav spor, neslaganje ili osporeno potraživanje iz ili u vezi sa ovim Ugovorom, ili njegovom povredom, raskidom ili punovažnošću, Strane će pokušati da reše spor mirnim putem. U slučaju da Strane ne reše spor mirnim putem, spor će biti podnet na rešavanje stvarno nadležnom sudu u Beogradu, Republika Srbija.',
          ],
        },
        { number: '7.5.', text: ['Prilozi ovog Ugovora su njegov sastavni deo.'] },
        {
          number: '7.6.',
          text: [
            'Korišćenje množine će uključivati jedninu, ukoliko suprotno tumačenje ne proizilazi iz sadržaja date odredbe.',
          ],
        },
        {
          number: '7.7.',
          text: [
            'Izmene Ugovora proizvodiće dejstvo i obavezivaće Strane samo ukoliko su sačinjene u pisanoj formi i potpisane od strane ovlašćenih zastupnika svake Strane.',
          ],
        },
        {
          number: '7.8.',
          text: [
            'Ukoliko se na bilo koji način ispostavi da je neka odredba Ugovora nevažeća, ništava, protivzakonita, neizvršiva ili protivna javnom poretku, to neće uticati ni na koji način na ostale odredbe Ugovora i te ostale odredbe će ostati na snazi.',
          ],
        },
        {
          number: '7.9.',
          text: [
            'Prodavac ne može ustupiti ovaj Ugovor nekom drugom licu bez prethodne pisane saglasnosti Kupca, a koja saglasnost ne može biti uskraćena bez opravdanog razloga.',
          ],
        },
        {
          number: '7.10.',
          text: ['Ovaj Ugovor je zaključen u 4 originalna primerka, 2 primerka za Kupca, 2 primerka za Prodavca.'],
        },
      ],
    },
  ]
}

/** The purchase contract between the company (Kupac) and a supplier (Prodavac). */
export function PurchaseContract({ data }: { data: PurchaseContractData }) {
  const company = useCompany()
  return (
    <article className="contract">
      <h2 className="contract__title">
        UGOVOR O KUPOPRODAJI VOĆA BROJ{' '}
        <span className="contract__number">
          <FillIn value={data.contractNumber} width={7} />
        </span>
      </h2>

      <p className="contract__intro">
        Ovaj Ugovor o kupoprodaji („<b>Ugovor</b>“) zaključen je dana <FillIn value={data.date} width={6} /> u{' '}
        <FillIn value={data.place} width={8} /> između:
      </p>

      <ol className="contract__parties">
        <li>
          <span className="contract__party-name">
            <FillIn value={data.sellerName} width={14} />
          </span>{' '}
          poljoprivredni proizvođač-registrovano poljoprivredno gazdinstvo, iz mesta{' '}
          <FillIn value={data.sellerCity} width={9} /> Matični broj{' '}
          <FillIn value={data.sellerRegistrationNumber} width={9} />, vlasnik poljoprivrednog zemljišta, za koje je
          zadužen porezom na katastarski prihod za <FillIn value={data.taxYear} width={3} />. godinu po rešenju broj{' '}
          <FillIn value={data.decisionNumber} width={8} />, vlasnik tekućeg računa broj{' '}
          <FillIn value={data.bankAccount} width={10} />, u svojstvu vlasnika („<b>Prodavac</b>“).
        </li>
        <li className="contract__and">i</li>
        <li>
          <span className="contract__party-name">{company.name}</span> {company.address}, {company.street},
          privrednog društva osnovanog u skladu sa pravom Republike Srbije, registrovanog kod Agencije za privredne
          registre Republike Srbije pod matičnim brojem {company.registrationNumber}, sa registrovanim sedištem u{' '}
          {company.address}, {company.street}, koje ovde zastupa{' '}
          <FillIn value={data.buyerRepresentative} width={12} />, direktor („<b>Kupac</b>“).
        </li>
      </ol>

      <p className="contract__parties-note">
        U daljem tekstu Kupac i Prodavac će pojedinačno biti označeni kao „Strana“ i zajedno kao „Strane“.
      </p>

      {sections(data, company).map((section) => (
        <section key={section.number} className="contract__section">
          <h3 className="contract__section-title">
            <span className="contract__num">{section.number}</span>
            {section.title}
          </h3>
          {section.clauses.map((clause) => (
            <div key={clause.number} className="contract__clause">
              <span className="contract__num">{clause.number}</span>
              <div>
                {clause.text.map((paragraph, i) => (
                  // Paragraphs are fixed text in a fixed order.
                  // oxlint-disable-next-line react/no-array-index-key
                  <p key={i}>{paragraph}</p>
                ))}
              </div>
            </div>
          ))}
        </section>
      ))}

      <div className="contract__signatures">
        <div>
          <p className="contract__sign-label">Za kupca</p>
          <p className="contract__sign-name">{data.buyerRepresentative || '\u00a0'}</p>
          <span className="contract__sign-line" />
        </div>
        <p className="contract__stamp">M.P.</p>
        <div>
          <p className="contract__sign-label">Za prodavca</p>
          <p className="contract__sign-name">&nbsp;</p>
          <span className="contract__sign-line" />
        </div>
      </div>
    </article>
  )
}
