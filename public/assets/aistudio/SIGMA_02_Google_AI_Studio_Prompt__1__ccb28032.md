# SIGMA BUILDERS — Google AI Studio Prompt (Visual Frontend Prototype)

HOW TO USE: Build mode. Paste PASS 1, review the preview, then PASS 2, then PASS 3. One pass at a time keeps quality high and token use low. Use synthetic data only; never paste real tenant data or secrets.
Palette: default is the blueprint's Emerald/Slate/White. For black and white, add this line at the start of Pass 1: `Set DEFAULT_PALETTE = "mono".`

---

## PASS 1 — Rules, tokens, shell, scroll-driven landing

```
ROLE: Senior front-end engineer and motion/3D designer.
TASK: Build a VISUAL PROTOTYPE (frontend only) of "Sigma Builders", a premium property and rental management PWA for a builder in Pune, India (1-20 residential flats in several buildings). Roles: Builder, Property Manager, Tenant, Maintenance Staff. Brand personality: premium, elegant, calm. Brand name and logo text come from src/config/brand.ts.

HARD RULES (follow exactly):
1. Allowed packages ONLY: react, react-dom, typescript, tailwindcss, three, @react-three/fiber, @react-three/drei, gsap (with ScrollTrigger), lenis, lucide-react. Do NOT add any other package. No Firebase, Supabase, Neon, Drizzle, Resend or any auth, database or email package, no router library, no i18n library, no chart library. If a package cannot be installed, use a plain-CSS/SVG fallback and say so in one line.
2. NO backend, NO network calls, NO real auth, NO secrets, NO localStorage/sessionStorage. All data comes from src/mock/ through src/services/api.ts (async functions). Everything in src/mock/ is sample data and must say so.
3. Put prototype UI in src/ui-prototype/. Components must be presentational and props-driven (no data fetching inside components, no framework-specific imports) so they can be ported into Next.js unchanged.
4. Do not invent features, screens, roles, fields, statistics or testimonials. No lorem ipsum, no emoji. If unsure, add "// TODO(codex):" and continue.
5. Output ONLY created/changed files. No long explanations; at most 8 lines of notes at the end.
6. UI text via a tiny t("key") helper reading src/i18n/{en,hi,mr}.json. Provide real Hindi and Marathi translations and mark them "needs native review" in a comment at the top of those files. Currency INR (₹1,25,000 Indian grouping), dates DD MMM YYYY, timezone Asia/Kolkata.
7. Fonts via Google Fonts <link> only: Inter (Latin) + Noto Sans Devanagari. No font files.

DESIGN TOKENS (src/styles/tokens.css, CSS variables; two presets switched by a data-palette attribute; default "emerald"):
- emerald (light): bg #F7FAF8, card #FFFFFF, text #334155, primary #047857, mint accent #D1FAE5, border #E2E8F0.
- emerald (dark): bg #0C1512, card #12201B, text #E6EFEA, primary #34D399, muted #9FB3A9, border #1F332B.
- mono (light): bg #F5F5F5, card #FFFFFF, text #0A0A0A, primary #0A0A0A, accent #E5E5E5, border #E5E5E5. mono (dark): bg #0A0A0A, card #141414, text #FAFAFA, primary #FAFAFA, border #2A2A2A.
- Semantic: success #047857 (dark #34D399), warning #B45309 (dark #FBBF24), error #B91C1C (dark #F87171). Every status ALSO has an icon and a text label; never colour alone.
- Radius 12-20px. Soft-glass only on large surfaces (cards rgba(255,255,255,.72) with blur 12px); forms and inputs are always opaque. Subtle layered shadows. Soft-3D buttons with hover, focus-visible, pressed, loading and error states. Touch targets >= 44px. Text contrast >= 4.5:1.
- Motion: controls 150-350ms; 3D transitions longer but ALWAYS skippable; respect prefers-reduced-motion (disable camera flights and parallax, show static sections).
- Light is default; dark is a toggle held in React state only.

SIGMA LOGO: a Σ (sigma) glyph built from architectural geometry (angled strokes forming stacked floors), as an inline SVG component. Short animated reveal (<= 1.2s) on first load only; skeleton loaders afterwards.

DELIVER IN THIS PASS:
A. Foundation: src/config/brand.ts, tokens.css, tailwind config, Button, Card, Badge (status with icon+label), Input, Skeleton, Toast, ThemeToggle, LanguageSwitcher (EN/HI/MR), SigmaLogo, EmptyState/Success/Error illustrations (simple SVG, tasteful).
B. src/mock/ with TYPES AND DATA exactly matching this contract:
   PortfolioScene = Array<{buildingId, name, modelConfig:{floors:number, unitsPerFloor:number, style:"slab"|"podium_tower"|"stepped"}, occupancySummary:{occupied:number, vacant:number, total:number}, visibleAlertCounts:{rentOverdue:number, agreementExpiring:number, criticalTickets:number}}>
   BuildingScene = {buildingId, floors:Array<{floorId, order:number, units:Array<{unitId, label, meshKey, occupancy:"occupied"|"vacant"|"notice", alertBadges:Array<"rent_overdue"|"agreement_expiring"|"critical_ticket">}>}>}
   UnitSummary = {unitId, label, floorLabel, occupancy, alerts:Array<{type, text}>, rentStatus?:string, agreementEndsOn?:string, openTickets?:number}  // permission-filtered; no private tenant details by default
   Use 3 virtual buildings (e.g. 6, 8 and 5 floors; 2-4 flats per floor). Stable ids like sceneBuildingId/sceneFloorId/sceneUnitId are the data ids; never derive a unit from mesh position or label.
C. src/services/api.ts: getPortfolioScene(), getBuildingScene(id), getUnitSummary(id) with artificial 300ms delay; plus demoLogin(role) marked DEMO ONLY.
D. PUBLIC LANDING "/" as a SCROLL-DRIVEN 3D EXPERIENCE:
   - Lenis smooth scroll + GSAP ScrollTrigger (scrub) write a single progress value (0-1) to a ref; the R3F scene reads it in useFrame. One fixed full-screen canvas; DOM text sections scroll over it. Page height ~600vh desktop, ~450vh mobile.
   - Beats: 0-0.15 hero: soft dawn light, Sigma logo, a single tower rising from a ground plane, headline + primary CTA "Sign in". 0.15-0.35 floors assemble one by one (instanced boxes) while the camera orbits. 0.35-0.55 floor isolation: one floor lifts out, flats visible, status icons float above flats (occupied, rent overdue, agreement expiring, ticket). 0.55-0.70 three feature moments in sync with highlights: "Rent proof and verified receipts", "Agreement alerts", "Maintenance tickets". 0.70-0.85 camera pulls back to a VIRTUAL portfolio of 3 buildings on plinths with name labels (state clearly: virtual showroom, not real locations). 0.85-1.0 settles on Sign in / Install app buttons.
   - Scene look: softly lit, premium, low-poly modular towers with emissive window grids; generated procedural geometry and a canvas-generated window texture; NO external model or image files. Shadows minimal.
   - Performance: lazy-load the canvas (React.lazy), WebGL detection, DPR cap 1.5 (1.25 on mobile), instanced meshes, render on demand when idle, pause when off-screen, reduced geometry on mobile.
   - Fallbacks: reduced-motion or no WebGL or low power -> stacked static sections with an SVG isometric skyline. A visible "Skip intro" button jumps to the end.
   - Copy: short, factual, based only on the features above. No invented numbers.
Stop after this pass.
```

---

## PASS 2 — Login scene, 3D portfolio, building explorer

```
Continue the same project. All previous HARD RULES still apply.

Build:
1. Login screen: softly lit interactive 3D residential building (slow idle rotation, pointer parallax on desktop, gyroscope NOT required) with a floating login card (opaque form fields). Email+password and "Continue with Google" are UI only. Includes forgot-password link. 2D fallback image/SVG when low-power, reduced-motion or no WebGL. Below the card: DEMO role switcher (Builder/Manager/Tenant/Maintenance) clearly labelled "Prototype only".
2. Portfolio explorer (Builder + Manager): a virtual showroom of buildings on plinths with labels, occupancy summary and alert counts from getPortfolioScene(). Clicking a building flies the camera in (interruptible with Skip/Esc) and routes to the building view. Manager sees only 2 of the 3 buildings (simulated assignment).
3. Building explorer: modular generator builds the building from BuildingScene (floors, unitsPerFloor, style). Controls: rotate/zoom (mouse), touch drag/pinch/tap on mobile, floor selector (large touch targets), "Isolate floor" animating the layer offset, "Show all". Hover/tap a flat -> highlight; select -> URL query (?unit=<unitId>) and open the details panel.
4. Flat status in the scene: occupancy shown by material/outline AND an icon; alert badges (rent overdue, agreement expiring, critical ticket) may appear together; every badge has a text equivalent in the panel. Never colour alone.
5. Details panel: desktop = sliding right panel that does not hide the building; mobile = bottom sheet with back control. Content from getUnitSummary(): alerts list, rent status text, agreement end date, open tickets count, and buttons "Open unit record" (TODO(codex)). No private tenant details.
6. Always provide a TEXT/LIST fallback view of buildings and flats (toggle "List view") that is keyboard and screen-reader accessible. Canvas gets an aria-label and instructions.
7. Dark mode matches 3D scene lighting (environment themes). Idle = on-demand rendering.
Stop after this pass.
```

---

## PASS 3 — Role dashboards and key workflow screens (visual shells)

```
Continue the same project. All previous HARD RULES still apply. These are visual shells using mock data; do not implement real business logic.

Layout: desktop = expandable sidebar + top header (notifications, avatar, theme, language); mobile = role-specific bottom tabs + secondary menu.
1. Builder home: large central 3D portfolio canvas, compact KPI row (expected vs verified rent this month, outstanding, deposit liabilities shown SEPARATELY from revenue, open tickets, agreements expiring), alerts list, approvals queue preview.
2. Manager home: operational dashboard for assigned buildings only: payments awaiting verification, new tenant applications, tickets to assign, notices; smaller 3D panel.
3. Tenant home (simple, no 3D required): next due card with amount, due date, line items; payment status; agreement expiry; complaint shortcut; notices.
4. Maintenance home (mobile first): assigned tasks list, large touch controls, status buttons, photo upload placeholder, work note, materials, ETA.
5. Payment proof flow (tenant): multi-step form with progress and review: Amount, Date, Reference, Proof upload (image/PDF preview, max 5 MB), Review, Submitted. After submit show status "Pending verification" and NEVER "Paid". Statuses used: PENDING_VERIFICATION, VERIFIED, REJECTED, PARTIALLY_PAID, PAID, OVERDUE (each with icon + label + short explanation).
6. Payment verification (manager): proof viewer, submission details next to invoice, flags (amount mismatch, duplicate reference), required checkbox "I confirmed the funds in the bank/UPI statement", Verify and Reject (reason required). Show the resulting receipt preview only after Verify.
7. Builder approvals: financial change requests with before/after values, reason, Approve/Decline.
8. Tickets: create (category, priority, photos), lifecycle timeline OPEN > ASSIGNED > ACCEPTED > IN_PROGRESS > WORK_DONE > CONFIRMED_CLOSED (+ REOPENED), ticket-bound comments (not general chat), feedback.
9. Notification center: categories (Rent, Agreement, Tickets, Applications, Notices), filters, unread badges, deep-link buttons.
10. System states: branded Install guidance (Android/desktop prompt UI + iOS "Add to Home Screen" steps), offline screen with Retry, "Update available" banner that warns about unsaved forms, empty/success/error illustrations, skeletons.
11. Every list: search, filter, sort, pagination; tables become cards on mobile.
12. Create HANDOFF.md listing: every component and its props, the mock data contract, packages used (must equal the allowed list), a11y gaps, and all TODO(codex) items.
Stop after this pass.
```

---

## Acceptance checklist (before handing to Codex)
- [ ] `package.json` contains no packages outside the allowed list; no fetch/axios/localStorage in the code
- [ ] Components take props only; data comes via `src/services/api.ts`
- [ ] Scroll landing: Skip intro works; reduced-motion shows static sections; no-WebGL fallback works
- [ ] A unit can be selected in 3D, via the list view, and by URL `?unit=`
- [ ] No status relies on colour alone; contrast >= 4.5:1 in both themes
- [ ] Payment flow never shows "Paid" for an unverified proof
- [ ] Both palette presets switch by changing one attribute
- [ ] Brand name read from `src/config/brand.ts`
