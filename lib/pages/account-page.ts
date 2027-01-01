import { shellPage } from '@/lib/pages/shell'

// The account home, built from scratch (runs/2026-12-31-auth-pages.md). Chapter 28 Y-073 to Y-075: the person's own
// things first (saved companies, then their job), settings last, sign out visible, delete easy to find. Empty
// states explain and offer the first action (Y-093). Nothing from the old page: no greeting by time of day, no
// "Handy for your home" or check-in blocks. Data and actions: public/hobwell/account-new.js, unchanged behaviour.

export function accountPage() {
  const body = `
    <section class="section section--short" aria-labelledby="page-title">
      <div class="container grid">
        <div class="span-8 stack gap-4">
          <div class="stack gap-2">
            <h1 id="page-title" class="h1 h1--result">Your account</h1>
            <p id="account-loading" class="lead" role="status">Loading your account…</p>
            <p id="verified-notice" class="notice is-clear" role="status" hidden>Email confirmed. Thank you.</p>
            <div id="verify-notice" class="notice is-ask stack gap-1" hidden>
              <p>Confirm your email, <strong id="verify-email"></strong>, so we can send you updates and help you sign in if you forget your password.</p>
              <div><button id="verify-resend" type="button" class="btn btn-secondary btn-sm">Send the link again</button></div>
              <p id="verify-status" class="hint" role="status"></p>
            </div>
          </div>

          <div id="account" class="stack gap-6" hidden>
            <section class="stack gap-2" aria-labelledby="saved-title">
              <h2 id="saved-title" class="h2">Saved companies</h2>
              <p id="account-summary"></p>
              <ul id="saved-list" class="saved-list" hidden></ul>
              <div id="saved-empty" class="stack gap-2" hidden>
                <a class="btn btn-main" href="/check">Check a builder</a>
              </div>
              <p id="saved-status" class="hint" role="status"></p>
            </section>

            <section id="jobs" class="stack gap-2" aria-labelledby="jobs-title" hidden>
              <h2 id="jobs-title" class="h2">Your latest job</h2>
              <div class="card stack gap-1">
                <p id="job-title" class="saved-name"></p>
                <p id="job-meta" class="small"></p>
                <p id="job-status"></p>
                <a class="link link-block" href="/jobs">Your jobs and quotes</a>
              </div>
            </section>

            <section id="helpers" class="stack gap-2" aria-labelledby="helpers-title">
              <h2 id="helpers-title" class="h2">Family helpers</h2>
              <p>Let someone you trust see your jobs and quotes, to help you decide. They can’t change anything. Up to 3 people.</p>
              <p id="helper-notice" role="status" hidden></p>
              <ul id="helper-list" class="saved-list" hidden></ul>
              <form id="helper-form" class="stack gap-2" novalidate>
                <div class="field"><label for="helper-email">Their email address</label><input id="helper-email" type="email" autocomplete="off" inputmode="email" spellcheck="false" maxlength="200"></div>
                <div><button class="btn btn-secondary" type="submit">Send an invitation</button></div>
                <p id="helper-status" class="hint" role="status"></p>
              </form>
              <div id="helping-wrap" class="stack gap-1" hidden>
                <h3 class="h3">People you help</h3>
                <ul id="helping-list" class="saved-list"></ul>
              </div>
            </section>

            <section class="stack gap-2" aria-labelledby="settings-title">
              <h2 id="settings-title" class="h2">Settings</h2>
              <p>Signed in as <strong id="settings-email"></strong></p>
              <div class="qc-actions">
                <button id="sign-out" type="button" class="btn btn-secondary">Sign out</button>
                <a id="staff-link" class="link link-block" href="/admin" hidden>Staff dashboard</a>
              </div>
              <details class="qa-item">
                <summary>Delete your account</summary>
                <form id="delete-form" class="stack gap-2" novalidate>
                  <p>This deletes your account, saved companies, jobs and helpers. It can’t be undone.</p>
                  <div class="field"><label for="delete-password">Your password, to confirm</label><input id="delete-password" type="password" autocomplete="current-password" maxlength="128"></div>
                  <p id="delete-error" class="error" role="alert"></p>
                  <div><button class="btn btn-danger" type="submit">Delete my account</button></div>
                </form>
              </details>
            </section>
          </div>
        </div>
      </div>
    </section>`
  return shellPage({
    title: 'Your account | Hobwell',
    description: 'Your saved companies, jobs and settings.',
    path: '/account',
    noindex: true,
    body,
    scripts: `<script src="/hobwell/account-new.js?v=2" defer></script>`,
  })
}
