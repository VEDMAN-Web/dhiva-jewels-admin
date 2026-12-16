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
| `API_URL` | when the admin starts | Address of the API as this server sees it, for example `http://api:4000` |
| `ADMIN_URL` | when the admin starts | The exact address you open the admin at, for example `https://admin.example.com`. Saves from any other address are refused |
| `NEXT_PUBLIC_MEDIA_URL` | when it is built | Public address of the photos |
| `NEXT_PUBLIC_STORE_URL` | when it is built | Public address of the store, used for links and the page preview |

Never commit real values. `.env*` files are ignored by git.

## Put it on the droplet with Docker

The image runs as a normal user, not root, and listens on port 3001.

```
docker build -t dhiva-admin \
  --build-arg NEXT_PUBLIC_MEDIA_URL=https://api.example.com \
  --build-arg NEXT_PUBLIC_STORE_URL=https://www.example.com .
```

In the compose file that also holds the API and Caddy:

```yaml
admin:
  image: dhiva-admin
  restart: unless-stopped
  environment:
    API_URL: http://api:4000
    ADMIN_URL: https://admin.example.com
```

In the Caddyfile:

```
admin.example.com {
  reverse_proxy admin:3001
}
```

Do not open port 3001 to the internet. Only Caddy should reach it.
HTTPS is required: the login cookie is only sent over HTTPS (localhost is the one exception).
If login says the request did not come from the admin panel, `ADMIN_URL` does not match the address in the browser.

## How it is put together

- `app/api/login` and `app/api/logout` keep the login token in a cookie that page scripts cannot read.
- `app/api/a/[...path]` passes calls to `${API_URL}/admin/...` with that token.
- `app/(panel)` has one folder per screen.
- `components/FieldForm.tsx` builds the section forms from the API's `/admin/section-types`. A new section type in the API shows up here with no admin change.
- `components/SortList.tsx` is the one place for moving things up and down.
- Photos larger than 2400 px or 3.5 MB are made smaller in the browser before upload.
