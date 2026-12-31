# 27. Security and privacy in depth

100 rules. Sources: ASVS (OWASP Application Security Verification Standard), TOP10 (OWASP Top 10), CHEAT (OWASP Cheat
Sheet Series), NCSC (UK National Cyber Security Centre), ICO (UK GDPR, PECR), MOZ (Mozilla Observatory and web security
guidelines), RFC (email and HTTP standards), VERCEL (platform security docs).

## Headers and transport
- Z-001 | HTTPS only, HSTS with a long max-age | MOZ, ASVS | S
- Z-002 | X-Content-Type-Options: nosniff | MOZ | S
- Z-003 | Referrer-Policy: strict-origin-when-cross-origin | MOZ | S
- Z-004 | Frame protection where pages have actions | MOZ | S
- Z-005 | A Content Security Policy, report-only first, then enforced | MOZ, CHEAT | S
- Z-006 | Permissions-Policy turning off unused features | MOZ | S
- Z-007 | Secure, HttpOnly, SameSite cookies | ASVS | S
- Z-008 | No mixed content | MOZ | S
- Z-009 | Subresource integrity for third-party scripts where possible | MOZ | S
- Z-010 | Cache-Control: no-store on private pages and API answers | ASVS | S

## Input and output
- Z-011 | Validate every input on the server (type, length, format) | ASVS | R
- Z-012 | Allow-lists over block-lists | CHEAT | R
- Z-013 | Encode output for its context (HTML, URL, JS) | CHEAT | R
- Z-014 | Build the DOM with textContent, not innerHTML, for user data | CHEAT | S
- Z-015 | Parameterised database queries | TOP10 | R
- Z-016 | Limit request body sizes | ASVS | R
- Z-017 | Reject unexpected fields | ASVS | R
- Z-018 | Safe redirects only to known paths | CHEAT | R
- Z-019 | No user input in shell commands | CHEAT | R
- Z-020 | Escape data in emails too | CHEAT | R

## Abuse
- Z-021 | Rate-limit every public endpoint that does work | ASVS | R
- Z-022 | Bot protection on forms and costly lookups | NCSC | R
- Z-023 | Prevent enumeration (don't reveal whether an email is subscribed) | ASVS | R
- Z-024 | Limit email sending per address and per IP | ASVS | R
- Z-025 | Protect against email bombing via sign-up forms | CHEAT | R
- Z-026 | CAPTCHA only as a last resort | WCAG | R
- Z-027 | Monitor for unusual traffic | NCSC | R
- Z-028 | Protect API keys server-side only | ASVS | R
- Z-029 | Quotas on third-party APIs (Companies House) handled gracefully | NCSC | R
- Z-030 | Log security events without personal data | ASVS | R

## Tokens and links
- Z-031 | Unguessable tokens (128 bits or more) | ASVS | R
- Z-032 | Tokens expire | ASVS | R
- Z-033 | Single-use tokens for confirmations | ASVS | R
- Z-034 | State-changing actions use POST, never GET | RFC, CHEAT | R
- Z-035 | Mail scanners open links: GET links must be safe | RFC | R
- Z-036 | Personal data and secrets never in URLs | CHEAT, ICO | R
- Z-037 | Unsubscribe tokens can't be used for anything else | ASVS | R
- Z-038 | Links in emails go to your own domain | NCSC | R
- Z-039 | Share links reveal only what's meant to be public | ASVS | R
- Z-040 | Rotate secrets if exposed | NCSC | R

## Data protection (UK GDPR)
- Z-041 | A lawful basis for each use of data | ICO | R
- Z-042 | Data minimisation | ICO | R
- Z-043 | Retention periods set and applied | ICO | R
- Z-044 | Records of processing | ICO | R
- Z-045 | Privacy notice clear and complete | ICO | S
- Z-046 | Subject access, correction and deletion handled within a month | ICO | R
- Z-047 | Processors under contract (email, hosting, analytics) | ICO | R
- Z-048 | International transfers covered | ICO | R
- Z-049 | Breach plan: report within 72 hours when required | ICO | R
- Z-050 | Privacy by design in new features | ICO | R

## Cookies and tracking (PECR)
- Z-051 | Consent before non-essential cookies and similar tech | ICO | S
- Z-052 | Reject as easy as accept | ICO | R
- Z-053 | Consent recorded and withdrawable | ICO | R
- Z-054 | Respect Global Privacy Control | ICO | R
- Z-055 | Analytics without cookies where possible | ICO | R
- Z-056 | No tracking on private pages | ICO | R
- Z-057 | Server-side conversions only with consent | ICO, META | R
- Z-058 | List every cookie in the privacy notice | ICO | R
- Z-059 | Re-ask consent after material changes | ICO | R
- Z-060 | No tracking in emails without disclosure | ICO | R

## Dependencies and supply chain
- Z-061 | Keep dependencies updated | TOP10 | S
- Z-062 | Automated vulnerability alerts | TOP10 | S
- Z-063 | Lock files committed | ASVS | S
- Z-064 | Minimal third-party scripts | MOZ | R
- Z-065 | Self-host fonts and scripts where practical | MOZ | R
- Z-066 | Review new packages before adding | NCSC | R
- Z-067 | Remove unused dependencies | TOP10 | S
- Z-068 | Pin versions for vendored files | ASVS | S
- Z-069 | Build from clean environments | NCSC | R
- Z-070 | Secrets only in environment variables, never in code | ASVS | S

## Authentication (where accounts exist)
- Z-071 | Strong password rules per NCSC (length, no forced rotation) | NCSC | R
- Z-072 | Rate-limit sign-in | ASVS | R
- Z-073 | Offer two-factor for accounts with money or personal data | NCSC | R
- Z-074 | Secure password reset with expiring tokens | ASVS | R
- Z-075 | Sessions expire and can be revoked | ASVS | R
- Z-076 | Authorise every request on the server | TOP10 | R
- Z-077 | Don't reveal whether an account exists | ASVS | R
- Z-078 | Log sign-ins and alert on unusual ones | ASVS | R
- Z-079 | Admin pages protected and audited | ASVS | R
- Z-080 | Staff access limited to need | NCSC | R

## Monitoring and response
- Z-081 | Error monitoring without personal data | ASVS | R
- Z-082 | Uptime monitoring for the core check | NCSC | R
- Z-083 | Alerts to a person who'll act | NCSC | R
- Z-084 | Incident plan written down | NCSC | R
- Z-085 | Backups tested | NCSC | R
- Z-086 | security.txt with a contact | RFC 9116 | S
- Z-087 | A way to report vulnerabilities | NCSC | R
- Z-088 | Review logs regularly | ASVS | R
- Z-089 | Post-incident reviews | NCSC | R
- Z-090 | Tell users honestly when something goes wrong | ICO | R

## Email security
- Z-091 | SPF, DKIM, DMARC on the sending domain | NCSC | S
- Z-092 | DMARC at quarantine or reject once confident | NCSC | S
- Z-093 | One-click unsubscribe via POST | RFC | S
- Z-094 | No sensitive data in email bodies | ICO | R
- Z-095 | Warn users about fake emails pretending to be you | NCSC | R
- Z-096 | Consistent sender so phishing stands out | NCSC | R
- Z-097 | Reply-to monitored | NOTIFY | R
- Z-098 | Rate-limit confirmation emails | ASVS | R
- Z-099 | Links in emails use HTTPS | NCSC | S
- Z-100 | Test email templates for injection (names with HTML) | CHEAT | R
