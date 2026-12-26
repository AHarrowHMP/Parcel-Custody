
# Parcel Custody

## GitHub Pages

The `Deploy GitHub Pages` workflow builds the client-side app and publishes it to GitHub Pages. In repository **Settings → Pages**, select **GitHub Actions** as the build and deployment source.

Add these repository variables under **Settings → Secrets and variables → Actions → Variables**:

- `VITE_BASE44_APP_ID` — the Base44 application ID (required).
- `VITE_BASE44_APP_BASE_URL` — the Base44 app URL, including its `/apps/<app-id>` path (required).
- `VITE_BASE44_FUNCTIONS_VERSION` — optional Base44 functions version.
- `PAGES_BASE_PATH` — optional site path; defaults to `/Parcel-Custody/` for the project Pages URL. Use `/` for a custom domain.

Configure the Base44 app to allow the published Pages origin for its API and authentication redirects. The Pages build uses the browser-side Base44 SDK; it does not include the server runtime. Staff access levels are therefore read-only on Pages and must be changed from the server-hosted Base44 app.

To build locally, set `VITE_BASE44_APP_ID` and run `npm run build:pages`. The generated static site is in `dist/client`.
