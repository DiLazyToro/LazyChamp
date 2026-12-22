# Installing LazyChamp

LazyChamp is available as a separate package for Chromium-based browsers and Mozilla Firefox. Download the package for your browser from the [GitHub Releases page](https://github.com/DiLazyToro/LazyChamp/releases).

## Chromium browsers (Microsoft Edge, Google Chrome, Brave, and other Chromium-based browsers)

1. Download **LazyChamp-v1.0.0-Chromium.zip** from the [latest GitHub release](https://github.com/DiLazyToro/LazyChamp/releases/latest).
2. Extract the ZIP file. Keep the extracted folder somewhere convenient; do not select the ZIP itself.
3. Open your browser's extensions page:
   - Microsoft Edge: enter `edge://extensions` in the address bar.
   - Google Chrome: enter `chrome://extensions`.
   - Brave: enter `brave://extensions`.
   - Other Chromium browsers: open their Extensions page.
4. Turn on **Developer mode**.
5. Select **Load unpacked**.
6. Choose the extracted LazyChamp folder — the folder that directly contains `manifest.json`.
7. Visit [Pokémon Showdown](https://play.pokemonshowdown.com/) or refresh the page if it was already open.

LazyChamp should now appear in your browser's extensions list and integrate with Pokémon Showdown.

### Updating a manually installed Chromium version

Download and extract the newer Chromium ZIP, return to the Extensions page, and use **Reload** on the existing LazyChamp entry if you have replaced its files. Alternatively, remove the old entry and load the new extracted folder with **Load unpacked**.

Keep the extracted folder on your computer. The browser loads the extension from that folder.

## Mozilla Firefox

Firefox's standard Release version requires extensions to be digitally signed by Mozilla. The current LazyChamp Firefox package is unsigned, so it cannot be installed permanently in standard Firefox. There are two ways to use it:

### Option A: Temporary installation in standard Firefox (easiest)

1. Download **LazyChamp-v1.0.0-Firefox.zip** from the [latest GitHub release](https://github.com/DiLazyToro/LazyChamp/releases/latest).
2. In Firefox, enter `about:debugging` in the address bar.
3. Select **This Firefox**.
4. Click **Load Temporary Add-on…**.
5. Select the downloaded LazyChamp Firefox ZIP file.
6. Visit [Pokémon Showdown](https://play.pokemonshowdown.com/) or refresh the page if it was already open.

LazyChamp should now be loaded in Firefox.

**Temporary add-ons are removed when Firefox closes or restarts.** To use LazyChamp again after restarting Firefox, repeat these steps.

### Option B: Permanent installation in Firefox Developer Edition, Nightly, or ESR (advanced)

Firefox Developer Edition, Firefox Nightly, and Firefox ESR can be configured to accept unsigned extensions. This is an advanced workaround intended for users who understand the security trade-off. It is not available in standard Firefox Release.

1. Install [Firefox Developer Edition](https://www.mozilla.org/firefox/developer/) (or use Firefox Nightly or ESR).
2. Open that Firefox version and enter `about:config` in the address bar.
3. Accept the warning.
4. Search for the preference `xpinstall.signatures.required`.
5. Change its value to **false**.
6. Download **LazyChamp-v1.0.0-Firefox.zip** from the [latest GitHub release](https://github.com/DiLazyToro/LazyChamp/releases/latest).
7. Make a copy of the downloaded ZIP and rename the copy's file extension from `.zip` to `.xpi`. The XPI is the Firefox add-on package; do not extract it.
8. In Firefox, open `about:addons`.
9. Open the gear menu and choose **Install Add-on From File…**.
10. Select the renamed `LazyChamp-v1.0.0-Firefox.xpi` file and confirm the installation.
11. Visit [Pokémon Showdown](https://play.pokemonshowdown.com/) or refresh the page if it was already open.

The extension should remain installed after restarting that Firefox installation, as long as signature enforcement remains disabled.

**Security warning:** Disabling signature enforcement weakens Firefox's protection against malicious add-ons. Only do this if you understand the risk, and only install extensions you trust. Consider using a separate Firefox profile for this purpose rather than changing the security settings of your everyday browser profile. If you use this method, remember that unsigned add-ons will not install in ordinary Firefox Release.

### Permanent installation in standard Firefox (recommended)

For ordinary Firefox users, the recommended permanent method is a Mozilla-signed LazyChamp release. Mozilla requires add-ons to be signed even when developers distribute them outside the public Add-ons directory. Once LazyChamp has a signed package, it can be distributed directly or through [Firefox Add-ons](https://addons.mozilla.org/firefox/).

## Troubleshooting

- **The browser cannot find the manifest:** Make sure you extracted the ZIP and selected the folder that directly contains `manifest.json`, not the ZIP file or an outer folder.
- **LazyChamp does not appear on Pokémon Showdown:** Refresh the Showdown page after installing or reloading the extension.
- **Firefox no longer shows LazyChamp after restarting:** This is expected for a temporary add-on. Load it again through `about:debugging`, or use the advanced Developer Edition/Nightly/ESR method above. For standard Firefox, use a Mozilla-signed release when available.

## Downloads and official information

- [Latest LazyChamp release and browser packages](https://github.com/DiLazyToro/LazyChamp/releases/latest)
- [LazyChamp source code](https://github.com/DiLazyToro/LazyChamp)
- [Mozilla: Add-on signing in Firefox](https://support.mozilla.org/kb/add-on-signing-in-firefox)
- [Mozilla: Signing and distributing Firefox add-ons](https://extensionworkshop.com/documentation/publish/signing-and-distribution-overview/)
