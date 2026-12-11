# Private design presentation

Prepared on 11 December 2026 for the existing Fasthaus application. This integration is not live until the storage migration, asset import, deployment and domain connection below are completed.

## Addresses and access

- Proposed entry point: `https://presentations.fasthaus.ae/`.
- Protected page: `/admin/presentations/twist-lock-lid`.
- Protected viewer entry: `/api/cms/presentations/twist-lock-lid/index.html`.
- Asset bucket: `private-presentations`.
- Immutable asset prefix: `twist-lock-lid/v03-cc276597`.

The exact `presentations.fasthaus.ae` hostname redirects its root to the admin presentation on the same host. The same page also works under the existing website hostname. The admin media studio gains a **Design presentation** link.

Access reuses the existing Fasthaus team password and `isCmsEditor()` check. The new subdomain needs its own sign-in because CMS cookies remain scoped to their host. No new password, identity provider or shared cookie domain is introduced.

The protected page contains the existing presentation in a same-origin iframe, retaining the grey canvas, darker sage finish, floating unlock arrow, original K3 camera sequence, labels and Design Version 03. The wrapper adds only navigation back to admin and a full-view link.

## Private assets

The website GitHub repository is public. Keep the entire viewer bundle, including its GLBs, animation JSON, HTML, JavaScript, configuration and images, outside this repository. Do not copy it into `public/` or commit it elsewhere in this repository.

The source bundle is the existing Dropbox project's `Website/dist/` folder. It is also included in the previously delivered `Moya-Surf-Clean-3-Website.zip`. Extract the archive outside the website repository. This integration references the reviewed presentation commit `cc276597e01d260c01cfdb5795cfe9428ae68209` and verifies all 30 files against their recorded sizes and SHA-256 hashes.

Every asset request checks the current CMS session before any storage access. Only manifest-listed paths can be fetched, and downloaded bytes must match the reviewed file hash. Responses are private and not cached by the browser or CDN. Storage URLs and service credentials are never returned to the browser. The route applies these checks to images too, even when the global proxy skips an image extension.

The migration creates a separate private bucket and a restrictive policy preventing direct object access by anonymous and ordinary authenticated clients. The existing server service client accesses it only after the CMS check. The public product-image bucket is not used.

## Deployment sequence

1. Apply `supabase/migrations/20261211060000_private_presentations.sql` to the existing Fasthaus Supabase project through its normal migration workflow. Review other pending migrations before running a general migration command. This migration creates the private bucket and restrictive policy; it refuses an existing public bucket with the same name.

2. Use the existing Fasthaus environment: `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `SUPABASE_SECRET_KEY` and `CMS_AUTH_EMAIL`. The first three are required by the importer, and the last is used by the application. Keep the secret key server-only and out of Git, command arguments and chat.

3. Check the extracted bundle without connecting to Storage:

   ```bash
   node --experimental-strip-types scripts/upload-private-presentation.ts \
     --from /absolute/path/to/Website/dist --dry-run
   ```

4. Import using the already configured local environment. When it is in an ignored `.env.local` file:

   ```bash
   node --env-file=.env.local --experimental-strip-types \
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

The live migration, real storage authorization, production login and domain routing still require access to the deployment environment. Unit checks are not a substitute for those live checks.

## Updating or reverting

For a later design release, use a new immutable storage prefix and regenerate the manifest from the reviewed bundle before importing it. The source and destination versions must match. Never loosen the allowlist to expose an entire bucket.

To revert this integration, revert its code commit and remove only the presentation hostname from the Vercel project. Retain the private bucket and files for recovery. Do not change the bucket to public.
