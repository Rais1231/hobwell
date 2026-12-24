// Hand-written local guides for /<trade>/<location> pages. A page with a guide has enough of its own content to be
// indexed before Hobwell has businesses listed there (the thin-page rule in lib/locations.ts). Add one only when it
// says something genuinely useful about hiring this trade in this place; never fill it with templated text.

export type GuideLink = { href: string; label: string }
export type GuideSection = { heading: string; paragraphs: string[]; points?: string[]; links?: GuideLink[] }
export type LocalGuide = {
  heading: string
  intro: string
  description: string
  sections: GuideSection[]
  faqs: [string, string][]
}

const GUIDES: Record<string, LocalGuide> = {
  'electricians/high-wycombe': {
    heading: 'Hiring an electrician in High Wycombe',
    intro:
      'What the rules say, the paperwork you should get, and what to check before you say yes to a quote, for homes across HP10 to HP15.',
    description:
      'Electricians in High Wycombe (HP10–HP15): which jobs need building regs, the certificates to ask for, landlord EICR rules, typical prices and up to three checked quotes.',
    sections: [
      {
        heading: 'Which jobs need a registered electrician',
        paragraphs: [
          'In England, some electrical work is notifiable under Part P of the Building Regulations: adding a new circuit, replacing a consumer unit (fuse box), and most work close to a bath or shower. An electrician registered with a competent person scheme, such as NICEIC or NAPIT, can certify the work themselves and tell Buckinghamshire Council’s building control for you. You should then receive a Building Regulations compliance certificate.',
          'If the electrician isn’t registered, notifiable work needs a building notice to the council before it starts, and a council inspection, which costs more and takes longer. Like-for-like jobs, such as replacing a socket, switch or light fitting, aren’t notifiable, but must still be done safely to the wiring regulations (BS 7671).',
        ],
        links: [{ href: '/guides/check-electrician-registered', label: 'How to check an electrician is registered' }],
      },
      {
        heading: 'The paperwork you should get',
        paragraphs: ['Ask before the job which certificate you’ll receive. Keep it: buyers’ solicitors and insurers often ask for it.'],
        points: [
          'Electrical Installation Certificate (EIC): for a new circuit, a new consumer unit or a rewire.',
          'Minor Electrical Installation Works Certificate: for smaller additions, such as an extra socket on an existing circuit.',
          'Electrical Installation Condition Report (EICR): an inspection of the wiring you already have, graded C1 (danger), C2 (potentially dangerous), C3 (improvement recommended) or FI (further investigation).',
        ],
        links: [{ href: '/guides/eicr-cost', label: 'What an EICR costs and what the codes mean' }],
      },
      {
        heading: 'Older wiring in Wycombe homes',
        paragraphs: [
          'Around High Wycombe you’ll find everything from Victorian and Edwardian terraces to post-war estates and new builds, so the age of the wiring varies a lot from street to street. If you’re buying or renovating an older home, an EICR before you start tells you what you’re dealing with.',
        ],
        points: [
          'A fuse box with fuse wire or plug-in fuses instead of switches.',
          'No RCD: the switch that cuts the power if someone touches a live wire.',
          'Black rubber, fabric-covered or lead-sheathed cable.',
          'Round-pin sockets, or sockets and switches mounted on wooden blocks.',
        ],
        links: [
          { href: '/guides/consumer-unit-replacement-cost', label: 'Consumer unit replacement cost' },
          { href: '/guides/house-rewire-cost', label: 'What a rewire costs' },
        ],
      },
      {
        heading: 'Landlords in High Wycombe',
        paragraphs: [
          'Private landlords in England must have the wiring in each rented home inspected and tested at least every five years by a qualified person. Give a copy of the report to existing tenants within 28 days, to new tenants before they move in, and to Buckinghamshire Council within 7 days if it asks. Any remedial work the report requires must be done within 28 days, or sooner if the report says so.',
        ],
        links: [{ href: '/tools/landlord-compliance', label: 'Work out when your EICR, gas safety check and EPC are due' }],
      },
      {
        heading: 'Before you say yes to a quote',
        paragraphs: [],
        points: [
          'Get it in writing, with what’s included, the parts, and the certificate you’ll receive.',
          'Check their registration on the scheme’s own register, and their public liability insurance.',
          'Ask who will notify building control, and when you’ll get the compliance certificate.',
          'Be wary of large upfront payments. Paying for materials in advance can be reasonable on bigger jobs; paying for all the labour before work starts isn’t usual.',
        ],
      },
    ],
    faqs: [
      [
        'Do I need building regulations approval for a new consumer unit in High Wycombe?',
        'Yes. Replacing a consumer unit is notifiable work. A registered electrician can certify it and notify Buckinghamshire Council’s building control for you, and you should receive a compliance certificate afterwards. Without a registered electrician, you need to apply to the council before the work starts.',
      ],
      [
        'How often do landlords in High Wycombe need an EICR?',
        'At least every five years for each privately rented home in England, or sooner if the last report says so. Tenants must get a copy, and the council can ask for one.',
      ],
    ],
  },
}

export const localGuideFor = (tradeSlug: string, locationSlug: string): LocalGuide | null => GUIDES[`${tradeSlug}/${locationSlug}`] ?? null
