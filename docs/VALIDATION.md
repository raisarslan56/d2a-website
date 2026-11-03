# Validation — original dashboard uploads

- TypeScript and production build pass.
- Backend integration checks run against an isolated Worker using real local D1 and R2 APIs.
- Verified draft creation, original HTML/PDF/image uploads, CSV download attachments, persisted byte retrieval, and PDF byte-range requests.
- Verified publication requires a primary file belonging to the same project; a project's file cannot be attached to another project.
- Verified draft files and new uploads on already published projects remain inaccessible to visitors. Publishing reveals files; returning to draft revokes access.
- Verified unauthorized writes and opaque-origin mutations are rejected; unsupported files, mismatched PDF signatures and oversized uploads are rejected.
- Verified original filenames and download disposition, hidden storage keys, primary-file deletion protection and deletion of unused attachments.
- HTML content is served with an HTTP sandbox policy and a sandboxed iframe. Scripts are enabled for chart interactions; same-origin access is not granted.
- Contact/service icons and official social brand SVGs are local assets with license and source files.
- Footer column headings share the same explicit grid alignment, header height, line-height and margins; responsive overrides are included.

Earlier versions received desktop/mobile browser checks. The browser preview is currently unavailable in this environment, so this upload/footer update has not been visually revalidated in-browser. Cloud browser WebGL is also disabled; the Galaxy fallback was checked earlier. No Windows OS was available for native Windows execution.

All integration test data is isolated and disposable. The deployment and source ZIP include no test uploads, local database or credentials.
