import { boolean, integer, pgTable, text, timestamp, uniqueIndex } from 'drizzle-orm/pg-core'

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
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
})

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
  createdAt: timestamp('created_at', { withTimezone: true }).notNull().defaultNow(),
  updatedAt: timestamp('updated_at', { withTimezone: true }).notNull().defaultNow(),
  chargedAt: timestamp('charged_at', { withTimezone: true }),
  refundedAt: timestamp('refunded_at', { withTimezone: true }),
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
