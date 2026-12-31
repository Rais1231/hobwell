import { shellPage } from '@/lib/pages/shell'

// Forgotten password and choose a new password, built from scratch (runs/2026-12-31-auth-pages.md). GOV.UK "check
// your email" and "link expired" patterns (Y-094), chapter 28 (Y-071, Y-072) and the error-message rules. The link
// lifetime (1 hour, one use) is read from lib/auth.ts (resetPasswordTokenExpiresIn: 60 * 60). Behaviour:
// public/hobwell/reset-new.js, unchanged from the live reset page.

const head = (id: string, title: string) => `<h1 id="${id}" class="h1 h1--result" tabindex="-1">${title}</h1>`

export function passwordPage(mode: 'forgot' | 'reset') {
  const body = `
    <section class="section section--short" aria-label="Password">
      <div class="container grid">
        <div class="span-6 stack gap-4">

          <div id="state-request" class="stack gap-3" hidden>
            ${head('t-request', 'Reset your password')}
            <p class="lead">Enter the email you signed up with. We’ll send a link to choose a new password.</p>
            <form id="request-form" class="stack gap-3" novalidate>
              <div class="field"><label for="reset-email">Email address</label><input id="reset-email" type="email" autocomplete="email" inputmode="email" spellcheck="false" maxlength="200" required></div>
              <p class="error" role="alert"></p>
              <div><button class="btn btn-main" type="submit">Send the link</button></div>
            </form>
            <p><a class="link" href="/sign-in">Back to sign in</a></p>
          </div>

          <div id="state-sent" class="stack gap-3" hidden>
            ${head('t-sent', 'Check your email')}
            <p>If <strong id="sent-email"></strong> has a Hobwell account, we’ve sent it a link to choose a new password.</p>
            <p>The link works for 1 hour, once. Not arrived after a few minutes? Check your junk folder.</p>
            <div><button id="send-again" type="button" class="btn btn-secondary">Send it again</button></div>
          </div>

          <div id="state-choose" class="stack gap-3" hidden>
            ${head('t-choose', 'Choose a new password')}
            <form id="choose-form" class="stack gap-3" novalidate>
              <div class="field">
                <label for="new-password">New password</label>
                <p id="new-hint" class="hint">At least 8 characters. A short phrase is easiest to remember.</p>
                <input id="new-password" type="password" autocomplete="new-password" minlength="8" maxlength="128" required aria-describedby="new-hint">
                <div><button id="toggle-new-password" type="button" class="plain link" aria-controls="new-password" aria-pressed="false">Show password</button></div>
              </div>
              <p class="error" role="alert"></p>
              <div><button class="btn btn-main" type="submit">Save new password</button></div>
            </form>
          </div>

          <div id="state-done" class="stack gap-3" hidden>
            ${head('t-done', 'Password changed')}
            <p>We’ve emailed you to confirm. If you didn’t make this change, <a class="link" href="/contact">contact us</a> straight away.</p>
            <div><a class="btn btn-main" href="/sign-in">Sign in</a></div>
          </div>

          <div id="state-expired" class="stack gap-3" hidden>
            ${head('t-expired', 'This link has expired')}
            <p>Reset links work for 1 hour and only once. Ask for a new one and use it within the hour.</p>
            <div><a class="btn btn-main" href="/forgot-password">Get a new link</a></div>
          </div>

        </div>
      </div>
    </section>`
  return shellPage({
    title: mode === 'reset' ? 'Choose a new password | Hobwell' : 'Reset your password | Hobwell',
    description: 'Reset your Hobwell password.',
    path: mode === 'reset' ? '/reset-password' : '/forgot-password',
    noindex: true,
    body,
    scripts: `<script>document.body.dataset.resetMode = '${mode}';</script><script src="/hobwell/reset-new.js?v=1" defer></script>`,
  })
}
