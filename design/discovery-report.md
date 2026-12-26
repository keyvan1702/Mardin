# MARDIN — Public Website Redesign
## Discovery & Creative Direction Report

**Date:** 2026-12-14
**Status:** Awaiting approval — no application files have been modified.
**Scope:** Public-facing website only. Admin dashboard, private dashboards, auth, APIs, business logic and routes are out of scope and will not be touched.

---

## 0. How this audit was produced (method and limits)

This report is based on a **source-level audit**: reading the code, styles, routes, data and build configuration, and computing values (contrast ratios, duplicate selectors, bundle composition) from that source.

**No browser inspection took place.** Playwright, Puppeteer and Cypress are **not installed** in this project (`node_modules/.bin` contains only Vite, Tailwind, PostCSS and Autoprefixer), and no browser session was driven. Therefore:

- I have **not** seen the rendered pages, neither desktop nor mobile.
- I have **not** taken screenshots.
- Every visual judgement below is derived from CSS/DOM structure and token values, not from looking at pixels.
- Contrast ratios are **computed from the token hex values** using the WCAG relative-luminance formula; they were not sampled from a rendered page.

If you want a pixel-level audit before approval, Phase 0 of the roadmap installs a browser tool and captures desktop/mobile screenshots of all public routes as a baseline. That is the honest prerequisite for any claim of visual inspection.

---

## 1. Project architecture

| Layer | Reality |
|---|---|
| Framework | React 18.3.1 + Vite 5.4.11, JSX + ES modules (`"type": "module"`) |
| Language | JavaScript only — no TypeScript |
| Routing | React Router DOM 6.28, `createBrowserRouter`, nested routes |
| Styling | Hand-written CSS (two monolithic files) + Tailwind **CDN** loaded in `index.html` |
| Tailwind | Installed in `devDependencies`, `postcss.config.js` exists, **but there is no `tailwind.config.js` and no `@tailwind` directive anywhere** — the utility classes come from the runtime CDN script |
| Fonts | `@fontsource-variable/vazirmatn`, one family for the whole product |
| Icons | `lucide-react` on the public site; `react-icons/lu` only inside dashboard components |
| State/data | Contexts (`ThemeContext`, `ToastContext`, `DataProvider`), a hand-rolled API service, localStorage session, no query library |
| Tests | None (no test runner, no test files) |
| Deploy | GitHub Actions → GitHub Pages (`npm ci && npm run build`, publish `./dist`) |
| Direction | Persian, RTL, `lang="fa"`, Persian-Indic numerals, Jalali dates |

### Structural facts that matter for the redesign

1. **One global CSS file leaks into the public site.** `src/main.jsx` imports `src/assets/style/style.css` (4,113 lines) for every route, including public ones. It sets `body { background; color; font-size: 15px; line-height: 1.65 }` and, under `:root[data-theme="dark"]`, `color-scheme: dark`. `ThemeContext` writes `data-theme` on `document.documentElement` **globally**. Consequence: an admin who saved dark theme gets **dark native form controls and a dark body background on the public site**, under a light `.pub` shell. This is a real, reproducible defect of the shell, not a hypothetical.
2. **`public.css` is 1,377 lines containing at least three design "eras" appended on top of each other.** Its own header (lines 1–9) declares a concept — sharp corners, thin lines, no soft shadows, block shadows only on primary actions, yellow as a signal, numbered/table layouts — and the implementation immediately contradicts it with `border-radius: 999px` buttons, 20px rounded cards and soft shadows. Later blocks re-skin the same components again. This is the single biggest reason the site reads as "assembled" rather than "designed".
3. **All routes are statically imported** in `Routers.jsx`, including 30+ dashboard pages. Every public visitor downloads admin code. There is no `React.lazy`, no route-level splitting.
4. **The document is still titled as the admin panel**: `index.html` → `<title>ماردین | پنل مدیریت</title>`, `theme-color #23262d`. No meta description, no Open Graph, no canonical, no per-route titles.
5. **The public site has no `public/` directory**, no favicon of its own, and the deploy workflow does not create a `404.html` fallback. Deep links on GitHub Pages will 404 on refresh. Router paths are absolute (`/products`) while Vite `base` is `""` — client-side navigation works, refresh at a subpath does not.
6. **Dead legacy pages exist**: `PublicLayout.jsx`, `AboutPage.jsx`, `ServicesPage.jsx`, `ProductsPage.jsx`, `ContactPage.jsx`, `CalculatorPage.jsx` are not referenced by `Routers.jsx`, `Layout.jsx` or `App.jsx`. They should be left alone during the redesign (deleting them is a separate, approved cleanup), but they must not be mistaken for live pages.
7. **README is stale**: it describes an admin panel with `mockData.js` and `RequirePermission`. Current code uses `publicApi.js` with a three-tier fallback and `RequireModule`. Do not use the README as a source of truth.

---

## 2. Public routes and pages

All under the single public shell `src/pages/Layout.jsx`:

| Route | Component | Purpose | Content source |
|---|---|---|---|
| `/` | `HomePage` | Hero + 3-step request wizard, stats, trust band, services, process, calculator, testimonials | static `siteContent.js` + `RequestWizard` |
| `/products` | `PublicProducts` | Catalog with category tabs, search, pagination (9/page) | `catalog.products()` (API or static) |
| `/products/:id` | `PublicProductDetail` | Product detail, specs, warranty, CTA | `catalog.product()` |
| `/services` | `PublicServices` | Service list | `ServiceList` + static |
| `/calculator` | `PublicCalculator` | Quote calculator | `QuoteCalculator` |
| `/about` | `PublicAbout` | Company story | static |
| `/contact` | `PublicContact` | Contact + form | static + inquiry |
| `/portfolio` | `PublicPortfolio` | Project gallery | static |
| `/blog` | `PublicBlog` | Article list | static |
| `/blog/:slug` | `PublicPost` | Article | static |
| `/careers` | `PublicCareers` | Jobs | static |
| `/courses` | `PublicCourses` | Training courses | static |
| `/faq` | `PublicFaq` | FAQ accordion | static |
| `/warranty` | `PublicWarranty` | Warranty lookup | `warranty` API/local |
| `/warranty/:code` | `PublicWarranty` | Result for a code | same |
| `/request` | `PublicRequest` | Service request form | `submitInquiry` |
| `/track` | `PublicTrack` | Request tracking | local `db` / API |
| `/join` | `PublicJoin` | OTP login/registration for customers | real API |
| `/account` | `PublicAccount` | Customer profile/approval status | real API |
| `*` | `PublicNotFound` | 404 | — |

Outside the public shell but public-facing:

| Route | Guard | Note |
|---|---|---|
| `/login` | `PublicOnly` | Shared with staff; out of redesign scope but visually adjacent |
| `/dashboard/*` | `RequireAuth` + admin role | **Not touched** |

**Key observation — the information architecture inverts the business model.** Mardin sells, installs, repairs and warrants physical equipment. The highest-value action is «ثبت درخواست» (book a visit / request service). Yet:

- Desktop primary nav has no «ثبت درخواست» entry. It has «استعلام قیمت» as the primary button instead.
- «ثبت درخواست» only appears in the mobile drawer, the mobile bottom bar and footer service links.
- The same destinations are repeated five times: topbar, main nav, drawer, footer links, footer services, mobile bottom nav, FAB. Repetition is being used as a substitute for hierarchy.

---

## 3. Reusable components (public)

| Component | Role | Notes for redesign |
|---|---|---|
| `Layout.jsx` | Shell: topbar, sticky header, drawer, footer, mobile nav, FAB | The main structural surface to redesign. Drawer has no focus trap, no Escape, no focus return. |
| `PageHero.jsx` | Inner-page hero (crumbs, h1, subtitle, image, meta) | Single shared hero = every inner page opens identically. |
| `CtaBand.jsx` | End-of-page CTA, used on most pages | Same band with near-identical copy on ~8 pages. |
| `Cards.jsx` | `ProductCard`, `ProductRow`, `PostCard` | Three variants of the same rounded card. |
| `RequestWizard.jsx` | 3-step service request | Already the strongest, most product-specific component. |
| `QuoteCalculator.jsx` | Price estimator | Competes with the request flow for the "primary action" role. |
| `ServiceList.jsx` | Services with links | |
| `DeviceArt.jsx` | Custom line-art SVGs for device types | **The seed of a real visual language** — currently buried in category tabs. |
| `Img.jsx` / `Media` | Lazy image with striped fallback | No `srcset`, no dimensions. |
| `Field.jsx`, `GeoSelect.jsx` | Form primitives | `label` is not linked to the control by `id`; errors are not connected via `aria-describedby`. |
| `Icon.jsx` | String → lucide icon map | |
| `useReveal` | IntersectionObserver reveal | Reduced-motion aware — keep. |
| `usePublicData` | Async fetch wrapper | |
| `useSessionUser` | Session listener | Public account UI only. |

---

## 4. Design audit — findings

Severity: **H** = undermines the brief, **M** = clearly visible quality loss, **L** = polish.

### Identity and concept

**F1 (H) — Concept/implementation drift.** `public.css` lines 1–9 declare an industrial, sharp-cornered, no-soft-shadow system; the code implements pill buttons (`border-radius:999px`), 20px cards with `--p-sh`, 28–36px radii on drawer/footer, and gold gradients. The written concept and the shipped look disagree. Nothing on screen is unmistakably Mardin.

**F2 (H) — The palette's signature color cannot be used as a signal.** Computed contrast (see Appendix B):
- `--p-yellow #f6c433` on `--p-bg #f6f2ea` = **1.46:1** — unusable for text or thin icons.
- `--p-gold #b98a2e` on ivory = **2.79:1** — fails AA for the nav hover/active state it is applied to.
- `--p-muted #7a7367` = **4.20:1** — fails AA 4.5 for normal text (body copy uses it).
- `--p-faint #a59e91` = **2.38:1** — fails everywhere it is used for captions/meta.
- Yellow on `--p-dark #1f1b16` = **10.49:1** — excellent, so the brand color *works as a fill on dark*, not as ink on ivory.

The result is a site that looks warm in screenshots and is hard to read in use. Any new direction must treat yellow as **material** (fill, marker, tape), and carry a separate, darker ink/gold for text.

**F3 (M) — Two identities under one logo.** Dashboard is dark/industrial (`style.css`, `#23262d`, `color-scheme: dark`), public is ivory/gold/luxury. The brand has no single voice; the public site's "premium" reads as a different company from the product it sells.

### Structure and CSS

**F4 (H) — Append-only CSS with duplicated systems.** Same selectors redefined across the file: `.p-hero` at 495 / 753 / 1304 / 1347 / 1352; `.p-voices` 299 / 854 / 1098 / 1253; `.p-cta` 639 / 1120 / 1336; `.p-footer` 354 / 1131 / 1261; `.p-sec` 220 / 722 / 1040; `.p-wiz` 392 / 481. Plus unused blocks from abandoned layouts: `.p-fan` (235), `.p-intro` (196), `.p-pills` (210), `.p-support` (186), `.p-mosaic`, `.p-ledger`, `.p-doors`, `.p-feed`. Every future edit is a guess about which layer wins. This is the main maintainability risk of the redesign and must be resolved in Phase 1, not papered over.

**F5 (M) — Inconsistent vertical rhythm.** Section padding is declared as 88px (58), 96px (220), 104px (1040), 92px (1041), 52/56px mobile — four competing values for one concept.

**F6 (M) — Global dashboard CSS contaminates the public shell.** See §1.1. The fix must be scoped, not global: the public site needs its own `body`/`::selection`/`color-scheme` reset inside `.pub`, and the public pages must not inherit `font-size:15px/1.65` from the dashboard.

### Layout and composition

**F7 (M) — Uniform rounded-card repetition.** Products, blog, portfolio, services, testimonials, process steps, stats and CTA all resolve to the same rounded rectangle in a 3- or 4-column grid. The page has no compositional contrast: no full-bleed moment, no table, no asymmetry, no typographic section — so scrolling feels like one long component demo.

**F8 (M) — The hero fights itself.** `.p-h` stacks a masked radial stock photo, a giant thin gold circle, a 62px headline and a form card in one viewport. Three focal points, none dominant. The photo is an Unsplash hotlink at `?w=800` stretched across a tall hero — visibly soft on any desktop.

**F9 (M) — The hero promise is narrower than the business.** «مشکلی پیش آمده؟ ما در کنارتان هستیم.» positions Mardin purely as emergency repair. The company also sells, installs, warranties and supplies parts. A first-time visitor with a new building project is not addressed.

**F10 (M) — Inner pages all start the same way.** `PageHero` + `CtaBand` on nearly every route means 18 pages share one opening and one closing. Product detail, warranty result and track-result pages — which should feel like *tools* — wear the same marketing header.

**F11 (L) — Footer is heavy for the amount of real content.** Dark rounded 44px slab, giant outline wordmark, four columns, social icons that all point to `#`. The wordmark is the most confident brand moment on the site and is spent at the bottom.

### Navigation and IA

**F12 (H) — Primary action is not in the primary navigation.** «ثبت درخواست» missing from desktop nav; «استعلام قیمت» in the primary button slot; then product cards also say «استعلام قیمت»; the calculator is a separate page *and* an anchor on home. Users cannot tell which of three paths is the main one.

**F13 (M) — Redundant destinations.** Blog/careers/warranty/FAQ appear in topbar + footer; services appear in nav + footer + home tiles; request/track/warranty appear in drawer + mobile bar + footer + FAB. Navigation volume is high, information scent is low.

**F14 (M) — Mobile drawer is not a dialog.** `aria-hidden` is set but background content remains focusable; no focus trap, no `Escape`, no focus restore, no `inert`. `visibility:hidden` on the closed state saves it from tab-order leaks, but the open state is still an accessibility gap.

### Content, imagery, truthfulness

**F15 (H) — Placeholder data is live on the public site.** Phone `۰۲۱-۱۲۳۴۵۶۷۸`, a Tehran address, `info@mardin-co.com`, and four social links all `"#"` (`siteContent.js`). Images are Unsplash hotlinks at 800px. If this is a demo, fine — but the redesign must not make placeholders look more authoritative. Real assets and copy are a **blocking input** for Direction B in particular.

**F16 (M) — Prices are always hidden** («استعلام قیمت»), while the calculator implies a number is available. That contradiction is a trust cost on a site whose differentiator is transparency.

**F17 (M) — SEO/social surface is missing.** Title says "admin panel"; no description, OG image, per-route metadata, structured data (LocalBusiness / Product / FAQ), sitemap or robots. For a service business in Iran, local search is the main acquisition channel.

**F18 (L) — Accessibility debt beyond F2/F14.** No skip link (`#main` exists but nothing points to it). `Field` does not associate label and control. `GeoSelect` sets `aria-invalid` without `aria-describedby`. Error text uses `role="alert"` — good. `:focus-visible` is defined — good, keep it.

### Performance and delivery

**F19 (H) — Public bundle contains the dashboard.** All dashboard pages imported eagerly; no code splitting. On Iranian mobile networks this is a direct LCP/TBT cost.

**F20 (M) — Tailwind CDN in production.** Runtime compilation, a preflight that fights the hand-written CSS, and no purge. Either commit to Tailwind properly (config + directives + build) or remove it. Half-installed is the worst option.

**F21 (M) — No SPA fallback / base-path correctness on GitHub Pages.** Deep links 404 on refresh; absolute paths + relative base is a fragile combination. To be verified against the real deployment domain before changing any link.

---

## 5. Technical constraints

**Hard boundaries (will not be touched):**
- `src/component/Routers.jsx` guards and structure; `src/services/apiService.js`, `http.js`, `publicApi.js`, `geo.js`; `src/component/Context.jsx`; `src/services/*` auth/session; `/dashboard/*`; `/login` behavior; any backend contract.

**Soft boundaries (may be adjusted, with care, because they are the public shell):**
- `Routers.jsx` public children may be reorganized **only** if routes and URLs are preserved. Any change to route paths breaks QR codes already printed on warranty labels — assume URLs are permanent.
- `Layout.jsx`, `public.css`, public components and public pages are the redesign surface.
- `index.html` title/meta and `main.jsx` import order are shared with the dashboard → changes must be additive and dashboard-safe (e.g. per-route `document.title`, not a global rename).
- `style.css` must not be edited for public styling. The public site should stop depending on it (scope the leakage) rather than fork it.

**Data constraints:**
- `siteContent.js` is the current source of truth for services/products/portfolio/posts/FAQ/stats/testimonials **when the API is off**. The redesign must keep the same shape and keep the API path working (`source === "api"`).
- Warranty QR and request tracking are real flows; their result pages must remain functional and must keep reading the same codes.
- Persian numerals and Jalali dates are established conventions — preserve.

**Asset constraints:**
- No brand book, no logo files beyond the inline SVG `LogoMark`, no photography beyond Unsplash hotlinks.
- One typeface (Vazirmatn). Any second face must be licensed, subset, and self-hosted; weight budget on mobile data is a real constraint.
- Custom line art already exists in `DeviceArt.jsx` — the only ownable visual asset in the repo.

**Tooling constraints:**
- No browser automation installed → no visual regression baseline yet.
- No tests → refactoring safety must come from route-by-route manual verification, or from adding a minimal Playwright smoke suite in Phase 0.

---

## 6. Three creative directions

Each direction is a complete system, not a skin. All three keep the existing routes, flows and Persian/RTL conventions.

---

### Direction A — «برگهی کار» / *Work Order*
**Industrial editorial. The website as Mardin's own paperwork.**

**Concept & personality.** Mardin's real artifacts are job tickets, measurement sheets, warranty cards, part numbers and installation checklists. The site should feel like the company's operational documents were designed by a typographer: precise, candid, a little severe, quietly confident. Not "industrial themed" — actually built out of the grammar of technical paperwork: ruled grids, field labels, reference numbers, signatures, stamps, dimensions.

**Why it is ownable.** Nobody in this category designs like a work order. It turns the content the company already has — specs, warranty months, part codes, install steps, QR tracking — into the visual system instead of decorating around it. It also directly repairs the current concept drift: the CSS header already *wants* this; the implementation doesn't deliver it.

**Color.** Paper `#F3EFE6`; ink `#171511`; steel `#6C7176`; line `#D9D2C4`; **safety yellow `#E9B21B` as highlighter/tape only**; oxide `#A64B32` for rare alerts/urgency; white `#FFFCF5` for forms. Text contrast comes from ink and steel, never from yellow. Yellow appears as a filled block behind a label, a rule under a heading, a stamp — never as small type.

**Typography.** Vazirmatn Variable at 800/900 for display, 400/500 for text, 16–17px body, 1.75 line-height. A **monospace companion** for Latin/numeric annotations only (part numbers, dimensions, refs, `MX-2400`, `Ø 120`): IBM Plex Mono or JetBrains Mono, subset to Latin+digits, self-hosted. Hierarchy comes from scale, rules and caps labels — not from more weights.

**Layout philosophy.** 12-column grid with **visible hairline structure**: section headers as ledger rows (`۰۱ / خدمات` left, `مشاهده همه` right, 2px rule under). Asymmetric 7/5 and 8/4 splits. Tables and numbered lists where the current site uses cards. Radius 0–2px. Shadows removed; separation by rule and paper tone. Sticky "section index" on long pages (products, FAQ, about). Every page ends with an actual **action slip**, not a generic CTA band.

**Hero concept.** The first viewport is a **work order**: a paper card with a perforated top edge, a generated reference number, field labels (`نوع خدمات`, `محل`, `زمان`), the 3-step wizard embedded as the form itself, and a "stamp" that appears on submit. Beside it, a large technical line drawing of a shutter with dimension callouts, drawn in the `DeviceArt` language — not a photo. Headline: «درخواستتان را ثبت کنید؛ بقیهاش با ما.» Sub-line in mono: `SERVICE ORDER — REF 24-0817`. This keeps the strongest existing component and finally gives it a frame worth its quality.

**Navigation.** Numbered primary nav `۰۱ خانه · ۰۲ محصولات · ۰۳ خدمات · ۰۴ نمونهکارها · ۰۵ مقالات · ۰۶ درباره · ۰۷ تماس`, 13–14px, ink, active = yellow underline block. Primary button is **«ثبت درخواست»**; «استعلام قیمت» becomes a secondary text link beside it, and the calculator is reachable from the products page and the request flow. Mobile: a flat 5-item bar with request as a filled yellow block; drawer becomes a full-height sheet with a real focus trap.

**Imagery.** Line art first. Documentary second: real workshop/install/technician photos, desaturated, with visible captions (`نصب کرکره — پروژه ۰۴۲`). No stock "handshake" imagery, no Unsplash lifestyle. Until real photos exist, use line art and paper texture — the direction must not *depend* on a photo shoot to look finished.

**Motion.** Fast and mechanical: 120–180 ms, `cubic-bezier(.2,.7,.2,1)`. SVG line-draw for device illustrations on scroll-in; a stamp press on successful submit; numbers count once. No parallax, no large fades. Reduced-motion removes drawing and keeps only opacity.

**References.** Swiss job tickets and delivery notes; Braun catalogues; Teenage Engineering manuals; Vitra product sheets; Otl Aicher signage; Iranian workshop paperwork and stamped invoices; the typographic tables of *Neue Grafik*.

**Risk.** Can tip into "too cold / too small-type" if the human proof (testimonials, technician names, real projects) is not carried in plain, warm copy. Mitigation: borrow C's documentary tone for people and case studies.

---

### Direction B — «آستانه» / *Threshold*
**Cinematic architectural. The building as the subject.**

**Concept & personality.** Mardin's product is the moment a building's edge opens and closes — the threshold between inside and outside, security and openness. The site behaves like an architecture monograph: dark, cinematic, patient, photographic. Emotion first, specification second. Confident enough to show one image and one sentence.

**Color.** Near-black `#0B0C0D`; warm concrete `#CFC8BA`; stone `#8C8579`; brass `#C08A3E`; bone `#EFE9DD` for text; no yellow. High contrast, low saturation; brass is the only warm accent and appears as thin rules and small caps, not fills.

**Typography.** Huge Persian display type (Vazirmatn 900 at 72–120 px with tight tracking, or a licensed Persian display face such as Morabba/Estedad Display if budget allows), short lines, generous leading. Small mono/uppercase Latin eyebrows (`MARDIN / 2026`, `SECTION 03`). Body at 16px on dark — must be tested for contrast, not assumed.

**Layout philosophy.** Chaptered, full-bleed, one idea per screen. No card grids. Alternating full-bleed image → narrow text column → full-bleed image. A horizontal project reel for portfolio. Product pages become "plates": one large image, a spec list in a single column, a fixed request rail. Generous negative space; almost no borders.

**Hero concept.** Full-viewport dusk photograph of a facade with a shutter half-open, warm interior light spilling out. One line: «مرزِ داخل و بیرون.» One small line: «کرکره، درب و سایبان — طراحی، نصب، پشتیبانی.» A single quiet CTA and a scroll cue. The request form is not in the hero; it is one scroll away, presented as a low-lit panel.

**Navigation.** Transparent over the hero, condensed black bar after scroll. Menu opens as a full-screen overlay with very large type and a project/route index. Persistent, quiet phone number. Mobile: same overlay, thumb-reachable, request pinned at the bottom.

**Imagery.** **Commissioned** architectural photography at blue hour: facades, thresholds, open/closed states, interior light. Consistent grading (warm shadows, cool highlights). Video loop optional on home only, with a poster and no autoplay sound. Absolutely no stock.

**Motion.** Slow and optical: 500–900 ms mask reveals, 1.04→1.00 scale on images, letter-spacing settle on headlines. Scroll-linked progression on home only. Full `prefers-reduced-motion` fallback to static.

**References.** Vincent Van Duysen and Norm Architects sites; Aman; Porsche model pages; film title sequences (Saul Bass restraint, not pastiche); Japanese architectural monographs.

**Risk — and it is serious.** Without a real photo shoot this direction collapses into exactly the "predictable dark hero + stock photo + huge type" template the brief forbids, and it will look *less* credible than the current site because it promises craft it cannot show. It also performs worst on mobile data (large imagery) and suits utilitarian pages (warranty lookup, tracking) least. Choose B only with a photography budget and a shoot date.

---

### Direction C — «دفترچهی خدمات» / *Service Ledger*
**Warm documentary editorial. The people who show up at your door.**

**Concept & personality.** Trust in this category is built by the person who arrives, not by the showroom. The site reads like a well-made service booklet: plain-spoken, humane, exact. Warm paper, real faces, honest process, receipts and guarantees you can hold. Closer to a good utility company than to a luxury brand — and that is the point.

**Color.** Bone `#F7F3EC`; ink `#211C16`; clay `#B4643C`; deep green `#1F3A32`; saffron `#D9A22B`; line `#E2D8C8`. Green carries trust/confirmation, clay carries warmth and links, saffron marks action. All pairings chosen to clear 4.5:1 (unlike the current gold/yellow text usage).

**Typography.** Vazirmatn for UI and body at 16–17px; **Noto Naskh Arabic** (or a licensed Persian serif) for pull quotes, article leads and the "letter" sections, creating real editorial contrast without a display face. Small caps-like Persian labels in 12px/700. Numbered marginalia.

**Layout philosophy.** Two-column editorial with a **margin column** for notes, references and "what this costs / how long it takes". Ledger rows for services and specs. Components modeled on physical artifacts: receipt (itemized), guarantee card (perforated, stamped), appointment slip, checklist. Cards exist but are flat, rectangular and content-shaped — not a uniform grid.

**Hero concept.** Split: a real photograph of a technician's hands at a door track on the left; on the right, a large plain headline — «کسی میآید که کار را بلد است.» — and a four-line "what happens next" slip (تماس → بازدید → نصب → گارانتی) with the request CTA. The wizard stays as a compact slip, not a hero-consuming card.

**Navigation.** Slim sticky bar: brand, five links, phone, and a live "open now / hours" strip. Underline links, no pills. Footer as a printed colophon: registration details, service areas, warranty terms, real social links.

**Imagery.** Documentary: technicians, vans, workshops, real installations, before/after pairs, hands and tools. Natural light, slight grain, no heavy grading. Captions with names and dates. This direction *needs* people photos more than buildings.

**Motion.** Gentle and physical: paper slide-in, stamp press, checklist tick, number count. 200–300 ms. No scroll-jacking.

**References.** Yamato Transport's service clarity; Patagonia's documentary honesty; Japanese service booklets; Iranian print ephemera (receipts, guarantee cards, workshop signage); *The Gentlewoman*'s margin discipline adapted to Persian.

**Risk.** Warm documentary is a crowded register and can read as "nice local business" rather than premium; it also depends on genuine photography of real staff. Strongest on trust, weakest on "Awwwards-level distinctiveness".

---

## 7. Recommendation

**Direction A — «برگهی کار» — with two borrowings: B's commissioned photography for portfolio/project pages, and C's plain-spoken human proof for testimonials, team and case studies.**

Reasoning, against your stated criteria:

1. **Originality.** It is derived from Mardin's actual artifacts and from the concept already latent in `public.css`. It is not a SaaS layout, not a gradient hero, not a rounded-card grid — the three things the brief explicitly rules out.
2. **Fit with content and audience.** The audience is a building owner or facility manager with a concrete problem, not a design buyer. Paperwork grammar (fields, refs, specs, warranty terms, checklists) is the native language of that transaction, and it makes the site *more* useful, not just more distinctive.
3. **It fixes the actual defects.** F1 (concept drift), F2 (yellow misuse), F7 (card repetition), F8 (hero competition), F10 (identical page openings), F12 (action hierarchy), F16 (price transparency) all have direct answers inside A.
4. **Asset independence.** It looks finished with line art and typography alone. Given the current Unsplash placeholders, this is decisive: B would look worse than today until a shoot happens.
5. **Scalability across 18 utilitarian routes.** Warranty results, tracking, product detail, FAQ and forms all have a natural "document" form in A. B has no good answer for a warranty lookup.
6. **Performance.** No large imagery above the fold, no video, no heavy scroll effects: the fastest of the three on Iranian mobile networks.
7. **Buildability.** It reuses the existing `DeviceArt` SVGs, the wizard and the tables already implied in the CSS; it is the lowest-risk path to a coherent system in the time available.

The main concession: A is cooler than C. That is why C's voice — named technicians, real project captions, plain copy about cost and time — is a required part of A, not an optional garnish.

---

## 8. Proposed implementation roadmap

Estimates assume one senior frontend engineer working with design review; no backend changes.

**Phase 0 — Baseline & safety net (1 day)**
- Branch `redesign/public` (never work on `main`).
- Add Playwright as a dev-only tool and capture desktop (1440) + mobile (390) screenshots of all 20 public routes; store in `design/baseline/`.
- Record current bundle size and route-level JS.
- Manual pass: verify request, tracking, warranty, join, account flows work before any style change.
- *Output:* visual and behavioral baseline; honest pixel evidence from here on.

**Phase 1 — Foundations (2–3 days)**
- New token layer for the public site only (`--m-*`), scoped under `.pub`; public `body`/`color-scheme` reset so dashboard theme no longer leaks.
- Type scale, spacing scale, rule/paper surfaces, contrast-checked color pairs (no yellow text).
- Primitives: button (3 variants), field, label, rule, tag/stamp, table/ledger row, slip, link, focus ring.
- **Rewrite `public.css` into modules** (tokens, base, layout, components, pages, utilities) and delete the four-era duplication and unused blocks. Route-by-route visual parity check against Phase 0.
- Keep class names working during migration; no big-bang rename.

**Phase 2 — Shell (2 days)**
- Header with numbered nav, primary «ثبت درخواست», secondary calculator link; topbar reduced to phone + hours + one link.
- Drawer → accessible sheet (focus trap, Escape, restore, `inert`), mobile bottom bar aligned to the same hierarchy.
- Footer as action slip + colophon; giant wordmark moved if it earns a better place.
- Skip link, per-route `document.title` and description (public-only), `lang`/`dir` intact.

**Phase 3 — Home (3–4 days)**
- Hero as work order + technical drawing; wizard integrated, not boxed.
- Replace "why us" stat cards with a ledger/stamp composition; services as numbered table rows; process as a checklist; calculator as a slip; testimonials as quoted notes with names and projects.
- One full-bleed documentary moment (portfolio) to give the page a breath.

**Phase 4 — Catalog (3 days)**
- Products list as ledger + device art; filters as labeled controls, not pills; product detail as a spec plate with warranty/part-number block and sticky request rail.
- Preserve API/static dual source and pagination behavior; preserve query-string category state.

**Phase 5 — Conversion surfaces (3 days)**
- Request, track, warranty, contact, join, account: visual-only redesign, same logic, same API calls, same validation.
- Result pages get their own "document" treatment (receipt/status slip) instead of `PageHero`.
- Form accessibility fixes: label/control association, `aria-describedby`, error summary, keyboard order.

**Phase 6 — Editorial pages (3 days)**
- About, services, portfolio, blog, post, careers, courses, FAQ, 404 in the same system; FAQ as a ledger accordion; blog as an index with marginalia.

**Phase 7 — Hardening (2–3 days)**
- Responsive pass at 360/390/768/1024/1280/1440; RTL edge cases; long Persian strings.
- Accessibility: axe pass, keyboard-only walkthrough, contrast verification, reduced motion.
- Performance: route-level code splitting for public pages only (dashboard untouched), image `srcset`/dimensions, font subsetting.
- SEO: metadata, OG, JSON-LD (LocalBusiness/Product/FAQ), sitemap.
- Verify GitHub Pages deep-link behavior before changing any link; fix `404.html` fallback only if it is in scope and safe.
- Final visual diff against Phase 0.

**Total: ~19–22 working days** for the full public site. A credible first review (shell + home) lands around day 8.

**Explicitly out of scope:** dashboard, `/login` behavior, guards, services/APIs, data shapes, backend, auth.

---

## 9. Decisions needed before Phase 1

1. **Direction approval** — A (recommended), B, or C.
2. **Real content**: actual phone, address, email, social URLs, and whether prices can be shown.
3. **Photography**: is there a shoot budget/date, or should the system be designed to run on line art + typography indefinitely?
4. **Brand assets**: is there a logo file, brand book, or color standard that outranks the current tokens? The inline `LogoMark` is the only asset in the repo.
5. **Second typeface**: approval to add one self-hosted face (mono for A, serif for C) within a ~60–80 KB budget.
6. **Deployment domain**: custom domain or `username.github.io/repo` — determines whether absolute route paths are safe on refresh.
7. **Route URLs are permanent** (QR codes on warranty labels). Confirm that no public URL may change. If not confirmed, I will treat them as immutable anyway.

---

## Appendix A — `public.css` duplication index (evidence for F4)

| Selector | Line numbers |
|---|---|
| `.p-hero` | 495, 753, 1304, 1347, 1352 |
| `.p-voices` | 299, 854, 1098, 1253 |
| `.p-cta` | 639, 1120, 1336 |
| `.p-footer` | 354, 1131, 1261 |
| `.p-sec` / `.p-section` | 58, 220, 722, 1040, 1041 |
| `.p-wiz` | 392, 481 |
| Unused legacy blocks | `.p-fan` 235, `.p-intro` 196, `.p-pills` 210, `.p-support` 186, `.p-mosaic`, `.p-ledger`, `.p-doors`, `.p-feed` |

## Appendix B — Computed contrast ratios (WCAG 2.x, from token hex values)

| Foreground | Background | Ratio | Verdict |
|---|---|---|---|
| `--p-ink #1d1b18` | `--p-bg #f6f2ea` | ~15.2:1 | AAA |
| `--p-ink-2 #3b3832` | `--p-bg` | ~10.3:1 | AAA |
| `--p-muted #7a7367` | `--p-bg` | **4.20:1** | fails AA normal text |
| `--p-faint #a59e91` | `--p-bg` | **2.38:1** | fails all text |
| `--p-gold #b98a2e` | `--p-bg` | **2.79:1** | fails AA (used for nav active/hover) |
| `--p-yellow #f6c433` | `--p-bg` | **1.46:1** | unusable as text |
| `--p-yellow` | `--p-dark #1f1b16` | 10.49:1 | excellent as fill/text on dark |
| `#9a9283` (footer meta) | `--p-dark` | ~5.6:1 | passes AA |

## Appendix C — Public surface file map

```
src/pages/Layout.jsx                    shell (redesign surface)
src/pages/public/*.jsx                  20 public pages
src/component/public/*.jsx              public components
src/component/public/RequestWizard.jsx  strongest existing component
src/component/public/DeviceArt.jsx      only ownable visual asset
src/assets/style/public.css             rewrite target (1,377 lines)
src/data/siteContent.js                 content source of truth (static mode)
src/services/publicApi.js               data access — DO NOT MODIFY
src/hooks/*.js                          hooks — extend only
index.html                              title/meta — additive, dashboard-safe
```

---

**No application files were modified to produce this report.** The only new file is this one (`design/discovery-report.md`). Awaiting your approval before any implementation.
