// The official change in what home repair and maintenance work costs, shown beside Hobwell's price tables.
// From the ONS Construction Output Price Indices, Table 3 "Housing repair and maintenance, percentage change over
// 12 months" (not seasonally adjusted). The ONS publishes quarterly: update all three fields together.
export const COST_TREND = {
  housingRepairChange: 2.4,
  period: 'September 2026',
  published: '12 November 2026',
  source: 'https://www.ons.gov.uk/businessindustryandtrade/constructionindustry/datasets/interimconstructionoutputpriceindices',
} as const

/** One sentence for a price section, with its source linked. */
export function costTrendSentence(linkClass: string) {
  const { housingRepairChange: change, period, source } = COST_TREND
  const direction = change > 0 ? `rose ${change}%` : change < 0 ? `fell ${Math.abs(change)}%` : 'didn’t change'
  return `Official figures: prices for home repair and maintenance work ${direction} in the year to ${period} (<a href="${source}" target="_blank" rel="noopener noreferrer" class="${linkClass}">Office for National Statistics<span class="sr-only"> (opens in a new tab)</span></a>).`
}
