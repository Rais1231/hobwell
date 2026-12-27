// What each /cost/<job> page says beyond the price: what's usually included, what pushes the price up, how long it
// takes, the paperwork to expect and whether it's a DIY job. Keyed by the job's slug in public/hobwell/quote-jobs.js.
//
// Written for UK homeowners, England's rules where they differ. Keep it to what's generally true, hedged where
// practice varies ("usually", "typically"), and never price claims beyond the ranges in quote-jobs.js. Legal points
// used here: gas work needs a Gas Safe registered engineer (Gas Safety (Installation and Use) Regulations 1998);
// notifiable electrical work (Part P), such as a new consumer unit or a new circuit, needs a registered electrician
// or building control; private landlords need an EICR at least every 5 years and an annual gas safety record;
// replacement windows and doors need FENSA/CERTASS (or building control) sign-off.

export type CostDetail = {
  included: string
  drivers: string[]
  time: string
  paperwork?: string
  diy: string
}

export const COST_DETAILS: Record<string, CostDetail> = {
  'leaking-or-dripping-tap': {
    included: 'A call-out, finding the cause (usually a worn washer, O-ring or ceramic cartridge) and fitting the replacement part.',
    drivers: ['Replacing the whole tap rather than one part', 'Hard-to-find cartridges for designer or older taps', 'Seized isolation valves or no way to turn the water off locally', 'Evening or weekend call-outs'],
    time: 'Usually under an hour.',
    diy: 'A washer or cartridge is a common DIY fix if you can isolate the water and identify the part. If the tap body is cracked or the valve won’t turn off, call a plumber.',
  },
  'leaking-pipe-or-joint': {
    included: 'Finding the leak, draining down if needed, and remaking or replacing the joint or a short length of pipe.',
    drivers: ['Pipes under floors, behind tiles or in boxing that has to be opened', 'Lead or old iron pipework', 'Water damage that needs drying out or making good afterwards', 'Out-of-hours emergency call-outs'],
    time: 'Usually 1 to 2 hours once the leak is found.',
    diy: 'Turn off the stopcock and contain the water straight away. A visible compression fitting can sometimes be tightened, but hidden or soldered joints are a job for a plumber.',
  },
  'blocked-sink-bath-or-shower': {
    included: 'Clearing the blockage with plungers, augers or by taking apart the trap, and checking the water drains freely.',
    drivers: ['A blockage further down the waste pipe or in the main drain', 'Needing a drain camera or jetting', 'Access to the trap behind a bath panel'],
    time: 'Usually under an hour.',
    diy: 'Plunging and cleaning the trap clear most sink and shower blockages. If several fittings drain slowly at once, the problem is probably in the drain.',
  },
  'toilet-running-or-not-flushing': {
    included: 'Diagnosing the cistern and replacing the faulty part, usually the fill valve, flush valve seal or button mechanism.',
    drivers: ['Concealed cisterns behind panels or tiling', 'Close-coupled toilets that have to be separated to change the flush valve', 'Older or unusual cisterns with hard-to-find parts'],
    time: 'Usually 1 hour or less.',
    diy: 'Fill valves and flush seals are sold as kits and are a common DIY job on a standard exposed cistern.',
  },
  'boiler-losing-pressure': {
    included: 'Checking the system for leaks, the pressure relief valve and the expansion vessel, then repressurising and fixing the cause if it’s a simple part.',
    drivers: ['A failed expansion vessel or pressure relief valve that needs replacing', 'A hidden leak under floors', 'Older boilers with hard-to-find parts'],
    time: 'Usually 1 to 2 hours to diagnose; longer if a part has to be ordered.',
    paperwork: 'Any work inside the boiler must be done by a Gas Safe registered engineer.',
    diy: 'Topping up the pressure with the filling loop is safe to do yourself (the manual shows how). If it keeps dropping, have an engineer find out why.',
  },
  'boiler-service': {
    included: 'Checking the boiler works safely and efficiently: flue and combustion readings, gas pressure and safety devices, cleaning parts as needed, and a written report.',
    drivers: ['Older or floor-standing boilers that take longer', 'Parts found to need replacing', 'Bundling a gas safety check for other appliances'],
    time: 'Usually 30 to 60 minutes.',
    paperwork: 'Must be done by a Gas Safe registered engineer. Most manufacturers need a yearly service to keep the warranty valid, so keep the record.',
    diy: 'Not a DIY job: work on a gas boiler is legally restricted to Gas Safe registered engineers.',
  },
  'gas-safety-check-boiler-and-hob': {
    included: 'Safety checks on each gas appliance and the pipework (tightness test, flue and ventilation), and a gas safety record.',
    drivers: ['More appliances (gas fire, cooker, second boiler)', 'Faults found that need fixing', 'Combining it with a full boiler service'],
    time: 'Usually 30 to 60 minutes for a boiler and hob.',
    paperwork: 'Landlords must have every gas appliance checked each year and give tenants the gas safety record (often called a CP12) within 28 days.',
    diy: 'Not a DIY job: it must be done by a Gas Safe registered engineer.',
  },
  'radiator-cold-noisy-or-leaking': {
    included: 'Bleeding and balancing, and repairing or replacing a leaking valve, or diagnosing why one radiator stays cold.',
    drivers: ['Sludge in the system that needs a chemical clean or powerflush', 'Replacing the radiator itself', 'Draining down the whole system'],
    time: 'Usually 1 to 2 hours.',
    diy: 'Bleeding a radiator is a straightforward DIY job. A leaking valve or a radiator that stays cold at the bottom usually needs a heating engineer.',
  },
  'no-heating-or-hot-water': {
    included: 'A diagnostic visit to find the fault, plus fitting a common part if the engineer carries it.',
    drivers: ['Expensive parts such as a diverter valve, pump, fan or PCB', 'Parts that have to be ordered, meaning a second visit', 'Emergency or weekend call-outs', 'Older boilers where repair costs approach replacement'],
    time: 'Usually 1 to 2 hours to diagnose.',
    paperwork: 'Work on a gas boiler must be done by a Gas Safe registered engineer.',
    diy: 'Check the obvious first: boiler pressure, the thermostat and timer, the gas and electricity supply, and a frozen condensate pipe in cold weather. Anything inside the boiler is for an engineer.',
  },
  'powerflush-3-bed-home-8-9-radiators': {
    included: 'Flushing the heating system with a powerflush machine and chemicals to remove sludge, then adding inhibitor. Many engineers recommend a magnetic filter at the same time.',
    drivers: ['More radiators or a larger system', 'Badly blocked radiators that need removing and flushing separately', 'Fitting a magnetic filter or new valves'],
    time: 'Usually a full day for a 3-bed home.',
    diy: 'Not a DIY job. Ask whether a powerflush is really needed: a chemical clean and a magnetic filter can be enough for lighter sludge.',
  },
  'new-combi-boiler-fitted-mid-range-like-for-like-swap': {
    included: 'Removing the old boiler and fitting a new combi in the same place, new flue, system clean and inhibitor, usually a magnetic filter and controls, plus commissioning and registration.',
    drivers: ['Moving the boiler or converting from a system or heat-only boiler', 'Brand and warranty length', 'A new flue route, condensate pipe or upgraded gas supply', 'Smart thermostats and other controls'],
    time: 'Usually 1 to 2 days for a like-for-like swap.',
    paperwork: 'Must be fitted by a Gas Safe registered engineer, who registers it with building control. Expect a Building Regulations compliance certificate, a completed Benchmark checklist and the manufacturer’s warranty registration.',
    diy: 'Not a DIY job: gas work is legally restricted to Gas Safe registered engineers.',
  },
  'fuse-box-keeps-tripping': {
    included: 'Finding the fault behind the tripping (often an appliance, damp, or a damaged cable) and fixing a straightforward cause.',
    drivers: ['Faults in cables hidden in walls or under floors', 'An old fuse box that needs replacing', 'Needing a full electrical test to trace the fault'],
    time: 'Usually 1 to 2 hours to diagnose.',
    paperwork: 'Ask for a certificate for any repair: an electrician registered with a scheme such as NICEIC or NAPIT can provide one.',
    diy: 'Unplug everything, reset the switch, then plug appliances back in one at a time: a faulty appliance is the most common cause. Don’t keep resetting a circuit that trips straight away.',
  },
  'socket-or-switch-not-working': {
    included: 'Testing the circuit and replacing the faulty socket or switch.',
    drivers: ['A fault in the cable rather than the accessory', 'Metal or designer fittings', 'Old wiring that fails basic tests'],
    time: 'Usually under an hour.',
    diy: 'Like-for-like replacement is possible for competent DIYers with the circuit isolated, but if you’re not sure how to test it’s dead, use an electrician.',
  },
  'new-double-socket': {
    included: 'Adding a double socket from an existing circuit, the cable run, back box and making good the plaster.',
    drivers: ['Long cable runs or chasing into solid walls', 'Sockets in kitchens or bathrooms, which have stricter rules', 'A new circuit rather than an extension of an existing one', 'USB or designer sockets'],
    time: 'Usually 1 to 3 hours.',
    paperwork: 'You should get a Minor Electrical Installation Works Certificate. A new circuit is notifiable building work, so it needs a registered electrician or building control sign-off.',
    diy: 'Best left to an electrician: mistakes can cause fires or shocks, and some work in kitchens and bathrooms must be notified.',
  },
  'light-fitting-replaced': {
    included: 'Removing the old fitting and fitting and testing the new one you’ve supplied.',
    drivers: ['Heavy or complex fittings such as chandeliers', 'High ceilings needing access equipment', 'Bathroom fittings that must meet IP ratings', 'Old wiring with no earth'],
    time: 'Usually under an hour per fitting.',
    diy: 'Like-for-like swaps are common DIY jobs with the circuit isolated. Bathrooms and old wiring are better left to an electrician.',
  },
  'electrical-safety-check-eicr-2-3-bed-house': {
    included: 'Inspecting and testing the fixed wiring, consumer unit and a sample of sockets and fittings, and a written Electrical Installation Condition Report (EICR).',
    drivers: ['A larger home or more circuits', 'Faults found that need putting right afterwards', 'Same-day or rush reports for a sale or tenancy'],
    time: 'Usually 3 to 4 hours for a 2–3 bed house.',
    paperwork: 'Private landlords in England must have an EICR at least every 5 years and give a copy to tenants. For owner-occupiers, every 10 years is the usual recommendation.',
    diy: 'Not a DIY job: it needs a qualified electrician with calibrated test equipment.',
  },
  'consumer-unit-fuse-box-replaced-10-way': {
    included: 'Removing the old fuse box, fitting a new consumer unit with RCD protection, testing every circuit and certifying the work.',
    drivers: ['Faults found on circuits during testing', 'Bringing the earthing and bonding up to standard', 'Surge protection or more ways', 'Moving the unit'],
    time: 'Usually a full day, with the power off for much of it.',
    paperwork: 'It’s notifiable building work: a registered electrician should give you an Electrical Installation Certificate and a Building Regulations compliance certificate.',
    diy: 'Not a DIY job: it must be notified and certified, and mistakes are dangerous.',
  },
  'misted-double-glazed-unit-replaced-standard-size': {
    included: 'Measuring, then replacing the sealed glass unit in your existing frame. The frame isn’t replaced.',
    drivers: ['Larger, toughened, obscure or acoustic glass', 'Leaded or Georgian-bar units', 'Upper-floor windows needing access'],
    time: 'Usually under an hour per unit, after a measuring visit.',
    diy: 'Usually done by a glazier: units are made to measure and heavy.',
  },
  'window-seals-replaced-one-window': {
    included: 'Removing the old gaskets and fitting new seals around the sash or glass to stop draughts and leaks.',
    drivers: ['Seals for older or discontinued window systems', 'Several windows at once (often cheaper per window)', 'Water damage to the frame'],
    time: 'Usually under an hour per window.',
    diy: 'Replacement gaskets can be a DIY job if you can match the profile.',
  },
  'window-hinges-replaced-per-pair': {
    included: 'Removing the sash and fitting a new pair of friction hinges to match.',
    drivers: ['Large or heavy sashes', 'Fire-escape (egress) hinges', 'Upper-floor windows needing access'],
    time: 'Usually under an hour per window.',
    diy: 'Possible for confident DIYers who can match the hinge size, but sashes are heavy and awkward to handle.',
  },
  'upvc-casement-window-fitted-900-1200mm': {
    included: 'Removing the old window, fitting the new one, sealing inside and out, and disposal.',
    drivers: ['Colours, wood-effect finishes and triple glazing', 'Structural repairs to the opening', 'Upper floors and access'],
    time: 'Usually a few hours per window.',
    paperwork: 'Replacement windows must meet Building Regulations: ask for a FENSA or CERTASS certificate, or building control sign-off. You’ll need it when you sell.',
    diy: 'Best left to a registered installer, who can self-certify the work.',
  },
  'upvc-front-door-fitted': {
    included: 'Removing the old door and frame, fitting the new door with locks and furniture, sealing, and disposal.',
    drivers: ['Composite rather than uPVC doors', 'Side panels or top lights', 'High-security locks', 'Making good the opening'],
    time: 'Usually half a day.',
    paperwork: 'Ask for a FENSA or CERTASS certificate, or building control sign-off.',
    diy: 'Best left to a registered installer.',
  },
  'bifold-doors-fitted-3-panel': {
    included: 'Supplying and fitting a 3-panel bifold set in an existing opening, with sealing and disposal of the old doors.',
    drivers: ['Aluminium rather than uPVC', 'Widening the opening (a structural job with a new lintel)', 'Low thresholds and glass specification'],
    time: 'Usually 1 to 2 days in an existing opening.',
    paperwork: 'Replacement doors need a FENSA or CERTASS certificate or building control sign-off. A new or widened opening also needs building control approval.',
    diy: 'Not a DIY job: the doors are heavy and must be installed precisely to work.',
  },
  'double-glazing-3-bed-house-10-upvc-windows': {
    included: 'Replacing every window with new uPVC double glazing, fitting, sealing and disposal.',
    drivers: ['Colours, wood-effect finishes and triple glazing', 'Bay or bow windows', 'Scaffolding for upper floors'],
    time: 'Usually 1 to 3 days.',
    paperwork: 'Ask for a FENSA or CERTASS certificate, or building control sign-off, and the insurance-backed guarantee details.',
    diy: 'Not a DIY job.',
  },
  'door-wont-latch-or-close': {
    included: 'Adjusting the hinges, striker plate or latch, or easing the door, so it closes properly.',
    drivers: ['Planing and repainting a swollen door', 'Replacing the latch or lock', 'uPVC door alignment, which needs specialist adjustment'],
    time: 'Usually under an hour.',
    diy: 'Tightening hinge screws or moving the striker plate fixes many doors. uPVC doors that drop are usually a job for a door specialist.',
  },
  'lock-repair-or-replacement': {
    included: 'Repairing or replacing the lock or cylinder, with keys.',
    drivers: ['Anti-snap or insurance-rated (BS3621 or TS007) locks', 'uPVC multipoint mechanisms', 'Emergency lock-outs'],
    time: 'Usually under an hour.',
    diy: 'Changing a euro cylinder is a simple DIY job. Check what your home insurance requires before choosing a lock.',
  },
  'gutters-cleared-semi-detached-house': {
    included: 'Clearing leaves and moss from the gutters and checking the downpipes flow.',
    drivers: ['Three-storey or hard-to-reach roofs', 'Blocked downpipes', 'Repairs to joints or brackets found while clearing'],
    time: 'Usually 1 to 2 hours.',
    diy: 'Only from a safe ladder position on a single-storey roof. Falls from ladders are a leading cause of serious home injuries.',
  },
  'fence-panel-replaced-one-panel': {
    included: 'Removing the damaged panel and fitting a new one in the existing posts, and disposal.',
    drivers: ['Broken or rotten posts that need replacing', 'Concrete posts and gravel boards', 'Heavier or decorative panels'],
    time: 'Usually 1 to 2 hours.',
    diy: 'A common DIY job if the posts are sound.',
  },
  'five-roof-tiles-replaced-concrete': {
    included: 'Replacing up to five broken or slipped concrete tiles, matched as closely as possible.',
    drivers: ['Scaffolding or access equipment', 'Hard-to-match older tiles', 'Damaged battens or felt underneath'],
    time: 'Usually a few hours.',
    diy: 'Not a DIY job: working on a roof is dangerous without the right access equipment.',
  },
  'ridge-tiles-repaired-1-3-tiles': {
    included: 'Rebedding or replacing one to three ridge tiles, in mortar or a dry-fix system.',
    drivers: ['Scaffolding or access equipment', 'More of the ridge needing work', 'Dry-fix systems instead of mortar'],
    time: 'Usually a few hours.',
    diy: 'Not a DIY job: working at height on a roof needs proper access equipment.',
  },
  'outside-tap-fitted-on-the-kitchen-wall': {
    included: 'Teeing off the kitchen cold supply, running pipe through the wall, and fitting the outside tap with a double check valve and an isolating valve inside.',
    drivers: ['No pipework near the outside wall, so a longer run is needed', 'A tap at the bottom of the garden with a buried supply', 'Frost-proof or lockable taps'],
    time: 'Usually half a day.',
    paperwork: 'Outside taps must be protected against back-siphoning (usually a double check valve), under the water fittings regulations.',
    diy: 'Kits are sold for DIY, but drilling through the wall and getting the back-flow protection right is easier for a plumber.',
  },
  'toilet-replaced-close-coupled-supply-and-fit': {
    included: 'A standard close-coupled toilet, removing the old one, fitting the new pan and cistern, connecting the water and waste, and testing.',
    drivers: ['Wall-hung or concealed-cistern toilets', 'Moving the toilet or changing the waste position', 'Rotten floorboards or damaged flooring under the old toilet', 'Disposal of the old toilet'],
    time: 'Usually half a day.',
    diy: 'Possible for confident DIYers, but a badly sealed waste connection leaks into the floor, so many people use a plumber.',
  },
  'kitchen-mixer-tap-replaced-with-new-tap-lines': {
    included: 'Removing the old tap and fitting your new kitchen mixer with new flexible tap connectors, then testing for leaks.',
    drivers: ['Seized nuts and old pipework under the sink', 'Boiling-water or filter taps, which need extra connections', 'No isolation valves, so the water has to be turned off at the stopcock'],
    time: 'Usually 1 to 2 hours.',
    diy: 'A common DIY job if the pipes are standard and there are isolation valves under the sink.',
  },
  'basin-mixer-tap-replaced-with-new-tap-lines': {
    included: 'Removing the old basin tap and fitting the new mixer with new flexible connectors and the waste, then testing.',
    drivers: ['Pop-up wastes that need changing too', 'Wall-mounted taps', 'Tight access behind pedestals or vanity units'],
    time: 'Usually 1 to 2 hours.',
    diy: 'A common DIY job with isolation valves fitted; awkward access is the usual reason to call a plumber.',
  },
  'dishwasher-plumbed-in-freestanding-labour-only': {
    included: 'Connecting a freestanding dishwasher to the existing water supply and waste, and checking it runs without leaks. The machine itself isn’t included.',
    drivers: ['Integrated dishwashers, which take longer to fit', 'No existing valve or waste, so new plumbing is needed', 'A new electrical socket'],
    time: 'Usually under an hour if the connections are already there.',
    diy: 'Straightforward DIY when there’s already a valve and waste connection.',
  },
  'blocked-toilet-cleared-inside-the-house': {
    included: 'Clearing the blockage with plungers or an auger and checking the toilet flushes freely.',
    drivers: ['A blockage in the outside drain, which needs rodding or jetting', 'Repeat blockages that need a CCTV drain survey', 'Emergency or evening call-outs'],
    time: 'Usually under an hour.',
    diy: 'A plunger or toilet auger clears most blockages. If other drains back up too, the problem is outside.',
  },
  'all-radiators-replaced-3-bed-house-6-8-radiators': {
    included: 'Supplying and fitting new panel radiators in place of the old ones, draining and refilling the system, and new valves where needed.',
    drivers: ['Column, designer or vertical radiators', 'Different sizes that need pipework moving', 'A system clean or powerflush at the same time'],
    time: 'Usually 1 to 2 days.',
    diy: 'Not recommended: draining down and refilling a heating system properly needs experience.',
  },
  'smart-thermostat-fitted-supply-and-fit': {
    included: 'Supplying and fitting the smart thermostat, wiring it to the boiler, and setting up the app.',
    drivers: ['The brand and model', 'Older boilers that need an extra relay or wiring change', 'Smart radiator valves for room-by-room control'],
    time: 'Usually 1 to 2 hours.',
    diy: 'Some models are designed for DIY, but wiring inside the boiler casing is a job for an engineer.',
  },
  'gas-cooker-connected-freestanding-swap-labour-only': {
    included: 'Disconnecting the old cooker and connecting the new one to the existing gas point with a bayonet hose, including safety and tightness checks. The cooker itself isn’t included.',
    drivers: ['Built-in cookers or separate gas hobs', 'Moving or adding a gas point', 'A stability chain or bracket that needs fitting'],
    time: 'Usually under an hour.',
    paperwork: 'Connecting any gas appliance must be done by a Gas Safe registered engineer.',
    diy: 'Not a DIY job: gas work is legally restricted to Gas Safe registered engineers.',
  },
  'bathroom-extractor-fan-replaced-like-for-like': {
    included: 'Removing the old fan and fitting a new one in the same position, wired to the existing supply.',
    drivers: ['Humidity-sensing or timer fans', 'Ceiling fans with loft ducting', 'Fans in the shower zone, which must meet stricter ratings'],
    time: 'Usually 1 to 2 hours.',
    diy: 'Best left to an electrician: bathrooms are special locations with stricter electrical rules.',
  },
  'new-bathroom-extractor-fan-fitted-through-the-wall': {
    included: 'Core-drilling the wall, fitting the fan and outside grille, running a new supply from a switched fused spur or the lighting circuit, and making good.',
    drivers: ['Solid or very thick walls', 'Long ducting runs through the loft', 'A new circuit or fused spur', 'Plastering and decorating afterwards'],
    time: 'Usually 4 to 8 hours.',
    paperwork: 'Electrical work in a bathroom should be certified: ask for a Minor Electrical Installation Works Certificate, or an Electrical Installation Certificate for a new circuit.',
    diy: 'Not a DIY job: bathroom electrics and drilling through the wall are best left to an electrician.',
  },
  'outdoor-socket-fitted-double': {
    included: 'Fitting a weatherproof double socket on an outside wall, with the cable run and RCD protection.',
    drivers: ['A socket away from the house, which needs armoured cable', 'Timer or smart sockets', 'A new circuit from the consumer unit'],
    time: 'Usually 2 to 4 hours.',
    paperwork: 'Outdoor sockets must have RCD protection. Ask for a certificate; a new circuit is notifiable building work.',
    diy: 'Not a DIY job: outdoor electrics are a common cause of shocks.',
  },
  'downlights-fitted-in-one-room-6-8-lights': {
    included: 'Supplying and fitting 6 to 8 LED downlights, cutting the ceiling holes, wiring and testing.',
    drivers: ['Fire-rated downlights under a bedroom or loft', 'Dimmable or smart lighting', 'Bathroom-rated fittings', 'Repairing old ceiling holes'],
    time: 'Usually half a day to a day.',
    paperwork: 'Ask for a Minor Electrical Installation Works Certificate.',
    diy: 'Best left to an electrician, especially in bathrooms or where fire-rated fittings are needed.',
  },
  'ev-charger-installed-7kw-untethered': {
    included: 'Supplying and fitting a 7kW untethered home charger near your parking space, with its own circuit, protection and setup.',
    drivers: ['A long cable run from the consumer unit', 'An old consumer unit or earthing that needs upgrading', 'Tethered or premium chargers', 'Digging a trench to a drive away from the house'],
    time: 'Usually half a day to a day.',
    paperwork: 'It needs its own circuit, which is notifiable: expect an Electrical Installation Certificate and notification to your network operator.',
    diy: 'Not a DIY job.',
  },
  'mains-smoke-alarm-fitted-per-alarm': {
    included: 'Supplying and fitting a mains-powered smoke alarm with battery backup, wired into the lighting circuit or interlinked with other alarms.',
    drivers: ['Interlinking several alarms', 'Heat alarms for kitchens', 'Smart alarms', 'High ceilings'],
    time: 'Usually under an hour per alarm.',
    paperwork: 'Landlords must fit a smoke alarm on every storey of a rented home, and a carbon monoxide alarm in any room with a fixed combustion appliance (except gas cookers).',
    diy: 'Battery alarms are easy DIY. Mains alarms need an electrician.',
  },
  'garden-fence-replaced-10-15-metres-supply-and-fit': {
    included: 'Removing the old fence, setting new posts, fitting panels and gravel boards, and taking away the waste.',
    drivers: ['Concrete posts instead of timber', 'Taller or heavier panels', 'Slopes or awkward access to the garden', 'Disposal of a lot of old fencing'],
    time: 'Usually 1 to 2 days.',
    paperwork: 'Fences over 2 metres (or 1 metre next to a road) usually need planning permission. Agree the boundary with your neighbour first.',
    diy: 'A common DIY job if you’re confident setting posts.',
  },
  'patio-laid-20m-supply-and-fit': {
    included: 'Digging out, laying a sub-base, and laying the slabs on mortar with pointing.',
    drivers: ['Natural stone or porcelain instead of concrete slabs', 'Steps, levels or drainage channels', 'Waste removal and skip hire', 'Difficult access to the garden'],
    time: 'Usually 2 to 5 days.',
    paperwork: 'Front gardens over 5m² need permeable paving or drainage to a lawn or border, otherwise planning permission is required.',
    diy: 'Possible for a keen DIYer, but the groundwork and levels decide whether a patio lasts.',
  },
  'small-tree-felled-under-25ft': {
    included: 'Felling the tree in sections, cutting up the wood and clearing the site. Stump removal is usually extra.',
    drivers: ['Trees close to buildings or power lines', 'No access for a chipper', 'Stump grinding', 'Taking all the wood away'],
    time: 'Usually half a day.',
    paperwork: 'Check with your council first: trees with a Tree Preservation Order, or in a conservation area, need permission or notice before work.',
    diy: 'Not recommended: felling is one of the most dangerous garden jobs. Use an insured tree surgeon.',
  },
  'medium-tree-felled-25-50ft': {
    included: 'Climbing and dismantling the tree in sections, lowering them safely, chipping the brash and clearing the site. Stump removal is usually extra.',
    drivers: ['Trees near buildings, roads or power lines', 'Needing a cherry picker or crane', 'Stump grinding', 'Wood removal'],
    time: 'Usually 1 day.',
    paperwork: 'Check with your council for Tree Preservation Orders or conservation area rules before work starts.',
    diy: 'Not a DIY job: use an insured, qualified tree surgeon.',
  },
  'tree-stump-removed-single-over-5-inches-across': {
    included: 'Removing one stump, either by digging it out or grinding it below ground level, and filling the hole.',
    drivers: ['Larger or multiple stumps', 'Stumps next to walls, paths or pipes', 'Removing the roots as well'],
    time: 'Usually a few hours.',
    diy: 'Small stumps can be dug out by hand; anything larger needs a stump grinder.',
  },
  'small-hedge-removed': {
    included: 'Cutting down a small hedge, digging out the roots where possible, and taking the waste away.',
    drivers: ['Longer or taller hedges', 'Removing all the roots', 'Waste disposal'],
    time: 'Usually half a day.',
    paperwork: 'Avoid cutting hedges in the bird nesting season (roughly March to August) if birds are nesting: disturbing an active nest is an offence.',
    diy: 'A manageable DIY job for small hedges, though root removal is hard work.',
  },
  'shed-roof-re-felted-8m-mineral-felt': {
    included: 'Removing the old felt, replacing damaged boards if agreed, and fitting new mineral felt with battens and edging.',
    drivers: ['Torch-on or rubber (EPDM) instead of basic felt', 'Rotten roof boards that need replacing', 'Larger sheds or awkward access'],
    time: 'Usually 1 day.',
    diy: 'A common DIY job on a small shed roof.',
  },
  'minor-chimney-repair': {
    included: 'Small repairs such as replacing loose bricks, repairing the flaunching or refixing a pot, from a ladder or roof ladder.',
    drivers: ['Scaffolding', 'Damaged lead flashing', 'More extensive repointing or rebuilding'],
    time: 'Usually half a day to a day.',
    diy: 'Not a DIY job: chimney work at height needs proper access equipment.',
  },
  'chimney-repointed': {
    included: 'Raking out the old mortar joints on the chimney stack and repointing them, usually with scaffolding.',
    drivers: ['Scaffolding', 'Lime mortar on older houses', 'Flashing or flaunching repairs found at the same time'],
    time: 'Usually 1 to 3 days, plus scaffolding.',
    diy: 'Not a DIY job: it needs scaffolding and safe working at height.',
  },
  'roof-cleaned-semi-detached-pressure-washing': {
    included: 'Pressure washing moss and dirt off the roof tiles and clearing the debris from the gutters.',
    drivers: ['Soft washing or biocide treatment', 'Steep or high roofs', 'Fragile or older tiles'],
    time: 'Usually 1 day.',
    paperwork: 'Pressure washing can damage some tiles and wash away granules. Ask whether a soft wash suits your roof.',
    diy: 'Not a DIY job: working on a roof is dangerous without access equipment.',
  },
  'gutters-replaced-upvc-3-bed-semi-detached': {
    included: 'Removing the old guttering and downpipes, and fitting new uPVC gutters, brackets and downpipes.',
    drivers: ['Scaffolding or access towers', 'Rotten fascia boards that also need replacing', 'Cast iron or aluminium instead of uPVC'],
    time: 'Usually 1 day.',
    diy: 'Not a DIY job for upper floors: safe access at height is the main cost and the main risk.',
  },
}
