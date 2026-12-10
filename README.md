# Apeiron Website

The official website codebase for Apeiron, migrated from the former Kutra website.

## Stack

- Next.js 16 and React 19
- TypeScript and Tailwind CSS
- next-intl (English and Turkish)
- Cloudflare Workers via OpenNext

## Development

Run `npm install`, then `npm run dev`.

## Production

Run `npm run build`, then `npm run cloudflare:build`.

Set `NEXT_PUBLIC_BASE_URL` to the canonical production origin before deployment. The intended domain is `https://apeironandco.com`; DNS and domain ownership must be configured separately.

## Brand migration

This repository continues the former Kutra website. The migration is staged: product entries and external social destinations must be reviewed before the old organization identity is fully retired.
