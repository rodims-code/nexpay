import {
  bigint,
  boolean,
  index,
  integer,
  pgTable,
  text,
  timestamp,
  uuid,
} from 'drizzle-orm/pg-core'
import { sql } from 'drizzle-orm'

export const user = pgTable('user', {
  id: text('id').primaryKey(),
  name: text('name').notNull(),
  email: text('email').notNull().unique(),
  emailVerified: boolean('email_verified').default(false).notNull(),
  image: text('image'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at')
    .defaultNow()
    .$onUpdate(() => new Date())
    .notNull(),
  phone: text('phone').notNull().unique(),
  countryCode: text('country_code').notNull(),
  currency: text('currency').notNull(),
  firstName: text('first_name').notNull(),
  lastName: text('last_name').notNull(),
  birthDate: text('birth_date').notNull(),
  gender: text('gender'),
}).enableRLS()

export const session = pgTable(
  'session',
  {
    id: text('id').primaryKey(),
    expiresAt: timestamp('expires_at').notNull(),
    token: text('token').notNull().unique(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
    ipAddress: text('ip_address'),
    userAgent: text('user_agent'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
  },
  (table) => [index('session_userId_idx').on(table.userId)],
).enableRLS()

export const account = pgTable(
  'account',
  {
    id: text('id').primaryKey(),
    accountId: text('account_id').notNull(),
    providerId: text('provider_id').notNull(),
    // Better Auth 1.7.x does not write issuer for normal email/password accounts.
    issuer: text('issuer'),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    accessToken: text('access_token'),
    refreshToken: text('refresh_token'),
    idToken: text('id_token'),
    accessTokenExpiresAt: timestamp('access_token_expires_at'),
    refreshTokenExpiresAt: timestamp('refresh_token_expires_at'),
    scope: text('scope'),
    password: text('password'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index('account_userId_idx').on(table.userId)],
).enableRLS()

export const verification = pgTable(
  'verification',
  {
    id: text('id').primaryKey(),
    identifier: text('identifier').notNull(),
    value: text('value').notNull(),
    expiresAt: timestamp('expires_at').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index('verification_identifier_idx').on(table.identifier)],
).enableRLS()

export const rateLimit = pgTable('rateLimit', {
  id: text('id').primaryKey(),
  key: text('key').notNull().unique(),
  count: integer('count').notNull(),
  lastRequest: bigint('last_request', { mode: 'number' }).notNull(),
}).enableRLS()

export const waitlistRateLimit = pgTable('waitlist_rate_limit', {
  ip: text('ip').primaryKey(),
  count: integer('count').notNull(),
  windowStartedAt: timestamp('window_started_at').defaultNow().notNull(),
}).enableRLS()

export const paymentMethod = pgTable(
  'payment_method',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    type: text('type').notNull(), // 'mobile_money' | 'card' | 'bank'
    provider: text('provider').notNull(), // 'mtn' | 'airtel' | 'visa' | 'mastercard' | 'other'
    name: text('name').notNull(), // e.g. 'MTN Mobile Money'
    accountNumber: text('account_number').notNull(), // phone number or card masked number
    isDefault: boolean('is_default').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index('payment_method_userId_idx').on(table.userId)],
).enableRLS()

export type PaymentMethod = typeof paymentMethod.$inferSelect
export type NewPaymentMethod = typeof paymentMethod.$inferInsert

export const contact = pgTable(
  'contact',
  {
    id: text('id').primaryKey(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    name: text('name').notNull(),
    phone: text('phone').notNull(),
    email: text('email'),
    favorite: boolean('favorite').default(false).notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [index('contact_userId_idx').on(table.userId)],
).enableRLS()

export type Contact = typeof contact.$inferSelect
export type NewContact = typeof contact.$inferInsert

export const transaction = pgTable(
  'transaction',
  {
    id: text('id').primaryKey(),
    reference: text('reference').notNull().unique(),
    userId: text('user_id')
      .notNull()
      .references(() => user.id, { onDelete: 'cascade' }),
    recipientName: text('recipient_name').notNull(),
    recipientPhone: text('recipient_phone').notNull(),
    amount: text('amount').notNull(),
    fee: text('fee').notNull(),
    total: text('total').notNull(),
    currency: text('currency').default('XAF').notNull(),
    paymentMethodName: text('payment_method_name').notNull(),
    paymentMethodBadge: text('payment_method_badge').default('MTN').notNull(),
    recipientNetwork: text('recipient_network'),
    status: text('status').default('created').notNull(),
    note: text('note'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('transaction_userId_idx').on(table.userId),
    index('transaction_reference_idx').on(table.reference),
  ],
).enableRLS()

export type Transaction = typeof transaction.$inferSelect
export type NewTransaction = typeof transaction.$inferInsert

/** Paiement d'encaissement séparé du transfert : le payout reste hors périmètre. */
export const paymentTransaction = pgTable(
  'payment_transaction',
  {
    id: text('id').primaryKey(),
    transactionId: text('transaction_id')
      .notNull()
      .references(() => transaction.id, { onDelete: 'cascade' }),
    provider: text('provider').notNull(),
    providerReference: text('provider_reference').unique(),
    amount: text('amount').notNull(),
    currency: text('currency').notNull(),
    status: text('status').notNull().default('pending'),
    idempotencyKey: text('idempotency_key')
      .default(sql`gen_random_uuid()::text`)
      .notNull()
      .unique(),
    payoutReference: text('payout_reference'),
    payoutIdempotencyKey: text('payout_idempotency_key').unique(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at')
      .defaultNow()
      .$onUpdate(() => new Date())
      .notNull(),
  },
  (table) => [
    index('payment_transaction_transaction_id_idx').on(table.transactionId),
  ],
).enableRLS()

export type PaymentTransaction = typeof paymentTransaction.$inferSelect
export type NewPaymentTransaction = typeof paymentTransaction.$inferInsert

export const waitlist = pgTable('waitlist', {
  id: uuid('id').defaultRandom().primaryKey(),
  email: text('email').notNull().unique(),
  country: text('country').notNull(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}).enableRLS()

export const webhookEvent = pgTable('webhook_event', {
  id: text('id').primaryKey(),
  provider: text('provider').notNull(),
  eventId: text('event_id').notNull().unique(),
  createdAt: timestamp('created_at').defaultNow().notNull(),
}).enableRLS()
