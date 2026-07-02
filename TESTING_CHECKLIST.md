# Advanced Session Management — Testing Checklist
## pwa v1.0 | Session fields: sessionId · sessionToken · loginAt · lastActivityAt · expiresAt

---

## 0. Pre-flight: Database Migration

- [ ] Open the **Users** Google Sheet
- [ ] Rename / re-order columns to match the new layout:

  | Col | Header         | Notes                          |
  |-----|----------------|--------------------------------|
  | A   | username       | unchanged                      |
  | B   | name           | unchanged                      |
  | C   | passwordHash   | unchanged                      |
  | D   | sessionId      | **NEW** — add blank column     |
  | E   | sessionToken   | was col D — shift right        |
  | F   | loginAt        | **NEW** — add blank column     |
  | G   | lastActivityAt | **NEW** — add blank column     |
  | H   | expiresAt      | **NEW** — add blank column     |
  | I   | resetToken     | was col E — shift right        |
  | J   | resetExpires   | was col F — shift right        |

- [ ] Save the sheet; confirm header row A1:J1 exactly matches the table above

---

## 1. Apps Script Deployment

- [ ] Open Extensions → Apps Script
- [ ] Paste the new `appscript_backend.gs` content (replace all)
- [ ] Click **Deploy → Manage deployments → Edit (pencil)**
- [ ] Bump version description (e.g. "v1.0 — advanced sessions") → **Deploy**
- [ ] Copy the new `/exec` URL and update `GAS_URL` in `js/backends/gas.backend.js`
- [ ] Test the URL directly in a browser:
  `<GAS_URL>?action=login&username=TEST_DOES_NOT_EXIST&password=x`
  Expected: `{"success":false,"message":"Account not found..."}`

---

## 2. Normal Login — Session Fields Populated

- [ ] Log in with a valid account
- [ ] Open Apps Script → Spreadsheet → Users sheet
- [ ] Confirm columns D–H are populated for that user:
  - D (sessionId)      — UUID string
  - E (sessionToken)   — UUID string
  - F (loginAt)        — ISO-8601 timestamp
  - G (lastActivityAt) — ISO-8601 timestamp (≈ same as loginAt)
  - H (expiresAt)      — ISO-8601 timestamp ~8 h in the future

---

## 3. Session ID Uniqueness

- [ ] Log out and log back in
- [ ] Confirm column D (sessionId) changed to a new UUID
- [ ] Confirm column E (sessionToken) also changed
- [ ] Confirm column F (loginAt) reflects the new login time

---

## 4. Single Active Session — New Login Invalidates Old

- [ ] Log in on **Browser A** (keep the tab open and active)
- [ ] In **Browser B** (or Incognito), log in with the **same credentials**
- [ ] Switch back to **Browser A**
- [ ] Wait for the next heartbeat poll (≤ 5 minutes) **OR** reload the page
- [ ] **Expected**: Browser A shows `login.html?reason=SESSION_REPLACED`
- [ ] Check the Users sheet: sessionId/sessionToken now match Browser B's session

---

## 5. Auto Logout — Inactivity Timeout (30 min)

- [ ] Log in without "Remember Me"
- [ ] Leave the page idle for **31 minutes** (or temporarily set `SESSION_TIMEOUT_MS` to 2 min)
- [ ] Interact with the page (click/scroll)
- [ ] **Expected**: Redirected to `login.html?reason=idle`
- [ ] Confirm localStorage key `pwa_session` is removed after redirect

### Shortcut for quick testing:
```js
// In browser console — set timeout to 10 seconds
window.SESSION_CONFIG.SESSION_TIMEOUT_MS = 10000;
```

---

## 6. Hard Expiry (8 h)

- [ ] Log in; manually edit `pwa_session` in localStorage and set `expiresAt` to `Date.now() - 1000`
- [ ] Reload the page
- [ ] **Expected**: Redirected to `login.html?reason=expired`

---

## 7. Remember Me — Inactivity Timeout Suspended

- [ ] Log in **with** "Remember Me" checked
- [ ] Set `SESSION_CONFIG.SESSION_TIMEOUT_MS = 1000` in the console
- [ ] Wait 2 seconds; interact with the page
- [ ] **Expected**: No logout (Remember Me sessions are exempt from idle timeout)
- [ ] Confirm `expiresAt` in localStorage is ~30 days in the future

---

## 8. Server Heartbeat (touchSession)

- [ ] Log in; open Network tab (filter: "touchSession" or your GAS domain)
- [ ] Wait 5+ minutes while occasionally clicking around
- [ ] **Expected**: A request to GAS with `action=touchSession` fires ~every 5 min
- [ ] In the Users sheet, confirm column G (lastActivityAt) updates each time

---

## 9. Server-side validateSession (page-load check)

For pages that call `SessionManager.validateWithServer()`:

- [ ] Log in normally — page loads
- [ ] Manually clear column D (sessionId) in the Users sheet
- [ ] Reload the protected page
- [ ] **Expected**: Redirected to `login.html?reason=USER_NOT_FOUND` or `SESSION_REPLACED`

---

## 10. Explicit Logout

- [ ] Click Sign Out
- [ ] Confirm localStorage `pwa_session` is cleared
- [ ] Open Users sheet: columns D–H should be blank for that user
- [ ] Attempting to go back (browser back button) redirects to `login.html`

---

## 11. Password Reset Clears Session

- [ ] Log in on Browser A
- [ ] Trigger a password reset via Forgot Password
- [ ] Apply the reset token with a new password
- [ ] Switch back to Browser A and wait for heartbeat / reload
- [ ] **Expected**: Browser A is logged out (session cleared server-side)
- [ ] Columns D–H in Users sheet are blank; columns I–J (resetToken/Expires) are blank

---

## 12. Change Password Clears Session

- [ ] Log in; change password via Settings
- [ ] Open a second tab still logged in (same browser)
- [ ] Reload the second tab
- [ ] **Expected**: Second tab is redirected to login (session invalidated)

---

## 13. Local Fallback (file:// or no backend)

- [ ] Open `login.html` via `file://` protocol
- [ ] Register a new account and log in
- [ ] Confirm app works offline (no network errors in console)
- [ ] Confirm `pwa_session` in localStorage has `sessionId` starting with `"local-"`

---

## 14. Edge Cases

- [ ] **Concurrent requests**: Two tabs open; one sends touchSession while the other is logging out — verify no crash
- [ ] **Clock skew**: Set system time forward 9 hours; reload — should be signed out (hard expiry)
- [ ] **Tampered localStorage**: Delete `sessionId` from `pwa_session` but leave `sessionToken` — `SessionManager.get()` returns null (missing fields)
- [ ] **Empty Users sheet**: Login with any credentials → `"No accounts exist yet"` message, no crash

---

## 15. Regression

- [ ] Register new user — works as before
- [ ] Student list loads after login
- [ ] Category list loads after login
- [ ] Add / edit / delete student — no regressions
- [ ] Forgot password flow (full cycle) still works
