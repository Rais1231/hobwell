import { z } from 'zod'
import { defaultSchema, defineCollection, defineConfig, fields } from 'v0-cms/config'

// Hobwell services a guide's quote box can start a brief for. Must match the service list on the brief page.
const SERVICES = [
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
  'Accounting & tax',
] as const

export default defineConfig({
  collections: {
    guides: defineCollection({
      label: 'Guides',
      schema: defaultSchema.extend({
        kind: z.enum(['cost-guide', 'checklist']).describe('Cost guides show a price table at the top.'),
        reviewed: fields.date().describe('When the prices or facts were last checked. Shown on the page.'),
        priceTable: z
          .array(
            z.object({
              item: z.string().min(1),
              low: z.number().int().nonnegative(),
              high: z.number().int().nonnegative(),
              unit: z.string().optional().describe('For example "extra" or "per tree". Leave empty for a total price.'),
            }),
          )
          .default([]),
        priceNote: z.string().optional().describe('Shown under the price table, e.g. regional differences.'),
        service: z.enum(SERVICES).optional().describe('The service the quote box starts a brief for. Leave empty for a general box.'),
        tradePlural: z.string().optional().describe('Used in the quote box: "Get up to 3 quotes from checked local …"'),
        example: z.string().optional().describe('An example job description for the quote box.'),
        faqs: z.array(z.object({ question: z.string().min(1), answer: fields.textarea() })).default([]),
        shortAnswer: z.string().max(320).optional().describe('One or two sentences answering the title directly, shown at the top. Cost guides get one from their price table automatically.'),
      }),
    }),
  },
})
