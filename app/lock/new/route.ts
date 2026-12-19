// /lock/new: scope locks are created from the dashboard, which handles signing in and setting up a business.
export function GET() {
  return new Response(null, { status: 307, headers: { Location: '/trade?new=lock#signoffs', 'Cache-Control': 'no-store' } })
}
