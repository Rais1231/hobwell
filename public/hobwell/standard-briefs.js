// One-tap starts for common jobs: /brief?start=<slug> opens the job post already written, so nobody faces a blank
// box. The typical UK price comes from quote-jobs.js (the same ranges as the quote checker), matched by "job", so
// the two can never disagree; "range" is only for jobs that list doesn't cover. Shown on the job post page, the
// homepage and each trade's local pages (lib/standard-briefs.ts reads this file). The data is JSON-compatible.
window.HOBWELL_STANDARD_BRIEFS = [
  {
    "slug": "boiler-service",
    "job": "Boiler service",
    "service": "Heating",
    "title": "Annual boiler service",
    "description": "We’d like our gas boiler serviced by a Gas Safe registered engineer, with a written record of the service.",
    "scope": "One gas boiler. Please say what the service includes, whether a flue gas analysis is done, and if any parts are likely to be needed.",
    "access": "Boiler location and its make and model, if you know them."
  },
  {
    "slug": "gas-safety-check",
    "job": "Gas safety check (boiler and hob)",
    "service": "Heating",
    "title": "Gas safety check and certificate",
    "description": "We need a gas safety check of the boiler and gas hob by a Gas Safe registered engineer, with the certificate (CP12).",
    "scope": "A gas boiler and a gas hob. Please confirm the certificate is included and the price for any extra gas appliances.",
    "access": "Whether it’s for a let property, and how the engineer can get in."
  },
  {
    "slug": "no-heating-or-hot-water",
    "job": "No heating or hot water",
    "service": "Heating",
    "title": "No heating or hot water: find and fix the fault",
    "description": "Our heating and hot water have stopped working. We need an engineer to find the fault and fix it, or explain the options.",
    "scope": "Please quote for the call-out and diagnosis, and say before any repair what it would cost.",
    "access": "Boiler make and model, any error code on the display, and when it stopped."
  },
  {
    "slug": "new-combi-boiler",
    "job": "New combi boiler fitted (mid-range, like-for-like swap)",
    "service": "Heating",
    "title": "Replace our boiler with a new combi",
    "description": "We’d like our boiler replaced with a new mid-range combi boiler in the same place, fitted and registered by a Gas Safe engineer.",
    "scope": "Like-for-like swap. Please include the boiler make and model, warranty length, flushing the system, a filter, and registration with the council.",
    "access": "Current boiler type and age, number of bedrooms and bathrooms, and where the boiler is."
  },
  {
    "slug": "radiator-fault",
    "job": "Radiator cold, noisy or leaking",
    "service": "Heating",
    "title": "Fix a cold, noisy or leaking radiator",
    "description": "One or more radiators are cold, noisy or leaking. We’d like it checked and fixed.",
    "scope": "Please quote for diagnosis and repair, including any valves or parts, and say if bleeding or balancing the system is included.",
    "access": "How many radiators are affected and which rooms."
  },
  {
    "slug": "dripping-tap",
    "job": "Leaking or dripping tap",
    "service": "Plumbing",
    "title": "Repair a dripping tap",
    "description": "A tap drips even when it’s fully turned off. We’d like it repaired, or advice on a replacement if that makes more sense.",
    "scope": "One tap. Please include any washers or cartridges, and check with us before replacing the whole tap.",
    "access": "Which room, and whether there’s an isolating valve under the sink."
  },
  {
    "slug": "blocked-sink",
    "job": "Blocked sink, bath or shower",
    "service": "Plumbing",
    "title": "Clear a blocked sink, bath or shower",
    "description": "A sink, bath or shower is draining slowly or blocked. We’d like it cleared and the cause explained.",
    "scope": "One waste pipe. Please say if the price changes if the blockage is further down the drain.",
    "access": "Which fixture, and whether other drains are slow too."
  },
  {
    "slug": "toilet-running",
    "job": "Toilet running or not flushing",
    "service": "Plumbing",
    "title": "Fix a running or poorly flushing toilet",
    "description": "Our toilet keeps running, or won’t flush properly. We’d like it repaired.",
    "scope": "One toilet. Please include the fill valve or flush mechanism if needed.",
    "access": "Whether it’s a push-button or lever flush, and if the cistern is concealed."
  },
  {
    "slug": "eicr",
    "job": "Electrical safety check (EICR), 2–3 bed house",
    "service": "Electrical",
    "title": "Electrical safety check (EICR)",
    "description": "We need an Electrical Installation Condition Report (EICR) for our home from a registered electrician.",
    "scope": "A 2–3 bedroom house. Please confirm the report is included, and that any repairs needed are quoted separately before they’re done.",
    "access": "Whether it’s for a let property, and the age of the fuse box if you know it."
  },
  {
    "slug": "consumer-unit",
    "job": "Consumer unit (fuse box) replaced, 10-way",
    "service": "Electrical",
    "title": "Replace our fuse box (consumer unit)",
    "description": "We’d like our old fuse box replaced with a modern consumer unit by a registered electrician, with the certificate.",
    "scope": "Around 10 circuits. Please include testing, the Building Regulations certificate, and say if any faults found would cost extra.",
    "access": "Where the fuse box is, and roughly how old it is."
  },
  {
    "slug": "fuse-box-tripping",
    "job": "Fuse box keeps tripping",
    "service": "Electrical",
    "title": "Find out why our electrics keep tripping",
    "description": "A switch in our fuse box keeps tripping. We’d like an electrician to find the fault and fix it.",
    "scope": "Please quote for fault-finding, and say what the repair would cost before doing it.",
    "access": "Which circuit trips, and whether it happens with a particular appliance."
  },
  {
    "slug": "new-socket",
    "job": "New double socket",
    "service": "Electrical",
    "title": "Fit a new double socket",
    "description": "We’d like a new double socket fitted by a registered electrician.",
    "scope": "One double socket. Please say whether that includes making good the wall, and any certificate.",
    "access": "Which room, and the wall type if you know it."
  },
  {
    "slug": "light-fitting",
    "job": "Light fitting replaced",
    "service": "Electrical",
    "title": "Replace a light fitting",
    "description": "We’d like a ceiling light replaced with a new fitting we’ve bought (or one you can supply).",
    "scope": "One light fitting. Please say if supplying the fitting is extra.",
    "access": "Ceiling height and the room."
  },
  {
    "slug": "lock-repair",
    "job": "Lock repair or replacement",
    "service": "Handyman",
    "title": "Repair or replace a door lock",
    "description": "A door lock is sticking or broken. We’d like it repaired or replaced.",
    "scope": "One lock. Please say whether the new lock meets insurance standards (for example British Standard), and include parts.",
    "access": "Which door, and the lock type if you know it."
  },
  {
    "slug": "door-wont-close",
    "job": "Door won’t latch or close",
    "service": "Handyman",
    "title": "Fix a door that won’t close or latch",
    "description": "An internal door won’t close or latch properly. We’d like it adjusted or repaired.",
    "scope": "One door. Please include hinges, the latch or planing if needed.",
    "access": "Which room."
  },
  {
    "slug": "gutters-cleared",
    "job": "Gutters cleared (semi-detached house)",
    "service": "Roof & driveway cleaning",
    "title": "Clear our gutters",
    "description": "We’d like our gutters cleared and the downpipes checked.",
    "scope": "A semi-detached house. Please say if you take the waste away, and whether you send photos before and after.",
    "access": "Number of storeys, and access around the house."
  },
  {
    "slug": "fence-panel",
    "job": "Fence panel replaced (one panel)",
    "service": "Gardening & fencing",
    "title": "Replace a fence panel",
    "description": "A fence panel is broken or blown down. We’d like it replaced.",
    "scope": "One standard 6ft panel. Please say whether the posts need replacing too, and include taking the old panel away.",
    "access": "Side access to the garden, and whose fence it is if you know."
  },
  {
    "slug": "roof-tiles",
    "job": "Five roof tiles replaced (concrete)",
    "service": "Roofing & driveways",
    "title": "Replace slipped or broken roof tiles",
    "description": "A few roof tiles have slipped or broken. We’d like them replaced and the roof checked around them.",
    "scope": "Up to five concrete tiles. Please say if scaffolding or a cherry picker is needed, and send photos of the repair.",
    "access": "Number of storeys, and where the tiles are."
  },
  {
    "slug": "leaking-pipe",
    "job": "Leaking pipe or joint",
    "service": "Plumbing",
    "title": "Fix a leaking or burst pipe",
    "description": "A pipe or joint is leaking, or has burst. We’d like it repaired, and the pipes nearby checked.",
    "scope": "One leak. The water is turned off at the stopcock if it’s a burst. Please include parts, and say if anything else needs fixing before you do it.",
    "access": "Where the pipe is (loft, kitchen, under the floor), and whether the water is turned off."
  },
  {
    "slug": "boiler-losing-pressure",
    "job": "Boiler losing pressure",
    "service": "Heating",
    "title": "Boiler keeps losing pressure",
    "description": "Our boiler keeps dropping below 1 bar and we have to top it up with the filling loop. We’d like the cause found and fixed.",
    "scope": "Please check for leaks, the pressure relief valve and the expansion vessel, and say what the repair costs before doing it.",
    "access": "Boiler make and model, and how often you’ve had to top it up."
  },
  {
    "slug": "ridge-tiles",
    "job": "Ridge tiles repaired (1–3 tiles)",
    "service": "Roofing & driveways",
    "title": "Repair loose ridge tiles",
    "description": "Some ridge tiles along the top of our roof are loose or have come off. We’d like them re-bedded or replaced.",
    "scope": "One to three ridge tiles. Please say if scaffolding is needed, and send photos of the repair.",
    "access": "Number of storeys, and whether any tiles have fallen."
  },
  {
    "slug": "air-conditioning",
    "service": "Air conditioning / HVAC",
    "range": [1250, 3000],
    "title": "Fit air conditioning in one room",
    "description": "We’d like a wall-mounted split air conditioning unit fitted in one room, by an F-Gas certified engineer.",
    "scope": "One room. Please include the unit make, model and kW rating, the pipe run, any electrical work, and the warranty. We’d like it to heat as well as cool if possible.",
    "access": "Which room and floor, its rough size, and where the outdoor unit could go."
  },
  {
    "slug": "patio-cleaning",
    "service": "Roof & driveway cleaning",
    "range": [80, 150],
    "title": "Pressure wash a patio",
    "description": "We’d like our patio pressure washed to remove moss, algae and weeds.",
    "scope": "A patio of up to about 30 square metres. Please say how you’ll treat the surface, and whether re-sanding or sealing is extra.",
    "access": "The surface (block paving, concrete, natural stone, porcelain), its rough size, and whether there’s an outside tap."
  },
  {
    "slug": "driveway-clean-seal",
    "service": "Roof & driveway cleaning",
    "range": [300, 700],
    "title": "Clean and seal a driveway",
    "description": "We’d like our driveway pressure washed, the joints re-sanded, and the surface sealed.",
    "scope": "One driveway. Please price the cleaning, re-sanding and sealing, and say whether clearing the waste is included.",
    "access": "The surface (block paving, tarmac, concrete), its rough size, and whether there’s an outside tap."
  },
  {
    "slug": "single-storey-extension",
    "service": "Building & extensions",
    "range": [36000, 70000],
    "title": "Build a single-storey extension",
    "description": "We’d like quotes to build a single-storey extension, such as a kitchen and dining room at the back of the house.",
    "scope": "About 20 square metres. Please price the build from our drawings, say what’s excluded (VAT, kitchen, fees), and include a stage payment schedule.",
    "access": "House type and age, rough size, whether you have drawings and approvals, and side access."
  },
  {
    "slug": "loft-conversion",
    "service": "Building & extensions",
    "range": [37500, 61000],
    "title": "Convert our loft",
    "description": "We’d like quotes for a loft conversion with a bedroom, and a shower room if there’s space.",
    "scope": "Please say which type you recommend (rooflight, dormer, hip-to-gable), and include the stairs, fire safety work and Building Regulations sign-off.",
    "access": "House type and age, roof shape, and the head height from the joists to the ridge if you know it."
  },
  {
    "slug": "self-assessment",
    "service": "Accounting & tax",
    "range": [150, 250],
    "title": "Self Assessment tax return",
    "description": "We’d like an accountant to prepare and file a Self Assessment tax return for the 2025 to 2026 tax year.",
    "scope": "One return. Please say what’s included, whether the fee is fixed, and what you need from us.",
    "access": "Your main income (self-employed, rental, director, other), and whether you’ve filed before."
  }
];
