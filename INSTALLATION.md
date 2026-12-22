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

**Recommended: install LazyChamp directly from the official Firefox Add-ons website.**

1. Open the **[LazyChamp page on Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/lazychamp/)**.
2. Click **Add to Firefox**.
3. Review the requested permissions and confirm.
4. Visit [Pokémon Showdown](https://play.pokemonshowdown.com/) or refresh the page if it was already open.

LazyChamp has been reviewed and signed by Mozilla, so it can be installed permanently in standard Firefox. Firefox will deliver future updates through the add-on system.

If you need the ZIP package for testing or another supported workflow, it remains available from the [GitHub Releases page](https://github.com/DiLazyToro/LazyChamp/releases). The advanced unsigned-installation workaround below is no longer necessary for ordinary Firefox users.

### Advanced: manual installation of an unsigned package

This method is intended only for testing or development. Firefox's standard Release version requires signed extensions. Developer Edition, Nightly, and ESR can be configured to accept unsigned extensions, but disabling signature enforcement weakens browser security.

1. Install [Firefox Developer Edition](https://www.mozilla.org/firefox/developer/) (or use Firefox Nightly or ESR).
2. Open that Firefox version and enter `about:config` in the address bar.
3. Accept the warning.
4. Search for the preference `xpinstall.signatures.required`.
5. Change its value to **false**.
6. Download the Firefox ZIP package from the [latest GitHub release](https://github.com/DiLazyToro/LazyChamp/releases/latest).
7. Make a copy of the downloaded ZIP and rename the copy's file extension from `.zip` to `.xpi`. Do not extract it.
8. In Firefox, open `about:addons`.
9. Open the gear menu and choose **Install Add-on From File…**.
10. Select the renamed XPI file and confirm the installation.

**Security warning:** Disabling signature enforcement weakens Firefox's protection against malicious add-ons. Only use this method if you understand the risk and trust the package. Consider using a separate Firefox profile. For normal use, install the signed add-on from [Firefox Add-ons](https://addons.mozilla.org/en-US/firefox/addon/lazychamp/).


## Troubleshooting

- **The browser cannot find the manifest:** Make sure you extracted the ZIP and selected the folder that directly contains `manifest.json`, not the ZIP file or an outer folder.
- **LazyChamp does not appear on Pokémon Showdown:** Refresh the Showdown page after installing or reloading the extension.
- **Firefox no longer shows LazyChamp after restarting:** This is expected for a temporary add-on. Load it again through `about:debugging`, or use the advanced Developer Edition/Nightly/ESR method above. For standard Firefox, use a Mozilla-signed release when available.

## Downloads and official information

- [Latest LazyChamp release and browser packages](https://github.com/DiLazyToro/LazyChamp/releases/latest)
- [LazyChamp source code](https://github.com/DiLazyToro/LazyChamp)
- [Mozilla: Add-on signing in Firefox](https://support.mozilla.org/kb/add-on-signing-in-firefox)
- [Mozilla: Signing and distributing Firefox add-ons](https://extensionworkshop.com/documentation/publish/signing-and-distribution-overview/)
