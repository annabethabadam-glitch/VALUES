# UI/UX design system

Implementation update: the first responsive public UI, original concept art, tokens, cards,
button and mobile dialog are coded. Original italic display accents supplement Manrope
headings and Inter body. Typography/accessibility review is ongoing, not WCAG certification.
The component contracts below remain the broader target.

## Direction

An editorial marketplace for practical creativity: composed type, generous whitespace,
sharp real product previews and visible licensing/compatibility. Professional, refined,
warm and international. Original uppercase VALUES wordmark with deliberate tracking;
manual brand refinement before sign-off. No competitor assets/layout copies, generic AI illustrations or vanity dashboard cards.
The owner’s later glassmorphism direction supersedes the original flat/no-gradient direction:
soft violet/teal ambient colour supports translucent bordered surfaces, not animated glows.

## Current glass edition (2026-12-01)

`src/app/glass.css` extends the original layout with violet/teal/pastel category accents,
soft translucent surfaces and blur. Original concept artwork remains warm ivory/sage.
Light: page #F6F4FC, text #24243D, secondary #5B617B, action #6542C1/white.
Dark: page #101526, text #EDF0FF, secondary #C1C7DF, action #B29AFA/#19132D.
Native `prefers-color-scheme` updates without React state, localStorage or hydration flashes;
matching viewport theme colours and browser form controls follow the device too.
Glass borders, 9–19px corner radii and restrained shadows replace flat panel styling.
Solid panel fallbacks support browsers without backdrop-filter. Reduced motion removes
hover transforms; no background animation. The tokens below preserve the original brand
baseline for future identity review; current rendered combinations take precedence.

Creator workspace: three numbered steps (files/previews/details), local-storage privacy
notice, meaningful validation/storage failures, reload/restore and confirmed delete.
Never label a local save as cloud upload, scanned, approved or published. No file-input
contents are rendered as HTML/SVG. Canvas previews accept raster formats only.

## Original colour tokens

| Token | Value | Use |
| --- | --- | --- |
| brand.navy | #172A3A | Primary CTA, navigation emphasis, dark panels |
| surface.ivory | #F5F2EB | Editorial background bands |
| accent.bronze | #B58A58 | Decorative accents, not small text on white/ivory |
| surface.white | #FFFFFF | Reading/input/product surfaces |
| text.primary | #252525 | Body/headings |
| text.secondary | #737373 | Secondary text on white; verify size/contrast |
| text.mutedOnIvory | #666666 | AA-safe darker secondary text on ivory |
| border.default | #D8D4CD | Non-interactive separators |
| border.control | #87837C | Recognizable input boundaries |
| status.success | #246343 | Text + icon + explicit label |
| status.warning | #78511B | Pending/review labels |
| status.error | #A12B2B | Field and summary errors |
| focus.ring | #172A3A | 2px outline with 3px offset; light variant on dark |

Bronze/white is approximately 3.2:1, unsuitable for normal text/white small-button labels.
#737373 on ivory is approximately 4.26:1, below normal-text AA; use #666666 there.
Verify actual rendered combinations, not just palette names.

## Type / spacing / layout

Headings Manrope, body Inter; self-host WOFF2 subsets with system fallbacks.
Display 56/64 desktop → 36/42 mobile; H1 40/48 → 30/38; H2 30/38 → 24/32;
H3 22/30 → 20/28; body 16/26; labels/small 14/20; captions 12/18 (never key license/price).
Heading weight 600, body 400. Reading width ≤72ch, content max 1280px.
Spacing: 4,8,12,16,24,32,48,64,96px. Gutters 16/24/40px; breakpoints 640/768/1024/1280.
Catalog 2/3/4 columns where room permits, single column at narrow/zoomed widths.
Control radius 6px, previews 8px, panels 10px; pills only tags/status. Borders/space lead,
shadow only on elevated menus/dialogs. Motion 120–180ms, reduced-motion respected.

## Development identity forms

Realm choices remain visible on login/signup; selected realm follows navigation. Forms use
persistent labels, native password-manager attributes and 12–128-character password guidance.
Registration/recovery responses are eligibility-neutral; unavailable mail/configuration fails
explicitly. Passwords/tokens never persist in browser preferences. Staff uses a separate entry,
no public signup, manual authenticator enrollment with transient recovery codes, then a
challenge on subsequent sign-in. Protected account pages explain unimplemented commerce.
Light/dark and noindex/no-store apply to all private/account routes. Embedded preview cookie
restrictions may require opening the preview in a separate browser tab.

## Component and interaction contracts

- Buttons: navy/white primary, outline secondary, text tertiary, labeled destructive;
  44×44px minimum targets, visible focus, loading labels, meaningful disabled explanation.
- Forms: persistent labels, helper/error associations and summary, autocomplete/password
  manager support, safe input preserved; never hide essential information in placeholders.
- Navigation: search/categories first, separate seller invitation and buyer account;
  named buyer/seller/staff realms, no cosmetic role switch implying authorization.
- Search: query/filters in URL, labeled input, keyboard suggestions, clear/reset, escape
  highlighting, debounced requests; ordinary form submission remains functional.
- Product cards: reserved 4:3 preview, title, creator, true rating/count, currency/price,
  format/license hint, accessible wishlist toggle; avoid nested interactive links.
- Product detail: gallery, creator/store, price, explicit license selection/terms, formats,
  count/compatibility, CTA, description, real reviews/help. “Digital download — no physical item.”
- Tables: semantic headers/sort state, pagination; mobile detail presentation or labeled
  scroll. Dashboards prioritize tasks/status lists, not generic decorative KPI grids.
- Dialogs: accessible name, focus containment/restoration, Escape where safe; confirm
  destructive/financial scope and amount. Alerts include text/icon, not colour alone.
- Empty/loading/error: honest useful next action, dimension-reserved skeleton and retry/help;
  no fake products, ratings, transactions, article claims or earnings.
- Upload: filename/bytes/progress/retry/abort; distinguish uploaded/scanning/ready/approved.
- Download: processing/ready/revoked/expired/error and retry/support; no ads near action buttons.

## Homepage content wireframe

```text
[VALUES] [Search creative resources____________] [Sell] [Account] [Cart]
[Browse categories | Templates | Graphics | Fonts | UI kits | Discover]
[Discover. Create. Exchange.       | Licensed/original product preview]
[Useful resources from independent creators.  Explore marketplace]
[Popular categories]
[Featured resources: preview / creator / price / licensing]
[Trending] → [Best sellers] → [New arrivals]
[Meet the creators]       [Build your storefront on VALUES]
[Original practical guides]
[Newsletter with explicit consent and unsubscribe information]
[About | Support | Contact | Policies | Seller agreement | Referral terms]
```

Empty sections are withheld or useful no-content states. Do not invent trust marks,
community counts or seller identities. Obtain original/licensed previews before artwork.

## Validation

WCAG 2.2 AA target: landmarks/skip link, full keyboard operation, focus visibility,
200–400% zoom/reflow, screen reader forms/dialogs, alt text, contrast, non-colour status,
accessible authentication, reduced motion, mobile targets and long/localized strings.
Review search/product/store/checkout/library/editor/moderation wireframes with actual
buyers/creators before implementing. This is a design specification, not installed UI.

## Staff access workspace

The implemented `/staff/team` UI is a protected, task-oriented Super Admin workspace, not
a simulated commerce dashboard. Directory and access editor, invitation form/history and
latest audit use the device-following glass tokens. Mutations use an accessible Radix
confirmation dialog and reason; recent MFA can be verified inline. Errors distinguish
last-owner/revision/recent-MFA issues without exposing adapter details. Self revocation
prompts a new login. Invitations expose no tokens in the management UI; recipient acceptance
is a separate private noindex page. Local-only email and incomplete seller/commerce functions
are stated plainly. Desktop/mobile light/dark axe samples do not replace manual accessibility
review. See [workflow](staff-management.md).

## Four login entry sections

The login chooser has four visible sections: Buyer, Seller, Admin and Super Admin. Each has
a dedicated route and selected state; Admin and Super Admin are clearly invitation-only.
Two-column glass cards become a single column on mobile and follow the device theme.
Public signup remains two choices only. Staff sections display distinct login form labels
but reuse staff MFA/recovery and assigned authority; no staff role field is posted. The
legacy common staff form remains available. New private login pages use noindex/no-store/
no-referrer. Form state remounts when the chosen section changes. Switching sections never
grants permissions; a wrong-role selection does not override the actual authenticated role.
