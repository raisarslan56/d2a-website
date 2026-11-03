# Full-colour audience icons

The four audience categories use local Microsoft Fluent Emoji SVG artwork: rocket, office building, laptop and globe. Both the tab and its selected illustration use the same image. Artwork is under the included MIT license.

## Add this update to an existing VS Code project

Copy these paths from the updated source package into the same paths in your existing project:

- `components/site/audience.tsx`
- `components/site/audience.css`
- `public/assets/audience/` (whole folder, including its license)

Save your own changes to `audience.tsx` before replacing it, or merge the icon changes manually if you have edited that component. Other source files and your local database do not need to be replaced. No dependency installation is needed for this icon update.

With the development server running, save and refresh. If styles do not refresh, stop the server and run `npx --yes pnpm@11.25.0 run dev` again.

## Manual edits

- Icon files: `public/assets/audience/startup.svg`, `business.svg`, `technical.svg`, `global.svg`.
- Icon-to-category mapping and captions: `components/site/audience.tsx`.
- Small tab icon dimensions: `.audience-tab-icon` in `components/site/audience.css`.
- Large illustration dimensions: `.audience-object-icon` in that CSS file.
- Circle size and caption alignment: `.audience-symbol` and `.audience-symbol > span`.

Local assets avoid CDN requests while browsing the site. Arrow and check controls keep their existing Lucide icons. See the asset folder for source revision and license.
