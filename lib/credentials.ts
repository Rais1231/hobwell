// What each credential is, where Hobwell checks it, and which jobs need it.
// Plain data with no server imports, so the dashboard and the server share one set of rules.

export const SERVICES = [
  'Plumbing',
  'Electrical',
  'Handyman',
  'Air conditioning / HVAC',
  'Gardening & fencing',
  'Heating',
  'Roofing & driveways',
  'Building & extensions',
  'Tree removal',
  'Roof & driveway cleaning',
  'Move-in / move-out clearance',
  'Mechanic',
  'Accounting & tax',
  'Tutoring / 11+ / GCSE / A-level',
  'Web development / AI / software',
] as const

export type CredentialType = 'identity' | 'insurance' | 'gas_safe' | 'electrical' | 'f_gas' | 'oftec' | 'hetas' | 'waste_carrier' | 'trustmark' | 'mcs' | 'accountancy_body'

export const CREDENTIALS: Record<
  CredentialType,
  {
    label: string
    short: string
    help: string
    referenceLabel: string
    pattern: RegExp
    schemes?: string[]
    expires: boolean
    register?: string
    /** Where to look each scheme up, when the schemes keep separate public directories. Falls back to register. */
    schemeRegisters?: Record<string, string>
    /** What the team must confirm before verifying. The server refuses "verified" until every item is ticked. */
    reviewChecklist?: { key: string; label: string }[]
    /** One-tap reasons for the admin queue's reject note (shown to the business). */
    rejectReasons?: string[]
  }
> = {
  identity: {
    label: 'Identity check',
    short: 'ID checked',
    help: 'We check a photo ID matches you before any jobs are sent. Give us the last 4 characters of your passport or driving licence number and we’ll arrange the check.',
    referenceLabel: 'Last 4 characters of your ID number',
    pattern: /^[A-Z0-9]{4}$/,
    expires: false,
  },
  insurance: {
    label: 'Public liability insurance',
    short: 'Insured',
    help: 'Required for everyone. We confirm the policy with your insurer.',
    referenceLabel: 'Insurer and policy number',
    pattern: /^[A-Z0-9][A-Z0-9 &.,'\/-]{3,79}$/,
    expires: true,
  },
  gas_safe: {
    label: 'Gas Safe registration',
    short: 'Gas Safe',
    help: 'The law requires it for any work on gas appliances, pipes or boilers.',
    referenceLabel: 'Gas Safe registration number',
    pattern: /^\d{6,7}$/,
    expires: true,
    register: 'https://www.gassaferegister.co.uk/find-an-engineer-or-check-the-register/',
  },
  electrical: {
    label: 'Electrical competent person scheme',
    short: 'Electrical scheme',
    help: 'Needed to self-certify notifiable electrical work (Part P), such as new circuits, consumer units and bathrooms.',
    referenceLabel: 'Registration number',
    pattern: /^[A-Z0-9-]{4,20}$/,
    schemes: ['NICEIC', 'NAPIT', 'ELECSA', 'Stroma', 'Other scheme'],
    expires: true,
    register: 'https://www.electricalcompetentperson.co.uk/',
  },
  f_gas: {
    label: 'F-Gas certification',
    short: 'F-Gas',
    help: 'The law requires it to install or service air conditioning and heat pumps that use refrigerant.',
    referenceLabel: 'F-Gas certificate or company number',
    pattern: /^[A-Z0-9\/-]{4,20}$/,
    schemes: ['REFCOM', 'Quidos', 'BESCA', 'Other body'],
    expires: true,
    register: 'https://www.refcom.org.uk/search-the-register/',
  },
  oftec: {
    label: 'OFTEC registration',
    short: 'OFTEC',
    help: 'For oil boilers and oil tanks.',
    referenceLabel: 'OFTEC registration number',
    pattern: /^[A-Z]?\d{4,8}$/,
    expires: true,
    register: 'https://www.oftec.org/consumers/find-a-technician',
  },
  hetas: {
    label: 'HETAS registration',
    short: 'HETAS',
    help: 'For wood burners, multi-fuel stoves and solid fuel appliances.',
    referenceLabel: 'HETAS registration number',
    pattern: /^[A-Z0-9]{3,12}$/,
    expires: true,
    register: 'https://www.hetas.co.uk/find-business/',
  },
  waste_carrier: {
    label: 'Waste carrier licence',
    short: 'Waste carrier',
    help: 'The law requires it to take away other people’s waste, including garden waste and clearances.',
    referenceLabel: 'Registration number (starts CBDL or CBDU)',
    pattern: /^CB[DU][LU]\d{3,8}$/,
    expires: true,
    register: 'https://environment.data.gov.uk/public-register/view/search-waste-carriers-brokers',
  },
  // TrustMark and MCS: what government grant schemes (ECO4, the Great British Insulation Scheme, the Boiler Upgrade
  // Scheme) and many council home-improvement schemes ask installers for. Recommended (RECOMMENDED below), never
  // required for matching, and checked by the Hobwell team against the scheme's public register.
  trustmark: {
    label: 'TrustMark registration',
    short: 'TrustMark',
    help: 'The government-endorsed quality scheme. Grant schemes such as ECO4 and the Great British Insulation Scheme use TrustMark-registered businesses.',
    referenceLabel: 'TrustMark licence number',
    pattern: /^[A-Z0-9-]{4,12}$/,
    expires: true,
    register: 'https://www.trustmark.org.uk/find-a-tradesperson',
    reviewChecklist: [
      { key: 'listed', label: 'Listed on the TrustMark register with this licence number' },
      { key: 'name', label: 'The business name matches this Hobwell business (and its company number, if it has one)' },
      { key: 'current', label: 'Registration is current, with the trades it covers noted' },
    ],
  },
  mcs: {
    label: 'MCS certification',
    short: 'MCS',
    help: 'Certification for installing heat pumps, solar panels and batteries. The Boiler Upgrade Scheme and export payments need an MCS-certified installer.',
    referenceLabel: 'MCS certification number',
    pattern: /^[A-Z0-9 -]{4,20}$/,
    expires: true,
    register: 'https://mcscertified.com/find-an-installer/',
    reviewChecklist: [
      { key: 'listed', label: 'Listed in the MCS installer directory with this certification number' },
      { key: 'name', label: 'The business name matches this Hobwell business (and its company number, if it has one)' },
      { key: 'current', label: 'Certification is current for the technologies they install (heat pumps, solar, batteries)' },
    ],
  },
  // Recommended for accountants (RECOMMENDED below), not required: matching never depends on it, so briefs keep
  // reaching accountants who haven't added it. Checked by the Hobwell team against the body's public directory.
  accountancy_body: {
    label: 'Professional accountancy body membership',
    short: 'Accountancy body',
    help: 'Membership of a professional body such as ICAEW or ACCA, checked against its public directory and shown on your quotes.',
    referenceLabel: 'Membership or firm number',
    pattern: /^[A-Z0-9-]{4,20}$/,
    schemes: ['ICAEW', 'ACCA', 'AAT', 'ICAS', 'CIOT', 'ATT', 'CIMA', 'Other body'],
    expires: true,
    register: 'https://find.icaew.com/',
    // Each body's own public directory (checked December 2026). "Other body": ask for evidence by email.
    schemeRegisters: {
      ICAEW: 'https://find.icaew.com/',
      ACCA: 'https://www.accaglobal.com/gb/en/member/find-an-accountant.html',
      AAT: 'https://www.aat.org.uk/find-an-accountant-or-bookkeeper',
      ICAS: 'https://www.icas.com/members-membership/find-a-ca',
      CIOT: 'https://pilot-portal.tax.org.uk/utilities/ciot/find-a-member/',
      ATT: 'https://pilot-portal.tax.org.uk/utilities/att/find-a-member/',
      CIMA: 'https://www.aicpa-cima.com/resources/landing/find-a-cpa-or-cgma',
    },
    reviewChecklist: [
      { key: 'listed', label: 'Listed in the body’s public directory with this membership or firm number' },
      { key: 'name', label: 'The name or firm matches this Hobwell business (and its company number, if it has one)' },
      { key: 'current', label: 'Membership is current, with no suspension or disciplinary note showing' },
      { key: 'practising', label: 'Licensed to offer accountancy to the public: a practising certificate, or the firm is registered for practice with the body' },
    ],
    rejectReasons: [
      'We couldn’t find this membership or firm number in the body’s public directory.',
      'The name in the directory doesn’t match this business. Add the number for the member or firm who will do the work.',
      'The directory doesn’t show a practising certificate or firm registration, which is needed to offer accountancy to the public.',
      'The membership shows as lapsed or suspended.',
    ],
  },
}

/**
 * Credentials worth adding for a service, on top of what jobs require by law. The dashboard asks for them up front;
 * matching ignores them (see requirementsFor), so they add trust without narrowing who gets a brief.
 */
const RECOMMENDED: Partial<Record<string, CredentialType[]>> = {
  'Accounting & tax': ['accountancy_body'],
  // Grant-funded work (heat pumps, insulation, retrofit) asks for these; recommended, never required.
  Heating: ['mcs', 'trustmark'],
  'Air conditioning / HVAC': ['mcs'],
  'Building & extensions': ['trustmark'],
}
export const recommendedFor = (service: string): CredentialType[] => RECOMMENDED[service] ?? []

export const isCredentialType = (value: unknown): value is CredentialType => typeof value === 'string' && value in CREDENTIALS

/** Every tradesperson needs these before any job is sent. */
export const BASE_CREDENTIALS: CredentialType[] = ['identity', 'insurance']

const mentions = (text: string, pattern: RegExp) => pattern.test(text)

/**
 * The extra credentials a job needs, worked out from its service and what the customer wrote.
 * Errs on the side of asking for more: a wrong extra check only narrows the match, never puts anyone at risk.
 */
export function requirementsFor(service: string, text: string): CredentialType[] {
  const t = text.toLowerCase()
  const needs = new Set<CredentialType>()
  const oil = mentions(t, /\boil\b|kerosene|oil tank|oil boiler/)
  const solidFuel = mentions(t, /wood ?burner|log ?burner|multi-?fuel|solid fuel|\bstove\b/)
  const gas = mentions(t, /\bgas\b|boiler|combi|\bhob\b|cooker|gas fire|flue|meter/)

  if (service === 'Heating') {
    if (oil) needs.add('oftec')
    else if (solidFuel) needs.add('hetas')
    else needs.add('gas_safe')
  }
  if ((service === 'Plumbing' || service === 'Handyman') && gas && !oil) needs.add('gas_safe')
  if (solidFuel && service !== 'Heating') needs.add('hetas')
  if (service === 'Electrical') needs.add('electrical')
  if (service === 'Air conditioning / HVAC' || mentions(t, /heat pump|air con|refrigerant/)) needs.add('f_gas')
  if (service === 'Move-in / move-out clearance' || service === 'Tree removal' || mentions(t, /take (it )?away|remove (the )?(rubbish|waste)|skip|tip run|clearance/)) {
    needs.add('waste_carrier')
  }
  return [...needs]
}

/** The postcode district ("HP11") from a UK postcode or a location like "HP11 1AB · High Wycombe". */
export function outwardCode(location: string) {
  const match = location.toUpperCase().match(/\b([A-Z]{1,2}\d[A-Z\d]?)(?:\s*\d[A-Z]{2})?\b/)
  return match ? match[1] : null
}
