// The jobs and typical UK price ranges for "Is this quote fair?". Shared by /tools, /quote-check, the homepage
// quick check and company pages. [job, typical low (£), typical high (£), trade, source URL (optional)].
// Everyday jobs: single visit, standard parts, from published trade price guides.
// Bigger jobs: supply and fit including labour, from the cited 2026 UK cost guide (checked December 2026).
window.HOBWELL_QUOTE_JOBS = [
  ['Leaking or dripping tap', 95, 175, 'plumbing'],
  ['Leaking pipe or joint', 100, 200, 'plumbing'],
  ['Blocked sink, bath or shower', 80, 150, 'plumbing'],
  ['Toilet running or not flushing', 90, 170, 'plumbing'],
  ['Boiler losing pressure', 90, 180, 'heating'],
  ['Boiler service', 75, 120, 'heating'],
  ['Gas safety check (boiler and hob)', 60, 90, 'heating', 'https://myjobquote.co.uk/costs/gas-safety-certificate'],
  ['Radiator cold, noisy or leaking', 85, 180, 'heating'],
  ['No heating or hot water', 120, 300, 'heating'],
  ['Powerflush (3-bed home, 8–9 radiators)', 470, 520, 'heating', 'https://myjobquote.co.uk/costs/power-flush-cost'],
  ['New combi boiler fitted (mid-range, like-for-like swap)', 1800, 2800, 'heating', 'https://myjobquote.co.uk/costs/installing-a-new-boiler'],
  ['Fuse box keeps tripping', 90, 200, 'electrical'],
  ['Socket or switch not working', 70, 140, 'electrical'],
  ['New double socket', 90, 180, 'electrical'],
  ['Light fitting replaced', 60, 130, 'electrical'],
  ['Electrical safety check (EICR), 2–3 bed house', 150, 250, 'electrical', 'https://myjobquote.co.uk/costs/electrical-safety-certificate'],
  ['Consumer unit (fuse box) replaced, 10-way', 480, 640, 'electrical', 'https://myjobquote.co.uk/costs/replace-a-fuse-box'],
  ['Door won’t latch or close', 60, 120, 'handyman'],
  ['Lock repair or replacement', 80, 180, 'handyman'],
  ['Gutters cleared (semi-detached house)', 70, 150, 'outside'],
  ['Fence panel replaced (one panel)', 100, 200, 'outside'],
  ['Five roof tiles replaced (concrete)', 200, 230, 'roofing', 'https://myjobquote.co.uk/costs/replacing-roof-tiles'],
  ['Ridge tiles repaired (1–3 tiles)', 225, 275, 'roofing', 'https://myjobquote.co.uk/costs/replacing-roof-ridge-tiles'],
  ['Gutters replaced, uPVC (3-bed semi-detached)', 1300, 1600, 'roofing', 'https://myjobquote.co.uk/costs/replace-guttering'],
];
