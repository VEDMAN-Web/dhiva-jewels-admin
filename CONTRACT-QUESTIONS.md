# Contract questions

17 Dec 2026. Each line says what was unclear and the simplest choice made here.

1. **Empty optional values.** The API keeps the old value when an optional key is missing from a PUT (`mrp`, `image`, `rule`). The admin sends `null` to clear them. Please add this to the contract.
2. **Stock on product PUT.** PUT takes the full product, so an old open editor could overwrite stock that orders changed. The admin reads the newest stock just before saving, unless the stock box itself was edited. A tiny gap remains. A separate stock call (`PUT /admin/products/:id/stock`) would close it.
3. **Links as text.** In `arches` and `vibes` the link is `kind: 'text'` with `key: 'href'`. The admin treats any text field called `href` as a store address and offers suggestions. A field kind `href` would be cleaner.
4. **Store-wide Google title and description.** The store reads only `settings.seo.image`. Settings therefore shows only the share photo. Page titles are edited on each page. If the store starts using `settings.seo.title` and `description`, add the boxes back with `GoogleBox`.
5. **Automatic Google texts.** "What we use when empty" repeats the store's rules (`autoProductMeta` and the `generateMetadata` calls). If those change in the store, change them in the admin too: `products/[id]`, `collections/[id]`, `blog/[id]`, `pages/[id]`.
6. **Preview in a frame.** The store must not send `X-Frame-Options: DENY`. If it sends a frame rule, allow the admin address: `Content-Security-Policy: frame-ancestors 'self' <ADMIN_URL>`.
7. **Draft pages** cannot be previewed, because the public API hides them. The admin says so instead of showing an error.
8. **Post `order`** is accepted by the API but is missing from the `Post` shape in the contract.
