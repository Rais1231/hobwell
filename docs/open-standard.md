# The Hobwell open standard (v1)

Email never became a monopoly because it's an open standard: anyone can run a server that talks to everyone else's. This is the first step towards the same for local trades. It's a simple, documented format for "checked tradespeople", which any local guild, co-op or directory can publish, mirror or build on.

## The feed

```
GET https://hobwell.co.uk/api/open/v1/trades
```

- Public and read-only. No key needed, and any website can fetch it (`Access-Control-Allow-Origin: *`).
- Cached for an hour. Please don't poll more often than that.
- Data licence: [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Reuse it freely, crediting "Hobwell".

The schema is at `https://hobwell.co.uk/api/open/v1/schema` (JSON Schema 2020-12). Its source is `OPEN_SCHEMA` in `lib/open-standard.ts`.

## Who is in it

Only professionals who **switched on "List me in the open directory"** on their dashboard. It's off by default. They must also have a checked identity and public liability insurance.

## What each listing contains

| Field | Meaning |
| --- | --- |
| `id` | A stable public ID for the listing. Not an account ID, and it can't be traced back to one. |
| `businessName`, `trade` | Who they are and their main trade. |
| `services` | The brief services they take. |
| `areas` | UK postcode districts they cover, e.g. `HP11`. |
| `companyNumber` | Their Companies House number, already on the public register, or `null`. |
| `credentials` | Each checked credential: `type`, `label`, `scheme`, `checkedOn`, `expiresOn`. |
| `trackRecord` | Over the last 12 months: `jobs` with a reported outcome, and how many `wentAhead`. |
| `available` | `false` while they've paused new work. |
| `listedSince` | Year and month they joined (`YYYY-MM`). |

**Never included:** phone numbers, email addresses, home addresses, registration or policy numbers, or anything about customers.

## Example

```json
{
  "format": "hobwell-open/1",
  "generatedAt": "2026-12-19T12:00:00.000Z",
  "publisher": "https://hobwell.co.uk",
  "licence": "CC BY 4.0 (https://creativecommons.org/licenses/by/4.0/). Credit \"Hobwell\".",
  "schema": "https://hobwell.co.uk/api/open/v1/schema",
  "count": 1,
  "trades": [
    {
      "id": "hw_xa6CycH5h05I1n8_",
      "businessName": "Alpha Heating",
      "trade": "Plumbing",
      "services": ["Plumbing"],
      "areas": ["HP11", "HP12"],
      "companyNumber": "01234567",
      "credentials": [
        { "type": "identity", "label": "Identity check", "scheme": null, "checkedOn": "2026-12-19", "expiresOn": null },
        { "type": "insurance", "label": "Public liability insurance", "scheme": null, "checkedOn": "2026-12-19", "expiresOn": "2027-06-30" }
      ],
      "trackRecord": { "periodMonths": 12, "jobs": 0, "wentAhead": 0 },
      "available": true,
      "listedSince": "2026-12"
    }
  ]
}
```

## Publishing your own

Any directory can publish its own feed in this format, at any URL. If you run one, please:

- only list people who agreed to be listed, and never include private contact details
- only mark a credential as checked if you checked it against its official source
- keep `format: "hobwell-open/1"`, so tools can read every feed the same way

## What comes next

Version 1 is a one-way feed. Later versions will let independent directories (a High Wycombe trades guild, a Chilterns co-op) list each other's checked professionals and pass briefs between them, so no single website controls the market, including this one. Ideas and pull requests are welcome.
