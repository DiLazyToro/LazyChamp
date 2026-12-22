# Installing LazyChamp

LazyChamp is available as a separate package for Chromium-based browsers and Mozilla Firefox. Download the package for your browser from the [GitHub Releases page](https://github.com/DiLazyToro/LazyChamp/releases).

> **Important:** The current Firefox ZIP can be loaded temporarily for testing. Permanent Firefox installation requires a Mozilla-signed version. The Chromium instructions below use the browser's developer-mode installation.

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

### Temporary installation (current unsigned package)

1. Download **LazyChamp-v1.0.0-Firefox.zip** from the [latest GitHub release](https://github.com/DiLazyToro/LazyChamp/releases/latest).
2. In Firefox, enter `about:debugging` in the address bar.
3. Select **This Firefox**.
4. Click **Load Temporary Add-on…**.
5. Select the downloaded LazyChamp Firefox ZIP file.
6. Visit [Pokémon Showdown](https://play.pokemonshowdown.com/) or refresh the page if it was already open.

LazyChamp should now be loaded in Firefox.

**Temporary add-ons are removed when Firefox closes or restarts.** To use LazyChamp again after restarting Firefox, repeat these steps.

### Permanent installation

Permanent installation requires a Mozilla-signed build. The current unsigned ZIP is intended for temporary loading through `about:debugging`; it cannot be installed permanently through Firefox's normal Add-ons interface.

We plan to provide a signed Firefox release through [Firefox Add-ons](https://addons.mozilla.org/firefox/) once the submission and review process is complete.

## Troubleshooting

- **The browser cannot find the manifest:** Make sure you extracted the ZIP and selected the folder that directly contains `manifest.json`, not the ZIP file or an outer folder.
- **LazyChamp does not appear on Pokémon Showdown:** Refresh the Showdown page after installing or reloading the extension.
- **Firefox no longer shows LazyChamp after restarting:** This is expected for a temporary add-on. Load it again through `about:debugging`, or wait for the signed release for permanent installation.

## Downloads

- [Latest LazyChamp release and browser packages](https://github.com/DiLazyToro/LazyChamp/releases/latest)
- [LazyChamp source code](https://github.com/DiLazyToro/LazyChamp)
