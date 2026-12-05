# Mochi Todo 🐾

A glassy sticky-note todo that lives on your Windows desktop, with Mochi, a little cat who walks
along your taskbar and cheers you on.

## Start it
Double-click **`Start Mochi Todo.vbs`** (no terminal window), or run `npm start`.
Right-click the pink ✓ icon in the system tray for options, including **Start with Windows**.

## Using the note
| Do this | To |
|---|---|
| Drag the top bar or the footer | Move the note |
| Drag the bottom-right corner | Resize |
| Click the title | Rename the list |
| Type in "Add a task…" + Enter | Add a task |
| Click any task text | Edit it live |
| Enter inside a task | New task below |
| Backspace on an empty task | Delete it |
| ↑ / ↓ | Move between tasks |
| Click the circle | Mark done ✔ |
| ◐ button | Switch glass: dark (default), graphite (denser, for busy wallpapers), light |
| Click the quote card | Next quote (it also changes every 20 min) |
| 📌 / 🖥 button | Switch between **pinned on top** and **sit on desktop** |
| – button | Hide (bring back with **Ctrl+Alt+N** or the tray icon) |

Finish every task to get full-screen confetti and Mochi's happy dance 🎉

## Mochi
- Click the **🐾 paw** on the note to switch Mochi's visits on/off, pick how often Mochi comes
  (5 min – 2 hr, or any custom 1–240 min), see the countdown to the next visit, or call Mochi now.
  A crossed-out paw means Mochi is off. Mochi still shows up to celebrate when you finish everything.
  The same options are in the tray menu.
- **Tough love:** if you haven't started, or haven't ticked anything off for 30 minutes, Mochi puts on a
  training headband, calls you out, and drops a real quote from an athlete or anime character.
  The quotes live in `quotes.js`, so add your own favourites there.
- Pops in now and then when you tick something off.
- **Click Mochi** for another message. **Ctrl+Alt+M** calls Mochi any time.

Your list is saved to `%APPDATA%\mochi-todo\mochi-data.json` (shared by the installed app and the source copy).

## Build the installer
```powershell
npm run dist
```
This produces `dist\Mochi-Todo-Setup-<version>.exe`. Bump `"version"` in `package.json` before each new release.
`npm run icon` re-renders `assets/icon.png` from `scripts/make-icon.js`.

The installed app lives in `%LOCALAPPDATA%\Programs\mochi-todo`, adds Start menu + desktop shortcuts,
turns on **Start with Windows** the first time it runs (toggle it in the tray menu), and can be removed from
*Settings → Apps → Installed apps*.

## Sharing / publishing
- **Send the .exe** to friends directly. It isn't code-signed, so Windows SmartScreen will say
  "Windows protected your PC": they click **More info → Run anyway**.
- **GitHub Releases** (free): push the source to a GitHub repo, create a release, attach the .exe.
- **winget** (`winget install …`): submit a manifest to `microsoft/winget-pkgs` that points at the GitHub release.
- **Microsoft Store**: needs a Partner Center developer account and an MSIX/AppX build
  (electron-builder target `appx`). Store apps are signed by Microsoft, so no SmartScreen warning.
- Signing the .exe yourself (to drop the SmartScreen warning outside the Store) needs a code-signing
  certificate, e.g. Azure Trusted Signing.
