# AI Skill Factory — Cloudflare Pages migration

Target: https://ai-skill-factory.pages.dev (assigned; dashboard deployment confirmed, public acceptance pending).

## Cloudflare dashboard configuration
- Workers & Pages → create application → Pages → import existing Git repository.
- Authorize only bunkercoinofc-art/ai-skill-factory if possible.
- Project name: ai-skill-factory; framework preset: None.
- Production branch: cloudflare-pages-migration; root: repository root.
- Build command: python3 tools/build-cloudflare.py
- Output directory: dist
- Use free plan only. No paid products, DNS purchases, or extra runtime services.

## Evidence
Source baseline main c169abc814c5d59536112b7ab88b49828f4867f5. Build script blob 88af523e61cb1ab01877bbff2a99a50c0758aca9. Thirteen local synthetic checks passed: four rewrite assertions, homepage, root-relative link, checkout preservation, sitemap, binary preservation, exclusion of private fixture and tools, original unchanged, existing-output guard. Full repository build and public deployment not yet verified.

## Acceptance gates
Verify actual assigned hostname (if different, adjust NEW constant before marketing use), HTTPS, home, /loja/, individual PT/EN product pages, relative assets, privacy/terms, sitemap/robots, external checkout destinations without purchases, mobile layout, and authentication. A new origin cannot share localStorage or login state automatically. Verify Google OAuth authorized origins using the official console if actual login is supported; do not claim client-side demos provide real authentication. Preserve main/GitHub Pages; no redirects from old production until these checks pass. Do not advertise a pending product or change prices.

## Rollback
Keep the existing GitHub Pages URL. Stop Cloudflare deployments or revert only the migration branch if needed. No changes to main required. Future upstream changes should be reviewed and synchronized to the migration branch before deployment; no blind merges.
