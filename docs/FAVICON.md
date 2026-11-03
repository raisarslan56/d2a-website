# D2A browser-tab logo

The favicon uses the D monogram and rising data bars from the supplied D2A logo. White and cyan shapes sit on a blue rounded square so the mark remains readable at small sizes. It is an editable SVG with no font dependency.

## Files

- `public/d2a-favicon.svg`: master vector, used by modern browsers.
- `public/favicon.svg`: compatibility copy of the master vector.
- `public/favicon.ico`: 16, 32, 48, 64 and 256 px entries.
- `public/favicon-16x16.png` and `public/favicon-32x32.png`: small PNG exports.
- `public/apple-touch-icon.png`: 180 px iOS home-screen icon.
- `public/d2a-icon-192.png` and `public/d2a-icon-512.png`: reusable larger exports.

## Apply to an existing VS Code copy

Copy the files above into `public/`. In `app/layout.tsx`, update the metadata `icons` field to:

```tsx
icons: {
  icon: [
    { url: '/favicon-32x32.png', sizes: '32x32', type: 'image/png' },
    { url: '/d2a-favicon.svg', sizes: 'any', type: 'image/svg+xml' },
  ],
  shortcut: '/favicon.ico',
  apple: [{ url: '/apple-touch-icon.png', sizes: '180x180', type: 'image/png' }],
}
```

Keep your other metadata and page content. Save, then reload the local website. If an old tab retains the previous arrow icon, close it and open a new tab or hard-refresh with Ctrl+Shift+R. The updated vector has a new filename to avoid reusing the old favicon URL. No dependency installation is required.
