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
      'Electricians in High Wycombe (HP10–HP15): which jobs need building regs, the certificates to ask for, landlord EICR rules, prices and checked quotes.',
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

  'plumbers/high-wycombe': {
    heading: 'Hiring a plumber in High Wycombe',
    intro: 'Hard water, older pipework and who is responsible for which pipe: what’s worth knowing before you book a plumber anywhere from Hazlemere to Loudwater.',
    description: 'Plumbers in High Wycombe (HP10–HP15): hard water, lead pipes in older homes, which pipes are yours to fix, typical prices and checked local quotes.',
    sections: [
      {
        heading: 'Know where your stopcock is',
        paragraphs: [
          'Most plumbing emergencies get a lot smaller once the water is off. The inside stopcock is usually under the kitchen sink, or where the pipe comes up through the floor. Turn it clockwise. If it hasn’t moved in years it may be stiff: ask your plumber to check it, or fit a new one, next time they visit. It’s a small job that’s worth doing before you need it.',
        ],
        links: [{ href: '/guides/burst-pipe', label: 'What to do about a burst pipe' }],
      },
      {
        heading: 'Hard water and limescale',
        paragraphs: [
          'High Wycombe’s water is hard, so limescale builds up in taps, shower heads, toilet cisterns, immersion heaters and boilers. It shortens the life of valves and heating elements, and is one of the most common reasons for dripping taps and running toilets in the area.',
        ],
        points: [
          'A water softener protects the whole house, but needs a separate plumbed-in connection. It’s usual to keep one tap unsoftened for drinking.',
          'A cheaper inline scale reducer can protect a combi boiler or electric shower.',
          'Descaling shower heads and taps every few months stops most problems before they start.',
        ],
      },
      {
        heading: 'Older homes and lead pipes',
        paragraphs: [
          'Homes range from Victorian and Edwardian terraces near the centre to large 20th-century estates on the hillsides. Homes built before about 1970 can still have a lead water pipe where the supply comes in. Lead pipe is dull grey, soft, and shows a shiny silver mark if you scratch it gently. A plumber can confirm it and quote to replace your part of it.',
        ],
      },
      {
        heading: 'Which pipes are yours',
        paragraphs: [
          'In England, the water company is responsible for the pipe up to your property boundary, usually where the outside stop tap is. The supply pipe from there into the house is the homeowner’s. A leak on the pavement or the road is the water company’s to fix; a leak in your front garden or under your floor usually isn’t, so check your home insurance before you book.',
        ],
      },
    ],
    faqs: [
      [
        'Is the water hard in High Wycombe?',
        'Yes. High Wycombe is in a hard water area, so limescale builds up in taps, showers, toilets and boilers. A water softener or an inline scale reducer helps, and a plumber can fit either.',
      ],
      [
        'Who fixes a leaking water pipe outside my house in High Wycombe?',
        'If the leak is on the pavement or road side of your boundary, it’s usually the water company’s responsibility. The supply pipe between your boundary and the house is usually the homeowner’s, so a plumber fixes that part.',
      ],
    ],
  },

  'heating-engineers/high-wycombe': {
    heading: 'Hiring a heating engineer in High Wycombe',
    intro: 'Gas safety, what the rules say about new boilers, and keeping a boiler going through a Chilterns winter, for homes across HP10 to HP15.',
    description: 'Heating engineers in High Wycombe (HP10–HP15): Gas Safe checks, new boiler rules, frozen condensate pipes, servicing, prices and checked quotes.',
    sections: [
      {
        heading: 'Only Gas Safe registered engineers can work on gas',
        paragraphs: [
          'It’s the law: anyone who works on a gas boiler, fire, hob or pipework in your home must be on the Gas Safe Register. Ask to see their Gas Safe ID card. The back lists the work they’re qualified for, such as domestic boilers or cookers, so check it covers your job. You can also check the card number on the Gas Safe Register website, or call 0800 408 5500.',
          'If you smell gas, call the National Gas emergency line on 0800 111 999 first, any time. It’s free.',
        ],
        links: [{ href: '/guides/check-gas-safe-engineer', label: 'How to check a gas engineer' }],
      },
      {
        heading: 'Getting a new boiler',
        paragraphs: [
          'A Gas Safe engineer registers a new boiler for you, and you should receive a Building Regulations compliance certificate afterwards. Keep it with the manufacturer’s warranty: you’ll need both when you sell. In England, a new combi boiler must come with controls that help it run efficiently, such as smart or weather-compensating controls, and in hard water areas like High Wycombe it should also have a way to reduce limescale.',
        ],
        links: [{ href: '/guides/boiler-replacement-cost', label: 'What a new boiler costs' }],
      },
      {
        heading: 'Frozen condensate pipes in cold snaps',
        paragraphs: [
          'Many homes around Wycombe sit on exposed hillsides, and condensing boilers drain through a thin plastic pipe that often runs outside. In a hard frost it can freeze and the boiler shuts down, often showing a fault code. Pouring warm, not boiling, water over the outside section usually thaws it. An engineer can reroute or insulate the pipe so it doesn’t happen again.',
        ],
        links: [{ href: '/guides/frozen-condensate-pipe', label: 'How to thaw a frozen condensate pipe' }, { href: '/guides/boiler-pressure', label: 'Boiler pressure too low or too high' }],
      },
      {
        heading: 'Servicing and landlords',
        paragraphs: [
          'Most manufacturers need a yearly service to keep the warranty valid. Landlords must have every gas appliance in a rented home checked by a Gas Safe engineer every 12 months, and give tenants a copy of the gas safety record within 28 days.',
        ],
        links: [{ href: '/guides/boiler-service-cost', label: 'What a boiler service costs' }, { href: '/tools/landlord-compliance', label: 'Work out when your gas safety check is due' }],
      },
    ],
    faqs: [
      [
        'How do I check a heating engineer in High Wycombe is Gas Safe registered?',
        'Ask to see their Gas Safe ID card and check the back covers your type of work. You can also look up the number on the Gas Safe Register website or call 0800 408 5500.',
      ],
      [
        'Why does my boiler stop working when it freezes?',
        'Condensing boilers drain through a thin pipe that often runs outside, and it can freeze in a hard frost. Pouring warm water over the outside section usually fixes it, and an engineer can insulate or reroute the pipe.',
      ],
    ],
  },

  'handymen/high-wycombe': {
    heading: 'Hiring a handyman in High Wycombe',
    intro: 'What a handyman can take on, what they legally can’t, and how to get a fair price, for small jobs across HP10 to HP15.',
    description: 'Handymen in High Wycombe (HP10–HP15): jobs that suit a handyman, gas and electrical work they can’t do, conservation areas, pricing and quotes.',
    sections: [
      {
        heading: 'Jobs a handyman is good for',
        paragraphs: ['A good handyman saves you booking three different trades for three small jobs. It’s worth saving a list and booking them for a half or full day.'],
        points: [
          'Doors that stick or won’t latch, and new handles, hinges and locks.',
          'Shelves, curtain poles, TV brackets, pictures and mirrors.',
          'Flat-pack furniture, and small carpentry and repairs.',
          'Sealant around baths and showers, and minor patching and painting.',
        ],
        links: [{ href: '/guides/questions-before-accepting-a-quote', label: 'Questions to ask before accepting a quote' }],
      },
      {
        heading: 'What they can’t do',
        paragraphs: [
          'Any work on gas, including moving or connecting a gas cooker, must be done by a Gas Safe registered engineer. New electrical circuits and most work near a bath or shower are notifiable, so they need a registered electrician. A handyman can usually swap a light fitting or socket like-for-like, but ask whether they’re competent to do it and test it.',
        ],
      },
      {
        heading: 'Older streets and conservation areas',
        paragraphs: [
          'The town centre and several of its older streets are conservation areas. Changing a front door, windows, railings or a front boundary wall on those streets can need permission from Buckinghamshire Council, and listed buildings need consent for most changes. Check before work on the front of an older house.',
        ],
        links: [{ href: '/tools/listed-building-check', label: 'Check whether a building is listed' }],
      },
      {
        heading: 'Getting a fair price',
        paragraphs: [
          'Handymen usually charge by the hour, half day or day, with a minimum charge for short visits. Ask whether materials are included, whether there’s a call-out fee, and how they charge if a job overruns. A written list of jobs before they arrive gets you the most accurate quote.',
        ],
      },
    ],
    faqs: [
      [
        'Can a handyman in High Wycombe move my gas cooker?',
        'No. Any work on gas appliances or pipework, including disconnecting and reconnecting a gas cooker, must be done by a Gas Safe registered engineer.',
      ],
      [
        'How do handymen in High Wycombe usually charge?',
        'Usually by the hour, half day or day, with a minimum charge for short visits. Booking several small jobs together for a half day is often the best value.',
      ],
    ],
  },

  'electricians/beaconsfield': {
    heading: 'Hiring an electrician in Beaconsfield',
    intro: 'EV chargers, older wiring in the Old Town, and what to check before you book, for homes in Beaconsfield, Seer Green, Jordans and Penn (HP9).',
    description: 'Electricians in Beaconsfield (HP9): EV charger rules, listed Old Town homes, building regs certificates, landlord EICRs, prices and checked quotes.',
    sections: [
      {
        heading: 'EV chargers',
        paragraphs: [
          'A home car charger usually needs its own new circuit, which is notifiable work, so use an electrician registered with a competent person scheme such as NICEIC or NAPIT. Chargers fitted in homes in Great Britain must be “smart”, able to charge at cheaper off-peak times. Before you book, check where the charger will go, how far the cable runs from your fuse box, and whether your supply needs upgrading first: the electrician should check this and tell you.',
        ],
      },
      {
        heading: 'Old Town and listed homes',
        paragraphs: [
          'Beaconsfield Old Town, along London End, Wycombe End, Aylesbury End and Shepherds Lane, is a conservation area with many listed buildings. In a listed building, new cable runs, sockets and fittings that affect the building’s character can need listed building consent from Buckinghamshire Council, and outdoor equipment such as a charger, outside lights or an alarm box can need consent on the front of the house. Check before work starts.',
        ],
        links: [{ href: '/tools/listed-building-check', label: 'Check whether a building is listed' }],
      },
      {
        heading: 'Certificates and building control',
        paragraphs: [
          'A registered electrician certifies notifiable work, such as a new circuit or consumer unit, tells Buckinghamshire Council’s building control, and you receive a compliance certificate. You should also get an Electrical Installation Certificate for the work itself. Keep both: you’ll be asked for them when you sell.',
        ],
        links: [{ href: '/guides/check-electrician-registered', label: 'How to check an electrician is registered' }, { href: '/guides/consumer-unit-replacement-cost', label: 'Consumer unit replacement cost' }],
      },
      {
        heading: 'Landlords and buyers',
        paragraphs: [
          'Private landlords in England need an Electrical Installation Condition Report (EICR) for each rented home at least every five years. If you’re buying one of the area’s early 20th-century houses, an EICR before you exchange tells you whether the wiring needs work.',
        ],
        links: [{ href: '/guides/eicr-cost', label: 'What an EICR costs' }, { href: '/tools/landlord-compliance', label: 'Work out when your EICR is due' }],
      },
    ],
    faqs: [
      [
        'Do I need a registered electrician to fit an EV charger in Beaconsfield?',
        'Usually, yes. A charger normally needs a new circuit, which is notifiable, so use an electrician in a competent person scheme who can certify the work and notify building control.',
      ],
      [
        'Do I need permission for electrical work in a listed building in Beaconsfield?',
        'Work that affects the character of a listed building, inside or out, can need listed building consent from Buckinghamshire Council. Check before new cable runs or outdoor fittings go in.',
      ],
    ],
  },

  'plumbers/beaconsfield': {
    heading: 'Hiring a plumber in Beaconsfield',
    intro: 'Hot water cylinders, water softeners and older Old Town pipework: what to know before you book a plumber in Beaconsfield, Seer Green, Jordans or Penn (HP9).',
    description: 'Plumbers in Beaconsfield (HP9): unvented hot water cylinders, hard water and softeners, older pipework, burst pipes, prices and checked quotes.',
    sections: [
      {
        heading: 'Unvented hot water cylinders',
        paragraphs: [
          'Larger homes with several bathrooms often have an unvented cylinder: a pressurised hot water tank, usually in an airing cupboard, with no cold water tank in the loft. Fitting or replacing one is notifiable work under the Building Regulations, and it must be done by someone qualified for unvented systems, often called a G3 qualification. Ask for it. The cylinder also needs a regular service to check its safety valves.',
        ],
      },
      {
        heading: 'Hard water and softeners',
        paragraphs: [
          'Beaconsfield’s water is hard. A water softener protects taps, showers and the hot water cylinder from limescale, but needs a plumbed-in connection and space, often under the kitchen sink or in a garage. It’s usual to keep one tap unsoftened for drinking.',
        ],
      },
      {
        heading: 'Older pipework',
        paragraphs: [
          'Homes built before about 1970 can still have a lead water pipe where the supply comes in. The supply pipe from your property boundary into the house is usually the homeowner’s responsibility; the pipe beyond the boundary is the water company’s.',
        ],
      },
      {
        heading: 'If a pipe bursts',
        paragraphs: [
          'Turn the water off at the stopcock, usually under the kitchen sink, by turning it clockwise. If water is near sockets or lights, switch the electricity off at the fuse box if it’s safe to reach. Then open the cold taps to drain the pipes.',
        ],
        links: [{ href: '/guides/burst-pipe', label: 'What to do about a burst pipe' }],
      },
    ],
    faqs: [
      [
        'Who can fit an unvented hot water cylinder in Beaconsfield?',
        'Only someone qualified to work on unvented systems, often called a G3 qualification. It’s notifiable work, so the installer should certify it and you should receive a compliance certificate.',
      ],
      [
        'Is it worth fitting a water softener in Beaconsfield?',
        'Beaconsfield is in a hard water area, so a softener can cut limescale in taps, showers and hot water cylinders. It needs a plumbed-in connection, and it’s usual to keep one unsoftened tap for drinking.',
      ],
    ],
  },

  'heating-engineers/beaconsfield': {
    heading: 'Hiring a heating engineer in Beaconsfield',
    intro: 'Bigger homes, heat pumps and the Old Town’s listed buildings: what to know before you book a heating engineer in Beaconsfield, Seer Green, Jordans or Penn (HP9).',
    description: 'Heating engineers in Beaconsfield (HP9): Gas Safe checks, system boilers, heat pumps and the £7,500 grant, listed homes, prices and checked quotes.',
    sections: [
      {
        heading: 'Check they’re Gas Safe registered',
        paragraphs: [
          'Anyone who works on gas in your home must be on the Gas Safe Register by law. Ask to see their ID card and check the back covers your job. You can look up the number on the Gas Safe Register website, or call 0800 408 5500.',
        ],
        links: [{ href: '/guides/check-gas-safe-engineer', label: 'How to check a gas engineer' }],
      },
      {
        heading: 'Combi or system boiler?',
        paragraphs: [
          'A combi boiler heats water as you use it and suits smaller homes. Homes with two or more bathrooms in use at once often do better with a system boiler and a hot water cylinder, which can run several showers together. A good engineer asks how many people live there and how you use hot water before recommending one.',
        ],
        links: [{ href: '/guides/boiler-replacement-cost', label: 'What a new boiler costs' }],
      },
      {
        heading: 'Heat pumps and the grant',
        paragraphs: [
          'The government’s Boiler Upgrade Scheme gives £7,500 towards an air source or ground source heat pump in England and Wales. The installer must be MCS certified, and they apply for the grant for you. Most air source heat pumps can be installed as permitted development, but there are limits on where the outdoor unit can go, and listed buildings need consent.',
        ],
        links: [{ href: '/tools/home-grants', label: 'See which home grants you could get' }],
      },
      {
        heading: 'Old Town and listed homes',
        paragraphs: [
          'Beaconsfield Old Town is a conservation area with many listed buildings. A new flue, outdoor unit or external pipework on a listed building usually needs listed building consent from Buckinghamshire Council, so check before you agree a design.',
        ],
        links: [{ href: '/tools/listed-building-check', label: 'Check whether a building is listed' }],
      },
    ],
    faqs: [
      [
        'Can I get a grant for a heat pump in Beaconsfield?',
        'Yes. The Boiler Upgrade Scheme gives £7,500 towards an air source or ground source heat pump in England and Wales. Your MCS certified installer applies for it.',
      ],
      [
        'Should I get a combi or system boiler for a large house in Beaconsfield?',
        'If two or more showers are often used at the same time, a system boiler with a hot water cylinder usually works better than a combi. A good engineer will ask about your household before recommending one.',
      ],
    ],
  },

  'electricians/marlow': {
    heading: 'Hiring an electrician in Marlow',
    intro: 'Listed buildings, homes near the Thames and the certificates to ask for, for electrical work in Marlow, Marlow Bottom, Bisham and Little Marlow (SL7).',
    description: 'Electricians in Marlow (SL7): electrics after a flood, listed town centre homes, building regs certificates, landlord EICRs, prices and checked quotes.',
    sections: [
      {
        heading: 'Homes near the river',
        paragraphs: [
          'Parts of Marlow close to the Thames are in the river’s floodplain. If water gets into your home, never touch switches or sockets while standing in water, and don’t switch the power back on until an electrician has inspected and tested the installation: an EICR is the usual way to do that. If you’re rewiring a ground floor in a flood-risk street, ask about raising sockets and the consumer unit above likely flood level.',
        ],
        links: [{ href: '/guides/eicr-cost', label: 'What an EICR costs' }, { href: '/guides/house-rewire-cost', label: 'What a rewire costs' }],
      },
      {
        heading: 'Listed and town centre buildings',
        paragraphs: [
          'Much of Marlow’s town centre is a conservation area, with many listed buildings. In a listed building, new cable runs and fittings that affect its character can need listed building consent from Buckinghamshire Council, and so can outdoor lights, alarms or a car charger on the front. An electrician used to older buildings will plan routes that avoid cutting into original features.',
        ],
        links: [{ href: '/tools/listed-building-check', label: 'Check whether a building is listed' }],
      },
      {
        heading: 'Notifiable work and certificates',
        paragraphs: [
          'New circuits, consumer unit replacements and most work near a bath or shower must be notified to building control. An electrician in a competent person scheme, such as NICEIC or NAPIT, does this for you and you receive a compliance certificate, plus an Electrical Installation Certificate for the work.',
        ],
        links: [{ href: '/guides/check-electrician-registered', label: 'How to check an electrician is registered' }],
      },
      {
        heading: 'Landlords',
        paragraphs: ['Private landlords in England need an EICR for each rented home at least every five years, with a copy to tenants within 28 days.'],
        links: [{ href: '/tools/landlord-compliance', label: 'Work out when your EICR is due' }],
      },
    ],
    faqs: [
      [
        'Is it safe to turn the electricity back on after a flood in Marlow?',
        'Not until an electrician has inspected and tested it. Water damages wiring and sockets in ways you can’t see, so ask for an EICR before the power goes back on.',
      ],
      [
        'Do I need permission for electrical work in a listed building in Marlow?',
        'Work that affects the character of a listed building can need listed building consent from Buckinghamshire Council, including fittings on the outside. Check before work starts.',
      ],
    ],
  },

  'plumbers/marlow': {
    heading: 'Hiring a plumber in Marlow',
    intro: 'Flood protection for drains, hard water and older town centre pipework: what to know before you book a plumber in Marlow, Marlow Bottom, Bisham or Little Marlow (SL7).',
    description: 'Plumbers in Marlow (SL7): non-return valves and flood protection, hard water, listed buildings, burst pipes, typical prices and checked local quotes.',
    sections: [
      {
        heading: 'Protecting drains from flooding',
        paragraphs: [
          'Parts of Marlow close to the Thames are in the river’s floodplain. In a flood, water can push back up through drains, toilets and sinks. A plumber or drainage specialist can fit a non-return valve to the drain so water can only flow out. It’s one of the most useful flood protection jobs for homes in low-lying streets. You can also sign up for the Environment Agency’s free flood warnings on gov.uk.',
        ],
      },
      {
        heading: 'Hard water',
        paragraphs: [
          'Marlow’s water is hard, so limescale builds up in taps, showers, toilets and boilers. A water softener protects the whole house, and an inline scale reducer is a cheaper way to protect a combi boiler or electric shower.',
        ],
      },
      {
        heading: 'Listed and older buildings',
        paragraphs: [
          'Much of the town centre is a conservation area with many listed buildings. Moving a bathroom or adding new soil and waste pipes on the outside of a listed building can need listed building consent from Buckinghamshire Council. Homes built before about 1970 can also still have a lead water pipe where the supply comes in.',
        ],
        links: [{ href: '/tools/listed-building-check', label: 'Check whether a building is listed' }],
      },
      {
        heading: 'If a pipe bursts',
        paragraphs: ['Turn the water off at the stopcock by turning it clockwise, switch the electricity off at the fuse box if water is near sockets and it’s safe to reach, and open the cold taps to drain the pipes.'],
        links: [{ href: '/guides/burst-pipe', label: 'What to do about a burst pipe' }],
      },
    ],
    faqs: [
      [
        'How can I stop flood water coming up through my drains in Marlow?',
        'A non-return valve on the drain lets water flow out but not back in. A plumber or drainage specialist can fit one, and it’s one of the most effective flood protection jobs for low-lying homes.',
      ],
      [
        'Is the water hard in Marlow?',
        'Yes. Marlow is in a hard water area, so a water softener or an inline scale reducer is worth considering, especially to protect a boiler or electric shower.',
      ],
    ],
  },

  'heating-engineers/marlow': {
    heading: 'Hiring a heating engineer in Marlow',
    intro: 'Gas safety, where to put a boiler in a flood-risk home, and heating older listed buildings, for homes in Marlow, Marlow Bottom, Bisham and Little Marlow (SL7).',
    description: 'Heating engineers in Marlow (SL7): Gas Safe checks, boilers in flood-risk homes, listed buildings and flues, heat pump grants, prices and quotes.',
    sections: [
      {
        heading: 'Check they’re Gas Safe registered',
        paragraphs: [
          'Anyone who works on gas in your home must be on the Gas Safe Register. Ask to see their ID card and check the back covers your job, or look up the number on the Gas Safe Register website. If you smell gas, call 0800 111 999 straight away, any time.',
        ],
        links: [{ href: '/guides/check-gas-safe-engineer', label: 'How to check a gas engineer' }],
      },
      {
        heading: 'Boilers in flood-risk homes',
        paragraphs: [
          'Parts of Marlow close to the Thames are in the floodplain. If you’re replacing a boiler in a low-lying home, ask whether it can go upstairs or higher on the wall, along with its controls, so a flood is less likely to reach it. After any flood, have a Gas Safe engineer check the boiler and gas appliances before you use them.',
        ],
        links: [{ href: '/guides/boiler-replacement-cost', label: 'What a new boiler costs' }],
      },
      {
        heading: 'Listed buildings and flues',
        paragraphs: [
          'Much of Marlow’s town centre is a conservation area with many listed buildings. A new flue through a front wall, or an outdoor heat pump unit, can need listed building consent from Buckinghamshire Council. A good engineer will look at flue routes and positions with this in mind before quoting.',
        ],
        links: [{ href: '/tools/listed-building-check', label: 'Check whether a building is listed' }],
      },
      {
        heading: 'Servicing, landlords and grants',
        paragraphs: [
          'A yearly service keeps most boiler warranties valid. Landlords need a gas safety check every 12 months for each rented home. If you’re considering a heat pump, the Boiler Upgrade Scheme gives £7,500 towards one, applied for by an MCS certified installer.',
        ],
        links: [{ href: '/guides/boiler-service-cost', label: 'What a boiler service costs' }, { href: '/tools/home-grants', label: 'See which home grants you could get' }],
      },
    ],
    faqs: [
      [
        'Where should a boiler go in a flood-risk home in Marlow?',
        'Ideally above likely flood level, such as upstairs or high on a wall, with its controls. Ask your engineer when you replace it, and have a Gas Safe engineer check it after any flood before using it.',
      ],
      [
        'Do I need permission for a new boiler flue on a listed building in Marlow?',
        'Usually, yes. A new flue or outdoor unit that changes the outside of a listed building normally needs listed building consent from Buckinghamshire Council.',
      ],
    ],
  },
}

export const localGuideFor = (tradeSlug: string, locationSlug: string): LocalGuide | null => GUIDES[`${tradeSlug}/${locationSlug}`] ?? null
