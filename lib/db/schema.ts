import { boolean, date, index, integer, jsonb, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core'

/** The ad or tagged link a visit started from (lib/signup-source.ts): utm_source, medium, campaign, term (ad set), content (ad). */
export type AdSource = { source: string; medium?: string; campaign?: string; term?: string; content?: string; landing?: string }

// One-question visitor survey answers (lib/visitor-feedback.ts). Anonymous: no user, email or IP is stored, and
// free text is scrubbed of contact details before it's saved.
export const visitorFeedback = pgTable('visitor_feedback', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  question: text('question').notNull(),
  answer: text('answer').notNull(),
  note: text('note'),
  page: text('page').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// The doorstep scam radar (lib/doorstep.ts). Reports are anonymous: a postcode district, what was offered and how,
// a scrubbed note, and "reporter", a one-way code from the visitor's connection (keyed with the site secret) so
// one person can't make a warning alone. No IP, name, email or business is stored. Deleted after 90 days.
export const doorstepReport = pgTable('doorstep_report', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  district: text('district').notNull(),
  offer: text('offer').notNull(),
  tactics: text('tactics').array().notNull().default([]),
  note: text('note'),
  reporter: text('reporter').notNull(),
  hidden: boolean('hidden').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// Weekly "doorstep warnings for my area" emails, double opt-in like company alerts.
export const doorstepAlert = pgTable(
  'doorstep_alert',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    email: text('email').notNull(),
    district: text('district').notNull(),
    confirmToken: text('confirm_token').notNull().unique(),
    unsubscribeToken: text('unsubscribe_token').notNull().unique(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    lastSentAt: timestamp('last_sent_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  t => [uniqueIndex('doorstep_alert_email_district_key').on(t.email, t.district)],
)

// Staff notes per district: when Trading Standards were told about the reports there.
export const doorstepDistrict = pgTable('doorstep_district', {
  district: text('district').primaryKey(),
  toldTradingStandardsAt: timestamp('told_trading_standards_at', { withTimezone: true }),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// The Hobwell Price Index (lib/price-index.ts): prices people chose to add after checking a quote. Only the job,
// price, postcode district and the London/emergency ticks, plus "reporter", a one-way code from the visitor's
// connection (keyed with the site secret) so each person counts once per job. Never a name or a business.
export const pricePoint = pgTable(
  'price_point',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    job: text('job').notNull(),
    price: integer('price').notNull(),
    district: text('district'),
    london: boolean('london').notNull().default(false),
    urgent: boolean('urgent').notNull().default(false),
    reporter: text('reporter').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  t => [uniqueIndex('price_point_reporter_job_key').on(t.reporter, t.job)],
)

// Better Auth tables, shared with the existing hobwell.co.uk database. Column names match the live schema.
export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('emailVerified').notNull().default(false),
  image: text('image'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const session = pgTable('session', {
  id: text('id').primaryKey(),
  expiresAt: timestamp('expiresAt').notNull(),
  token: text('token').notNull().unique(),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
  ipAddress: text('ipAddress'),
  userAgent: text('userAgent'),
  userId: text('userId').notNull().references(() => user.id, { onDelete: 'cascade' }),
})

export const account = pgTable('account', {
  id: text('id').primaryKey(),
  accountId: text('accountId').notNull(),
  providerId: text('providerId').notNull(),
  userId: text('userId').notNull().references(() => user.id, { onDelete: 'cascade' }),
  accessToken: text('accessToken'),
  refreshToken: text('refreshToken'),
  idToken: text('idToken'),
  accessTokenExpiresAt: timestamp('accessTokenExpiresAt'),
  refreshTokenExpiresAt: timestamp('refreshTokenExpiresAt'),
  scope: text('scope'),
  password: text('password'),
  createdAt: timestamp('createdAt').notNull().defaultNow(),
  updatedAt: timestamp('updatedAt').notNull().defaultNow(),
})

export const verification = pgTable('verification', {
  id: text('id').primaryKey(),
  identifier: text('identifier').notNull(),
  value: text('value').notNull(),
  expiresAt: timestamp('expiresAt').notNull(),
  createdAt: timestamp('createdAt').defaultNow(),
  updatedAt: timestamp('updatedAt').defaultNow(),
})

// A tradesperson's business details and dashboard switches. One row per trade account.
export const tradeAccount = pgTable('trade_account', {
  userId: text('userId').primaryKey(),
  businessName: text('business_name').notNull(),
  trade: text('trade').notNull(),
  autoCalls: boolean('auto_calls').notNull().default(true),
  autoQuotes: boolean('auto_quotes').notNull().default(false),
  autoGaps: boolean('auto_gaps').notNull().default(false),
  pausedUntil: timestamp('paused_until', { withTimezone: true }),
  phone: text('phone'),
  // Postcode districts covered, like "HP11". Briefs are only routed inside these.
  areas: text('areas').array().notNull().default([]),
  // Brief services this business takes, from the list on the brief page.
  services: text('services').array().notNull().default([]),
  companyNumber: text('company_number'),
  // Read from Companies House every day (lib/company-watch.ts). A company that's dissolved, in liquidation or being
  // struck off is blocked from matching and the open directory until the register shows it active again.
  companyStatus: text('company_status'),
  companyBlocked: boolean('company_blocked').notNull().default(false),
  companyCheckedAt: timestamp('company_checked_at', { withTimezone: true }),
  // The company number staff confirmed this person is a director or PSC of, during the ID check. Any other number
  // the account gives is unconfirmed: it sends the ID check back for review and isn't vouched for in verifications.
  // company_number is unique where set (index trade_account_company_number_key), so no two accounts claim one company.
  companyConfirmedNumber: text('company_confirmed_number'),
  // publicIdFor(userId), stored so a record ID can be looked up with an index (trade_account_public_id_key).
  publicId: text('public_id').unique(),
  // Opt-in: list this business in the public open-standard feed (/api/open/v1/trades).
  openDirectory: boolean('open_directory').notNull().default(false),
  // "Let homeowners check your number": someone who types this business phone into /check sees it's this business.
  phoneLookup: boolean('phone_lookup').notNull().default(false),
  // The Monday email of home projects approved in its areas (lib/planning.ts). Off with one click from any of them.
  planningEmails: boolean('planning_emails').notNull().default(true),
  /** The readable /p/<slug> address, fixed the first time it's given out so printed links keep working. */
  profileSlug: text('profile_slug').unique(),
  /** The ad or tagged link that brought the visit this business signed up in (lib/signup-source.ts). Set once, at sign-up. */
  signupSource: jsonb('signup_source').$type<AdSource>(),
  /** "Finish setting up" emails sent (lib/setup-nudges.ts), at most two ever, and when the last one went. */
  setupNudges: integer('setup_nudges').notNull().default(0),
  setupNudgedAt: timestamp('setup_nudged_at', { withTimezone: true }),
  /** Bank details reminders (lib/bank-nudges.ts): the one-off invite once listed, and the last "a customer tried to
   *  check your bank details" email (at most one a week). */
  bankInvitedAt: timestamp('bank_invited_at', { withTimezone: true }),
  bankAskedAt: timestamp('bank_asked_at', { withTimezone: true }),
  // When the business asked for a public liability quote from Hobwell's insurance partner, once there is one
  // (lib/insurance-interest.ts). Null when it hasn't, or changed its mind.
  insuranceQuoteWantedAt: timestamp('insurance_quote_wanted_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// A registration, licence or check a tradesperson has given us. Only "verified" and unexpired ones count for matching.
export const tradeCredential = pgTable(
  'trade_credential',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    userId: text('userId').notNull(),
    type: text('type').notNull(),
    scheme: text('scheme'),
    reference: text('reference').notNull(),
    expiresOn: date('expires_on'),
    status: text('status').notNull().default('pending'),
    note: text('note'),
    checkedAt: timestamp('checked_at', { withTimezone: true }),
    checkedBy: text('checked_by'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [uniqueIndex('trade_credential_user_id_type_key').on(table.userId, table.type)],
)

// A customer's job. Trades only ever see the redacted text and the postcode district until they're chosen.
export const jobBrief = pgTable('job_brief', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  ref: text('ref').notNull().unique(),
  userId: text('userId').notNull(),
  service: text('service').notNull(),
  title: text('title').notNull(),
  job: text('job').notNull(),
  scope: text('scope'),
  access: text('access'),
  timing: text('timing'),
  location: text('location').notNull(),
  outward: text('outward').notNull(),
  address: text('address'),
  phone: text('phone').notNull(),
  rangeLow: integer('range_low'),
  rangeHigh: integer('range_high'),
  requirements: text('requirements').array().notNull().default([]),
  status: text('status').notNull().default('open'),
  followupSentAt: timestamp('followup_sent_at', { withTimezone: true }),
  // The tradesperson who passed this job on with their /pass/<id> link (lib/pass-on.ts), if any.
  referredBy: text('referred_by'),
  /** The customer said this is putting right someone else's work, so businesses know before they quote. */
  remedial: boolean('remedial').notNull().default(false),
  // The ad or tagged link the homeowner's visit started from, so each ad angle's job requests can be counted.
  source: jsonb('source').$type<AdSource>(),
  // "Ask this business for a quote" (lib/matching.ts): the business the customer chose gets first refusal until
  // exclusiveUntil; after that, or if it declines, the daily job sends the brief to others too.
  requestedTradeId: text('requested_trade_id'),
  exclusiveUntil: timestamp('exclusive_until', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// A family helper (lib/family-helpers.ts): someone a homeowner invited to follow their jobs, read-only. The
// homeowner ("userId") invites by email; the link only becomes active when the person with that email accepts.
// Either side can remove it. Only a hash of the invite token is stored.
export const familyHelper = pgTable(
  'family_helper',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    userId: text('userId').notNull(),
    helperEmail: text('helper_email').notNull(),
    helperUserId: text('helper_user_id'),
    tokenHash: text('token_hash').notNull().unique(),
    status: text('status').notNull().default('invited'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    acceptedAt: timestamp('accepted_at', { withTimezone: true }),
  },
  table => [uniqueIndex('family_helper_user_email_key').on(table.userId, table.helperEmail)],
)

// Photos and short videos a customer added to their brief, in the private Blob store (lib/job-media.ts). Only the
// customer and the professionals matched to the brief can see them, and they're deleted after a few months.
export const briefMedia = pgTable('brief_media', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  briefId: integer('brief_id').notNull(),
  pathname: text('pathname').notNull().unique(),
  contentType: text('content_type').notNull(),
  size: integer('size').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// One row per tradesperson a brief was sent to, carrying their quote and what happened next.
export const briefMatch = pgTable(
  'brief_match',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    briefId: integer('brief_id').notNull(),
    tradeUserId: text('tradeUserId').notNull(),
    status: text('status').notNull().default('sent'),
    quotePence: integer('quote_pence'),
    quoteMessage: text('quote_message'),
    quoteAvailability: text('quote_availability'),
    quoteFlagged: boolean('quote_flagged').notNull().default(false),
    quotedAt: timestamp('quoted_at', { withTimezone: true }),
    chosenAt: timestamp('chosen_at', { withTimezone: true }),
    customerInTouchAt: timestamp('customer_in_touch_at', { withTimezone: true }),
    outcome: text('outcome'),
    outcomeAt: timestamp('outcome_at', { withTimezone: true }),
    noReplyReportedAt: timestamp('no_reply_reported_at', { withTimezone: true }),
    // Milestones the customer taps on their jobs page after choosing (lib/matching.ts recordMilestone).
    /** The agreed start day, YYYY-MM-DD. */
    startOn: text('start_on'),
    workStartedAt: timestamp('work_started_at', { withTimezone: true }),
    finishedAt: timestamp('finished_at', { withTimezone: true }),
    priceAsAgreed: boolean('price_as_agreed'),
    workAsAgreed: boolean('work_as_agreed'),
    startReminderSentAt: timestamp('start_reminder_sent_at', { withTimezone: true }),
    tradeReminderSentAt: timestamp('trade_reminder_sent_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [uniqueIndex('brief_match_brief_id_tradeUserId_key').on(table.briefId, table.tradeUserId)],
)

// A customer's quiet flag on a quote (lib/quote-flags.ts). The business never sees who flagged; checks holds the
// objective re-checks run when it was flagged. One per customer per quote.
export const quoteFlag = pgTable(
  'quote_flag',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    matchId: integer('match_id').notNull(),
    customerId: text('customer_id').notNull(),
    tradeUserId: text('trade_user_id').notNull(),
    reason: text('reason').notNull(),
    note: text('note'),
    checks: jsonb('checks'),
    resolution: text('resolution'),
    resolvedAt: timestamp('resolved_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  table => [uniqueIndex('quote_flag_match_customer_key').on(table.matchId, table.customerId)],
)

// A tradesperson's Stripe customer and the card match fees are charged to.
export const tradeBilling = pgTable('trade_billing', {
  userId: text('userId').primaryKey(),
  stripeCustomerId: text('stripe_customer_id').notNull().unique(),
  paymentMethodId: text('payment_method_id'),
  cardBrand: text('card_brand'),
  cardLast4: text('card_last4'),
  cardExp: text('card_exp'),
  livemode: boolean('livemode').notNull().default(false),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// One match fee per match. match_ref is the business operation, so a match can only ever be charged once.
export const matchFee = pgTable('match_fee', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  matchRef: text('match_ref').notNull().unique(),
  userId: text('userId').notNull(),
  band: text('band').notNull(),
  amountPence: integer('amount_pence').notNull(),
  currency: text('currency').notNull().default('gbp'),
  status: text('status').notNull().default('pending'),
  attempt: integer('attempt').notNull().default(1),
  paymentIntentId: text('payment_intent_id').unique(),
  failureMessage: text('failure_message'),
  refundId: text('refund_id'),
  livemode: boolean('livemode').notNull(),
  /** Pass-on credit used towards this fee (lib/fee-credits.ts). amountPence is what's charged after it. */
  creditPence: integer('credit_pence').notNull().default(0),
  /** Waived under the founding trades offer (lib/founding.ts): amountPence is 0 and nothing is charged. */
  founding: boolean('founding').notNull().default(false),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  chargedAt: timestamp('charged_at', { withTimezone: true }),
  refundedAt: timestamp('refunded_at', { withTimezone: true }),
})

// A paid business support package (lib/support-orders.ts). ref is the business operation: one Checkout per order,
// and it's marked paid once, whichever of Stripe's messages arrives first.
export const supportOrder = pgTable('support_order', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  ref: text('ref').notNull().unique(),
  package: text('package').notNull(),
  amountPence: integer('amount_pence').notNull(),
  currency: text('currency').notNull().default('gbp'),
  name: text('name').notNull(),
  email: text('email').notNull(),
  about: text('about').notNull(),
  startNow: boolean('start_now').notNull().default(false),
  status: text('status').notNull().default('pending'),
  checkoutSessionId: text('checkout_session_id').unique(),
  paymentIntentId: text('payment_intent_id'),
  livemode: boolean('livemode').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  paidAt: timestamp('paid_at', { withTimezone: true }),
  // The Google setup promise (lib/google-promise.ts): the clock starts when staff mark the customer's details
  // received, and an order not done by dueBy is refunded automatically.
  detailsReceivedAt: timestamp('details_received_at', { withTimezone: true }),
  dueBy: timestamp('due_by', { withTimezone: true }),
  completedAt: timestamp('completed_at', { withTimezone: true }),
  refundId: text('refund_id'),
  refundedAt: timestamp('refunded_at', { withTimezone: true }),
  chasedAt: timestamp('chased_at', { withTimezone: true }),
})

// Credit a business earns towards its own match fees when a job it passed on goes ahead with someone else
// (lib/fee-credits.ts). One row per paid fee that earned it, or per refunded fee whose credit is given back.
export const feeCredit = pgTable('fee_credit', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  userId: text('user_id').notNull(),
  sourceRef: text('source_ref').notNull().unique(),
  amountPence: integer('amount_pence').notNull(),
  remainingPence: integer('remaining_pence').notNull(),
  livemode: boolean('livemode').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  voidedAt: timestamp('voided_at', { withTimezone: true }),
})

// A business that took one of the founding trades places (lib/founding.ts). One row per business per Stripe mode.
export const foundingTrade = pgTable(
  'founding_trade',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    userId: text('user_id').notNull(),
    livemode: boolean('livemode').notNull(),
    claimedAt: timestamp('claimed_at', { withTimezone: true }).notNull().defaultNow(),
  },
  t => [uniqueIndex('founding_trade_user_mode_key').on(t.userId, t.livemode)],
)

// What makes a founding place one per real business: the card's Stripe fingerprint, phone, company number and
// insurance policy, each claimable once. A second account sharing any of them can't take another place.
export const foundingKey = pgTable('founding_key', {
  key: text('key').primaryKey(),
  userId: text('user_id').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// A check-in someone wants nudging about: a home task, or for trades a renewal. Repeats roll the due date forward.
export const reminder = pgTable('reminder', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  userId: text('userId').notNull(),
  kind: text('kind').notNull().default('home'),
  title: text('title').notNull(),
  notes: text('notes'),
  dueOn: date('due_on').notNull(),
  repeatMonths: integer('repeat_months'),
  // Set for reminders Hobwell creates (e.g. "credential:insurance:2027-03-01"), so the same one is never added twice.
  source: text('source'),
  lastSentOn: date('last_sent_on'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// Whether someone wants reminder emails, and the private token in their unsubscribe link.
export const reminderPref = pgTable('reminder_pref', {
  userId: text('userId').primaryKey(),
  emailEnabled: boolean('email_enabled').notNull().default(true),
  unsubscribeToken: text('unsubscribe_token').notNull().unique(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// Companies a person has saved from a company check. One row per person per company.
export const savedCompany = pgTable(
  'saved_company',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    userId: text('userId').notNull(),
    number: text('number').notNull(),
    name: text('name').notNull(),
    verdict: text('verdict'),
    createdAt: timestamp('createdAt').notNull().defaultNow(),
  },
  t => [uniqueIndex('saved_company_user_number').on(t.userId, t.number)],
)

// A quote a tradesperson sends to a customer they found themselves, as a link (/q/<id>). The customer accepts it
// and later confirms the outcome from their own inbox, so a confirmed job can count on the business's record.
// status: sent → pending_accept → accepted → done → confirmed | problem. Or withdrawn at any point before done.
export const sharedQuote = pgTable('shared_quote', {
  id: text('id').primaryKey(),
  tradeUserId: text('trade_user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  details: text('details').notNull().default(''),
  pricePence: integer('price_pence').notNull(),
  includesVat: boolean('includes_vat').notNull().default(true),
  validUntil: date('valid_until').notNull(),
  status: text('status').notNull().default('sent'),
  customerEmail: text('customer_email'),
  acceptToken: text('accept_token').unique(),
  outcomeToken: text('outcome_token').unique(),
  acceptedAt: timestamp('accepted_at', { withTimezone: true }),
  doneAt: timestamp('done_at', { withTimezone: true }),
  outcomeAt: timestamp('outcome_at', { withTimezone: true }),
  // Set by the tradesperson once accepted: the visit day and postcode district, and their own neighbour offer.
  // shareToken is the customer's personal neighbour link (/n/<token>); it never reveals the quote itself.
  visitOn: date('visit_on'),
  visitArea: text('visit_area'),
  neighbourDiscount: integer('neighbour_discount'),
  shareToken: text('share_token').unique(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// Company status alerts (/tools/company-watch): anyone can watch a UK company and get an email if the register
// changes. Nothing is sent until the address confirms; unsubscribing deletes the row.
export const companyAlert = pgTable(
  'company_alert',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    email: text('email').notNull(),
    number: text('number').notNull(),
    name: text('name').notNull(),
    // The last state seen: standing status (e.g. "active:active-proposal-to-strike-off"), insolvency, overdue accounts.
    lastStatus: text('last_status').notNull(),
    lastInsolvency: boolean('last_insolvency').notNull().default(false),
    lastAccountsOverdue: boolean('last_accounts_overdue').notNull().default(false),
    // Also watched: the registered office and the current directors. Null until first seen, so turning these on
    // never sends a "change" for what was always there.
    lastOffice: text('last_office'),
    lastDirectors: text('last_directors').array(),
    // Whether the company had a checked Hobwell record when last seen. Null until first seen, like the two above,
    // so only a real change from "not checked" to "checked" sends an email.
    lastHobwellChecked: boolean('last_hobwell_checked'),
    // The newest Gazette winding-up petition seen (lib/gazette.ts). Null until first seen, so an old petition never
    // arrives as news.
    lastPetition: text('last_petition'),
    confirmToken: text('confirm_token').notNull().unique(),
    unsubscribeToken: text('unsubscribe_token').notNull().unique(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    lastCheckedAt: timestamp('last_checked_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  t => [uniqueIndex('company_alert_email_number').on(t.email, t.number)],
)

// Date reminders from /tools/landlord-compliance and /tools/mtd-check (lib/reminders.ts). One sign-up is a batch
// sharing a confirm and unsubscribe token; nothing is sent until it's confirmed, and each reminder is sent once.
export const dateReminder = pgTable('date_reminder', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  email: text('email').notNull(),
  // 'gas', 'eicr', 'epc' or 'mtd'
  kind: text('kind').notNull(),
  label: text('label').notNull(),
  dueOn: date('due_on').notNull(),
  remindOn: date('remind_on').notNull(),
  confirmToken: text('confirm_token').notNull(),
  unsubscribeToken: text('unsubscribe_token').notNull(),
  confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
  sentAt: timestamp('sent_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// Home work agreements (/tools/builder-contract) logged on Hobwell. The record is fixed once anyone confirms it;
// each side confirms from their own inbox. The address of the work is never stored.
export const workAgreement = pgTable('work_agreement', {
  id: text('id').primaryKey(),
  customerName: text('customer_name').notNull(),
  businessName: text('business_name').notNull(),
  scope: text('scope').notNull(),
  pricePence: integer('price_pence').notNull(),
  depositPence: integer('deposit_pence').notNull().default(0),
  paymentTerms: text('payment_terms').notNull().default(''),
  startOn: date('start_on'),
  finishBy: date('finish_by'),
  guaranteeMonths: integer('guarantee_months').notNull().default(0),
  materialsIncluded: boolean('materials_included').notNull().default(true),
  includesVat: boolean('includes_vat').notNull().default(true),
  // Who made it ("customer" or "business"); each side's email is stored only once that side asks to confirm.
  createdBy: text('created_by').notNull(),
  customerEmail: text('customer_email'),
  customerToken: text('customer_token').unique(),
  // When each side's confirm link was last sent: links work for 14 days from then.
  customerTokenSentAt: timestamp('customer_token_sent_at', { withTimezone: true }),
  customerConfirmedAt: timestamp('customer_confirmed_at', { withTimezone: true }),
  businessEmail: text('business_email'),
  businessToken: text('business_token').unique(),
  businessTokenSentAt: timestamp('business_token_sent_at', { withTimezone: true }),
  businessConfirmedAt: timestamp('business_confirmed_at', { withTimezone: true }),
  // Optional payment stages, fixed with the rest of the terms (they add up to the price), and each stage's two
  // ticks: the business marks it ready to be paid, the customer marks it paid. Ticks are only ever added.
  stages: jsonb('stages').$type<{ label: string; pence: number }[]>(),
  stageMarks: jsonb('stage_marks').$type<{ readyAt?: string; paidAt?: string }[]>().notNull().default([]),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// A phone or browser a tradesperson has allowed to receive "new job" notifications. One row per device.
// Scope locks and work records (/lock/<id>), for any job however the business found the customer:
//   1. Before work (optional): the customer locks the scope, price, dates and warranty from their own inbox.
//   2. After: the business marks it finished, and the customer signs it off, answering whether the price stayed
//      as agreed and the work was done as agreed. Signed-off jobs count on the business's public record (same
//      caps as quotes), and with the customer's say-so, an anonymised record is published.
//   3. The warranty trail: problems the customer reports during the warranty, and when they were put right.
// Private feedback goes both ways and is never public (see /privacy#sign-offs).
export const jobSignoff = pgTable('job_signoff', {
  id: text('id').primaryKey(),
  tradeUserId: text('trade_user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  title: text('title').notNull(),
  notes: text('notes').notNull().default(''),
  tradeCategory: text('trade_category'),
  postcodeArea: text('postcode_area'),
  startOn: date('start_on'),
  targetOn: date('target_on'),
  lockedAt: timestamp('locked_at', { withTimezone: true }),
  /** Null until the business marks the work finished. */
  completedOn: date('completed_on'),
  pricePence: integer('price_pence'),
  warrantyMonths: integer('warranty_months').notNull().default(0),
  priceKept: boolean('price_kept'),
  promiseKept: boolean('promise_kept'),
  isPublic: boolean('is_public').notNull().default(false),
  customerFeedbackTags: text('customer_feedback_tags').array().notNull().default([]),
  customerFeedbackNote: text('customer_feedback_note'),
  businessFeedbackTags: text('business_feedback_tags').array().notNull().default([]),
  businessFeedbackNote: text('business_feedback_note'),
  // The business's public reply, shown beside a published record. No personal details (checked on save).
  businessReply: text('business_reply'),
  businessReplyAt: timestamp('business_reply_at', { withTimezone: true }),
  customerEmail: text('customer_email'),
  // The customer's private key to this record: confirms the email, then lets them report a problem later.
  customerToken: text('customer_token').unique(),
  tokenSentAt: timestamp('token_sent_at', { withTimezone: true }),
  signedAt: timestamp('signed_at', { withTimezone: true }),
  problemAt: timestamp('problem_at', { withTimezone: true }),
  problemNote: text('problem_note'),
  putRightAt: timestamp('put_right_at', { withTimezone: true }),
  // Every problem reported and every fix, in order, so the trail keeps its history when a problem comes back.
  events: jsonb('events').$type<{ type: 'problem' | 'put-right'; at: string }[]>().notNull().default([]),
  /** Optional, from the business when it marks the work finished: shown on the signed receipt. */
  parts: text('parts'),
  /** Optional open-book split: how much of the fixed price is materials, and whether they're charged at cost. */
  materialsPence: integer('materials_pence'),
  materialsAtCost: boolean('materials_at_cost').notNull().default(false),
  /** The latest signed receipt (compact JWS, lib/receipts.ts), reissued after sign-off and each problem or fix. */
  receipt: text('receipt'),
  receiptAt: timestamp('receipt_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// Materials receipts a business attached to a work record (lib/signoff-files.ts), in the private Blob store. Only
// the business and the customer (through their private link) can open them.
export const signoffFile = pgTable('signoff_file', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  signoffId: text('signoff_id').notNull(),
  pathname: text('pathname').notNull().unique(),
  contentType: text('content_type').notNull(),
  size: integer('size').notNull(),
  name: text('name').notNull(),
  // 'receipt' (materials) or 'certificate' (EIC, Gas Safe record, Building Regs certificate…, lib/signoff-files.ts).
  kind: text('kind').notNull().default('receipt'),
  certType: text('cert_type'),
  certRef: text('cert_ref'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// Demand-driven indexing (lib/check/demand.ts). One row per company per visitor, where the visitor is a one-way
// hash that changes every month: never an IP address, account or anything that identifies a person. Pruned
// after 31 days.
export const companyLookup = pgTable(
  'company_lookup',
  {
    companyNumber: text('company_number').notNull(),
    visitor: text('visitor').notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  t => [uniqueIndex('company_lookup_unique').on(t.companyNumber, t.visitor)],
)

// Companies outside the covered towns that enough different people checked, and that pass the same register
// tests as the curated set. Indexed, in the sitemap and in /check/companies while they keep qualifying.
// QR scans from letters to new trade companies (lib/letter-scans.ts). Code and counts only, never a visitor.
export const letterScan = pgTable('letter_scan', {
  code: text('code').primaryKey(),
  scans: integer('scans').notNull().default(1),
  firstScanAt: timestamp('first_scan_at', { withTimezone: true }).notNull().defaultNow(),
  lastScanAt: timestamp('last_scan_at', { withTimezone: true }).notNull().defaultNow(),
})

// Staff tracking of trade companies approached to join (lib/trade-outreach.ts). Register facts and staff notes only.
export const tradeOutreach = pgTable('trade_outreach', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  companyNumber: text('company_number').notNull().unique(),
  name: text('name').notNull(),
  trade: text('trade'),
  area: text('area'),
  since: text('since'),
  status: text('status').notNull().default('to-contact'),
  note: text('note'),
  lastContactAt: timestamp('last_contact_at', { withTimezone: true }),
  /** The day to get back in touch, as YYYY-MM-DD (UK date). */
  callBackOn: text('call_back_on'),
  // The company's own website (confirmed to show its company number) and the business email it publishes there.
  website: text('website'),
  email: text('email'),
  // A mobile the business left with "Send me enquiries" on /join (lib/trade-outreach.ts requestEnquiries).
  phone: text('phone'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// Postcards to newly registered trade companies (lib/postcards.ts): when one was printed, how often its QR was scanned,
// and companies that asked for no post from Hobwell, who are never sent another.
export const companyPost = pgTable('company_post', {
  companyNumber: text('company_number').primaryKey(),
  printedAt: timestamp('printed_at', { withTimezone: true }),
  scans: integer('scans').notNull().default(0),
  firstScanAt: timestamp('first_scan_at', { withTimezone: true }),
  optedOutAt: timestamp('opted_out_at', { withTimezone: true }),
})

export const companyDemand = pgTable('company_demand', {
  companyNumber: text('company_number').primaryKey(),
  name: text('name').notNull(),
  district: text('district'),
  sic: text('sic').array().notNull().default([]),
  incorporated: text('incorporated'),
  promotedAt: timestamp('promoted_at', { withTimezone: true }).notNull().defaultNow(),
  checkedAt: timestamp('checked_at', { withTimezone: true }).notNull().defaultNow(),
})

export const pushSubscription = pgTable('push_subscription', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  userId: text('user_id')
    .notNull()
    .references(() => user.id, { onDelete: 'cascade' }),
  endpoint: text('endpoint').notNull().unique(),
  p256dh: text('p256dh').notNull(),
  auth: text('auth').notNull(),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// A neighbour asking for a same-day visit through a customer's neighbour link. Shared only with that business.
export const neighbourRequest = pgTable('neighbour_request', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  quoteId: text('quote_id')
    .notNull()
    .references(() => sharedQuote.id, { onDelete: 'cascade' }),
  name: text('name').notNull(),
  email: text('email').notNull(),
  phone: text('phone'),
  postcode: text('postcode').notNull(),
  note: text('note').notNull().default(''),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})
// A tradesperson (not necessarily on Hobwell yet) who asked to hear about jobs nobody is free for in their area.
// Nothing is sent until they confirm by email, which is the record of their consent. Unsubscribing deletes the row.
export const jobAlert = pgTable(
  'job_alert',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    email: text('email').notNull(),
    service: text('service').notNull(),
    districts: text('districts').array().notNull().default([]),
    // Areas asked for again on an already-confirmed alert. Only applied once that email address confirms them.
    pendingDistricts: text('pending_districts').array(),
    confirmToken: text('confirm_token').notNull().unique(),
    unsubscribeToken: text('unsubscribe_token').notNull().unique(),
    confirmedAt: timestamp('confirmed_at', { withTimezone: true }),
    lastSentAt: timestamp('last_sent_at', { withTimezone: true }),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  t => [uniqueIndex('job_alert_email_service_key').on(t.email, t.service)],
)

// "Free slot" offers (lib/slots.ts): a verified trade has a gap in the next few days, optionally with a discount
// off their quote, and homeowners with a matching open brief can ask them to quote. (Not "trade_slot": an empty
// table of that name is left over from the previous site, with a different shape.)
export const tradeSlot = pgTable('free_slot', {
  id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
  tradeUserId: text('trade_user_id').notNull(),
  onDate: date('on_date').notNull(),
  // 'day', 'morning' or 'afternoon'
  part: text('part').notNull(),
  // Percent off the trade's own quote for a job booked into this slot (0 = no discount).
  discount: integer('discount').notNull().default(0),
  // 'open' or 'withdrawn'
  status: text('status').notNull().default('open'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

/** One homeowner told about one slot, for one of their open briefs. The token is their private link (/slot/<token>). */
export const slotOffer = pgTable(
  'free_slot_offer',
  {
    id: integer('id').primaryKey().generatedByDefaultAsIdentity(),
    slotId: integer('slot_id').notNull(),
    briefId: integer('brief_id').notNull(),
    token: text('token').notNull().unique(),
    sentAt: timestamp('sent_at', { withTimezone: true }).notNull().defaultNow(),
    askedAt: timestamp('asked_at', { withTimezone: true }),
  },
  t => [uniqueIndex('free_slot_offer_slot_brief_key').on(t.slotId, t.briefId)],
)

// Free invoices and receipts for jobs won with a quote link (lib/invoices.ts). Each one copies the business and job
// details at the moment it's issued, so it never changes after the customer has it. A cancelled invoice keeps its
// number; a quote can have one live (not cancelled) invoice at a time, enforced in the database by the partial
// unique index invoice_live_quote_key ON invoice (quote_id) WHERE status <> 'void'.
export const invoice = pgTable(
  'invoice',
  {
    id: text('id').primaryKey(),
    tradeUserId: text('trade_user_id').notNull(),
    quoteId: text('quote_id').notNull(),
    // Per business, in order: INV-0001, INV-0002…
    number: text('number').notNull(),
    businessName: text('business_name').notNull(),
    businessAddress: text('business_address').notNull(),
    vatNumber: text('vat_number'),
    customerName: text('customer_name').notNull().default(''),
    customerAddress: text('customer_address').notNull().default(''),
    customerEmail: text('customer_email').notNull(),
    title: text('title').notNull(),
    details: text('details').notNull().default(''),
    amountPence: integer('amount_pence').notNull(),
    includesVat: boolean('includes_vat').notNull().default(true),
    depositPaidPence: integer('deposit_paid_pence').notNull().default(0),
    issuedOn: date('issued_on').notNull(),
    dueOn: date('due_on').notNull(),
    // How to pay, in the business's own words (bank details, cash on completion…). Shown only on the invoice.
    paymentDetails: text('payment_details').notNull().default(''),
    // issued → paid, or issued → void (cancelled).
    status: text('status').notNull().default('issued'),
    paidAt: timestamp('paid_at', { withTimezone: true }),
    paidMethod: text('paid_method'),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
    updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  },
  t => [uniqueIndex('invoice_trade_number_key').on(t.tradeUserId, t.number)],
)

// Estate and letting agents (and other local partners) with their own free check page, /partners/<slug>
// (lib/partners.ts). The counters are what their clients did from it, so staff can tell an agent what it's worth.
export const partner = pgTable('partner', {
  slug: text('slug').primaryKey(),
  name: text('name').notNull(),
  website: text('website'),
  town: text('town'),
  visits: integer('visits').notNull().default(0),
  checks: integer('checks').notNull().default(0),
  quotes: integer('quotes').notNull().default(0),
  briefs: integer('briefs').notNull().default(0),
  lastUsedAt: timestamp('last_used_at', { withTimezone: true }),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
})

// Homeowners who asked a company not on Hobwell to get checked, from its company check (lib/company-asks.ts).
// Counts only: never who asked or how.
export const companyAsk = pgTable('company_ask', {
  companyNumber: text('company_number').primaryKey(),
  name: text('name').notNull(),
  asks: integer('asks').notNull().default(0),
  firstAskedAt: timestamp('first_asked_at', { withTimezone: true }).notNull().defaultNow(),
  lastAskedAt: timestamp('last_asked_at', { withTimezone: true }).notNull().defaultNow(),
})

// Home projects (extensions, lofts, garage conversions…) granted planning permission in Hobwell's areas, from the
// council registers via UK PlanIt (lib/planning.ts). Only the kind of project, the postcode district and the date:
// never the address, the description or anyone's name.
export const planningApproval = pgTable('planning_approval', {
  id: text('id').primaryKey(),
  authority: text('authority').notNull(),
  district: text('district').notNull(),
  kinds: text('kinds').array().notNull().default([]),
  decided: date('decided').notNull(),
  fetchedAt: timestamp('fetched_at', { withTimezone: true }).notNull().defaultNow(),
})

// Someone who asked for Hobwell updates on WhatsApp (lib/whatsapp.ts): one number per person, off until they opt in.
// Replying STOP turns it off; START turns it back on.
export const whatsappOptin = pgTable('whatsapp_optin', {
  userId: text('user_id').primaryKey().references(() => user.id, { onDelete: 'cascade' }),
  phone: text('phone').notNull(),
  on: boolean('on').notNull().default(true),
  source: text('source').notNull(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
}, t => [index('whatsapp_optin_phone').on(t.phone)])

// How much Hobwell's MCP server (lib/mcp.ts) is used: calls per tool per day ("tool:check_company"), and which AI apps
// connected ("client:claude-ai", from the name they send when connecting). Counts only, never what was asked.
export const mcpUsage = pgTable('mcp_usage', {
  day: date('day').notNull(),
  name: text('name').notNull(),
  calls: integer('calls').notNull().default(0),
}, t => [uniqueIndex('mcp_usage_pkey').on(t.day, t.name)])

// Simple daily counts (lib/daily-count.ts): WhatsApp quote checks by kind ("whatsapp:photo"), and trades asking for
// enquiries by letter hook ("enquiries:B"). Counts only, never content or contact details.
export const dailyCount = pgTable('daily_count', {
  day: date('day').notNull(),
  name: text('name').notNull(),
  count: integer('count').notNull().default(0),
}, t => [uniqueIndex('daily_count_pkey').on(t.day, t.name)])

// Which websites send people to a company's check page (lib/check/referrals.ts): only the referring site's name
// (e.g. "wycombeproheating.co.uk"), never the page, the visitor or their IP. Search engines, social media and webmail
// aren't recorded.
export const checkReferral = pgTable('check_referral', {
  day: date('day').notNull(),
  companyNumber: text('company_number').notNull(),
  host: text('host').notNull(),
  visits: integer('visits').notNull().default(0),
}, t => [uniqueIndex('check_referral_pkey').on(t.day, t.companyNumber, t.host)])

// Bank details a business added so customers can check an invoice's account before paying (lib/bank-check.ts).
// Never the full account number: a keyed fingerprint to compare against, plus the sort code, last 4 digits and the
// name on the account so staff can check them against a bank letter or statement.
export const tradeBank = pgTable('trade_bank', {
  userId: text('user_id').primaryKey(),
  fingerprint: text('fingerprint').notNull(),
  sortCode: text('sort_code').notNull(),
  last4: text('last4').notNull(),
  accountName: text('account_name').notNull(),
  status: text('status').notNull().default('pending'),
  note: text('note'),
  checkedAt: timestamp('checked_at', { withTimezone: true }),
  checkedBy: text('checked_by'),
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

// Winding-up petitions published in The Gazette (the official public record), synced nightly by lib/gazette.ts.
// A petition usually appears weeks before Companies House shows a company in trouble. Company notices only.
export const gazetteNotice = pgTable(
  'gazette_notice',
  {
    id: text('id').primaryKey(),
    companyNumber: text('company_number').notNull(),
    companyName: text('company_name').notNull(),
    noticeCode: text('notice_code').notNull(),
    category: text('category').notNull(),
    publishedAt: timestamp('published_at', { withTimezone: true }).notNull(),
    createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  },
  t => [index('gazette_notice_company_idx').on(t.companyNumber, t.publishedAt)],
)

// Homes sold per postcode district in the last 6 months, from HM Land Registry Price Paid Data (open data), for the
// leaflet planner: new owners renovate. Street totals only; no owners, prices or house numbers are kept.
export const districtSales = pgTable('district_sales', {
  district: text('district').primaryKey(),
  sold: integer('sold').notNull(),
  streets: jsonb('streets').$type<{ street: string; town: string; count: number }[]>().notNull().default([]),
  since: text('since').notNull(),
  refreshedAt: timestamp('refreshed_at', { withTimezone: true }).notNull().defaultNow(),
})

// Websites of newly registered trade companies (lib/new-sites.ts), found from their name, their DNS and certificate
// transparency, and kept only when the site itself shows the company's number. For staff outreach.
export const companySite = pgTable('company_site', {
  companyNumber: text('company_number').primaryKey(),
  domain: text('domain'),
  certSince: text('cert_since'),
  confirmed: boolean('confirmed').notNull().default(false),
  emails: text('emails').array().notNull().default([]),
  checkedAt: timestamp('checked_at', { withTimezone: true }).notNull().defaultNow(),
})
