import { useCompany } from '../hooks/useCompany'
import { Article, ContractFrame, Signatures } from './service-contract/ContractPaper'
import { useContractFields } from './service-contract/useContractFields'
import { SAMPLE_SERVICE_CONTRACT, type ServiceContractField } from './service-contract/sampleData'

// Spec: docs/screens/service-contract/DESCRIPTION.md and the screenshot next to it
// (old report RPT_Ugovor_usluge). UI preview: the blanks can be typed into;
// Štampaj prints the pages as filled in.

export function ServiceContractScreen({ onBack }: { onBack: () => void }) {
  const company = useCompany()
  const blank = useContractFields<ServiceContractField>(SAMPLE_SERVICE_CONTRACT)

  return (
    <ContractFrame title="Ugovor o pružanju usluga" onBack={onBack}>
      <article className="contract-paper__page" aria-label="Ugovor o pružanju usluga">
        <h2 className="contract-paper__title">
          UGOVOR
          <br />O PRUŽANJU USLUGA
        </h2>

        <p>
          zaključen u {company.contractPlace} dana {blank('date', 7, 'Datum zaključenja')}, između:
        </p>
        <p>
          1. {company.name}, {company.street}, PIB {company.taxId}, tekući račun: {company.bankAccount}, koga zastupa
          direktor {company.director}, s jedne strane (kao primalac usluga), i
        </p>
        <p>
          2. {blank('provider', 30, 'Pružalac usluga')} sa druge strane (kao pružalac usluga).
        </p>

        <Article title="Član 1.">
          <p>
            Preduzeće {company.name} registrovano je kao trgovina na veliko voćem i povrćem i bave se otkupom voća i
            povrća od poljoprivrednih proizvođača i prodajom istog u prometu na veliko.
          </p>
        </Article>
        <Article title="Član 2.">
          <p>
            {blank('article2', 10, 'Pružalac usluga, član 2')} kao jedan od poljoprivrednih proizvođača se ovim
            ugovorom ovlašćuje da će pružati pomoć prilikom otkupa voća tako što će organizovati otkup i od drugih
            poljoprivrednih proizvođača i dovoženje na sabirno mesto u preduzeće {company.name}.
          </p>
        </Article>
        <Article title="Član 3.">
          <p>
            Za otkup poljoprivredni proizvođač {blank('article3', 10, 'Poljoprivredni proizvođač, član 3')} će
            koristiti vozilo koje je u vlasništvu preduzeća {company.name} i isto će biti u zakupu pružioca usluga.
          </p>
        </Article>
        <Article title="Član 4.">
          <p>
            Prilikom preuzimanja voća od drugih poljoprivrednih proizvođača{' '}
            {blank('article4', 10, 'Poljoprivredni proizvođač, član 4')} će za dobavljače obezbediti odgovarajuću
            evidenciju kroz otkupne listove, odnosno otpremnice, iste će razduživati u preduzeću {company.name}.
          </p>
        </Article>
        <Article title="Član 5.">
          <p>
            Naknada za obavljene usluge po ovom Ugovoru regulisaće se naknadno kroz stimulativnu cenu otkupa voća
            koje je vlasništvo pružaoca usluga.
          </p>
        </Article>
        <Article title="Član 6.">
          <p>Za sve sporove vezane za ovaj Ugovor nadležan je sud u Loznici.</p>
        </Article>
        <Article title="Član 7.">
          <p>
            Ovaj Ugovor sačinjen je 2 (dva) istovetna primerka, od kojih po 1 (jedan) ostaje svakoj ugovorenoj
            strani.
          </p>
        </Article>

        <Signatures
          left={
            <>
              <p>Primalac usluga</p>
              {blank('signature', 12, 'Potpisnik, primalac usluga')}
              <span className="contract-paper__sign-line" />
            </>
          }
          right={
            <>
              <p>Pružalac usluga</p>
              <p>{company.name}</p>
              <span className="contract-paper__sign-line" />
            </>
          }
        />
      </article>
    </ContractFrame>
  )
}
