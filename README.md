# steam-not-pnc

Add a button on the Steam store page to flag a game as not Point & Click (report a mislabeled tag) and sync the Ignore state.

Built for the [**Coalition of Point & Clickers**](https://steamcommunity.com/groups/CPANDC) and the [**Mislabeled P&C Steam Tag Project**](https://steamcommunity.com/groups/CPANDC/discussions/0/3159832276068716030/).

## Features

- Only appears on store pages where **Point & Click** (tag `1698`) is present.
- Flags or unflags **Point & Click** and syncs Steam's native **Ignore** button.
- Automatically closes the "Report a Tag" thank-you confirmation dialog.
- Closes the tag modal only when triggered by the **Not P&C** button, leaving manual tag edits untouched.
- Syncs button state on page load and when flagging/unflagging manually inside the tag modal.

## How to Install

Userscripts run inside a browser userscript manager extension such as **Violentmonkey** or **Tampermonkey**.

1. **Install a userscript manager extension** in your browser:
   [**Violentmonkey**](https://violentmonkey.github.io/get-it/) is recommended, or [**Tampermonkey**](https://www.tampermonkey.net/).
2. **Open the** [**userscript**](https://raw.githubusercontent.com/marianoag/steam-not-pnc/main/steam-not-pnc.user.js)
3. **Confirm installation** when your userscript manager prompts you.
4. **Open a Steam store page** (`https://store.steampowered.com/app/...`) and refresh if it was already open.

### Updating

Because `@updateURL` and `@downloadURL` point to the raw script on GitHub, your userscript manager will check for new versions automatically when updates are pushed. You can also trigger a manual update check inside your extension's dashboard.
