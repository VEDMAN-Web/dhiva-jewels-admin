# Dhiva admin

The admin panel for the Dhiva store: orders, products, collections, pages, blog, photos and settings.
Next.js 16, TypeScript, plain CSS. It has no database of its own. Everything goes through the Dhiva API.

## Run it on your computer

You need Node 22 and the Dhiva API running (see `api/README.md` in the `dhiva-jewels` repo).

```
cp .env.example .env.local
npm ci
npm run dev
```

Open http://localhost:3101 and log in with the owner email and password you gave the API when you seeded it.

Checks before every release: `npm run typecheck` and `npm run build`.

## Environment values

| Name | When it is read | What it is |
|---|---|---|
| `API_URL` | when the admin starts | Address of the API as this server sees it, for example `http://127.0.0.1:4600` |
| `ADMIN_URL` | when the admin starts | The exact address you open the admin at, for example `https://admin.example.com`. Saves from any other address are refused |
| `NEXT_PUBLIC_MEDIA_URL` | when it is built | Public address of the photos |
| `NEXT_PUBLIC_STORE_URL` | when it is built | Public address of the store, used for links and the page preview |

Never commit real values. `.env*` files are ignored by git.

## Going live

Push to `main`. The server looks at GitHub every minute, builds the new version, tests that it opens and only then switches to it.
If anything fails, the old version keeps running. The scripts are in the `dhiva-jewels` repo, folder `deploy`.

First login: the owner gets a one-time link (`/welcome#...`) to choose a password. How to make one is in `deploy/README.md`.
If login says the request did not come from the admin panel, `ADMIN_URL` does not match the address in the browser.

## How it is put together

- `app/api/login`, `app/api/welcome` and `app/api/logout` keep the login token in a cookie that page scripts cannot read.
- `app/api/a/[...path]` passes calls to `${API_URL}/admin/...` with that token.
- `app/(panel)` has one folder per screen.
- `components/FieldForm.tsx` builds the section forms from the API's `/admin/section-types`. A new section type in the API shows up here with no admin change.
- `components/SortList.tsx` is the one place for moving things up and down.
- Photos larger than 2400 px or 3.5 MB are made smaller in the browser before upload.
