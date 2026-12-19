# Ay Bay Web App — Screen-by-Screen UI Blueprint

**Source:** Static analysis of the XAPK `Ay Bay` v1.3.50 (115), package `com.my_ay_bay.my_ay_bay`. The app is Flutter/GetX with a local Hive store and the backend `https://aybayapi.qomarix.com`.
**Scope:** Information architecture, navigation, screen inventory, key fields, states, and responsive web direction. This is a blueprint, not a visual mockup.
**Limit:** The APK was not run. Layout, colors, spacing, prices, and API JSON shapes were not recovered.

## Confidence labels

- `[C]` **Confirmed from the XAPK.** Found in app Dart file paths, UI strings, API routes, or the manifest. This confirms the feature or copy. It does not confirm the visual arrangement.
- `[I]` **Inferred.** A web design choice or a detail reconstructed from names and nearby evidence. Verify before build.
- `[U]` **Unconfirmed.** Not recovered. Check in a running build, with the server, or with the product owner.

## 1. Navigation model

### 1.1 Confirmed navigation facts

- The app has a five-slot bottom tab bar. `[C]`
- Tabs 3, 4, and 5 are optional. The setting copy is "Show in tab 3", "Show in tab 4", and "Show in tab 5" for Budget, Savings, and Task. `[C]`
- The home screen has a navigation drawer ("Open navigation menu"). `[C]`
- The app has these large feature areas: Home, Pabodibo/Dues, Budget, Savings, Tasks, Notes, Wallets, Categories, Recurring, Quick Entries, Reports, Graph, Year at a Glance, Activity, Multi-Account, Stars, Premium, Family Plan, Invoices, SMS Templates, My Ads, Notifications, Profile, Settings, Live Support, Community, FAQ. `[C]`
- The fixed destination in tab 2 is not confirmed. Pabodibo/Dues is the proposed second tab. `[U]`

### 1.2 Proposed web shell `[I]`

| Viewport | Shell |
|---|---|
| Desktop (wide) | Fixed left sidebar, sticky top bar, content in a centered reading column. Forms use centered dialogs or right-side panels. Lists use tables where comparison matters. |
| Tablet | Narrow sidebar or icon rail. Same top bar. |
| Mobile web | Top app bar, bottom navigation with 5 slots, drawer for other destinations. Forms open as full-screen pages or bottom sheets. Tables become cards. |

**Top bar (all sizes):** account-book switcher, sync badge, stars chip, privacy-mode toggle, notification bell with unread count, and profile avatar. A primary "Add Transaction" button stays visible. `[I layout; C components]`

**Proposed sidebar groups:**

- **Overview:** Home, Reports, Graph, Year at a Glance, My Activity
- **Money:** Wallets, Categories, Budgets, Savings, Recurring, Quick Entries
- **Dues:** Pabodibo, Dues Sharing, SMS Templates
- **Organize:** Tasks, Notes
- **Account:** Stars, Premium, Family Plan, Invoices, My Ads, Notifications, Settings
- **Support:** Live Support, FAQ, Community, Share App

**Proposed mobile bottom navigation:** Home, Pabodibo, Budget, Savings, Tasks. The last three follow the app's optional tab flags. If a tab is hidden, its screen stays in the drawer. `[I]`

**Interaction rules:**

- Every screen has a real URL so browser back, forward, and refresh work. `[I]`
- Use a numeric amount field plus an optional calculator on desktop. Keep the calculator keypad on mobile. `[I]`
- Replace Android home-screen widgets with PWA shortcuts or remove them from the web scope. `[I]`

### 1.3 Route map `[I routes; C screens]`

| Screen | Proposed route | Main entry |
|---|---|---|
| Splash | `/splash` | App start |
| Welcome | `/welcome` | Logged-out start |
| Login / Register | `/login`, `/register` | Welcome, logout |
| OTP verification | `/verify-otp` | Phone sign-up or login |
| Forgot / Reset password | `/forgot-password`, `/reset-password` | Login |
| Login & Security | `/login-security` | Account settings |
| PIN lock / PIN setup | `/lock`, `/pin-setup` | App start, security settings |
| Home | `/` | Primary tab |
| Add / Edit transaction | `/transactions/new`, `/transactions/:id/edit` | Home, list rows |
| Transaction Trash | `/transactions/trash` | Home filter/menu |
| Multi-Account | `/accounts` | Sidebar, drawer, top bar |
| Wallets | `/wallets`, `/wallets/:id/history` | Sidebar, drawer |
| Categories | `/categories` | Sidebar, drawer |
| Budgets | `/budgets` | Primary or optional tab |
| Savings | `/savings`, `/savings/:id` | Primary or optional tab |
| Recurring | `/recurring` | Sidebar, drawer |
| Quick Entries | `/quick-entries` | Home list, sidebar |
| Tasks | `/tasks` | Primary or optional tab |
| Notes | `/notes`, `/notes/:id`, `/notes/labels`, `/notes/trash` | Sidebar, drawer |
| Pabodibo | `/dues` | Primary tab |
| Person form / ledger | `/dues/person/new`, `/dues/person/:id` | Pabodibo |
| Dues entry / success / trash | `/dues/person/:id/entry/new`, `/dues/trash` | Person ledger |
| Dues sharing | `/dues/sharing` | Pabodibo, notifications |
| SMS templates | `/dues/sms-templates`, `/dues/sms-templates/new` | Pabodibo, settings |
| Reports | `/reports` | Sidebar, drawer |
| Graph | `/graph` | Sidebar, drawer |
| Year at a Glance | `/year-glance` | Sidebar, drawer |
| My Activity | `/activity` | Sidebar, drawer |
| Notifications | `/notifications`, `/notifications/:id` | Top bar bell |
| Profile | `/profile` | Drawer header, top bar avatar |
| Settings | `/settings` | Sidebar, drawer |
| Account Settings | `/settings/account` | Settings |
| Devices | `/settings/devices` | Settings, Login & Security |
| Language / Currency / Theme | `/settings/language`, `/settings/currency`, `/settings/appearance` | Settings |
| App Bar Theme | `/settings/appbar-theme` | Settings |
| Carry-forward / Dues income link | `/settings/carry-forward`, `/settings/dues-income-link` | Settings |
| Invoice Settings | `/invoices/settings` | Settings, Invoices |
| Invoice view | `/invoices/transaction/:id`, `/invoices/person/:id` | Transaction, person ledger |
| Stars | `/stars`, `/stars/history` | Top bar stars chip |
| Premium | `/premium` | Stars, locked features, drawer |
| Family Plan | `/family` | Premium |
| My Ads | `/ads` | Drawer, settings |
| Live Support | `/support` | Home banner, drawer |
| Community / FAQ | `/community`, `/faq` | Drawer, settings |
| QomaRix Connect | `/qamarix-connect` | Login, account settings |
| Gates | `/maintenance`, `/force-update`, `/blocked`, `/deletion-pending` | App start, API response |

## 2. Global states and overlays

These states apply across screens. Build them once as shared components. `[I for component design; C for state existence]`

- **Boot and gates:** splash loading, unauthenticated, PIN locked, maintenance, force update, account blocked or locked, deletion pending. `[C]`
- **Data states:** skeleton loading, empty, error with retry, offline/local-only, syncing, sync pending, sync success. `[C strings and widgets; behavior I]`
- **Free daily limits:** transaction limit of 10 free entries per day and Pabodibo limit of 2 free entries per day. Show a "Daily Limit Reached!" dialog with the path to Premium. `[C limit values from analysis; dialog copy I]`
- **Premium gates:** feature lock dialog ("This is a premium feature"), trial active, trial ending today, trial ended, premium active, plan expired. `[C]`
- **Privacy mode:** replace money values with `***` across Home, lists, and summaries. Show a confirmation before enabling. `[C]`
- **Destructive actions:** confirm dialogs for delete, logout, remove device, clear notifications, permanently delete from trash, delete label, remove logo/signature, leave or remove family member. `[C]`
- **Trash and recovery:** transaction trash keeps items for 30 days. Notes use a recycle bin for 30 days. Pabodibo has its own trash. `[C; exact purge timing I]`
- **Trial and plan banners:** subscription expiry warning card, trial-ending warning, "Premium features will be locked after trial ends". `[C]`
- **Ads:** banner and interstitial ads for non-premium users. Premium removes ads. `[C summary; placement I]`
- **Connectivity:** offline banner; some actions need the internet, such as new Pabodibo entries. Receipts queue for later upload. `[C]`
- **Server messages:** force update and maintenance screens come from server config. App bar themes also come from the server. `[C]`

## 3. Screen specifications

### A. Access and gates

#### S-01. Splash — `/splash` `[C]`

- **Purpose:** Load local session and settings, then route the user.
- **Web layout `[I]`:** Centered logo and small loader. No controls.
- **Next states:** Welcome if logged out; PIN check if a PIN exists; Home if the session is valid; a gate screen for maintenance, force update, block, or pending deletion. `[C gates; order I]`
- **States:** loading, offline, slow network, session refresh failed. `[I]`
- **Unconfirmed `[U]`:** splash duration, animation, exact check order.

#### S-02. Welcome / Before Login — `/welcome` `[C]`

- **Purpose:** Start sign-in or registration.
- **Confirmed controls:** "Continue with Phone", "Continue with Email", "Continue with Google", "Continue with QomaRix"; language button; link to register or login; terms and privacy links. `[C]`
- **Web layout `[I]`:** Desktop shows brand panel on the left and sign-in choices on the right. Mobile shows a single centered column.
- **States:** provider loading, cancelled sign-in, provider error, no internet, existing session redirect. `[C auth errors; presentation I]`
- **Unconfirmed `[U]`:** tagline, artwork, whether guest browsing exists.

#### S-03. Login / Register — `/login`, `/register` `[C]`

- **Purpose:** Authenticate with phone, email, Google, or QomaRix; create a new account.
- **Confirmed fields and copy:** phone number (Bangladesh only, with a clear country hint), email, password, name hint for new accounts ("New account: tell us your name"), login/register switch, agreement text, Google and QomaRix options. `[C]`
- **Confirmed errors:** no account with this number, email not registered, phone or email already in use, invalid email, login failed, no internet, background sync failed after login. `[C]`
- **Web layout `[I]`:** Use one auth page with Phone, Email, and Social methods. Phone leads to OTP. Email has Login and Register modes.
- **States:** idle, submitting, OTP required, 2FA required, verification required, success, error. `[C flow; presentation I]`
- **Unconfirmed `[U]`:** password rules, exact field order, default country code display, whether registration is a separate route.

#### S-04. OTP Verification — `/verify-otp` `[C]`

- **Purpose:** Verify a phone number or code sent to phone.
- **Confirmed fields and copy:** OTP code, code sent to a masked target, Verify, Resend with countdown, resend success. `[C]`
- **Confirmed states:** wrong code, expired code, too many attempts, too many requests, send failed, resend wait. `[C]`
- **Web layout `[I]`:** One code input group, resend timer, "Change number" link, verify button.
- **Unconfirmed `[U]`:** code length, expiry time, lockout duration, whether "log in quickly without a code" means a PIN or biometric opt-in. `[C string exists; meaning I]`

#### S-05. Forgot / Reset Password — `/forgot-password`, `/reset-password` `[C]`

- **Purpose:** Request a reset link and set a new password.
- **Confirmed fields and copy:** email, "Send reset link", "Password reset link has been sent to your email", unregistered email error, send failure. `[C]`
- **Reset step `[I]`:** New password, confirm password, submit, success, expired or invalid link.
- **Web layout `[I]`:** Simple centered card.
- **Unconfirmed `[U]`:** link expiry, password rules, whether reset opens in browser or app.

#### S-06. Set Password, Change Password, Update Email — `/settings/password`, `/settings/email` `[C]`

- **Purpose:** Manage email/password credentials.
- **Change password fields:** current password, new password, confirm password; Google-only accounts see an informational note. `[C labels via keys; confirm field I]`
- **Set password:** available to accounts created with another provider; new password and confirmation. `[C]`
- **Update email fields:** new email, current email, verification code or link, "Send Verification Link"; errors for same email and email in use. `[C]`
- **States:** loading, saving, success, wrong current password, same email, already used, code sent, verification pending, failure. `[C]`
- **Unconfirmed `[U]`:** password strength rules, whether email change requires 2FA.

#### S-07. Login & Security / Two-Factor — `/login-security`, `/login-security/2fa` `[C]`

- **Purpose:** Show linked sign-in methods and protect the account.
- **Confirmed sections:** sign-in methods linked (phone, email, Google, QomaRix), add phone, add email, change password, update email, two-factor status, enable/disable 2FA, setup, verify, backup codes, use a backup code, "New backup codes", backup code example. `[C]`
- **Two-factor flow `[C]`:** setup screen, verify code, enable, show backup codes, copy codes, disable with code. Login step asks for an authenticator code or a backup code.
- **Web layout `[I]`:** Security overview card list; 2FA setup uses a stepper: scan key, verify code, save backup codes.
- **States:** 2FA already on, 2FA required, invalid code, backup codes copied, disable failed, linked method already exists. `[C]`
- **Unconfirmed `[U]`:** QR code versus manual secret key, number of backup codes, re-auth rules.

#### S-08. PIN Lock and PIN Setup — `/lock`, `/pin-setup` `[C]`

- **Purpose:** Local app lock. Uses a 4-digit PIN and optional biometrics.
- **Confirmed fields and copy:** "Create a 4-digit PIN", "Create a new 4-digit PIN", current PIN, confirm PIN, PINs do not match, current PIN incorrect, verifying, PIN protection on/off, biometric protection on/off, security verification note. `[C]`
- **States:** first setup, confirm, verify, wrong PIN, mismatch, saving, save problem, success, biometric prompt, fallback. `[C]`
- **Web layout `[I]`:** Centered 4-cell PIN input. PIN setup appears in Security settings and after the user enables the lock. Forgot-PIN link sends the user back to password login. Biometrics use WebAuthn where available, with a password fallback.
- **Unconfirmed `[U]`:** attempt limit, lockout, auto-lock timeout, whether biometrics replace or supplement the PIN. Client-side web PIN is a screen lock, not server security. `[I risk note]`

#### S-09. Account Blocked and Deletion Pending — `/blocked`, `/deletion-pending` `[C]`

- **Purpose:** Stop access when the account is locked or scheduled for deletion.
- **Blocked screen copy:** account blocked, blocked reason, account locked, locked minutes, support contact, logout. `[C labels]`
- **Deletion pending copy:** pending title, days left, info, "Restore Account", restore confirm, restore success, restore failed, cannot log in after final deletion. `[C labels]`
- **Web layout `[I]`:** Full-page status screen. Restore keeps the account and returns to Home.
- **Unconfirmed `[U]`:** lock durations, exact 30-day grace flow, whether restore needs 2FA.

#### S-10. Maintenance and Force Update — `/maintenance`, `/force-update` `[C]`

- **Purpose:** Block or limit use during maintenance or an old app version.
- **Maintenance copy:** title, message, thanks; server flag `maintenance_active`. `[C]`
- **Force update copy:** title, message, Update Now, update URL, download progress, downloaded message, "Cannot read version"; server version config. `[C]`
- **Web layout `[I]`:** Full-page overlay. Maintenance shows a refresh action. Force update shows a reload action for a web deploy.
- **Unconfirmed `[U]`:** whether non-forced updates exist, platform store URLs for web.

#### S-11. QomaRix Connect — `/qamarix-connect` `[C]`

- **Purpose:** Connect or link a QomaRix account. Exact product purpose is not fully recovered. `[U]`
- **Confirmed pieces:** screen, connect status, connect response, callback scheme `aybayapp://qamarix-callback`, QomaRix OAuth sign-in, linked sign-in method. `[C]`
- **Web layout `[I]`:** Status card with connected account, Connect or Disconnect button, and an explanation panel. Opening the provider uses a browser popup or redirect.
- **States:** idle, waiting for browser, connected, cancelled, invalid response, failed, already linked. `[C response/error states; UX I]`

### B. Core shell and money records

#### S-12. Home Dashboard — `/` `[C]`

- **Purpose:** Show the current month at a glance, quick actions, and recent transactions.
- **Confirmed components:** Total Balance, Total Income, Total Expense; month picker; date filter; transaction list with receipt tile; Quick Entries horizontal list; entry suggestion card (accept or dismiss); last-month summary box; carry-forward box; budget progress; live chat banner; menu and app bar actions (stars, bell, sync badge, privacy); Add Transaction; notification permission card; ads. `[C components; arrangement I]`
- **Web layout `[I]`:** Desktop uses a wide summary row, then two columns: activity and suggestions on the left, quick entries, budget, and live banner on the right. Recent transactions appear as a table on desktop and cards on mobile. Mobile stacks: balance summary, quick entries, suggestion card, budget, carry-forward, recent transactions.
- **Actions:** pick month, filter by type/category/wallet/date, open a transaction, add or edit a transaction, open Quick Entries, accept or dismiss a suggestion, open budget detail, open live support, toggle privacy. `[C actions; filter fields I]`
- **States:** skeleton loading, no transactions, privacy values masked, sync pending or offline, sync problem, budget exceeded, no budget, daily limit reached (10), premium banner/interstitial ads. `[C]`
- **Unconfirmed `[U]`:** exact card order, which totals are always visible, greeting text, whether transfer or carry-forward entries appear in the main list.

#### S-13. Add / Edit Transaction — `/transactions/new`, `/transactions/:id/edit` `[C]`

- **Purpose:** Record or change an income or expense entry.
- **Confirmed fields and actions:** type Income or Expense; amount with calculator keypad; wallet; category and optional sub-category; date; note; receipt/photo from camera or gallery with remove option; auto category guess from description; save; Copy entry; delete. `[C]`
- **Auto category:** suggest a category from the text, based on past entries. Show it as a suggestion, not a silent choice. `[C feature; UI I]`
- **Receipts:** image picker and cropper exist; receipts queue offline and upload later ("PendingReceipt", "receipt_upload_pending"). `[C]`
- **Web layout `[I]`:** Mobile uses a full-screen scroll with keypad. Desktop uses a two-column form: fields on the left, amount/keypad and save summary on the right.
- **States:** adding, editing, saving, validation (missing amount, wallet, or category), auto-category suggestion, receipt pending/uploading/failed/too large/permission denied/removed, offline save with pending sync, daily limit reached, save error, delete confirm. `[C states; grouping I]`
- **Unconfirmed `[U]`:** required fields, date default, calculator operators, whether wallet may be empty ("No wallet" exists), where Copy entry lives, daily limit reset time.

#### S-14. Transaction Detail and Receipt Viewer — `/transactions/:id` `[C parts]`

- **Purpose:** Read one entry, view its receipt, and reach edit/delete/copy actions.
- **Confirmed pieces:** receipt tile and viewer, "View receipt", save to gallery, receipt load failure, remove photo confirm, edit/delete transaction, copy entry. `[C]`
- **Web layout `[I]`:** A row opens a detail panel. On desktop it is a right-side panel or dialog. On mobile it is a bottom sheet. The receipt opens a full-screen image viewer.
- **States:** no receipt, loading image, missing file, deleted entry, trash moved. `[I]`
- **Unconfirmed `[U]`:** whether the app has a separate read-only detail screen or goes directly to edit.

#### S-15. Transaction Trash — `/transactions/trash` `[C]`

- **Purpose:** Recover or permanently delete deleted transactions.
- **Confirmed pieces:** trash screen, 30-day retention, days left and last-day copy, trash note, restore, restore selected, restore all, permanent delete confirm, empty hint, load problem, restore failure. `[C]`
- **Web layout `[I]`:** Table or card list with checkbox selection, "Restore" and "Delete forever" actions, and a retention notice.
- **States:** empty, items with days left, last day, selected items, restore in progress, permanent delete confirm, restore failed. `[C]`
- **Unconfirmed `[U]`:** exact auto-purge schedule and whether restored entries keep original dates.

#### S-16. Multi-Account (Books) — `/accounts` `[C]`

- **Purpose:** Keep separate books and switch the active book.
- **Confirmed pieces:** account list, current account, switch, add, edit, delete, reorder, saved account order, "Personal Account", account ID, server sync. `[C]`
- **Fields `[I]`:** book name; optional label or description; current marker.
- **Web layout `[I]`:** Account cards with drag handles for order. The top-bar switcher opens a quick menu. Add/edit uses a dialog.
- **States:** loading, switching, reorder saving, save error, delete confirm, loading error. `[C errors; UX I]`
- **Unconfirmed `[U]`:** whether every feature is isolated per book, account limits, exact account fields.

#### S-17. Wallets — `/wallets` `[C]`

- **Purpose:** Manage money sources and their balances.
- **Confirmed fields and pieces:** wallet list with color cards, total balance, wallet name, balance, "Previous balance (optional)", color picker, default wallet, add/subtract money, "New Wallet", delete confirm, duplicate-name check, balance history, transfer entry. `[C]`
- **Web layout `[I]`:** Summary header, wallet card grid on desktop and list on mobile. Add/edit opens a form with name, balance, previous balance, color, and default toggle.
- **States:** no wallets ("Click the + button below to add a wallet"), duplicate name, invalid balance, save error, delete confirm/error, default-wallet error, insufficient balance, duplicate wallet cleanup message. `[C]`
- **Unconfirmed `[U]`:** wallet types or icons, whether previous balance is only for migration, exact effect of default wallet.

#### S-18. Wallet Balance History and Transfer — `/wallets/:id/history` `[C]`

- **Purpose:** Show how a wallet balance changed and move money between wallets.
- **History pieces:** balance history screen, entries such as Balance Added, Balance Edited, Transfer Sent, Transfer Received, previous balance, current balance, empty state, history tooltip. `[C]`
- **Transfer fields `[C]`:** from wallet, to wallet, amount; optional note and date are inferred. `[I]`
- **Transfer states:** fewer than two wallets ("At least 2 wallets are required to transfer"), same wallet selected, insufficient balance, saving, success, error. `[C]`
- **Web layout `[I]`:** History is a vertical timeline or table. Transfer is a modal with From, To, Amount and a balance preview.
- **Unconfirmed `[U]`:** whether transfers can be edited or deleted from history, whether transfers count in income/expense totals.

#### S-19. Categories and Sub-categories — `/categories` `[C]`

- **Purpose:** Manage the category tree used by transactions, budgets, and reports.
- **Confirmed fields and actions:** Category Name, type Income/Expense/Both, search ("Search category..."), category count, add, edit, delete, reorder, add sub-category, edit sub-category, move sub-category under another category, make sub-category main, reorder error, duplicate name, sub-category limit, sub-categories kept when parent is deleted, delete confirm, Category Custom Report shortcut. `[C]`
- **Web layout `[I]`:** Desktop shows two columns or a tree: main categories with nested sub-categories and drag handles. Mobile shows tabs for Expense and Income, with expandable rows. Category form is a dialog.
- **States:** loading, empty, search no results, duplicate name, limit reached, reorder error, delete confirm/error, load error. `[C]`
- **Unconfirmed `[U]`:** whether categories have an icon or color, meaning of "Both", whether the limit of 30 is per parent or total, how sub-categories are reordered.

#### S-20. Budgets — `/budgets` `[C]`

- **Purpose:** Set spending limits and watch progress for the month.
- **Confirmed pieces:** month picker, Total Budget, Total remaining, monthly percentage bar, budget cards with progress, "Within limit", "Over limit", "Budget Exceeded!", over-by amount, empty "No Budget" state, add/edit/delete, home progress card. `[C]`
- **Budget form fields:** Budget Name; amount or percentage; type Fixed or Percentage (%); Every month or One month; month income note; percentage cannot exceed 100; month override; "Add every month"; one-month ended box with keep or delete choices. `[C fields and copy; layout I]`
- **Web layout `[I]`:** Header with month picker and totals. Budget cards in a responsive grid, each with a progress bar, spent, remaining, and menu. Form opens in a modal. Ended budget shows an inline notice box.
- **States:** loading, no budgets, within limit, over limit, exceeded alert, one-month ended, month override, percentage over 100, save error, delete error. `[C]`
- **Unconfirmed `[U]`:** whether a budget links to a category or wallet, how percentage budgets recalculate with income, exact month-override UI, rollover rules.

#### S-21. Savings Goals — `/savings`, `/savings/:id` `[C]`

- **Purpose:** Track savings goals and deposits toward them.
- **Confirmed pieces:** Savings screen, total saved, total target, ongoing and completed sections, add/edit/delete goal, "No savings category", "No ongoing savings category", "No completed savings category", Goal Achieved, detail screen, Savings transaction add/edit/delete, "No Saving Selected". `[C]`
- **Fields `[I mostly]`:** goal name, target amount, saved amount, optional note or color; saving transaction with amount, date, note. `[C goal and transaction concepts; exact fields U]`
- **Web layout `[I]`:** Summary header with total saved and total target. Goal cards show progress bars, grouped into Ongoing and Completed. Detail page shows the goal summary and a deposit history list with Add, Edit, and Delete.
- **States:** loading, no goals, no ongoing or completed goals, goal achieved, goal not found, add/edit/delete failures, load failure. `[C]`
- **Unconfirmed `[U]`:** goal fields, deadline, withdrawal support, what `equal_amounts` computes, delete confirm copy.

#### S-22. Recurring Transactions — `/recurring` `[C]`

- **Purpose:** Define templates that add transactions on a schedule.
- **Confirmed pieces:** Recurring screen, add bottom sheet, edit/manage screen, empty hint, pause, resume, delete confirm, daily/weekly/monthly/yearly frequencies, "Every day at", "Every month on", "Every year on", finite and infinite schedules, auto-add hint. `[C]`
- **Fields `[C concepts; grouping I]`:** type Income or Expense, amount, wallet, category, note, frequency, start date, time, end condition.
- **Web layout `[I]`:** List of rule cards showing next run, amount, frequency, and Pause/Resume menu. Add/edit opens a form with a frequency selector and schedule preview.
- **States:** empty, active, paused, delete confirm, save error, next-run date, paused badge. `[C active/paused concepts; UI I]`
- **Web implication `[I]`:** A browser cannot reliably add entries while closed. Use a server scheduler or run catch-up on next login. The app has catch-up strings, but its exact rule is not recovered. `[U]`
- **Unconfirmed `[U]`:** missed-run handling, exact end-condition UI, whether the transaction is added at local midnight or at a set time.

#### S-23. Quick Entries — `/quick-entries` `[C]`

- **Purpose:** Save common transactions for one-tap reuse.
- **Confirmed pieces:** Quick Entries horizontal list on Home, manage screen, "No Quick Entries", "Make a quick entry", suggestion card after a saved transaction ("Make it a quick entry and next time it is one tap"; yes, done), one-tap execute, quick-entry balance label, sync API. `[C]`
- **Fields `[I]`:** template type, amount, wallet, category, note, and short label. **Actions `[I]`:** execute, edit, delete.
- **Web layout `[I]`:** Home shows a horizontal chip row. Manage page is a card grid. Clicking a chip opens a short confirmation with the filled amount and Save.
- **States:** empty, suggestion shown, saved, execution error, offline pending, daily limit or premium gate. `[C empty/suggestion/sync; rest I]`
- **Unconfirmed `[U]`:** exact template fields, whether one tap saves immediately, manage actions and limits.

#### S-24. Tasks — `/tasks` `[C]`

- **Purpose:** Keep tasks and reminders.
- **Confirmed fields and actions:** task name, description ("Write task..."), New task, complete toggle, Ongoing and Completed sections, copy, edit, delete, Add Reminder, reminder types once/daily/weekly/monthly/yearly, reminder time, reminder permission warning, reminder notification, reminder SMS dialog, empty states. `[C]`
- **Web layout `[I]`:** Task list with checkbox, title, reminder chip, and overflow menu. Add/edit opens a panel. Repeat picker shows once, daily, weekly, monthly, yearly with time. Completed tasks collapse into their own section.
- **States:** no ongoing tasks, no completed tasks, empty name, permission denied, saving, delete confirm, sync pending, reminder fired. `[C]`
- **Web implication `[I]`:** Web push or email can replace local Android alarms. Ask permission in context.
- **Unconfirmed `[U]`:** whether a task can have a one-off date, whether task SMS reminders use Pabodibo credits or contacts, copy semantics (duplicate task).

#### S-25. Notes List — `/notes` `[C]`

- **Purpose:** Browse and find notes and checklists.
- **Confirmed pieces:** grid/list view toggle, search notes, label filter, color, copy, delete, multi-select delete, recycle bin, export, import, empty state, errors. `[C]`
- **Web layout `[I]`:** Desktop: label sidebar plus note grid. Mobile: search bar, view toggle, chip filters, card grid. Cards show title, snippet, label chip, color, checklist progress. Toolbar has New Note, Export, Import, Labels, Recycle Bin.
- **States:** loading, empty, search no results, selection mode, delete confirm, export/import success or failure, sync pending. `[C]`
- **Unconfirmed `[U]`:** sort options, pin or archive (no evidence found), export file format, import conflict rules.

#### S-26. Note Editor, Labels, Recycle Bin — `/notes/:id`, `/notes/labels`, `/notes/trash` `[C]`

- **Note editor fields:** title, body text, checklist items (add, write "Write checklist item...", check, delete), color, label. `[C]`
- **Labels:** label list, New Label, Label name, delete label, delete label with notes (untag) confirmation. `[C]`
- **Recycle bin:** deleted notes list, restore, restore all, permanently delete, delete all, empty, 30-day retention. `[C summary; exact purge timing I]`
- **Web layout `[I]`:** Editor is a centered page on desktop and full-screen on mobile. Color and label use small pickers. Lists use a two-column master-detail on desktop.
- **States:** new, editing, unsaved changes, saving, save error, copy success, empty bin, restore success, permanent delete confirm. `[C actions; editing states I]`
- **Unconfirmed `[U]`:** rich text, checklists in grid preview, exact import/export behavior, auto-delete timing.

### C. Organize and Pabodibo

#### S-27. Pabodibo Home (Dues) — `/dues` `[C]`

- **Purpose:** Show money to give and money to receive, grouped by person.
- **Confirmed pieces:** person home, search by name or phone, person list, totals (To Give, To Receive, Current Due, Previous Due, Settled), empty states ("No persons found", "No one owes you and you owe no one right now"), add person, first-person tutorial, person reports, invoices, trash, share inbox, daily limit (2 free entries), home widget, share icon. `[C]`
- **Web layout `[I]`:** Top summary cards for To Give and To Receive. Search box and Add Person button. Person list shows avatar, name, phone, balance, and share state. Desktop can show the selected ledger beside the list.
- **States:** loading, no persons, all settled, first-run tutorial, daily limit reached, sync error, pending share badge, share notifications. `[C]`
- **Unconfirmed `[U]`:** exact summary cards, sort and filter choices, whether totals include settled items.

#### S-28. Person Form and Person Ledger — `/dues/person/new`, `/dues/person/:id` `[C]`

- **Person form fields:** name, phone number (optional), email (optional, used for sharing), photo, pick from contacts. `[C labels via strings; required/optional grouping I]`
- **Confirmed ledger pieces:** person details, balance cards, running balance chip, ledger header, rows, total, add entry, edit/delete entry, send reminder SMS, WhatsApp message, share ledger, export or invoice, delete person confirm, tutorial body. `[C]`
- **Web layout `[I]`:** Person header with total and actions. Ledger is a timeline or table with date, type (Given/Received), amount, note, wallet tag, and running balance. Desktop places the ledger in the right pane. Add Entry stays fixed at the bottom on mobile.
- **States:** no entries yet, loading, person not found, person missing, delete confirm, load error, settled ledger, share waiting. `[C]`
- **Unconfirmed `[U]`:** exact person fields, what Settle changes, reminder rules (phone only or linked account), filter options, whether the ledger can be edited after a share.

#### S-29. Dues Entry, Success, Invoice, Trash — `/dues/person/:id/entry/new`, `/dues/trash` `[C]`

- **Entry fields `[C concepts; grouping I]`:** To Give or To Receive, amount with keypad, person, date, note, photo (optional), linked wallet, SMS reminder toggle and template, automatic SMS option.
- **Confirmed pieces:** add transaction detail screen, balance card, wallet moves, income link, success screen, person invoice view, trash screen, delete confirm ("This entry will be moved to trash. Continue?"), daily limit. `[C]`
- **Success screen `[I]`:** Shows the saved amount, new person balance, and actions for another entry, share, or reminder.
- **Invoice view `[I]`:** Preview of the person statement using Invoice Settings; actions to download or share PDF.
- **States:** saving, new entry, edit entry, daily limit reached, insufficient wallet balance, internet required ("Internet is required to add a new entry"), save failure, SMS failure or partial success, trash empty. `[C]`
- **Unconfirmed `[U]`:** exact fields, whether wallet linking is a toggle, settle flow, trash retention, invoice content.

#### S-30. Dues Sharing — `/dues/sharing` `[C]`

- **Purpose:** Share a person's ledger with another Ay Bay user and agree on entries.
- **Confirmed flow and copy:** link a person to an account by phone or email; send a share request; share all or selected entries; other user accepts or declines per row, or uses accept all/decline all; both sides can propose a new, edited, or deleted entry; proposals need acceptance; withdraw; end share; unlink or relink; history; share inbox. `[C]`
- **States:** empty inbox, request sent, waiting, accepted, declined, withdrawn, ended, linked, already sharing, proposal pending, needs update, person missing, limit reached, network error, request gone, entry deleted. `[C]`
- **Web layout `[I]`:** Three tabs: Shared with me, Sent by me, History. Request detail lists rows with status chips and Accept/Decline actions. Share setup is a dialog from the person ledger.
- **Unconfirmed `[U]`:** who owns the person record, merge rules, visibility of private entries, share entry limits, how live updates reach the other user (WebSocket likely). `[C WebSocket endpoint exists]`

#### S-31. Dues SMS Reminders and Templates — `/dues/sms-templates`, `/dues/sms-templates/new` `[C]`

- **Purpose:** Send payment reminders by SMS or WhatsApp and manage message templates.
- **Confirmed reminder pieces:** Send Reminder SMS, Send SMS, SMS Preview, template selector, SMS credit balance, "Sending automatically needs SMS credit", "Send SMS Automatically", "Send an SMS a day before", "Always keep SMS toggle on", "SMS on by default for new entries", WhatsApp message and WhatsApp text. `[C]`
- **Template settings:** default template option, Change SMS Template, Organization Name in SMS and organization toggle, customer greeting toggle, given, received, and due toggles, reminder section, transaction section, token hint, Live Preview, credit estimate. `[C]`
- **Create template:** write reminder and transaction text, toggles, live preview, submit for review; My Submissions list with Pending, Approved, Rejected and admin note; submit success and failure. `[C]`
- **Web layout `[I]`:** Reminder compose is a dialog from the ledger with template select, preview, and Send SMS / Send WhatsApp buttons. Templates page lists default and own templates. Create page shows form on the left and preview on the right.
- **States:** no credit, SMS unavailable, sent, partial success, send failed, no phone number, required field missing, submit failed, no submissions. `[C]`
- **Unconfirmed `[U]`:** full token list, credit cost per SMS, SMS gateway, whether device SMS is still used, whether WhatsApp opens a prefilled chat or sends automatically.

### D. Reports and insight

#### S-32. Reports — `/reports` `[C]`

- **Purpose:** Build and download income, expense, and category reports.
- **Confirmed report types and pieces:** Monthly Report, By Year, Custom date range, Income Expense Report, Detailed report, Category Report, Category Custom Report, Category Ratio, Monthly Trend (Last 5 Months), Report Entry Order (Income first then expense), Report Sample, Report Customize, Create PDF, Download Report, Download Category Report, server PDF jobs. `[C]`
- **Fields and actions:** period type; month, year, or from/to dates; transaction types to include ("both" option); category selection sheet; entry order; sample preview; generate; download; open or share PDF. `[C pieces; control layout I]`
- **Web layout `[I]`:** Desktop: filter and options panel on the left, live sample or summary on the right. Mobile: stacked form, then Preview, then Download. Disable Generate when the range is invalid or empty.
- **States:** loading, no transactions in range, invalid range, generating (server job), ready, download progress, open failed, generation error. `[C]`
- **Unconfirmed `[U]`:** exact report type list, whether preview is full or partial, job polling, PDF page design, file naming.

#### S-33. Income Expense Graph — `/graph` `[C]`

- **Purpose:** Visual comparison of income and expense.
- **Confirmed pieces:** GraphScreen, "Income Expense Graph", "View Graph", graph controller, graph URL. `[C]`
- **Web layout `[I]`:** A bar or line chart with income and expense series, legend, period selector (month or year), and total labels. Empty state when no data exists.
- **Unconfirmed `[U]`:** chart type, periods, grouping (day, month), whether category breakdown appears here.

#### S-34. Year at a Glance — `/year-glance` `[C]`

- **Purpose:** Compare all months of one year.
- **Confirmed pieces:** YearGlanceScreen, "At a glance", year selection. `[C screen and copy]`
- **Web layout `[I]`:** Year picker at top. A 12-month grid shows income, expense, and net for each month; month cells open that month on Home or in Reports. Annual totals sit above the grid.
- **States:** loading, no data, error, month drill-down. `[I]`
- **Unconfirmed `[U]`:** actual chart or table design, whether cells are a heatmap, exact fields.

#### S-35. My Activity — `/activity` `[C]`

- **Purpose:** Show usage over a month.
- **Confirmed pieces:** activity usage screen, usage calendar, days count, month data, counters for transactions, wallets, categories, budgets, savings, dues, notes, tasks, recurring, quick entries, and accounts; empty message. `[C]`
- **Web layout `[I]`:** Month selector, calendar with activity shading, then a counter grid by feature. Desktop uses a two-column layout with calendar and counters.
- **States:** loading, empty month, error. `[I]`
- **Unconfirmed `[U]`:** what counts as an active day, whether counts are totals or unique days, month range.

#### S-36. Notifications — `/notifications`, `/notifications/:id` `[C]`

- **Purpose:** Read app messages, reminders, and account notices.
- **Confirmed pieces:** notification list and detail, unread count, mark all viewed, clear all, delete, no title/body fallbacks, permission warning card with Enable button, notification permission prompt, push opened route, empty state. `[C]`
- **Web layout `[I]`:** Bell opens a panel on desktop or a full page on mobile. Rows have icon, title, snippet, time, and unread dot. Detail page shows full body and an Open action for deep-linked content.
- **States:** loading, empty, unread/read, permission not granted, delete failed, mark-all failed, push not supported. `[C errors; browser permission I]`
- **Unconfirmed `[U]`:** notification categories, deep-link targets, whether push replaces or adds to local reminders.

#### S-37. Profile — `/profile` `[C]`

- **Purpose:** Manage personal details and profile picture.
- **Confirmed fields and copy:** profile image, profile picture, name, phone number, email, public ID, profession, district, birthday, profile completion percent, profile updated, image updated or deleted, errors. `[C]`
- **Actions:** edit fields, upload and crop photo, delete photo, copy email or phone, copy public ID (inferred), save. `[C copy/update actions; specific copy buttons I]`
- **Web layout `[I]`:** Profile card with avatar and completion ring, then a form grid. Phone and email rows show linked status and lead to verification when changed.
- **States:** loading, save in progress, success, load error, field error, image upload or delete error, incomplete profile. `[C]`
- **Unconfirmed `[U]`:** full field list, which fields are required, list sources for profession, district, and birthday, whether the public ID can be edited.

### E. Settings, account, and extras

#### S-38. Settings — `/settings` `[C]`

- **Purpose:** Central hub for preferences, security, money rules, and support.
- **Confirmed destinations and controls:** Account Settings; Login & security; PIN Protection; Biometric Protection; Privacy Mode; Devices; Language; Currency and Custom Currency Symbol; Theme (Light, Dark, System); App Bar Theme; Notification settings; Organization Name in SMS; Carry-forward and carry-forward category; Carry-forward Log; Dues in income and expense; Invoice Settings; SMS Templates; More Settings; Tamkin Fund card; Help; Logout; Delete Account. `[C items; grouping and placement I]`
- **Web layout `[I]`:** Desktop: settings navigation on the left and the active panel on the right. Mobile: grouped card list with sub-pages. Groups: Account, Security, Preferences, Money rules, Documents, Support, Danger zone.
- **Tamkin Fund card:** shows fund name, target, collected, note, numbers, and Donate action. `[C card and copy]`
- **States:** loading, load failed, save failed, saving toggle, confirm logout, permission prompts, no themes available, special theme active. `[C]`
- **Unconfirmed `[U]`:** exact menu grouping, full contents of More Settings, whether Tamkin donation opens a payment link or an external page.

#### S-39. Account Settings and Delete Account — `/settings/account`, `/settings/delete` `[C]`

- **Purpose:** Review account identity, sign-in methods, and account deletion.
- **Confirmed pieces:** Account Settings; sign-in methods linked; email and phone management; set or change password; 2FA; logout; Delete Account with three confirmation checks, confirm text, scheduled deletion, success, error, 30-day grace and restore. `[C]`
- **Web layout `[I]`:** Identity summary at top, then sign-in methods and security rows. Delete Account is a separate danger section that opens a confirmation page with explicit checks.
- **Delete flow states:** warning, checks incomplete, submitting, scheduled (with days left), failure, restore available. `[C]`
- **Unconfirmed `[U]`:** exact text of the three checks, whether deletion cancels active subscriptions, data export before delete.

#### S-40. Devices — `/settings/devices` `[C]`

- **Purpose:** See signed-in devices and remove access.
- **Confirmed fields and actions:** device list, device name, model, unique ID, active or deactivated, current device, Delete device, Delete all other devices, confirm dialogs, deactivated notice. `[C]`
- **Web layout `[I]`:** Table or card list with Current badge, device details, last-seen if available, and a per-row menu. Delete All Others sits above the list.
- **States:** loading, no devices, no other devices, cannot remove current device (inferred), confirm, success, error. `[C no devices/no others; rest I]`
- **Unconfirmed `[U]`:** last-active display, session timeout, maximum devices.

#### S-41. Language, Currency, and Theme — `/settings/language`, `/settings/currency`, `/settings/appearance` `[C]`

- **Language:** Bangla, English, Chinese; current selection; apply and reload; change failure. `[C]`
- **Currency:** searchable list ("Search country or currency..."), Select Currency, Selected Currency, Currency Change, default Taka symbol, Currency Symbol, custom symbol toggle and field, save/load errors. `[C]`
- **Theme:** Light, Dark, System, Dark Mode toggle, theme toggle button. `[C]`
- **Web layout `[I]`:** Language and theme as radio rows. Currency as a searchable select with symbol preview. Changes apply at once and persist to the account.
- **States:** loading, saving, success, change failed, no currency found, invalid custom symbol. `[C errors; validation I]`
- **Unconfirmed `[U]`:** full currency list, whether currency is per book, whether language can differ per device.

#### S-42. App Bar Theme — `/settings/appbar-theme` `[C]`

- **Purpose:** Pick a server-provided look for the app bar.
- **Confirmed pieces:** App Bar Theme screen, theme list, preview/meta box, "Special Theme Active", "No Themes Available", server API. `[C]`
- **Web layout `[I]`:** Grid of theme previews with the active one marked. Apply or buy/activate if premium-gated.
- **States:** loading, empty, active special theme, select, save/load error. `[C]`
- **Unconfirmed `[U]`:** theme fields, pricing or premium rules, how themes map to CSS.

#### S-43. Carry-Forward and Dues Income Link — `/settings/carry-forward`, `/settings/dues-income-link` `[C]`

- **Purpose:** Move last month's remaining balance forward and control how dues affect income and expense.
- **Carry-forward pieces:** toggle, category setting, "Last month's remaining balance", "No carry-forward balance", "Remaining balance as income", carry-forward log, recalculated message, setting subtitle, needs-carry message. `[C]`
- **Dues income link pieces:** "Dues in income and expense", linked wallet or account notes, on and off notes, remove-link note, income link log, setting toggle. `[C]`
- **Web layout `[I]`:** Two setting pages with a toggle, a category or wallet picker when enabled, and a link to the log table. Show the current month's computed carry amount before save.
- **States:** disabled, enabled, no carry balance, needs carry, recalculating, success, save error, empty log. `[C recalc/carry; rest I]`
- **Unconfirmed `[U]`:** exact carry-forward formula, category behavior, what counts as linked income or expense, log fields.

#### S-44. Invoice Settings and Invoice View — `/invoices/settings`, `/invoices/transaction/:id`, `/invoices/person/:id` `[C]`

- **Purpose:** Brand invoices and reports, then view or download them.
- **Confirmed invoice settings fields:** Company Name, Company Subtitle, Company Address, Company Phone, Company Email, Company Logo, Authorized Person Name, Authorized Person Designation, Signature. `[C data field names]`
- **Confirmed actions:** upload and crop logo, upload signature, delete signature with confirm, PNG-only signature rule, upload errors, loading settings, save, saved toast. `[C]`
- **Invoice views:** TransactionInvoiceViewScreen and PersonInvoiceViewScreen, PDF generation and server PDF jobs. `[C]`
- **Web layout `[I]`:** Settings form with logo and signature previews. Invoice view shows a paper-like preview with Download PDF, Print, and Share. Mobile stacks fields.
- **States:** loading, uploading logo or signature, invalid format, upload failed, unsaved changes, saving, preview loading, PDF job pending/ready/failed. `[C upload/job states; preview flow I]`
- **Unconfirmed `[U]`:** optional versus required fields, invoice numbering, tax or line items, whether branding applies to Pabodibo only or all reports.

#### S-45. Stars — `/stars`, `/stars/history` `[C]`

- **Purpose:** Earn stars and exchange them for Premium days or ad credit.
- **Confirmed pieces and copy:** Stars screen, star history, points chip, points earned, daily stars, "Open the app every day and get 10 stars", "Open it every day: about 300 stars a month", "Stars never expire, unused stars stay saved", "How stars work", "How to get stars", "Welcome bonus", "More rewards coming", "Get Premium with stars", "Advertise with your stars", "Stars returned", redeem labels, trial redemption. `[C]`
- **Rules from the earlier analysis:** daily open gives 10 stars; welcome, phone, and profile bonuses exist; 100 stars equals 1 Premium day with a minimum of 7 days or 700 stars; 100 stars equals ৳10 ad credit with a minimum of 600 stars. Verify these rules with the server before launch. `[C static; server check U]`
- **Web layout `[I]`:** Balance header with "How stars work" link. Earn cards, then Redeem cards with progress toward the minimum. History page is a dated list of earn and redeem rows.
- **States:** loading, balance shown, reward available, reward already claimed today, not enough stars, redeem confirm, success, stars returned, redeem error. `[C concepts; presentation I]`
- **Unconfirmed `[U]`:** all bonus amounts and limits, redemption conversion, whether daily stars need a manual claim, whether stars work without login.

#### S-46. Premium and Family Plan — `/premium`, `/family` `[C]`

- **Purpose:** Sell Premium, show status, and manage a family subscription.
- **Premium pieces:** plan cards, plan titles (1 month, 3 month, 1 year, 10 year, one-time), plan tags (Best Offer, Economical, Popular, One Time), Buy Premium, Get Premium, Extend your plan, Active Premium Features, premium status and expiry, premium badge, free trial copy (Take 7-day free trial), trial ends in, trial ending today, trial ended, no charges during trial, trial stops after 7 days, trial only once per 6 months. `[C]`
- **Family pieces:** family management screen, plan types (1 year, 10 years, lifetime), seats label, empty seat, member and owner badges, member list, pending invites, invite by user, cancel invite, remove member, leave family plan, confirm dialogs, expiry label, "You are a member of the family plan of", "You don't have a family plan yet", errors. `[C]`
- **Web layout `[I]`:** Premium page: current status card, billing-period toggle, plan grid, feature list, and sticky CTA. Family page: owner sees seat count, member table, pending invites, and Invite; members see owner and Leave. Locked features open a shared Premium dialog instead of a dead end.
- **States:** no plan, trial active, trial ending, trial ended, premium active, expired, purchase pending, purchase cancelled, purchase failed, invalid plan, restore needed, family invite pending/accepted/declined, no plan, seats full. `[C states; purchase flow I]`
- **Web payment gap `[U]`:** The app uses Google Play Billing and server verification at `/purchases/verify-google-play`. A web app needs a different billing provider and a new server verification path. Do not assume Play Billing works on the web.
- **Unconfirmed `[U]`:** prices, currencies, family seat count, exact trial eligibility rule, plan duration details, restore-purchase UI.

#### S-47. My Ads — `/ads` `[C screen; purpose partly I]`

- **Purpose likely:** Let a user view ads they run through Qomarix and see basic results. `[I]`
- **Confirmed pieces and copy:** My Ads screen, Ad Analytics, Total Ads, Total clicks, Total views, View Analytics, ad start/end prefix, ad label, device ID, "Advertise with your halal business on our platform", "Our Advertisements", ads load failed. `[C]`
- **Web layout `[I]`:** Summary cards for total ads, views, and clicks; table of ads with label, status, start and end; analytics detail per ad; CTA to advertise with stars.
- **States:** loading, no ads, load failed, analytics empty. `[C load fail/empty concept; rest I]`
- **Unconfirmed `[U]`:** full purpose, ad formats, who can create ads, whether ad creation happens in the app or on a Qomarix site.

#### S-48. Live Support — `/support` `[C]`

- **Purpose:** Chat with Qora AI first, then a human agent, and get help.
- **Confirmed pieces and copy:** live chat screen, home banner, notification banner, greeting, composer hint, Qora thinking, typing suffix, listening, mic permission, file send, edit message, delete message, reactions, presence/live ping dot, new conversation, session ended, retry, offline outbox storage, "Could not start live chat", "Only single frame JPEGs supported" (image upload), "Only PNG format is allowed" (signature, separate flow). `[C]`
- **Web layout `[I]`:** Desktop: chat panel with conversation list. Mobile: full-page chat. Header shows Qora or agent name, presence dot, and typing state. Composer has text field, attach, and mic. Message menu has edit, delete, react, and copy.
- **States:** not logged in, starting conversation, Qora replying, agent joined, agent typing, sending, sent, failed with retry, offline queued, session ended (start new), upload failed, mic permission denied, empty history. `[C]`
- **Unconfirmed `[U]`:** conversation list layout, file limits, whether voice messages are recorded in browser, agent hours, transcript retention.

#### S-49. Community, Videos, and FAQ — `/community`, `/faq` `[C]`

- **Purpose:** Show community posts, tutorial videos, and common questions.
- **Confirmed pieces and copy:** Community Feed, Create Post, Add to your post, Add photo, Add video, Share thoughts, allowed topics, "What You Can and Cannot Post", Menu & Guidelines, Community Member badge, Like, Comment, Repost, reactions, More Videos, Tutorial Video Cards, FAQ, FAQ cache, problem loading FAQ, Play/Pause tutorial video. `[C]`
- **Source:** Community content and videos come from qomarix.com and are embedded in the app. `[C summary]`
- **Web layout `[I]`:** FAQ uses a searchable accordion list. Community and videos can be a native web view or an outbound link. If embedded, keep the Qomarix header and sign-in state clear to the user.
- **States:** loading, empty feed, video unavailable, FAQ load error, cached FAQ, not logged in, post submit error, content guidelines shown before first post. `[C]`
- **Unconfirmed `[U]`:** whether the app uses a native feed widget or a WebView, which exact qomarix.com routes load, video hosting, moderation rules.

#### S-50. Home Widgets Setup — `/settings/widgets` `[C]` (Android only)

- **Purpose:** Add Android home-screen widgets for income/expense and dues.
- **Confirmed pieces and copy:** Home Widget, Income Expense widget, Dues widget, Add Widget, "Add it from your phone's widget list", widget income, expense, balance, dues. `[C]`
- **Web treatment `[I]`:** Android widgets have no direct web equivalent. Drop this native flow from the first web build. If needed later, add PWA app shortcuts for Add Transaction, Add Dues Entry, and Reports.
- **States:** widget added, launcher does not support widgets, widget data stale until app syncs. `[I]`
- **Unconfirmed `[U]`:** widget sizes, update frequency, tap targets.

## 4. Open questions before design or build

1. **Tab layout:** Which screens are in bottom tabs 1 and 2? Tabs 3 to 5 are confirmed as Budget, Savings, and Task. `[U]`
2. **Billing on web:** The server verifies Google Play purchases. Which web payment provider will replace it? `[U]`
3. **Push and SMS:** Browser push replaces FCM client keys. Does the server send SMS, or does the app send from the device? `[U]`
4. **Offline model:** The app is local-first with Hive and a sync queue. Will the web app keep a local IndexedDB store and offline edits, or require network for writes? `[U]`
5. **Conflict rules:** Merge behavior for two devices or two shared dues users was not recovered. `[U]`
6. **Exact visuals:** Colors, spacing, icons, typography scale, and dark theme values were not recovered. Only fonts (Kohinoor, Material Icons, Iconsax) and assets are known. `[U]`
7. **Exact prices and limits:** Plan prices, family seat count, free limits reset time, and reward rules need server or product confirmation. `[U]`
8. **API shapes:** Endpoint paths and header names were recovered, but request and response JSON were not. `[U]`

## Handoff Context

- App: Ay Bay web app, based on Android XAPK v1.3.50.
- Source: static XAPK analysis; no emulator run and no live UI check.
- Platform: responsive web app for desktop and mobile browsers.
- Route: 01 Orchestrator; skill: vibe-prd; model: Claude Opus 5.5.
- Changed files: `docs/UI-BLUEPRINT.md` only.
- Decisions: use a responsive sidebar plus mobile bottom nav; keep real URLs for all screens; share one gate/state system; use `[C]`, `[I]`, `[U]` tags throughout.
- Open items: tab 1 and 2 mapping, web billing, push/SMS path, offline storage, sync conflicts, visual tokens, server JSON shapes.
- Next stage: visual direction and design tokens (profile 04), then technical design for auth, local storage, sync, and billing (profile 02).

