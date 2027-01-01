import { shellPage } from '@/lib/pages/shell'

// Sign in and create an account, built from scratch (runs/2026-12-31-auth-pages.md). Chapter 28 (Y-069 to Y-075):
// the value before the ask, email and password only, password rules up front with show password, errors that don't
// reveal whether an account exists; chapter 4 forms (labels above, one column, errors that say what to do); GOV.UK
// "one thing per page" (sign in and create an account are separate pages). Behaviour: public/hobwell/auth-new.js,
// unchanged from the live sign-in.

// The trades the matching system knows (must match the values the trade account API accepts).
const TRADES = ['Plumbing', 'Heating & boilers', 'Electrical', 'Carpentry & joinery', 'Building', 'Roofing', 'Plastering', 'Painting & decorating', 'Tiling & flooring', 'Windows & glazing', 'Scaffolding', 'Gardening & landscaping', 'Handyman', 'Locksmith', 'Cleaning', 'Other']
const esc = (s: string) => s.replace(/&/g, '&amp;')

export function authPage(mode: 'sign-in' | 'sign-up') {
  const signUp = mode === 'sign-up'
  const kind = signUp
    ? `
          <fieldset class="stack gap-1 kind">
            <legend class="label">Who are you?</legend>
            <label class="choice"><input type="radio" name="kind" value="home" checked> A homeowner</label>
            <label class="choice"><input type="radio" name="kind" value="trade"> A trade business</label>
            <p id="kind-value" class="hint"></p>
          </fieldset>
          <div id="trade-fields" class="stack gap-3" hidden>
            <div class="field"><label for="auth-business">Business name</label><input id="auth-business" type="text" autocomplete="organization" maxlength="100"></div>
            <div class="field"><label for="auth-trade">Your trade</label><select id="auth-trade"><option value="">Choose your trade</option>${TRADES.map(t => `<option>${esc(t)}</option>`).join('')}</select></div>
          </div>
          <div class="field"><label for="auth-name">Your name</label><input id="auth-name" type="text" autocomplete="name" maxlength="80" required></div>`
    : ''

  const body = `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-6 stack gap-4">
          <div class="stack gap-2">
            <h1 id="page-title" class="h1 h1--result">${signUp ? 'Create an account' : 'Sign in to Hobwell'}</h1>
            <p id="auth-lead" class="lead">${signUp ? 'Save the companies you check, or get local jobs as a trade.' : 'See the companies you’ve saved.'}</p>
            <p id="auth-claim" class="card" role="status" hidden></p>
          </div>
          <form id="auth-form" class="stack gap-3" novalidate>
            ${kind}
            <div class="field"><label for="auth-email">Email address</label><input id="auth-email" type="email" autocomplete="email" inputmode="email" spellcheck="false" maxlength="200" required></div>
            <div class="field">
              <label for="auth-password">Password</label>
              ${signUp ? '<p id="password-hint" class="hint">At least 8 characters. A short phrase is easiest to remember.</p>' : ''}
              <input id="auth-password" type="password" autocomplete="${signUp ? 'new-password' : 'current-password'}" minlength="8" maxlength="128" required${signUp ? ' aria-describedby="password-hint"' : ''}>
              <div><button id="toggle-password" type="button" class="plain link" aria-controls="auth-password" aria-pressed="false">Show password</button></div>
            </div>
            <div class="trap" aria-hidden="true"><label for="auth-website">Leave this empty</label><input id="auth-website" type="text" tabindex="-1" autocomplete="off"></div>
            <p id="auth-error" class="error" role="alert"></p>
            <div><button id="auth-submit" class="btn btn-main" type="submit">${signUp ? 'Create account' : 'Sign in'}</button></div>
          </form>
          <ul class="link-list">
            ${signUp ? '' : '<li><a class="link" href="/forgot-password">Forgotten your password?</a></li>'}
            <li>${signUp ? 'Already have an account?' : 'New to Hobwell?'} <a id="auth-switch" class="link" href="${signUp ? '/sign-in' : '/sign-up'}">${signUp ? 'Sign in' : 'Create an account'}</a></li>
          </ul>
          <p class="small">Free. You can delete your account at any time. <a class="link" href="/privacy">Privacy</a></p>
        </div>
      </div>
    </section>`

  return shellPage({
    title: signUp ? 'Create an account | Hobwell' : 'Sign in | Hobwell',
    description: signUp ? 'Create a free Hobwell account to save the companies you check, or to get local jobs as a trade.' : 'Sign in to Hobwell.',
    path: `/${mode}`,
    noindex: true,
    body,
    scripts: `<script>document.body.dataset.authMode = '${mode}';</script><script src="/hobwell/auth-new.js?v=5f26b328" defer></script>`,
  })
}
