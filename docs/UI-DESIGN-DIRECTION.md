# Ay Bay Web App — UI Design Direction

**Source:** `docs/UI-BLUEPRINT.md` (50 screen specs, S-01 to S-50) and the static XAPK analysis of Ay Bay v1.3.50.
**Token source of truth:** `docs/design-tokens.css`. This document explains how to use the tokens.
**Status:** Design direction for the web app. No UI code is built yet.

**Confidence labels:**

- `[C]` Confirmed from the XAPK or the blueprint: screen names, fields, copy, limits, and feature facts.
- `[I]` Inferred design choice: every color, font, size, layout, and component rule in this document. The APK was not run, so the original app colors, spacing, and visual layout were not recovered.
- `[U]` Unconfirmed: needs the product owner or server before build.

The visual values here are new, deliberate choices. They do not copy the Android look, which was not visible in the static analysis. Confirm this direction before the build starts.

## 1. Design direction: "Khata Paper"

**One idea:** a well-kept khata (ledger) on a warm desk. A deep teal cover, cream paper, hairline rules, and one marigold tab. Precise money, calm surfaces, no decoration that does not carry meaning.

**Why this fits Ay Bay:**

- Ay Bay is a daily income and expense ledger for Bangladesh, with Pabodibo dues, budgets, savings, and notes. `[C]`
- A ledger is familiar, trustworthy, and personal. Warm paper and ruled lines make the money feel owned by the user, not by a bank.
- Deep teal is the brand and action color. It is calm and local, and it avoids the default fintech blue or purple gradient.
- Marigold (`accent`) marks stars, premium, trial, and moments of reward. It is never a general button color.

**Four rules for every screen:**

1. **Money first.** Amounts use tabular numerals. Amounts align right in lists. Every money value shows sign, color, and context: green with `+` for income, red with `-` for expense, ink with an arrow for transfers. Privacy mode replaces every money value with `***`.
2. **Warm paper, one brand color.** About 60% of a screen is warm canvas and card surface, 30% is ink and sidebar, and 10% is teal and amber. Green and red appear only for money and status.
3. **Ledger precision.** Use hairline dividers, aligned columns, and rounded corners that stay quiet. Invoice and report previews look like paper. Do not use glass blur, neon gradients, 3D illustrations, heavy drop shadows, or emoji as icons.
4. **Thumb-first mobile, keyboard-fast desktop.** Both sizes use the same tokens and components. Mobile stacks content, uses bottom sheets and full-screen forms. Desktop uses columns, tables, and side panels.

**Signature details `[I]`:**

- Sidebar looks like a cloth-bound ledger index: deep teal, group labels in small caps, and a 3px marigold tick on the active row.
- Summary cards use a small overline label, one large amount, and a thin divider above any second line.
- Progress bars look like ruled ledger tracks: 8px track, one flat fill, no gradient.
- Receipts, notes, and invoices sit on the warm paper surface with a 1px warm border.
- Stars use the marigold soft pill with an outline star icon and a tabular count.

**Avoid:** equal grids of identical cards on every page, purple-to-blue gradients, glass panels, floating 3D coins, stock photos of handshakes, and charts with more than two series colors.

## 2. Responsive layout

### 2.1 Breakpoints

The layout uses three primary breakpoints: 768px, 1024px, and 1280px. These match common CSS framework defaults, so the build does not need custom breakpoints. `[I]`

| Name | Width | Shell | Navigation | Content | Forms and overlays |
|---|---|---|---|---|---|
| Mobile | 0 to 767px | Top bar 56px | 5-slot bottom nav 64px + safe area. Left drawer for all other destinations. FAB for Add Transaction. | 1 column. 16px gutter. Cards stack. Tables become cards. | Full-screen pages for long forms. Bottom sheets for confirmations, pickers, and short forms. |
| Tablet | 768 to 1023px | Icon rail 72px + top bar 64px | Rail with tooltips. No bottom nav or FAB. | 8-column grid. Max 960px. 24px gutter. Stat cards 2-up or 3-up with compact text. Tables hide secondary columns. | Centered dialogs. Side panels overlay the content at 400px. |
| Desktop | 1024 to 1279px | Sidebar 248px + top bar 64px | Full sidebar. Collapsible to the 72px rail. | 12-column grid. Max 1280px. 32px gutter. 8/4 split for main and context. | Dialogs from 384px to 768px. Right overlay panel 400px. Inline context column 360px on list-detail screens. |
| Wide | 1280px and up | Same as desktop | Same as desktop | Same 1280px max, centered. Persistent context column on list-detail screens. | Same as desktop. |

### 2.2 Shell wireframes `[I]`

**Desktop (1024px and up):**

```text
+------------------+----------------------------------------------------------------------+
| Ay Bay           | [Book: Personal v]                     [+ Add] [Sync] [* 120] [o] [Bell 3] [Avatar] |
|                  +----------------------------------------------------------------------+
| OVERVIEW         | Page title                                           [Page action] |
|   Home           | +----------------+ +----------------+ +----------------+                |
|   Reports        | | Total balance  | | Income         | | Expense        |                |
|   Graph          | +----------------+ +----------------+ +----------------+                |
|   ...            | +-------------------------------------+ +--------------------------+ |
|                  | | Main column (8 of 12)               | | Context column (4 of 12) | |
| MONEY            | | activity, lists, charts             | | budget, quick entries,   | |
|   Wallets        | |                                     | | suggestions, banner      | |
|   ...            | +-------------------------------------+ +--------------------------+ |
+------------------+----------------------------------------------------------------------+
  248px sidebar      64px sticky top bar; content max 1280px; 12 columns; 24px gap
```

**Mobile (below 768px):**

```text
+----------------------------------------+
| [Menu] Ay Bay   [Book v]   [Bell] [Av] |  56px top bar
+----------------------------------------+
| Page title                             |
| +------------------------------------+ |
| | Card: 16px padding                 | |
| +------------------------------------+ |
| +------------------------------------+ |
| | Card                               | |
| +------------------------------------+ |
|                            (+ Add)     |  56px FAB, 16px above nav
+----------------------------------------+
| Home  Pabodibo  Budget  Savings  Tasks |  64px + safe area
+----------------------------------------+
```

**Shell rules:**

- **Top bar (all sizes):** opaque `surface` background with a 1px bottom border. Do not use blur. It holds the book switcher, sync badge, stars chip, privacy-mode icon button, notification bell with unread count, and avatar. From 1024px, it also holds the primary Add Transaction button. `[I layout; C components]`
- **Mobile top bar:** menu button, book switcher or page title, bell, and avatar. Detail pages swap the menu for a back arrow and the title. `[I]`
- **Bottom nav:** 5 equal slots: Home, Pabodibo, Budget, Savings, Tasks. The last three follow the app's optional tab flags. If a tab is hidden in settings, the remaining slots share the width; the hidden screen stays in the drawer. `[C flags; I layout; U tabs 1 and 2]`
- **FAB:** 56px round primary button with a plus icon, 16px from the right edge, above the bottom nav and safe area. Label for assistive tech: "Add Transaction". Hide it on full-screen forms, auth and gate screens, and the live chat screen. `[I]`
- **Safe areas:** use `100dvh`, not `100vh`. Add `env(safe-area-inset-bottom)` to the bottom nav, FAB, bottom sheets, and sticky mobile form footers. `[I]`
- **Book switcher:** pill button with book icon, current book name (truncate at 140px), and chevron. Menu lists books with a check on the current book and a "Manage books" link to `/accounts`. `[I; C accounts exist]`
- **Sidebar collapse:** desktop users can collapse to the 72px icon rail. Store the choice on the device. Tablet always uses the rail. `[I]`

### 2.3 Page templates `[I]`

| Template | Blueprint screens | Desktop | Mobile |
|---|---|---|---|
| Home dashboard | S-12 | 3 stat cards in one row. Main 8 columns: suggestions, recent transactions. Context 4 columns: quick entries, budget progress, live chat banner. | Stack: balance summary (balance hero, income and expense side by side), quick entries, suggestion card, budget, carry-forward, recent transactions. `[C order from S-12; I layout]` |
| List and detail | S-25 to S-30, S-38, S-40, S-48 | List pane 360px to 400px, detail pane fills the rest. On wider screens the detail can sit in the context column. | List page opens a detail page. Keep the back arrow and restore list scroll position. |
| Form task | S-13, S-15 to S-24, S-28, S-29, S-31, S-41 to S-44 | Simple forms in a 512px to 640px dialog. Add/Edit Transaction in an 800px dialog or page with fields on the left and amount keypad on the right. | Full-screen page with a sticky footer action bar. Simple confirmations and pickers use bottom sheets. |
| Report builder | S-32 to S-35, S-45, S-47 | Filter and options panel 360px on the left. Live preview or summary on the right. | Stacked form, then Preview, then Download. Keep the primary action at the end. |
| Settings | S-38 to S-44, S-46 | Local settings nav 240px, content max 720px. | Grouped card list, each row opens a sub-page. |
| Auth and gate | S-01 to S-11 | Split screen: brand panel 5 of 12 on the left with the khata pattern, form area 7 of 12 with a 420px max form. No sidebar or top bar. | One centered column, 16px gutter. No bottom nav. |

### 2.4 Overlay rules `[I]`

| Overlay | Width or size | Use for | Do not use for |
|---|---|---|---|
| Centered dialog | 384px (confirm), 512px (default), 640px (form), 768px (complex form) | Confirmations, destructive confirms, share setup, premium gate, daily limit dialog. Desktop and tablet. | Long forms with many fields and a keypad. |
| Bottom sheet | Max height 92dvh, top radius 24px, drag handle 36x4px | Mobile confirmations, filters, select pickers, month picker, short forms, transaction quick view. | Add Transaction, Dues entry, invoice settings, 2FA stepper, reports. |
| Full-screen page | Full viewport | Add/Edit Transaction, Dues entry, invoice settings, 2FA setup, reports on mobile, live chat on mobile. | A single yes/no question. |
| Right overlay panel | 400px, slides from the right, 180ms | Quick view or quick edit from a desktop list, filters on desktop. | Persistent list-detail on Pabodibo or Notes; use the inline context column there. |
| Inline context column | 360px | Persistent list-detail: Pabodibo person ledger, Notes editor, Settings. | Mobile. |

- Never stack two overlays. If a bottom sheet or dialog opens the Premium gate, close the first layer and open the gate.
- Dialogs and sheets trap focus, close on Escape and overlay click, and return focus to the trigger.
- Full-screen mobile forms hide the bottom nav, FAB, and top-bar widgets. They show a top bar with Close or Back, title, and an optional text action.
- Mobile form footer: primary button full width, 48px high, sticky at the bottom with a top border and safe-area padding.

## 3. Color tokens

The tokens use three layers: primitive values, semantic roles, and component tokens. `docs/design-tokens.css` holds every value. Components use semantic or component tokens only. Raw hex values stay in the token file and in charts that need series colors.

Light is the default theme. Dark theme uses `<html data-theme="dark">`. The Theme setting (Light, Dark, System) resolves System on the client and sets `data-theme`. `[C theme options; I method]`

### 3.1 Core ramps

| Ramp | 50 | 100 | 200 | 300 | 400 | 500 | 600 | 700 | 800 | 900 | 950 |
|---|---|---|---|---|---|---|---|---|---|---|---|
| Sand (warm neutral) | `#FBF8F2` | `#F5EFE4` | `#EAE1D1` | `#D9CCB6` | `#B4A58D` | `#8C7D66` | `#6B5F4E` | `#514638` | `#352E26` | `#211C17` | `#14110D` |
| Teal (brand) | `#EEF8F7` | `#D9F0EE` | `#B2E2DE` | `#7BCBC6` | `#3BA9A5` | `#178A88` | `#0D6E70` | `#0B585C` | `#0A4649` | `#0A3639` | `#062426` |
| Green (income) | `#EBF7EF` | `#D3EEDB` | `#A9DDBB` | `#72C491` | `#3EA66A` | `#1F8A50` | `#167044` | `#125A38` | `#10482E` | `#0D3A26` | - |
| Red (expense) | `#FDF0EE` | `#FADDD9` | `#F3B8B0` | `#E88A7E` | `#DA5B4C` | `#C43D30` | `#A82C20` | `#87231A` | `#6A1E17` | `#521914` | - |
| Amber (accent) | `#FFF8E8` | `#FDECC8` | `#FAD88E` | `#F5BE4F` | `#EFA01F` | `#D9860C` | `#B86A06` | `#935205` | `#744106` | `#5C3407` | - |
| Night (dark neutral) | `#EEF3F0` | `#D9E2DD` | `#BECBC5` | `#A9B8B1` | `#879890` | `#66776F` | `#35473F` | `#26342F` | `#1B2622` | `#131B18` | `#0C1210` |

Paper is `#FFFDF8`. Blue, Rose, Olive, Slate, and Clay ramps exist only for wallet and category swatches. Their full ramps are in `docs/design-tokens.css`.

### 3.2 Semantic roles

| Token | Light | Dark | Use |
|---|---|---|---|
| `--color-bg` | sand-50 | night-950 | Page canvas behind cards. |
| `--color-surface` | paper | night-900 | Cards, top bar, dialogs, bottom sheets, bottom nav. |
| `--color-surface-muted` | sand-100 | night-800 | Table headers, hover rows, inset panels, disabled fields. |
| `--color-fg` | sand-900 | night-50 | Main text, titles, amounts. |
| `--color-fg-muted` | sand-600 | night-300 | Helpers, captions, timestamps, inactive nav, placeholders. |
| `--color-border` | sand-200 | night-700 | Decorative card borders and dividers only. |
| `--color-border-input` | sand-500 | night-500 | Inputs, selects, checkboxes, switches, secondary buttons. Meets 3:1. |
| `--color-primary` | teal-700 | teal-300 | Primary buttons, links, active nav, selected states. |
| `--color-primary-fg` | paper | teal-950 | Text and icons on primary fills. |
| `--color-primary-soft` | teal-100 | teal-900 | Active nav pill, selected rows, user chat bubbles, info callouts. |
| `--color-accent` | amber-300 | amber-300 | Stars, premium, trial, reward highlights. |
| `--color-accent-soft` | amber-100 | amber-900 | Stars chip, trial banner, premium callout. |
| `--color-income` | green-700 | green-300 | Income amounts, success text, income chart series. |
| `--color-income-soft` | green-100 | green-900 | Income badges, success callouts. |
| `--color-expense` | red-700 | red-300 | Expense amounts, expense chart series. |
| `--color-expense-soft` | red-100 | red-900 | Expense badges, over-limit callout backgrounds. |
| `--color-danger` | red-600 | red-300 | Delete and other destructive buttons, errors. |
| `--color-warning` | amber-400 | amber-300 | Warning fills and near-limit progress. Dark text sits on it. |
| `--color-ring` | teal-500 | teal-300 | 2px focus ring. |
| `--color-sidebar-bg` | teal-900 | teal-950 | Sidebar background on all sizes. |
| `--color-sidebar-indicator` | amber-300 | amber-300 | 3px active tick in the sidebar. |
| `--color-overlay` | black 48% | black 64% | Dialog and sheet backdrop. |

### 3.3 Wallet and category swatches

The app has a wallet color picker. On the web, limit the choice to nine named swatches with a soft background and a strong foreground. `[C color picker exists; I fixed swatch set]`

| Swatch | Light bg / fg | Dark bg / fg | Example use |
|---|---|---|---|
| Teal | `#D9F0EE` / `#0A4649` | `#0A3639` / `#B2E2DE` | Default wallet, cash. |
| Green | `#D3EEDB` / `#10482E` | `#0D3A26` / `#A9DDBB` | Bank, salary, mobile wallet. |
| Amber | `#FDECC8` / `#744106` | `#5C3407` / `#FAD88E` | Savings, gold, food. |
| Red | `#FADDD9` / `#6A1E17` | `#521914` / `#F3B8B0` | Bills, transport, debt. |
| Blue | `#DCE8F8` / `#1E3F6E` | `#1A375B` / `#B9D1F0` | Card, travel, utilities. |
| Rose | `#F8DFE7` / `#7A2540` | `#5F1F33` / `#F0C1D1` | Health, family, gifts. |
| Olive | `#E4EDD2` / `#3C4E1E` | `#34441E` / `#CBDBA9` | Grocery, farming, garden. |
| Slate | `#E2E8EA` / `#33454C` | `#2E3A3F` / `#C8D3D7` | Other, fees, transfers. |
| Clay | `#F2E1D4` / `#6E3A1C` | `#592F1A` / `#E5C7B0` | Home, rent, repairs. |

Use swatches for the icon tile on a transaction or category row, not as a full card background. Use tokens `--color-swatch-{name}-bg` and `--color-swatch-{name}-fg`.

### 3.4 Color usage rules

- **Balance:** warm paper for canvas and cards, ink for text, deep teal for action and navigation. Amber is a small accent only.
- **Income and expense:** green with `+` for income. Red with `-` for expense. Transfers and neutral amounts use `--color-fg` and an arrow icon. Never use color as the only signal; add the sign, arrow, or status word.
- **Amber is reserved** for stars, premium, trial, warnings, and near-limit progress. Never use amber for a primary submit button or a body link.
- **Selected and active:** `primary-soft` background with `primary-soft-fg` text. Do not use the focus ring as a selected state. Focus uses a 2px `--color-ring` outline with a 2px offset in the surrounding surface color.
- **Destructive:** only delete, remove, leave, and other irreversible actions. A destructive confirm names the item and the result. Trash and restore actions use normal primary or secondary buttons.
- **Progress bars:** primary fill for budgets and savings. Amber when a budget reaches 80% of its limit. Red when spent is over the limit. Always show the amount or percent as text.
- **Dark mode:** change only semantic tokens with `data-theme="dark"`. No component hardcodes a light or dark hex. Charts read their series colors from CSS variables.
- **App Bar Theme:** the app has server-provided app bar themes. On the web, map each theme to a small token override: sidebar background, primary color, and optional header pattern. Run the contrast checks on each theme before it is offered. If a theme fails, fall back to the default. `[C themes exist; I mapping; U theme fields]`
- **Privacy mode:** replace every money value with `***` in the same text color. Do not blur the screen or hide non-money information. The top-bar privacy button shows pressed state. Ask for confirmation before turning privacy mode on. `[C behavior; I visual]`
- **Ads:** reserve a fixed slot so content does not shift: 320x50 on mobile above the bottom nav on Home and list screens, 728x90 on desktop below the page header or at the content footer. Never place an ad inside a form, paywall, dialog, or invoice preview. `[C ads exist; I placement; U provider]`
- **Borders:** `--color-border` is decorative and below 3:1. Never use it as the only boundary of an input, checkbox, radio, or switch. Use `--color-border-input`.

### 3.5 Contrast evidence

Ratios below use the WCAG 2.1 relative luminance formula. They were measured on the token values in `docs/design-tokens.css`.

| Pair | Ratio | Requirement | Result |
|---|---|---|---|
| Light text on canvas (`fg` / `bg`) | 15.94:1 | 4.5:1 | Pass |
| Light muted text on canvas and on card | 5.88:1 and 6.13:1 | 4.5:1 | Pass |
| Light muted text on muted surface | 5.44:1 | 4.5:1 | Pass |
| Light primary button text / primary fill | 8.05:1 | 4.5:1 | Pass |
| Light primary text on canvas | 7.72:1 | 4.5:1 | Pass |
| Light income on card | 8.12:1 | 4.5:1 | Pass |
| Light expense on card | 9.04:1 | 4.5:1 | Pass |
| Light danger button text / fill | 6.78:1 | 4.5:1 | Pass |
| Light accent ink on amber-300 | 9.94:1 | 4.5:1 | Pass |
| Light amber text `#935205` on card | 5.99:1 | 4.5:1 | Pass |
| Light input border on card | 3.94:1 | 3:1 (UI boundary) | Pass |
| Light focus ring on card | 4.11:1 | 3:1 (focus indicator) | Pass |
| Light sidebar text / sidebar | 11.47:1 | 4.5:1 | Pass |
| Light sidebar muted / sidebar | 9.27:1 | 4.5:1 | Pass |
| Dark text on canvas (`fg` / `bg`) | 16.86:1 | 4.5:1 | Pass |
| Dark muted text on card | 8.50:1 | 4.5:1 | Pass |
| Dark primary button text / fill | 8.70:1 | 4.5:1 | Pass |
| Dark primary text on card | 9.35:1 | 4.5:1 | Pass |
| Dark income on card | 8.37:1 | 4.5:1 | Pass |
| Dark expense on card | 6.99:1 | 4.5:1 | Pass |
| Dark danger button text / fill | 7.54:1 | 4.5:1 | Pass |
| Dark amber text `#FAD88E` on amber-900 | 7.84:1 | 4.5:1 | Pass |
| Dark input border on card | 3.70:1 | 3:1 (UI boundary) | Pass |
| Dark focus ring on card | 9.35:1 | 3:1 (focus indicator) | Pass |
| Swatch foreground / background, light and dark | 7.11:1 to 9.27:1 | 4.5:1 | Pass |

Not checked as text: `--color-border` (decorative, 1.22:1 to 1.56:1), disabled controls at 50% opacity, and `--color-icon-muted` (icons only, 3.78:1 on canvas). Do not use `--color-icon-muted` for text.

## 4. Typography

The app supports Bangla, English, and Chinese, uses Taka as the default currency, and ships the Kohinoor font family on Android. `[C languages, Taka, Kohinoor]` The web type system must look right in all three scripts and keep money columns aligned.

### 4.1 Families

| Role | Family | Weights | Notes |
|---|---|---|---|
| Latin UI, headings, amounts | **Instrument Sans** (OFL) | 400, 500, 600, 700 | Slightly narrow, open forms. Fits dense money tables better than a wide geometric sans. Use variable font if available. |
| Bangla UI and headings | **Hind Siliguri** (OFL) | 400, 500, 600, 700 | Open, humanist Bangla that sits well beside Instrument Sans and is close in feel to Kohinoor. |
| Bangla fallback | Noto Sans Bengali | 400, 500, 600, 700 | Fallback if Hind Siliguri fails to load. |
| Chinese UI and headings | **Noto Sans SC** (OFL) | 400, 500, 600 | Load only when the language is Chinese. Use a subset build. |
| Codes, OTP, backup codes, public ID | **IBM Plex Mono** (OFL) | 400, 600 | Never use for regular money amounts. |
| System fallback | `system-ui`, `Segoe UI`, `sans-serif` | - | Fallback while web fonts load. |

**CSS stack:** `"Instrument Sans", "Hind Siliguri", "Noto Sans Bengali", "Noto Sans SC", system-ui, "Segoe UI", sans-serif`.

Browser glyph order means Latin uses Instrument Sans, Bangla falls through to Hind Siliguri, and Chinese falls through to Noto Sans SC. If the selected language is Bangla, put Hind Siliguri first or let font fallback handle it; set `<html lang="bn">` so shaping and locale formatting are correct. `[I]`

### 4.2 Type scale

| Role | Token | Mobile | Desktop | Weight | Use |
|---|---|---|---|---|---|
| Money hero | `--text-money-hero` | 36/44 | 48/54 | 600, tabular | Home total balance only. One per screen. |
| Page title | `--text-page-title` | 24/32 | 30/38 | 600, tracking -0.01em | One page heading. Mobile top bar keeps 16 to 18px title or shows the title in content. |
| Section title | `--text-section-title` | 16/24 | 18/28 | 600 | Card group headings: Recent transactions, Ongoing, Pabodibo summary. |
| Card title | `--text-card-title` | 16/24 | 16/24 | 600 | Wallet name, budget name, goal name, person name. |
| Body | `--text-body` | 16/24 | 16/24 | 400 | Paragraphs, notes, descriptions, dialog messages. |
| Body small | `--text-body-sm` | 14/20 | 14/20 | 400 | Dense lists, table cells, helper text, chat previews. |
| Label | `--text-label` | 14/20 | 14/20 | 500 | Field labels, tabs, chips, menu rows. |
| Caption | `--text-caption` | 12/16 | 12/16 | 500 | Dates, times, helper text under labels, chart axis. Never go below 12px. |
| Overline | `--text-overline` | 12/16 | 12/16 | 600, tracking 0.06em | Sidebar group labels and section eyebrows. Uppercase for Latin only. |
| Button, medium | `--button-font-size` | 14/20 | 14/20 | 600 | Standard buttons. |
| Button, large | - | 16/24 | 16/24 | 600 | Full-width mobile primary buttons, auth buttons. |
| Input text | `--input-font-size` | 16/24 | 14/20 | 400 | 16px on mobile stops browser zoom on focus. |
| Amount, large | `--text-money-lg` | 24/32 | 24/32 | 600, tabular | Stat cards, wallet totals, goal amounts. |
| Amount, medium | `--text-money-md` | 18/28 | 18/28 | 600, tabular | List row amounts, ledger totals, budget spent. |
| Mono code | `--font-mono` | 24/32 | 24/32 | 600, tracking 0.2em | OTP cells. Backup codes and public IDs use 14/22, weight 400. |

### 4.3 Script rules

- **Bangla:** body text uses line-height about 1.65 instead of 1.5. Apply this to body and paragraph roles, not to headings or single-line buttons. Do not add letter-spacing to Bangla. Do not uppercase Bangla. Use weight 600 for headings; weight 700 can fill the counters of dense Bangla glyphs. Buttons use min-height, not fixed height, because Bangla labels run 15% to 25% longer than English. Test all buttons and tabs at 320px width. `[I]`
- **Chinese:** body line-height about 1.6. Do not add letter-spacing. Use weight 500 or 600 for headings, not 700. Load the Chinese font subset only when the language is Chinese.
- **English:** use the scale as written. Overline is the only uppercase style. Do not set long headings in uppercase.
- **Mixed lines:** an English category name and a Bangla amount can share a row. Let the font stack pick glyphs per script. Keep currency symbol and digits in one run so bidi and shaping stay stable.

### 4.4 Numbers and money

- Amounts use `font-variant-numeric: tabular-nums lining-nums` and `font-feature-settings: "tnum" 1, "lnum" 1`. Right-align amount columns in tables and lists. Use the `Money` component for every amount so masking and signs are consistent.
- Currency symbol comes from the user's Currency setting, with Taka as the default. The custom symbol field accepts up to 4 characters and must fit the 44px input without clipping. `[C custom symbol exists; I limit]`
- Format grouping and digits with `Intl.NumberFormat` for the active language. Bengali digits are ০ to ৯. Use `.bn-BD` grouping when the language is Bangla and `.en-US` style grouping for English; keep the `৳` symbol from settings. Whether decimals always show zeros is unconfirmed; show two decimals only when needed until the server rule is known. `[U decimal rule]`
- Signs: income shows `+` and income color. Expense shows `-` and expense color. Transfer shows an arrow icon and neutral ink. Refunds and reversals keep the sign of the entry they reverse.
- Long amounts: prefer wrapping the amount to a new line or stepping down one type role over truncation. Never cut off a total balance with an ellipsis. Full value is always readable in the detail view. `[I]`
- Privacy mode replaces the digits and symbol with exactly `***` in the same text style. The accessible label also says "hidden". `[C mask copy; I accessibility]`

### 4.5 Font loading

- Self-host WOFF2 files. Do not rely on a third-party font CDN; the app is local-first and should render without network fonts. `[I]`
- Preload Instrument Sans (variable or 400 and 600) and Hind Siliguri 400 and 600. Load 500 and 700 on demand. Load Noto Sans SC only for `zh`.
- Use `font-display: swap` and fallback stacks with similar widths. Keep preload list small; do not preload every weight of every family.

## 5. Space, shape, elevation, and motion

### 5.1 Spacing

Scale: 4px base, 8px rhythm. Tokens run `--space-0` through `--space-20` in `docs/design-tokens.css`.

| Where | Mobile | Tablet | Desktop |
|---|---|---|---|
| Page gutter (`--layout-page-gutter`) | 16px | 24px | 32px |
| Section gap (`--layout-section-gap`) | 24px | 32px | 32px |
| Card grid gap | 12px | 16px | 24px |
| Card padding | 16px | 16px to 20px | 24px |
| Form field gap | 16px | 16px | 16px |
| Label to control | 6px | 6px | 6px |
| Inline icon to text | 8px | 8px | 8px |
| Table cell | 12px x 16px | 12px x 16px | 12px x 16px |
| Dialog padding | - | 24px | 24px |
| Bottom sheet padding | 20px sides, 16px top, 24px bottom + safe area | - | - |

Rules: keep spacing inside a card on the 4px scale. Do not use arbitrary margins to fix a layout. Use gap and grid instead of stacked margins.

### 5.2 Radius

| Token | Value | Use |
|---|---|---|
| `--radius-xs` | 4px | Tiny tags, checkbox mark. |
| `--radius-sm` | 8px | Small inner tiles, menu items, segmented inner pill. |
| `--radius-md` | 12px | Buttons, inputs, selects, nav items, 40px category and person tiles. |
| `--radius-lg` | 16px | Cards, notes, paper previews, chart frames. |
| `--radius-xl` | 20px | Hero stat cards, dialogs, premium cards. |
| `--radius-2xl` | 24px | Bottom sheet top corners. |
| `--radius-full` | 9999px | Avatars, badges, chips, switches, FAB, progress tracks. |

### 5.3 Elevation

- Cards: 1px `--color-border` plus `--shadow-xs`. On hover, an interactive card uses `--shadow-sm` over 180ms.
- Menus, dropdowns, popovers, and tooltips: `--shadow-md`.
- Dialogs, bottom sheets, right panels: `--shadow-lg`.
- Flat list rows, table rows, inside-card items, and inputs have no shadow.
- Dark mode raises surfaces with lighter surface tokens first, then uses the darker shadows defined in the token file.
- Do not fake elevation with gradients or thick borders.

### 5.4 Motion

| Pattern | Duration | Easing | Notes |
|---|---|---|---|
| Hover, focus, pressed color | 120ms | standard | Color, background, border only. |
| Dropdown, menu, tooltip | 120ms | out | Fade plus 4px rise. |
| Dialog | 180ms | out | Fade plus 4px rise and scale from 0.98. |
| Right panel | 200ms | out | Slide 24px from right. |
| Bottom sheet | 240ms | out | Slide up. Drag to dismiss only from the handle area. |
| Page content | 0 to 120ms | standard | Optional short fade. Do not animate page slides on route change. |
| Progress bar fill | 280ms | out | On mount and when the value changes. |
| Skeleton | 1.4s loop | standard | Opacity pulse. Static under reduced motion. |
| Toast | 180ms | out | Fade plus 8px slide. |

- Use `prefers-reduced-motion: reduce`: set durations to 0ms (the token file does this) and remove transform animations. Keep opacity changes short or instant.
- No parallax, auto-playing carousels, bouncing loaders, or animated number counters for balances. Money must be readable at once.
- Loading spinners use a 2px ring, 16px or 20px, in current text color.

### 5.5 Icons

- One outline icon family for the whole web app, on a 24px grid with a consistent 1.75px stroke. Sizes: 16, 20, 24. The app uses Iconsax and Material Icons; prefer an Iconsax-compatible web set, or Lucide if the build keeps the same visual weight. Do not mix sets. `[C app icon fonts; I web set; U package]`
- Use filled icons only for the active bottom-nav icon and checked checkboxes. All other states are outline.
- No emoji as UI icons. Brand logos (Google, QomaRix, WhatsApp) use their official marks in their original colors.
- Decorative icons use `--color-icon-muted`; never use that token for text.
- Icon-only buttons must have an accessible name (`aria-label`) and a 44px hit area.

### 5.6 Layers

`--z-sticky: 10` (top bar, table header), `--z-dropdown: 20`, `--z-overlay: 30` (backdrop), `--z-modal: 40` (dialog, sheet, panel), `--z-toast: 50`, `--z-tooltip: 60`. Do not use higher values without adding a token.

## 6. Core components

These components cover every screen in `docs/UI-BLUEPRINT.md`. Each one states its desktop and mobile behavior. Sizes are in px; token names refer to `docs/design-tokens.css`.

### 6.1 Buttons and icon buttons

| Variant | Fill, text, border | Use |
|---|---|---|
| Primary | `primary` fill, `primary-fg` text, no border | The one main action on a view or dialog: Save, Add Transaction, Take trial, Restore. |
| Secondary | `surface` fill, `fg` text, 1px `border-input` border | Cancel, alternative actions, summary actions, table row actions. |
| Ghost | Transparent, `fg` text, `surface-muted` on hover | Icon buttons, menu triggers, quiet actions in headers. |
| Destructive | `danger` fill, `danger-fg` text | Confirm delete forever, leave family, remove device, delete account. |
| Link | No fill, `primary` text, underline on hover | Inline navigation: "How stars work", "Change number", "Manage books". |

| Size | Min height | Padding x | Text | Where |
|---|---|---|---|---|
| Small | 32px | 12px | 14/20, 600 | Desktop table inline actions and dense toolbars only. Never the main mobile action. |
| Medium | 44px | 16px | 14/20, 600 | Default button at every size. |
| Large | 48px | 24px | 16/24, 600 | Mobile full-width form and auth buttons; paywall CTA. |
| Icon | 40px desktop, 44px mobile | 0 | Icon 20 or 24 | Top bar, bell, privacy, menu, close, attach, mic, send. |

- **States:** default, hover, active, focus-visible (2px `--color-ring` with 2px offset), disabled (50% opacity, not-allowed cursor, `aria-disabled`), loading (`aria-busy`, spinner replaces the leading icon, label stays in place, width does not jump).
- **One primary per view.** In a dialog, primary sits on the right and secondary on the left on desktop. On mobile, actions stack with the primary first and full width, or sit in the sticky footer.
- **Placement:** Add Transaction lives in the desktop top bar and as the mobile FAB. No second Add Transaction button in the page header on those sizes. Forms have their own sticky footer Save button.
- **Icon buttons** always carry `aria-label`. Pressed toggles (privacy mode, bold state) use `aria-pressed` and a `primary-soft` background when on.
- **Async buttons** show loading until the save resolves, then show a toast and move focus to the result or close the dialog.

### 6.2 Form controls

**Shared rules `[I]`:**

- Label above the control, 14/20 weight 500. Do not use placeholder as the only label. Placeholder shows an example, in `fg-muted`.
- Mark optional fields with "(optional)" in the label; leave required fields unmarked. The app treats phone and email as optional on a person form and phone as required on account forms. `[C optional hints; I mark style]`
- Helper text or error sits below the control, 12/16 or 14/20. Error uses `danger` text, an error icon, a danger border, `aria-invalid="true"`, and `role="alert"`.
- Heights: 44px desktop, 48px mobile (the tokens change `--input-height` at 768px and 1024px). Radius 12px. Border is `--color-border-input`. Focus border and 2px ring use `--color-ring`.
- Font size is 16px on mobile to stop browser zoom on focus, and 14px on desktop.

| Control | Spec | Desktop | Mobile | States and notes |
|---|---|---|---|---|
| Text, email, password | Standard input. Password has a show/hide icon button with `aria-label`. | Normal width, 44px high. | 48px high, 16px text. | Idle, focus, error, disabled, success. Password show/hide keeps focus in the field. |
| Amount field | Large tabular number, currency symbol prefix from settings. | 36/44 weight 600 in a 64px field, with optional keypad on the right. | 30/38 weight 600 in a 64px field. Uses the custom keypad. | Empty, focus, invalid, privacy not applied here, over-limit or wallet warning. Accepts one decimal separator. |
| Calculator keypad | 4-column grid, 8px gap. Keys: 7 8 9 Back, 4 5 6 +, 1 2 3 -, 00 0 . Done. Only + and - until operators are confirmed. | 48px keys in a right-side card. Typing on the keyboard still works. | 56px keys in the lower half of the screen; hidden native keyboard. Done spans two rows. | Backspace on long press clears. Each key has an accessible name. `[U operators]` |
| Select and picker | Button-like field with value and chevron. Opens a searchable menu on desktop, a bottom sheet list on mobile. | Popover, max height 320px, options 44px, search for currency and category. | Bottom sheet with search, 48px option rows, selected check. | Loading, empty, no results, error. Multi-select for report categories uses checkboxes and a sticky Apply footer. |
| Search | Leading search icon, clear button 44px hit area. | 44px high, max width 320px in page toolbars. | 48px high, full width. | Idle, typing (debounce 200ms for client lists), results, no results, clear. |
| Date and month | Text-like field plus calendar icon. Month picker for Home, budgets, activity, reports. | Calendar popover, 320px wide; month picker 280px. | Native date input or bottom sheet calendar; month picker bottom sheet grid of 12 months plus year arrows. | Today highlight, selected day, disabled range, invalid range message. |
| Switch | 44x26px track, 22px thumb; 44px hit row with label and helper. | Label left, switch right. | Same, full row tappable. | Off, on, saving (inline 16px spinner), error rollback with toast. On fill is `primary`. |
| Checkbox and radio | 20px box, 44px hit row, label to the right. Checked fill primary, check in primary-fg. | Group with 8px vertical gap. | Full row tap. | Unchecked, checked, indeterminate (trash select all), error (delete account checks), disabled. |
| Segmented control | 44px high pill track in `surface-muted`; selected pill `surface` with border and `shadow-xs`. | Inline, max width 320px. | Full width for two or three options. | Selected, hover, focus, disabled. Used for Income/Expense, grid/list view, report period, billing period. |
| OTP cells | N cells, flexible width, paste and one-time-code autofill support. Code length is unconfirmed. | 44x52px cells, 24/32 mono, tracking 0.2em. | 48x56px cells. | Empty, focus, filled, error (red border plus message), verifying, resend timer, resend success. |
| PIN cells | Exactly 4 cells. `[C]` | 56x64px. | 56x64px. | Masked dots, current PIN wrong, mismatch, verifying. Forgot-PIN link goes to password login. |
| Uploader | Camera and gallery buttons on mobile; drop zone on desktop. Receipts use image crop. Signature accepts PNG only. | Drop zone 1px dashed `border-input`, 160px high. | Two side-by-side buttons plus thumbnail. | Empty, cropping, uploading (progress), pending offline, failed, too large, removed. Thumbnail 72px with a 44px remove button. `[C receipt and PNG rules]` |

- **Forms in dialogs** keep actions in the dialog footer. On mobile bottom sheets, the footer sticks to the sheet bottom with safe-area padding.
- **Unsaved changes:** if a form is dirty, the Close or Back action opens a "Discard changes?" confirm. Note editor also shows a saving state. `[I]`
- **Auto-category suggestion** in Add Transaction appears as a dismissible inline chip under the note field: "Suggested: Food". Tapping it selects the category. Never change the category without a tap. `[C feature; I UI]`

### 6.3 Cards, stat cards, and money display

**Card variants:**

| Variant | Style | Use |
|---|---|---|
| Default | `surface`, 1px `border`, radius 16px, `shadow-xs`, padding 16px mobile / 24px desktop | Most content: lists, budgets, goals, settings groups, reports. |
| Interactive | Default plus hover border `border-strong` and `shadow-sm`; entire card is one link or button. | Wallet cards, goal cards, note cards, plan cards. |
| Muted | `surface-muted`, no shadow | Inset summaries: carry-forward box, last-month box, invoice preview controls, table headers. |
| Callout | `info`, `warning`, `danger`, or `success` soft background and matching text; 1px border in the same hue at 30% or a plain hairline. | Offline banner, trial ending, budget exceeded, daily limit note, restore hint. |
| Add card | Transparent, 1px dashed `border-input`, centered plus and label, 44px minimum height. | "New Wallet", "Make a quick entry", "New task". |

**Stat cards `[I]`:**

- **Total Balance hero:** `primary` fill, `primary-fg` text, radius 20px, padding 20px mobile / 24px desktop. Label 14/20 at 85% opacity. Amount uses money hero (36/44 mobile, 48/54 desktop) tabular. Month picker sits in the card header. This is the only filled teal card on Home.
- **Income and Expense cards:** `surface`, 1px border, radius 16px, padding 16px. Overline label in `fg-muted`, amount in money large (24/32), colored `income` or `expense`, with `+` or `-`. One small line of meta in caption.
- **Desktop Home row:** 3 equal cards across 12 columns: balance 4 columns, income 4, expense 4. Gap 16px.
- **Mobile Home:** balance hero full width. Income and expense sit side by side under it at 12px gap, each half width. If text overflows at 320px, stack them.
- **Other stat rows** (Pabodibo To Give / To Receive, Stars balance, Savings total, Year totals, Ads totals) use the same labels and money roles in paper cards.
- **Privacy mode:** label and layout stay, every amount becomes `***` in the same role and color.

**Progress bar:**

- Track 8px high, `surface-muted`, radius full. Fill radius full. Fill color: `primary` normally, `warning` at 80% or more of a budget, `expense` (with `danger` text) when spent is over the limit.
- Always show the numbers above the bar: spent and limit for budgets; saved and target for goals. Also show a percent label. Never rely on the bar color alone.
- Over-limit budget card adds a `danger-soft` callout: "Budget Exceeded!" plus "Over by ৳...". One-month ended budget shows a warning-soft inline box with two buttons: keep or delete. `[C copy; I style]`

**Money component:**

- One shared component takes: amount, currency symbol, locale, tone (`income`, `expense`, `neutral`, `inherit`), sign mode, masked flag, size role. It outputs tabular numerals and the accessible label.
- It is the only place that applies `+`, `-`, `***`, and currency formatting. Screens must not format money by hand.
- In lists, amount is the right-most column. In cards, amount sits under its label. In detail views, amount is in the page header line.

**Badge and chip:**

- Height 24px (caption 12/16, weight 500, padding 4px 8px, radius full). Variants: neutral (`surface-muted` / `fg-muted`), primary (`primary-soft` / `primary-soft-fg`), success/income, expense/danger, warning (`warning-soft` / `warning-soft-fg`), accent (stars and premium), outline (1px border).
- Every badge has a short word or number. Icon-only dots are allowed only for unread state, and they need an accessible label.
- Status pairs: Active/Paused, Pending/Waiting/Accepted/Declined/Withdrawn/Ended, Synced/Syncing/Offline/Pending, Trial active/Trial ending/Premium/Expired, Within limit/Over limit.

### 6.4 Lists, tables, and responsive data

**Table (1024px and up):**

- Container: card-like surface with 1px border, radius 16px, overflow hidden. Header row 40px with `surface-muted`, labels 12/16 weight 600 in `fg-muted`. Body row 56px default, 48px dense. Cell padding 12px 16px. Hairline row dividers; no zebra stripes.
- Column order for a transaction table: tile or type icon, title plus note, category, wallet, date, receipt mark, amount, row menu. Amount header and cells align right. Row hover uses `surface-muted`. Selected row uses `primary-soft`.
- Sticky table header inside the scroll container. Horizontal scroll is allowed only inside the table wrapper, never on the page.

**Tablet (768px to 1023px):**

- Keep priority 0 columns: tile, title, amount, date. Drop priority 1 and 2 columns (category, wallet, note, receipt, menu moves into row tap or a trailing overflow button).

**Mobile (below 768px):**

- Tables become a list of cards or rows, each at least 64px high. Layout: 40px leading tile or avatar (radius 12px), title 16/24 weight 500, meta line 12/16 or 14/20 in `fg-muted`, amount at right in money medium, optional status or pending badge under the amount. Trailing chevron or 44px overflow button.
- Tap the row to open detail. Do not make swipe the only way to delete or edit. If swipe actions are added later, also keep them in the overflow menu. `[I]`
- Date group headers (Today, Yesterday, 14 Dec) use caption weight 600 in `fg-muted` and a hairline under the header.

**Ledger rows (Pabodibo):**

- A thin vertical timeline line runs at the left of the list. Each entry has a 28px type dot or tile on the line: green down-left arrow for Received, red up-right arrow for Given. Row content: note or label, wallet tag and date in caption, amount on the right in `income` or `expense`, and a running balance chip under the amount in `surface-muted`. Totals sit in a footer row with a top hairline.

**Shared data states:**

| State | Component | Spec |
|---|---|---|
| Loading | Skeleton | Blocks match the final row or card size: 40px tile circle or square, 60% title bar, 35% meta bar, 64px amount block. Pulse 1.4s; static under reduced motion. Use 5 to 7 rows, never a full-page spinner for lists. |
| Empty | EmptyState | Centered stack inside the list or card: 48px soft circle with icon, title 16/24 weight 600, one line of helper text, one primary or secondary action. Compact variant for inside cards: 32px icon, one line, link action. Copy follows the confirmed empty states from the blueprint. |
| No search results | EmptyState | Search icon, "No results for ...", clear-search button. |
| Error | ErrorState | Inline danger callout with one line, a Retry button, and a secondary Help link. Do not blank the whole page if cached data exists. |
| Offline | Banner | Full-width banner under the top bar: wifi-off icon, "You are offline. Changes stay on this device until sync.", Retry. Rows that wait for sync show a small clock cloud badge. |
| Sync pending | Row badge | Small "Pending" badge with cloud-up icon; no blocking spinner per row. |
| Load more | Button | Secondary button at list end: "Load more" with count if known. No infinite scroll on desktop. `[I]` |
| Selection mode | Toolbar | Trash, Notes, and Categories replace the page toolbar with a selection bar: count, Select all, and the allowed actions. |

### 6.5 Navigation components

**Sidebar (1024px and up) `[I]`:**

- Width 248px, full height, `sidebar-bg`, text `sidebar-fg`. Brand block 64px high: small khata mark and "Ay Bay" in 18/28 weight 600.
- Group label: overline 12/16 weight 600, `sidebar-muted`, uppercase for Latin only, 16px top margin, 8px bottom, 12px left padding. Groups follow the blueprint: Overview, Money, Dues, Organize, Account, Support.
- Item: 40px high, radius 12px, padding 0 12px, 12px gap, 20px outline icon, 14/20 weight 500. Hover `sidebar-hover-bg`; active `sidebar-active-bg` with `sidebar-active-fg` and a 3px `sidebar-indicator` bar on the left edge. Links are real `<a href>` so open-in-new-tab works.
- Bottom fixed block: Live Support link and the current book or user row. The nav list scrolls if it is taller than the viewport.
- Collapsed rail: 72px wide, centered 24px icons, tooltip on hover and focus, active tick stays. No group labels in the rail.

**Top bar:**

| Size | Contents |
|---|---|
| Desktop 1024px and up (64px) | Book switcher pill (44px), flexible space, primary Add Transaction button (44px), sync badge, stars chip, privacy toggle, notification bell with unread count, avatar 36px. Right gap 8px. |
| Tablet 768 to 1023px (64px) | Book switcher, Add Transaction (label hidden below 900px, icon keeps `aria-label`), sync badge, stars chip, privacy, bell, avatar. Sync badge drops its text label if space is tight; icon and tooltip remain. |
| Mobile below 768px (56px) | Menu or back button (44px), book switcher or page title that truncates, compact stars chip (`star` + count, 44px hit area), bell, avatar 36px. Privacy toggle and full sync badge live in the drawer header and on Home's balance card. In full-screen forms, show Back, title, and Close only. |

The mobile split is a deliberate adaptation. It keeps every target at 44px and avoids a crowded top bar; the blueprint's top-bar items still exist on mobile. `[I]`

- **Book switcher pill:** height 44px, surface fill, 1px `border-input`, radius 12px, book icon, name truncated at 140px on desktop and flexible on mobile, chevron. Menu rows 44px with a check on the current book and a divider above "Manage books".
- **Sync badge:** height 32px, icon plus text: `Synced` (cloud-check, neutral), `Syncing` (ring spinner, `primary-soft`), `Offline` (wifi-off, `warning-soft`), `Pending (n)` (cloud-up, `warning-soft`). Text always present on desktop; hidden text keeps an accessible name.
- **Stars chip:** height 32px, `accent-soft` background, star icon, count in tabular numerals, radius full. It links to `/stars`.
- **Privacy toggle:** 44px icon button with eye/eye-off icon, `aria-pressed`, `primary-soft` when on. Turning it on opens a short confirm dialog. `[C confirm exists; I copy]`
- **Notification bell:** 44px icon button with a 16px danger count badge on the top-right when unread > 0; use `99+` above 99. The accessible name includes the count.

**Bottom navigation (below 768px) `[C 5 slots and flags; I look]`:**

- Fixed bottom, `bottomnav-bg`, 1px top border, 64px high plus `env(safe-area-inset-bottom)`. Five equal slots, each a link with a 48px minimum target.
- Icon 24px above a 12/16 weight 500 label. Active: icon inside a 40x24px `bottomnav-active-bg` pill, icon and label in `bottomnav-active-fg`, label weight 600. Inactive: `bottomnav-fg`.
- A small count badge uses `danger` for unread notifications and `accent` with dark text for pending shares. Never more than one badge per slot.
- Labels: Home, Pabodibo, Budget, Savings, Tasks. Tabs 1 and 2 are unconfirmed for the original app; this follows the blueprint proposal. `[U]`

**Drawer (mobile):**

- Slides from the left, 288px wide or 84vw, full height, `surface`, `shadow-lg`. Header: avatar, name, book switcher, stars chip, sync badge, privacy toggle row. Body: the same six groups as the sidebar, 48px rows. Footer: Live Support and Logout.
- Traps focus, closes on Escape or overlay click, and returns focus to the menu button.

**Page header and tabs:**

- Desktop: title 30/38 weight 600 on the left, description 14/20 muted under it, actions on the right. Mobile: title 24/32, actions become icon buttons or move into the sticky footer.
- Tabs: desktop underline style, 44px high, 2px `primary` underline on the active tab, arrow keys move between tabs. Mobile with 2 or 3 tabs uses a full-width segmented control; more than 3 uses a scrollable underline tab row with edge fade.
- Breadcrumbs: desktop settings subpages only ("Settings / Account"). Mobile uses back arrow plus page title.

### 6.6 Overlays, feedback, and global states

| Component | Spec | Mobile difference |
|---|---|---|
| Dialog | `surface`, 1px `border`, radius 20px, `shadow-lg`, padding 24px, max-height 80dvh with scrolling body. Header: title 18/28 weight 600, optional description 14/20 muted, close icon button. Footer right-aligned, 8px gap. | Forms use bottom sheet or full-screen page. Buttons in the footer stack full width, primary first. |
| Confirm dialog | Destructive variant: danger icon in `danger-soft` circle, question title, body names the item and the result (for example, "This entry will be moved to trash. Continue?"). Actions: Cancel secondary, Confirm danger. Initial focus is on Cancel. | Same bottom sheet layout with stacked actions. |
| Bottom sheet | Used below 768px. `surface`, top radius 24px, `shadow-lg`, 36x4px handle, sticky header, scroll body, sticky footer with safe-area padding, max-height 92dvh. Drag from the handle to dismiss; also a close button. | - |
| Right panel | 400px wide, full height, `surface`, left border, `shadow-lg`, header with title and close, body scroll, footer actions. Used for desktop quick view or edit from a list. | Becomes a full-screen page. |
| Toast | Inverse pill: `surface-inverse` background, `fg-inverse` text, icon, one or two lines, optional action, close button. `aria-live="polite"`. Desktop bottom center, max width 420px. | Sits 16px above the bottom nav plus safe area, left and right 16px. |
| Toast timing | Normal and success auto-dismiss after 4s. Errors stay until closed. Only one toast at a time; a new one replaces the old. | Same. |
| Banner and callout | Full-width inside content, radius 12px, padding 12px 16px, 16px leading icon, title optional, body 14/20, action as text or secondary small button. Variants: info, success, warning, danger, offline. Page-level banners sit under the top bar with no radius. | Actions wrap under the text if the banner is narrower than 360px. |
| Gate screen | Full page, no shell. Centered card max-width 440px on `bg`: small mark, 48px icon circle, title 24/32 weight 600, body, primary action, secondary text link (support or logout). Used for maintenance, force update, blocked, deletion pending. | Same, with 16px page gutter. |
| Paywall dialog | Accent star icon in `accent-soft` circle, title ("This is a premium feature"), one-line value copy, plan summary, primary "Take 7-day free trial" only when the server says the user is eligible, otherwise "See Premium", secondary "Not now". No fake or hardcoded price. | Bottom sheet with the same content and a full-width CTA. |
| Daily limit dialog | Title "Daily Limit Reached!", warning tone, body shows only server-confirmed limits (10 free transactions per day, 2 free Pabodibo entries per day). Primary "See Premium", secondary "Not now". Do not state a reset time until it is confirmed. `[C limits; I copy; U reset time]` | Bottom sheet. |

**Global state map (from blueprint section 2):**

| State | Component and rule |
|---|---|
| Splash, maintenance, force update, blocked, deletion pending | Centered mark or spinner on `bg`; gate screen for the four stop states. Maintenance offers Refresh. Force update offers Reload (web deploy). Deletion pending shows days left and Restore as primary after confirm. `[C states; I buttons]` |
| No internet or sync pending | Offline banner under the top bar plus row-level Pending badges. Do not block reading cached data. New Pabodibo entry shows "Internet is required to add a new entry" before submit. `[C copy]` |
| Privacy mode | Money values become `***`. Confirm before enabling. Pressed top-bar toggle. No blur, no layout shift. |
| Free daily limit | Daily limit dialog on the action that hits the limit. Show the remaining count in a quiet caption when the server provides it. `[U remaining count]` |
| Premium gate, trial active, trial ending, trial ended, expired | Paywall dialog for gates. Accent-soft banner on Home and Premium for trial and expiry states; trial-ending uses warning tone. Never hide a screen behind a paywall without a close path. `[C states]` |
| Trash and recovery | Selection bar with count, Restore, and Delete forever (danger confirm). Show the 30-day retention note at the top of Trash lists. `[C 30 days]` |
| Ads | Reserved muted slot: 320x50 mobile above bottom nav on Home and list screens, 728x90 desktop below the header or footer. Non-premium only. If an ad fails to load, collapse the slot without an error message to the user. `[C ads; I slot; U provider]` |
| Home widgets (S-50) | Drop from the web build. Optionally add PWA shortcuts later for Add Transaction, Add Dues Entry, and Reports. `[I]` |

### 6.7 Domain components

| Component | Composition and rules | Desktop | Mobile |
|---|---|---|---|
| Wallet card | Swatch tile 40px with wallet icon, name 16/24 weight 600, balance money large, Default badge, overflow menu (Edit, Balance history, Transfer, Delete). Interactive card. Total balance header above the grid. `[C fields]` | Grid 3-up in 12 columns; 2-up on tablet. | 1-column list of compact cards, 72px high. |
| Transaction row and detail | See 6.4. Detail shows amount, type, category and sub-category, wallet, date, note, receipt thumbnail, and actions Copy, Edit, Delete. Pending receipt and sync badges sit under the amount. `[C fields, actions]` | Table row; detail opens in the inline context column or right panel. | Card row; detail opens as a bottom sheet or page, receipt opens full screen. |
| Budget card | Name, Fixed or Percentage badge, Every month or One month badge, progress bar, spent and limit, remaining or "Over by", overflow menu. Near limit 80% turns amber; over limit turns red with a "Budget Exceeded!" callout. One-month ended shows the inline keep/delete box. `[C fields, copy]` | 2-up grid; form in a 512px dialog. | 1-column stack; form in a bottom sheet or full page. |
| Savings goal | Name, saved and target amounts, progress, percent, Ongoing and Completed sections. Completed shows a success "Goal Achieved" badge. Detail page: summary card, deposit list, Add saving button. `[C concepts]` | 2-up or 3-up grid; detail is a page with a 720px narrow column. | 1-column stack; detail has a sticky Add saving footer. |
| Pabodibo person row | Avatar 40px (photo or initials in a swatch), name, phone caption, balance label: "To receive" with income color, "To give" with expense color, or "Settled" muted. Pending share badge when a request waits. `[C concepts]` | List pane 380px. Selected row `primary-soft`; ledger opens in the right pane. | Full-width row 72px; opens the ledger page. |
| Share request row | Entry summary (type, amount, date, note), proposer, status badge, and per-row Accept and Decline buttons. Header has Accept all and Decline all. `[C flow]` | Three tabs: Shared with me, Sent by me, History. Rows in cards with actions on the right. | Stacked cards; Accept and Decline become a 2-up button pair under the entry. |
| Quick entry chip | 44px pill or small card: swatch tile, short label, amount in tabular text. Tap opens a confirm sheet with the filled amount and Save. Manage page has Edit and Delete. `[C one-tap concept; U exact one-tap flow]` | Wrap in rows on Home and manage page; grid on `/quick-entries`. | Horizontal scroll row with scroll-snap on Home; grid on manage page. |
| Recurring rule card | Title or note, amount, frequency sentence ("Every month on 5"), next run date, wallet and category tags, Active or Paused badge, overflow menu: Pause/Resume, Edit, Delete. `[C frequencies, pause]` | List of cards in a 2-column grid; form in a 640px dialog with frequency segmented control and a plain-language schedule preview. | Stacked cards; form full screen; repeat options in a bottom sheet. |
| Task row | Checkbox 24px in a 44px hit area, title 16/24 weight 500, reminder chip with type and time, overflow: Copy, Edit, Delete. Checked moves to Completed with muted text. `[C actions]` | Two sections: Ongoing and Completed, each as a card list. Task form in a 512px dialog. | Full-width rows; task form bottom sheet; reminder picker bottom sheet. Show the notification-permission warning inline when denied. |
| Note card and editor | Card tinted with a swatch soft background; title 16/24 weight 600, 3-line snippet, checklist progress (for example 2/5), label chip, date. Editor: title, body, checklist, color picker, label picker. `[C fields]` | Label sidebar 200px plus 3-column note grid. Editor centered at 720px. | Default list; grid toggle gives 2 columns from 420px. Editor is full screen, with save state in the top bar. |
| Chat bubble and composer | User bubble `primary-soft` with ink text; Qora or agent bubble `surface` with border. Max width 75% desktop, 85% mobile. Caption time, reaction row, overflow on own messages for Edit, Delete, Copy. Offline queued shows a clock badge. Composer: auto-growing textarea 1 to 5 lines, attach and mic icon buttons 44px, send primary 44px. `[C features]` | Conversation panel with header (name, presence dot and text, typing) and messages at 75% width. | Full-page chat; composer sits above the safe area with no bottom nav. |
| Chart frame | Card with title, period segmented control, legend, plot (240px mobile, 320px desktop), horizontal grid lines in `border`, income green and expense red series. Tooltip in `surface` with `shadow-md`. Always offer a "View data" table toggle for assistive tech. `[C graph and reports exist; I form]` | 2-up chart row on Reports and Graph; Year at a Glance uses a 12-cell grid with income, expense, net. | Full-width cards, 240px plot height. Year grid becomes 1-column or 2-column month rows. |
| Plan card | Plan name and duration, price (from server only), tag badge (Best Offer, Economical, Popular, One Time), feature list, selected border primary with check. `[C tags]` | Billing-period toggle at top; 3-up card grid; selected plan summary and CTA in a sticky right column. | Billing toggle, stacked full-width cards, sticky bottom CTA. Price area shows a skeleton, then Retry on error; never a guessed price. |
| Stars summary and redeem card | Balance card in `accent-soft`: star icon, count 36/44 weight 600, "How stars work" link. Earn cards and redeem cards with a progress bar toward the minimum (700 stars for 7 Premium days, 600 for ৳10 ad credit; confirm with server). `[C static rules; U server rules]` | Balance 4 columns, earn 4, redeem 4. History as a dated table. | Stacked cards; progress bar and "700 needed" label. |
| Invoice paper preview | Always light paper, even in dark mode: wrap in `data-theme="light"` so tokens resolve to paper and ink. Max width 794px, padding 32px mobile / 48px desktop, logo max 56px high, company block, table, signature PNG max 160x64px. Toolbar above: Download PDF, Print, Share. `[C fields, PNG rule]` | Centered paper with toolbar above; scale down table text to 12px on narrow screens. | Fit width, no horizontal page scroll; toolbar wraps; show PDF job state on the button. |
| Notification row | 40px icon tile in a soft tone by type, title 16/24 weight 500, one-line snippet, time caption, 8px unread dot with "Unread" text for assistive tech. Header actions: Mark all viewed, Clear all. `[C actions]` | Panel from the bell on desktop, or full page at `/notifications`; detail opens in a right panel. | Full page; detail is a page. Permission warning card with Enable button at top. |
| Category tree row | 44px minimum, drag handle on desktop (plus Move up/down menu for keyboard users), swatch tile 32px, name, Income/Expense/Both badge, sub-count, chevron. Sub-categories indent 24px. `[C fields; I tree]` | Two-column tree with drag reorder and a search field. Add/Edit in a 512px dialog. | Expandable rows; reorder via Move up/down menu; form in a bottom sheet. Show the server limit message at 30. `[U limit scope]` |

### 6.8 Blueprint screen coverage

| Blueprint group | Screens | Template | Main components |
|---|---|---|---|
| A. Access and gates | S-01 to S-11 | Auth and gate; centered card | OTP cells, PIN cells, provider buttons, 2FA stepper, gate screen, QomaRix status card |
| B. Core shell and money | S-12 to S-26 | Home, form task, list-detail | Stat cards, transaction table and cards, calculator keypad, wallet cards, category tree, budget cards, savings goals, recurring cards, quick chips, tasks, note cards |
| C. Organize and Pabodibo | S-27 to S-31 | List-detail, form task | Person rows, ledger timeline, entry form, share request rows, SMS template preview |
| D. Reports and insight | S-32 to S-37 | Report builder, list-detail | Chart frame, report options, year grid, activity calendar and counters, notification rows, profile form |
| E. Settings, account, extras | S-38 to S-50 | Settings, list-detail, paywall | Settings groups, device rows, invoice settings and paper preview, plan cards, stars cards, ad analytics table, chat, FAQ accordion, embedded Qomarix pages |

## 7. Accessibility and quality checks

### 7.1 Rules for every screen

- **Contrast:** normal text at least 4.5:1, large text and UI boundaries at least 3:1. Section 3.5 lists the measured pairs. Re-run the contrast check when any token changes. Do not use `--color-border` as the only boundary of a control; use `--color-border-input`.
- **Focus:** every interactive element has a visible `:focus-visible` ring: 2px `--color-ring` with a 2px offset in the surrounding surface color. Never remove focus outlines without a replacement. Dialogs, sheets, and drawers return focus to the trigger when closed.
- **Hit targets:** 44x44px minimum on mobile, including icon buttons, checkboxes, chips, nav slots, and close buttons. Desktop icon buttons are 40px minimum; 32px small buttons appear only inside desktop table rows where a 44px hit wrapper can be used or where a pointer is expected.
- **Keyboard:** a Skip to main content link is the first focusable item. Sidebar, tabs, menus, and segmented controls support arrow keys. Trash, Notes, and Categories selection modes expose Select all from the keyboard. Drag reorder always has a Move up/Move down menu alternative. Lock the page behind open overlays and return focus on close.
- **Semantics:** one `<h1>` per page. Use `<header>`, `<nav aria-label="Primary">`, `<main id="main">`, `<aside>` for the context column. Use buttons for actions and links for navigation. Icon-only buttons have `aria-label`. Charts offer a data table alternative. Toasts use `aria-live="polite"`; errors use `role="alert"`.
- **Color is never alone:** every income, expense, status, sync, trial, share, and budget state has a sign, icon, or word beside the color.
- **Zoom and reflow:** at 200% browser zoom or 320px width, no horizontal page scroll. Scrolling is allowed inside a table wrapper or code block only. Use `min-height` on text-bearing buttons and chips. Test Bangla labels, which run 15% to 25% longer than English, at 320px.
- **Motion:** honor `prefers-reduced-motion: reduce`; durations become 0ms and transforms are removed. No auto-playing media or looping decorative motion.
- **Forms:** every field has a persistent label, autocomplete hints where relevant (`tel`, `email`, `one-time-code`), and numeric input modes for amount, PIN, and OTP. Errors sit next to the field and are announced.
- **Privacy mode:** masked amounts use `***` visually and "hidden" in the accessible label. Do not read real values in tooltips, titles, or summary announcements while privacy mode is on.

### 7.2 Design review gate before building screens

1. Tokens only: no raw hex or px colors in components outside `docs/design-tokens.css` and chart series lookups. Use the token names from this document.
2. Contrast and state check on the final token file, in light and dark themes.
3. Width check at 320, 360, 768, 1024, and 1440px for one screen from each template.
4. Script check in English, Bangla, and Chinese, including buttons, tabs, and money formatting.
5. Focus order, keyboard use, and reduced motion check on one list-detail screen and one form.
6. Privacy mode check on Home, a transaction list, and a ledger.

This document and the token file are planning artifacts. They build nothing and run no app. Browser, accessibility, and end-to-end checks start when screens are built.

## 8. Open questions before build

1. **Visual direction fit `[U]`:** The original colors, typography, and spacing were not recovered. Accept "Khata Paper", or ask for a closer match to the Android app once it is run?
2. **Bottom tabs 1 and 2 `[U]`:** The blueprint proposes Home and Pabodibo. Confirm the fixed tab 2 before building the bottom nav.
3. **Hidden tabs `[I/U]`:** When Budget, Savings, or Tasks is hidden by the tab setting, should the bottom bar show four slots, or keep five slots? This document uses the remaining slots evenly and keeps hidden screens in the drawer.
4. **Wallet and category colors `[U]`:** The app has a color picker. The web direction limits it to nine accessible swatches. Confirm this is acceptable, or allow custom colors with a contrast warning.
5. **Formatting `[U]`:** Confirm decimal rules, symbol placement, Bengali digits, grouping, and the custom symbol length limit (4 characters proposed).
6. **Billing and prices `[U]`:** Web payment provider, plan prices, currencies, and trial eligibility come from the server. Plan cards must not hardcode prices.
7. **App Bar Theme `[U]`:** Confirm the server theme fields and which tokens a theme may override. Each theme must pass contrast checks in light and dark mode.
8. **Ads `[U]`:** Confirm the ad provider, sizes, and allowed placements. The slot sizes in this document prevent layout shift.
9. **Stars rules `[U]`:** Confirm the 700-star and 600-star thresholds, daily claim behavior, and bonus amounts with the server before showing progress toward a minimum.
10. **Fonts `[I/U]`:** Instrument Sans, Hind Siliguri, Noto Sans SC, and IBM Plex Mono are open fonts. Confirm self-hosting and verify licenses before build. If a Chinese font subset is too large, load it only on the Chinese locale.
11. **Brand artwork `[U]`:** The app tagline and artwork were not recovered. The auth brand panel uses a typographic khata motif. Commission or supply illustration only if the product needs it.
12. **Web widgets `[I]`:** Confirm dropping S-50 home widgets and optionally adding PWA shortcuts later.

## Handoff Context

- **App:** Ay Bay web app, based on Android XAPK v1.3.50.
- **Source:** `docs/UI-BLUEPRINT.md`; static XAPK analysis, no emulator run and no live UI check.
- **Route:** 04 UI Designer | skills: design-system, ui-styling | model: Gemini 4 Neon.
- **Changed files:** `docs/UI-DESIGN-DIRECTION.md` (this document) and `docs/design-tokens.css` (ready-to-import CSS custom properties).
- **Decisions:** "Khata Paper" direction; warm sand paper, deep teal brand, marigold accent; Instrument Sans with Hind Siliguri and Noto Sans SC; breakpoints 768, 1024, 1280; desktop sidebar plus top bar, tablet rail, mobile top bar plus 5-slot bottom nav plus drawer and FAB; three-layer tokens; nine accessible swatches; paper invoice preview always light; measured contrast in section 3.5.
- **Not changed:** No app scaffold, dependencies, or components were created. No commits were made.
- **Next stage:** Tech design (profile 02) for stack, routing, auth, IndexedDB storage, sync, push, and web billing. Then scaffold using `docs/design-tokens.css` and build screens from the templates in section 2.3. Hand off finished screens to profile 05 for critique.

