// Imported before BotID so it's set when the library starts. BotID's check files only exist on Vercel
// deployments, so everywhere else (localhost, the v0 preview) it runs in development mode and stays out of the way.
const host = location.hostname
const onVercel = host.endsWith('.vercel.app') || host === 'hobwell.co.uk' || host.endsWith('.hobwell.co.uk')
globalThis.__HOBWELL_BOTID_ENV__ = onVercel ? 'production' : 'development'
