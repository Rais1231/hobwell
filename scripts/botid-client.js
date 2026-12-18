// Bundled into public/hobwell/vendor/botid.js by scripts/build-hobwell-assets.mjs.
// Loaded in the <head> of pages that call protected actions, before their own scripts run,
// so it can tag those requests for Vercel BotID.
import './botid-env.js'
import { initBotId } from 'botid/client/core'
import protectedRoutes from '../lib/bot-protected.json'

initBotId({ protect: protectedRoutes })
