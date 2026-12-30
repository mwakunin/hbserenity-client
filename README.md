# Brixa Home Management web app

The sites guests book on, the console each host runs theirs from, the page where
new hosts open a site, and the operator's pages. One running copy of this app
serves every host.

It is a [Next.js](https://nextjs.org) app that holds no data of its own.
Everything comes from the API, which lives in a separate repository.

## Who sees what

| Address | Who it is for |
| --- | --- |
| `serenity.example.co.ke` | Guests of the host at `serenity`: homes, booking, trips |
| `serenity.example.co.ke/admin` | That host: bookings, homes, calendar, payments, settings |
| `example.co.ke` | Anyone who rents out homes: what this is and what it costs |
| `example.co.ke/start` | A new host: opening a site of their own |
| `example.co.ke/platform` | The operator: adding and suspending hosts, their addresses, their paid days |

The API says which host an address belongs to. This app passes the address on in
`X-Site-Host` with every request it makes, and keeps nothing between requests,
so one host's content cannot turn up on another's site.

An address nobody has answers 404. A suspended host's site says that it is
closed. An address a host has moved away from sends visitors to the same page at
the new one, so links guests already have go on working.

An account belongs to the product, but signing in is per address. Somebody who
opens a site at `example.co.ke/start` signs in once more on the site itself, with
the same email and password. "Forgot your password?" on the sign-in page emails a
link to set a new one.

## What a host sets themselves

All of it is on `/admin/settings`:

- **Logo and colour.** The colour is used for headings, buttons and the browser's
  bar. One too light for white text is refused.
- **M-Pesa.** A paybill or a till, and the keys for it from Safaricom's developer
  portal. Guests can look at homes before this is filled in, but cannot book.
- **Address.** The part before `.example.co.ke`.
- **Plan.** How long the site is paid for, and paying for more by M-Pesa. It shows
  only when the API has a monthly price set. When the plan runs out, new bookings
  stop. The site stays up, and guests who have already booked are not affected.
- **People with access.**

Prices, free days and the account that hosts pay into are the API's settings. Its
README lists them.

## Running it

Start the API first (see its README), with `BETTER_AUTH_URL=http://localhost:3000`
and `ROOT_DOMAIN=localhost` in its `.env`. Then:

```bash
pnpm install
cp .env.example .env.local
pnpm dev
```

Browsers resolve every name under `localhost`, so there is nothing else to set
up:

1. Create an account at http://localhost:3000/sign-in and make it the operator.
   The API's README has the SQL.
2. Open a site at http://localhost:3000/start, as a host would, say `serenity`.
   Whoever opens it has access to it.
3. Sign in at http://serenity.localhost:3000/admin with the same account.

The operator can add a host at http://localhost:3000/platform instead. The host
then creates an account on their new site, and the operator gives it access.

Without `RESEND_API_KEY` in the API's `.env`, no email goes out. The link to set a
new password is printed in the API's terminal instead.

| Variable | What it is |
| --- | --- |
| `API_ORIGIN` | Where this server reaches the API. It can be an internal address. |
| `ROOT_DOMAIN` | The product's domain. It has to match the API's. |
| `NEXT_PUBLIC_IMAGEKIT_URL_ENDPOINT` | Where photos are served from. It is read when the app is built. |

`API_ORIGIN` is also read when the app is built, for the `/api` rewrite.

## Checks

```bash
pnpm lint
pnpm typecheck
pnpm test
pnpm build      # needs no API
```

## API types

`src/lib/api/schema.d.ts` is generated from the API's own OpenAPI document, so
nothing here restates a response shape by hand:

```bash
pnpm codegen                                  # defaults to http://localhost:9999/doc
API_ORIGIN=https://api.example pnpm codegen   # or point it elsewhere
OPENAPI_URL=https://api.example/doc pnpm codegen
```

The API has to be running, because the document is served and not committed. The
script needs a POSIX shell, so on Windows run it from WSL or Git Bash.

## Putting it online

It needs three things: wildcard DNS (`*.example.co.ke` as well as
`example.co.ke`), a wildcard TLS certificate, and a proxy that passes the `Host`
header through unchanged, since that is how the app knows whose site was opened.

Only Safaricom calls the API from outside. Everything else goes through this app,
so the API can stay on a private network. With Caddy, that is:

```caddy
example.co.ke, *.example.co.ke {
	tls {
		dns <provider> <credentials>    # a wildcard certificate needs this
	}

	handle /mpesa/callback/* {
		reverse_proxy api:9999
	}
	handle {
		reverse_proxy web:3000
	}
}
```

`dns` needs a Caddy that was built with your DNS provider's module.

For the API behind it:

- `BETTER_AUTH_URL=https://example.co.ke` and `ROOT_DOMAIN=example.co.ke`.
- `MPESA_CALLBACK_BASE_URL=https://example.co.ke`.
- `TRUST_PROXY_HOPS=1`, with the API reachable only through this app and the
  proxy. This app passes on the visitor's address that the proxy wrote. Without
  the setting, everybody shares one rate limit.
