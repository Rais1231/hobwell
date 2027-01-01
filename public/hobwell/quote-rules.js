// The checks the quote and contract analyser (/tools/quote-analyser) runs on a pasted quote, in the visitor's own
// browser. Each rule reads wording only, never meaning, so its advice says what to ask rather than what's wrong.
//
//   id        stable name, sent with "Did we miss something?" feedback (never the quote itself)
//   kind      which quotes it applies to: 'any', 'home', 'web' or 'accounting'
//   when      'missing': flag if none of `find` appears; 'present': flag if any of `find` appears
//   tone      'warn' (worth fixing before you sign), 'ask' (ask about it), 'good' (reassuring)
//   onlyIf    optional: the rule only runs if one of these appears too
//
// To improve the analyser, edit or add rules here. Keep the advice short and plain.
window.HOBWELL_QUOTE_RULES = [
  // ---- Price and VAT ----
  { id: 'vat-plus', kind: 'any', when: 'present', tone: 'warn', find: [/\+\s*vat\b/i, /\bplus\s+vat\b/i, /\bex(?:cl(?:uding)?|\.)?\s*vat\b/i, /\bexclusive of vat\b/i],
    title: 'The price is plus VAT', advice: 'If they’re VAT registered, 20% will be added. Ask for the total including VAT.' },
  { id: 'vat-included', kind: 'any', when: 'present', tone: 'good', find: [/\binc(?:l(?:uding|usive)?|\.)?\s*(?:of\s+)?vat\b/i, /\bvat\s+inc(?:luded|l\.?)?\b/i, /\bnot\s+vat\s+registered\b/i],
    title: 'VAT is mentioned clearly', advice: 'Good: the quote says how VAT is handled.' },
  { id: 'vat-missing', kind: 'any', when: 'missing', tone: 'ask', find: [/\bvat\b/i],
    title: 'No mention of VAT', advice: 'Ask whether the price includes VAT. If they’re VAT registered and it doesn’t, 20% could be added at the end.' },
  { id: 'provisional', kind: 'any', when: 'present', tone: 'warn', find: [/\bprovisional\s+sum/i, /\bp\.?\s?c\.?\s+sum/i, /\bprime\s+cost/i, /\bsubject\s+to\b/i, /\bestimate\s+only\b/i, /\bestimated\s+(?:cost|price|total)\b/i, /\bapprox(?:imately|\.)?\s*£/i, /\bfrom\s+£/i, /(?<!\b(?:dates?|start(?:ing)?|finish(?:ing)?|completion|arrival|visit)\b[^.\n]{0,20})\bto\s+be\s+confirmed\b/i, /(?<!\b(?:dates?|start(?:ing)?|finish(?:ing)?|completion|arrival|visit)\b[^.\n]{0,20})\btbc\b/i],
    title: 'Some of the price may change', advice: 'Words like “provisional sum”, “subject to”, “approx.” or “TBC” mean parts of the price aren’t fixed. Ask what could change, by how much, and agree that any extra is priced in writing before it’s done.' },
  { id: 'validity', kind: 'any', when: 'missing', tone: 'ask', find: [/\bvalid\s+(?:for|until)\b/i, /\bquote\s+(?:is\s+)?valid\b/i, /\bprice\s+(?:is\s+)?held\b/i, /\bfixed\s+price\b/i],
    title: 'No date the price is held until', advice: 'Ask how long the price is fixed for, especially if the start date is weeks away.' },

  // ---- Paying ----
  { id: 'pay-upfront', kind: 'any', when: 'present', tone: 'warn', find: [/\b(?:full|100\s*%)\s+(?:payment\s+)?(?:up\s?front|in\s+advance|before\s+(?:work|starting))/i, /\bpayment\s+in\s+advance\b/i, /\bpaid\s+in\s+full\s+before\b/i],
    title: 'Full payment up front', advice: 'Paying everything before the work is done is a big risk. Pay in stages as work is completed, and keep any deposit to what’s needed for materials.' },
  { id: 'deposit-large', kind: 'any', when: 'present', tone: 'warn', find: [/\b(?:[3-9]\d|100)\s*%\s*(?:deposit|up\s?front|in\s+advance|on\s+(?:booking|acceptance|order))/i, /\bdeposit\s+(?:of\s+)?(?:[3-9]\d|100)\s*%/i],
    title: 'A large deposit', advice: 'A deposit of 30% or more is a lot to risk before work starts. Ask to pay a smaller deposit, linked to materials, and the rest in stages as work is done. Pay deposits by credit card where you can.' },
  { id: 'pay-cash', kind: 'any', when: 'present', tone: 'warn', find: [/\bcash\s+only\b/i, /\bcash\s+(?:price|discount|preferred|please)\b/i, /\bprefer(?:s|red)?\s+(?:payment\s+(?:in|by)\s+)?cash\b/i, /(?<!\b(?:no|not|never|don.t|won.t|cannot|can.t)\b[^.\n]{0,25})\b(?:in|by|with)\s+cash\b/i, /(?<!\b(?:no|not|never|don.t|won.t|cannot|can.t)\b[^.\n]{0,25})\bcash\s+(?:on\s+(?:completion|the\s+day|arrival|finish)|payment|deposit|balance|up\s?front|in\s+hand)\b/i],
    title: 'Asks for cash', advice: 'Cash leaves you with little proof or protection. Pay by bank transfer or card, and by credit card for deposits where you can.' },
  { id: 'schedule-missing', kind: 'any', when: 'missing', tone: 'ask', find: [/\bstage\s+payment/i, /\bmilestone/i, /\binstal(?:l)?ments?\b/i, /\bon\s+completion\b/i, /\bbalance\b/i, /\binterim\b/i, /\bpayment\s+terms\b/i, /\bwithin\s+\d+\s+days\b/i, /\b\d{1,3}\s*%\s+(?:on|at|when|after)\b/i, /\bon\s+(?:launch|delivery|go[\s-]?live|sign[\s-]?off)\b/i],
    title: 'No payment schedule', advice: 'Agree in writing what you pay and when: for example a small deposit, a stage payment, and the balance on completion.' },

  // ---- Scope ----
  { id: 'materials-missing', kind: 'home', when: 'missing', find: [/\bmaterials?\b/i, /\bparts?\b/i, /\bsupply\s+(?:and|&)\s+fit\b/i, /\bsupplied\b/i, /\bfitted\b/i], tone: 'ask',
    title: 'Doesn’t say whether materials are included', advice: 'Ask whether the price includes materials and parts, and who chooses and buys them.' },
  { id: 'waste-missing', kind: 'home', when: 'missing', tone: 'ask', find: [/\bwaste\b/i, /\bskip\b/i, /\bdisposal\b/i, /\bdispose\b/i, /\bclear(?:ance|\s+away|\s+up)\b/i, /\brubbish\b/i, /\bmake\s+good\b/i, /\btak(?:e|en)\s+away\b/i, /\bremov(?:e|ed|al)\s+(?:of\s+)?(?:the\s+)?old\b/i],
    title: 'Nothing about clearing up', advice: 'Ask whether removing waste, a skip and making good (filling, tidying) are included.' },
  { id: 'dates-missing', kind: 'any', when: 'missing', tone: 'ask', find: [/\bstart(?:ing)?\s+(?:date|on|from)\b/i, /\bcommenc/i, /\bweek\s+commencing\b/i, /\bw\/c\b/i, /\b\d+\s+(?:working\s+)?(?:days?|weeks?)\b/i, /\bcomplet(?:e|ion)\s+(?:by|date)\b/i, /\bdeadline\b/i],
    title: 'No start date or timescale', advice: 'Ask when they can start and how long the work will take, and put both in writing.' },

  // ---- Protection ----
  { id: 'guarantee', kind: 'any', when: 'present', tone: 'good', find: [/\bguarantee/i, /\bwarrant(?:y|ies)\b/i],
    title: 'A guarantee or warranty is mentioned', advice: 'Good. Check how long it lasts, what it covers, and whether it’s insurance-backed.' },
  { id: 'guarantee-missing', kind: 'any', when: 'missing', tone: 'ask', find: [/\bguarantee/i, /\bwarrant(?:y|ies)\b/i],
    title: 'No guarantee or warranty', advice: 'Ask what guarantee they give on the work, how long it lasts, and get it in writing.' },
  { id: 'insurance-missing', kind: 'home', when: 'missing', tone: 'ask', find: [/\binsur(?:ed|ance)\b/i, /\bpublic\s+liability\b/i],
    title: 'No mention of insurance', advice: 'Ask to see their public liability insurance certificate before work starts.' },
  { id: 'certificate', kind: 'home', when: 'missing', tone: 'warn',
    onlyIf: [/\bboiler\b/i, /\bgas\b/i, /\bconsumer\s+unit\b/i, /\bfuse\s*box\b/i, /\brewir/i, /\bnew\s+circuit\b/i, /\bwindows?\b/i, /\bdoors?\b/i, /\bextension\b/i, /\bloft\s+conversion\b/i],
    find: [/\bcertificate\b/i, /\bgas\s+safe\b/i, /\bniceic\b/i, /\bnapit\b/i, /\bpart\s+p\b/i, /\bfensa\b/i, /\bcertass\b/i, /\bbuilding\s+(?:regs|regulations|control)\b/i, /\bcompetent\s+person\b/i],
    title: 'No certificate or Building Regulations sign-off mentioned', advice: 'Gas work, most electrical work, replacement windows and doors, and extensions need a certificate or Building Regulations sign-off. Ask who provides it. Check with the free Building Regulations checker.' },
  { id: 'deposit-non-refundable', kind: 'any', when: 'present', tone: 'warn', find: [/\bnon[\s-]?refundable\b/i, /\bdeposits?\s+(?:is|are)\s+not\s+refundable\b/i, /\bno\s+refunds?\b/i],
    title: 'A non-refundable deposit', advice: 'A term that keeps your whole deposit whatever happens may be unfair under the Consumer Rights Act 2015. Ask what the deposit pays for (usually materials) and what you’d get back if you cancel.' },
  { id: 'limits-liability', kind: 'any', when: 'present', tone: 'warn', find: [/\bno\s+liability\b/i, /\bnot\s+(?:be\s+)?(?:held\s+)?liable\b/i, /\baccepts?\s+no\s+(?:responsibility|liability)\b/i, /\bat\s+(?:the\s+)?(?:customer|client|owner)['’]?s?\s+own\s+risk\b/i],
    title: 'They limit their responsibility', advice: 'A business can’t exclude its duty to do the work with reasonable care and skill (Consumer Rights Act 2015). Ask them to explain or remove this.' },
  { id: 'building-regs', kind: 'home', when: 'missing', tone: 'ask', find: [/\bbuilding\s+reg(?:ulation)?s?\b/i, /\bbuilding\s+control\b/i, /\bpart\s+p\b/i, /\bcompetent\s+person\b/i, /\bcompletion\s+certificate\b/i, /\b(?:eic|electrical\s+installation\s+certificate)\b/i, /\bfensa\b/i, /\bcertass\b/i, /\bgas\s+safe\b/i, /\bnotif(?:y|ied|iable)\b/i],
    onlyIf: [/\bre-?wir/i, /\bconsumer\s+unit\b/i, /\bfuse\s*box\b/i, /\bnew\s+circuit/i, /\bboiler\s+(?:install|replace|swap)/i, /\b(?:install|replace|fit)\w*\s+(?:a\s+|the\s+|new\s+)?boiler\b/i, /\bnew\s+boiler\b/i, /\bheat\s+pump\b/i, /\breplacement\s+windows?\b/i, /\bnew\s+windows?\b/i, /\bextension\b/i, /\bloft\s+conversion\b/i, /\bknock(?:ing)?\s+through\b/i, /\bremov\w*\s+(?:a\s+|the\s+)?(?:load[\s-]?bearing\s+)?wall\b/i],
    title: 'Who signs it off under Building Regulations?', advice: 'This kind of work usually needs Building Regulations sign-off, through a registered scheme (for example Part P for electrics, Gas Safe for boilers, FENSA for windows) or building control. Ask who will notify it and which certificate you’ll get. You’ll need it when you sell.' },
  { id: 'cancellation', kind: 'home', when: 'missing', tone: 'ask', find: [/\bcancel/i, /\b14\s+days\b/i, /\bcooling[\s-]?off\b/i],
    title: 'No cancellation rights mentioned', advice: 'If you agree the contract at home rather than at their premises, you usually have 14 days to cancel, and they should tell you so in writing.' },

  // ---- Websites and software ----
  { id: 'web-ownership', kind: 'web', when: 'missing', tone: 'warn', find: [/\bown(?:ership|s|ed)?\b/i, /\bintellectual\s+property\b/i, /\bcopyright\b/i, /\btransfer\b/i, /\bhand\s?over\b/i],
    title: 'Doesn’t say who owns the website', advice: 'Agree in writing that you own the code, content and domain name once you’ve paid, and that they’ll hand them over if you leave.' },
  { id: 'web-running-costs', kind: 'web', when: 'missing', tone: 'ask', find: [/\bper\s+month\b/i, /\bmonthly\b/i, /\/\s?month\b/i, /\bpcm\b/i, /\bper\s+year\b/i, /\bannual(?:ly)?\b/i, /\bhosting\b/i, /\bmaintenance\b/i],
    title: 'No running costs after launch', advice: 'Ask what hosting, updates, security and support cost each month or year after launch, and how you can cancel.' },
  { id: 'web-scope', kind: 'web', when: 'missing', tone: 'ask', find: [/\bpages?\b/i, /\brevisions?\b/i, /\bround(?:s)?\s+of\s+(?:changes|amends)\b/i, /\bscope\b/i, /\bdeliverables?\b/i],
    title: 'The scope isn’t pinned down', advice: 'Ask for a list of what’s included: pages, features, rounds of changes, and what counts as extra.' },

  // ---- Accountants ----
  { id: 'acct-fee', kind: 'accounting', when: 'missing', tone: 'ask', find: [/\bfixed\s+fee\b/i, /\bper\s+(?:month|year|annum)\b/i, /\bannual\s+fee\b/i, /\bmonthly\s+fee\b/i],
    title: 'No fixed fee', advice: 'Ask for a fixed fee in writing, and what it covers: accounts, tax returns, payroll, VAT returns.' },
  { id: 'acct-body', kind: 'accounting', when: 'missing', tone: 'ask', find: [/\bicaew\b/i, /\bacca\b/i, /\baat\b/i, /\bciot\b/i, /\batt\b/i, /\bchartered\b/i, /\bicas\b/i],
    title: 'No professional body mentioned', advice: 'Ask which professional body they belong to (such as ICAEW, ACCA, AAT or CIOT) and who supervises them for anti-money laundering.' },
  { id: 'acct-enquiry', kind: 'accounting', when: 'missing', tone: 'ask', find: [/\benquir(?:y|ies)\b/i, /\bfee\s+protection\b/i, /\binvestigation\b/i],
    title: 'Nothing about HMRC enquiries', advice: 'Ask what happens and what it costs if HMRC opens an enquiry, and whether fee protection insurance is included.' },
];

// Words that tell the analyser what kind of quote it is.
window.HOBWELL_QUOTE_KINDS = {
  web: [/\bwebsite\b/i, /\bweb\s+design\b/i, /\bdomain\b/i, /\bhosting\b/i, /\bwordpress\b/i, /\bshopify\b/i, /\bseo\b/i, /\bapp\s+development\b/i, /\bsoftware\b/i],
  accounting: [/\baccounts\b/i, /\btax\s+return\b/i, /\bself\s+assessment\b/i, /\bbookkeeping\b/i, /\bpayroll\b/i, /\bvat\s+returns?\b/i, /\bengagement\s+letter\b/i, /\bcorporation\s+tax\b/i],
};
