import type { Supplier } from '../types/supplier'

// Invented sample data for the in-memory suppliers mock (see suppliers.ts).
// Names, ID numbers and accounts are made up on purpose: the screenshots
// contain real people's data, which must not end up in the repository.

type SampleRow = [
  code: string,
  name: string,
  address: string,
  city: string,
  phone: string,
  bankAccount: string,
  farmId: string,
  taxId: string,
  decisionNumber: string,
  registrationNumber: string,
]

const ROWS: SampleRow[] = [
  ['300084', 'MARKOVIC PETAR', '', 'KOCELJEVA', '', '', '718500001001', '', '', '0101970771018'],
  ['300083', 'NIKOLIC JELENA', 'KRALJA PETRA I 12', 'MACVANSKI PRICINOVIC', '064 111 2233', '', '746300002002', '', '', '1503982775021'],
  ['300082', 'STOJANOVIC IVAN', '', 'KORENITA', '', '', '725500003003', '', '', '2207975771034'],
  ['300081', 'ILIC MILENA', '', 'ZVEZDARA', '', '', '791000004004', '', '', '0905968776047'],
  ['300080', 'PETROVIC DRAGAN', '', 'VALJEVO', '014 222 333', '', '708400005005', '', '', '1812959770050'],
  ['300079', 'JOVIC SNEZANA', 'GORNJA BUKOVICA', '', '', '', '708400006006', '', '', '0412961775063'],
  ['300078', 'TOMIC ZORAN', 'JELENCA', '', '', '', '746200007007', '', '', '0606949770076'],
  ['300077', 'RISTIC VESNA', '', 'GUNJEVAC', '', '', '744500008008', '', '', '1508983775089'],
  ['300076', 'LAZIC MILAN', 'POCERSKI METKOVIC', 'SABAC', '', '', '746400009009', '', '', '0109971770092'],
  ['300075', 'SIMIC BRANKO', '', 'SABAC', '', '', '746600010010', '', '', '0811954770105'],
  ['300074', 'ZZ VOCE PODRINJE', 'PODRINSKA BB', '15000 SABAC', '', '160-0000000123456-11', '', '100123456', '', '17123456'],
  ['300073', 'DJORDJEVIC SAVA', 'MALA VRANJSKA', '', '', '', '746300011011', '', '', '2912934770118'],
  ['300072', 'KOSTIC DEJAN', '', 'KOCELJEVA', '', '', '718400012012', '', '', '1304976770121'],
  ['30099', 'AGRO PROMET DOO', 'SABACKI PUT 17', '14000 VALJEVO', '014 555 666', '170-0000000234567-22', '', '101234567', '', '17234567'],
  ['300071', 'MITROVIC DRAGANA', 'VLADIMIRCI', '', '', '', '804200013013', '', '', '0111948775134'],
  ['300070', 'ZIVKOVIC RADOMIR', 'SVILEUVA', '', '', '', '718500014014', '', '', '2504972770147'],
  ['57', 'PAVLOVIC MILOS', 'TUPANCI', '', '', '', '', '', '', ''],
  ['300069', 'POPOVIC MIROSLAV', 'UBSKI PUT 40', '15220 KOCELJEVA', '', '', '718500015015', '', '12/2025', '1009953770150'],
  ['300068', 'MAKSIMOVIC NEBOJSA', 'MILICINICA', '', '', '', '', '', '', '0705980775163'],
  ['8005', 'VOCAR VALJEVO DOO', 'VLADIKE NIKOLAJA 24', '14000 VALJEVO', '', '200-0000000345678-33', '', '108345678', '', '63456789'],
  ['1562', 'FRUKTA DOO', 'ĐERDAPSKA BB', '14000 VALJEVO', '', '170-0000000456789-44', '', '101456789', '', ''],
  ['802', 'PLOD PROM', 'VALJEVSKA KAMENICA', '14000 VALJEVO', '', '160-0000000567890-55', '', '107567890', '', ''],
  ['321', 'RADOVANOVIC DRAGIC', 'SEDLARI', '14000 VALJEVO', '', '160-0000000678901-66', '', '102678901', '', ''],
  ['623', 'BERBA DRAGIJEVICA', 'DRAGIJEVICA BB', '14253 DRAGIJEVICA', '', '160-0000000789012-77', '', '', '', '17789012'],
  ['26014', 'SIMIC VESNA', 'KOCELJEVA', '', '', '', '', '', '', '3001986775176'],
  ['26013', 'PEJIC RADOVAN', 'RUMENKA', '', '', '', '', '', '', '1605962770189'],
]

export const SAMPLE_SUPPLIERS: Supplier[] = ROWS.map(
  ([code, name, address, city, phone, bankAccount, farmId, taxId, decisionNumber, registrationNumber]) => ({
    code,
    name,
    address,
    city,
    phone,
    registrationNumber,
    decisionNumber,
    bankAccount,
    taxId,
    farmId,
    collectionPoint: 0,
  }),
)
