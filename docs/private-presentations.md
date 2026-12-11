# Private design presentation

The owner requested password-free access on 11 December 2026. `PRESENTATION_REQUIRES_TEAM_LOGIN = false` opens this presentation page and its allowlisted viewer/model assets to anyone with the link. Set it to `true` to restore the existing CMS session requirement. The admin media studio still requires team sign-in, and Storage remains private.

## Original / Design Version 03 comparison

- Three modes: Original design, Design Version 03, and Compare designs.
- Compare displays equal desktop panes (Original left), stacked on mobile. Cameras link by default and can be unlinked. Shared controls cover assembled, inspection spacing, cutaway, labels and reset.
- Functional selection highlights mapped members and explains differences, including where no direct counterpart exists. These are model-based descriptions, not engineering performance claims.
- The reviewed Version 03 geometry, K3 camera/component data, presentation settings, arrow helper and tour implementation are retained unchanged. Its tour remains in the individual Version 03 mode.
- The original export was inspected with Blender 5.3.1 and retains its own authored assembly sequence. Later changing section geometry is omitted; the interactive cutaway remains available.
- Both source models record millimetre source units and export in metres/+Y-up. Comparison uses a single physical scale and reference transform. Explosion offsets are explicitly inspection spacing, not a verified mechanical sequence.
- Current immutable prefix: `twist-lock-lid/comparison-05fdc11f409d` (42 allowlisted files). Previous `twist-lock-lid/v03-cc276597` remains available for recovery. Do not change a bucket to public or revert authentication when rolling back assets.
- The complete payload, export scripts, source inspection and release notes are kept in the existing private Dropbox Website folder, outside this public repository and `public/`.
- The importer verifies original and newer viewer/model files and rejects anonymous Storage access before and after upload. The existing private bucket and restrictive policies are unchanged; no database migration is needed for this asset update.

Run comparison tests with the private bundle available:

```sh
PRESENTATION_BUNDLE_DIR=/absolute/private/path/bundle npm test
node --experimental-strip-types scripts/upload-private-presentation.ts \
  --from /absolute/private/path/bundle --dry-run
```

Tests cover bundle integrity, source units/node membership, counterpart mappings, camera linking/independence, pending selection replay, state clearing, physical transforms, material refresh on mode changes and foreign-message rejection. Without the private bundle, those optional payload checks skip; the authentication/allowlist release check still runs. Final deployment details and browser limits belong in the Dropbox release-status note.

## Initial protected deployment — 11 December 2026

- Entry point: `https://presentations.fasthaus.ae/`; verified HTTPS `307` redirect to the protected page on the same hostname.
- Integration commit: `ef38e9cbdf3139c9be2a2dd08d2cca1f5f2aae07`, applied from the supplied patch on an isolated branch and pushed to `main`.
- Production deployment: `dpl_BXTfAq6mQrcMpi12XEt2gD7yd9Gr`, successful at 07:11:36 UTC (11:11:36 Dubai). [Vercel deployment](https://vercel.com/orangesunshine901s-projects/fasthaus-website/BXTfAq6mQrcMpi12XEt2gD7yd9Gr).
- The migration review found only `20261211060000_private_presentations.sql` pending. It was applied to the existing Fasthaus production project; migration history now matches.
- All 30 source files passed the dry run, were uploaded, and were verified remotely. The bucket is private and contains exactly 30 files. Anonymous reads and public Storage URLs for HTML, GLB, JSON and an image were rejected; the ordinary `authenticated` database role sees zero presentation objects.
- All 30 production asset URLs return `401` when signed out, with private/no-store headers. The protected page shows the configured team login. The existing `www` homepage still returns `200`.
- The hostname is attached to the existing Vercel project's Production environment with Valid Configuration. Existing Vercel-managed DNS resolved automatically and HTTPS succeeded; no manual apex, `www`, mail or nameserver edits were made.
- Validation passed: five focused security tests, TypeScript, targeted ESLint, production Webpack build, whitespace check, and the full test suite (104 passed, two skipped).
- Remaining verification: team-password sign-in, model rendering, camera tour, floating arrow, labels, search, exploded view, inspection controls, and new asset requests after a real browser sign-out. Confirmation of the requested personal Chrome profile and access to the saved team password/user-entered sign-in are pending. No password was reset or exposed.
- The old ChatGPT Site remains public. Its supported Sites controls are available, and it must be changed from `public` to owner-only `custom` access only after the authenticated replacement is verified.
- The unrelated local change in `app/not-found.tsx` was preserved. The presentation payload remains outside this public repository and `public/`.

## Addresses and access

- Entry point: `https://presentations.fasthaus.ae/` (password-free).
- Presentation page: `/admin/presentations/twist-lock-lid`.
- Viewer entry: `/api/cms/presentations/twist-lock-lid/index.html`.
- Asset bucket: `private-presentations`.
- Immutable asset prefix: `twist-lock-lid/comparison-05fdc11f409d`.

The exact `presentations.fasthaus.ae` hostname redirects its root to the admin presentation on the same host. The same page also works under the existing website hostname. The admin media studio gains a **Design presentation** link.

When enabled, access reuses the existing Fasthaus team password and `isCmsEditor()` check. CMS cookies remain scoped to their host. No new password, identity provider or shared cookie domain is introduced.

The protected page contains the existing presentation in a same-origin iframe, retaining the grey canvas, darker sage finish, floating unlock arrow, original K3 camera sequence, labels and Design Version 03. The wrapper adds only navigation back to admin and a full-view link.

## Private assets

The website GitHub repository is public. Keep the entire viewer bundle, including its GLBs, animation JSON, HTML, JavaScript, configuration and images, outside this repository. Do not copy it into `public/` or commit it elsewhere in this repository.

The source bundle is the existing Dropbox project's `Website/dist/` folder. It is also included in the previously delivered `Moya-Surf-Clean-3-Website.zip`. Extract the archive outside the website repository. This integration references the reviewed presentation commit `cc276597e01d260c01cfdb5795cfe9428ae68209` and verifies all 30 files against their recorded sizes and SHA-256 hashes.

When team sign-in is enabled, every asset request checks the current CMS session before storage access. Only manifest-listed paths can be fetched, and downloaded bytes must match the reviewed file hash. Responses retain private/no-store cache headers even during password-free access. Storage URLs and service credentials are never returned to the browser. The route applies these checks to images too, even when the global proxy skips an image extension.

The migration creates a separate private bucket and a restrictive policy preventing direct object access by anonymous and ordinary authenticated clients. The existing server service client serves allowlisted files through the presentation route, subject to the access setting above. The public product-image bucket is not used.

## Deployment sequence

1. Apply `supabase/migrations/20261211060000_private_presentations.sql` to the existing Fasthaus Supabase project through its normal migration workflow. Review other pending migrations before running a general migration command. This migration creates the private bucket and restrictive policy; it refuses an existing public bucket with the same name.

2. Use the existing Fasthaus environment: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` and `CMS_AUTH_EMAIL`. The first three are required by the importer, and the last is used by the application. Keep the secret key server-only and out of Git, command arguments and chat.

3. Check the extracted bundle without connecting to Storage:

   ```bash
   node --experimental-strip-types scripts/upload-private-presentation.ts \
     --from /absolute/path/to/Website/dist --dry-run
   ```

4. Import using the already configured local environment. This checkout stores the Supabase environment in ignored `.env` and CMS configuration in ignored `.env.local`:

   ```bash
   node --env-file=.env --env-file=.env.local --experimental-strip-types \
     scripts/upload-private-presentation.ts \
     --from /absolute/path/to/Website/dist
   ```

   The importer verifies the entire local bundle before connecting. It refuses a public bucket, tests anonymous rejection using a harmless temporary file before uploading confidential content, verifies each uploaded object, and checks anonymous rejection of representative viewer/model files. It does not overwrite existing objects. Repeated runs verify matching existing files, allowing an interrupted import to resume.

5. Deploy the code to the existing Fasthaus Vercel project through its Git workflow. On a preview, verify team sign-in, the model and camera tour, direct asset requests, and sign-out. Confirm a signed-out request to the GLB endpoint returns `401` and direct Supabase object reads are denied for anonymous and ordinary non-editor users.

6. Add `presentations.fasthaus.ae` in that Vercel project's domain settings. Copy the exact CNAME and any verification record Vercel provides into the current DNS provider. Do not change the apex domain, `www`, mail records or nameservers. Verify DNS and HTTPS activation, then repeat the sign-in and signed-out checks on the new hostname.

7. After the protected replacement is working, restrict the old public ChatGPT Site at `moya-surf-clean-3-studio.latif901.chatgpt.site`. Until that cutover, the earlier public presentation remains another route to its assets. This code does not change the old Site's sharing policy or Dropbox sharing.

## Validation and limits

The focused tests cover anonymous requests, unknown paths, traversal attempts, response cache controls, session revocation between requests, upstream failures, and altered payloads. The importer dry run verifies the complete reviewed viewer bundle. Relative imports and model/image requests were checked against the actual source bundle and stay beneath the protected API path.

Completed in the isolated checkout: all five focused tests passed, all 30 bundle files passed the importer dry run, and TypeScript, targeted ESLint, whitespace validation and the Next.js 16.3.4 production build passed. The models and camera animation were not changed by this integration.

Run the relevant checks:

```bash
node --test --experimental-strip-types tests/private-presentations.test.ts
npx tsc --noEmit
npx eslint lib/presentations scripts/upload-private-presentation.ts \
  tests/private-presentations.test.ts app/api/cms/presentations \
  app/admin/presentations app/admin/page.tsx \
  components/cms/MediaEditor.tsx next.config.ts
npm run build -- --webpack
```

The migration, real Storage authorization, production signed-out checks and domain routing are now verified as recorded above. Authenticated browser and sign-out checks remain pending; unit checks are not a substitute for those live checks.

## Updating or reverting

For a later design release, use a new immutable storage prefix and regenerate the manifest from the reviewed bundle before importing it. The source and destination versions must match. Never loosen the allowlist to expose an entire bucket.

To revert this integration, revert its code commit and remove only the presentation hostname from the Vercel project. Retain the private bucket and files for recovery. Do not change the bucket to public.
