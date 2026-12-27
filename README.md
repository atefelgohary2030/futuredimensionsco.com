# Future Dimensions for Consulting & Business Solutions — website

Static website published with GitHub Pages at https://www.futuredimensionsco.com

- Keep the `CNAME` file in the repository root.
- Shared header, footer and mobile menu styles live in `assets/fd-site.css`; shared behaviour (language switch, mobile menu, current year) lives in `assets/fd-site.js`. Every page loads both.
- Pages are bilingual (English / Arabic). The visitor's choice is stored in `localStorage` under `fd_lang`.
- `og-image.png` is the preview image used when the site is shared on LinkedIn, WhatsApp and other platforms.
- Arabic pages live in `ar/` and are generated from the root pages. After changing any content, run `python3 tools/build_arabic_pages.py` to rebuild them (page titles and descriptions for Arabic are in `tools/ar_meta.py`).
