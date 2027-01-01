# New Tab by Legitti

A black and gold new tab for Chrome and Brave on desktop. Check the next few hours of weather, open your favorite sites, or save a quick note without leaving the page.

**[Install from the Chrome Web Store](https://chromewebstore.google.com/detail/new-tab-by-legitti/hejhdeaohdlojmchdhfdajjndlpapllo)** · [Download v1.6.10 ZIP](https://github.com/Legitti/New-Tab-by-Legitti/releases/download/v1.6.10/New-Tab-by-Legitti-1.6.10.zip) · [Release notes and checksum](https://github.com/Legitti/New-Tab-by-Legitti/releases/tag/v1.6.10) · [All ZIPs](downloads/)

![Aurora theme with a clock, shortcuts and a sample hourly forecast](docs/dashboard.png)

The preview uses sample weather. A fresh installation starts without a name or location.

## Install

### Chrome Web Store

Open [New Tab by Legitti](https://chromewebstore.google.com/detail/new-tab-by-legitti/hejhdeaohdlojmchdhfdajjndlpapllo) in Chrome or Brave, select **Add to Chrome** or **Add to Brave**, then confirm the installation. Open a new tab and choose to keep the new page if prompted. Your browser handles updates automatically.

**Switching from the ZIP?** Export your data in **Settings → Backup & Restore** before disabling the unpacked extension. Install the store edition and import your backup. Check that your notes and settings are there before removing the old copy.

### Manual installation from GitHub

1. Download the extension ZIP above and extract it to a permanent folder.
2. Open `chrome://extensions` in Chrome or `brave://extensions` in Brave and disable any other new-tab extension.
3. Enable **Developer mode**, click **Load unpacked**, and select the **New-Tab-by-Legitti** folder containing `manifest.json`.
4. Open a new tab. If your browser asks, confirm that you want to keep the new page.

To update an unpacked installation, replace the files in the same folder and click **Reload** on the extensions page. Removing the extension can erase local data.

## Make it yours

- **Weather** · Save multiple locations and switch between them from the weather card. Select an hour to preview the forecast and sky. The next 24 hours show precipitation, wind and temperature. Choose Open-Meteo, ECMWF, DWD, NOAA, regional FMI data or Foreca with your own API token. Click the weather logo to open [Weather by Legitti](https://weather.legitti.com/).
- **Appearance** · Open the edit icon in the bottom menu to rearrange or hide dashboard sections, slide the UI scale from 80% to 150%, and preview backgrounds. Pick City, Gold, Aurora or Black. Switch between English and Finnish and show seconds on a 12- or 24-hour clock.
- **High Quality Effects** · Enable this in Appearance for sharper wallpapers and smoother motion. Aurora always uses a high-resolution background, even when this option is off.
- **Headlines** · Connect RSS or Atom feeds, rename them and enable rotating headlines. Choose from 12 icons for each source. Set article age limits, relative timestamps, dashboard visibility and refresh intervals separately for each feed. Hide individual stories without removing them from the reader. Scroll over a headline to go back or forward.
- **Notes and checklists** · Combine plain text, lists and checkboxes in one note. Existing tasks become checklists.
- **Clock** · Click the clock for alarms and timers. Press **L** for a clock-only view. Drag the clock vertically or hide it. Your next tab remembers this mode.
- **Pinned notes** · Collapse individual notes to save space. Click the pencil to edit a note directly on the dashboard. Drag to move it, resize from the corner or click its title for the full editor. Notes save as you type. Copy a color from its swatch or a list as plain text.
- **Shortcuts** · Click to open a site. Right-click a shortcut or focus it and press **F2** to edit it. You can also use **Add → Manage Shortcuts**.
- **Organization** · Drag shortcuts, search engines, and notes into order. Hide search engines in Settings. Press `/` when the page has focus to search.
- **Updates** · Store installations update automatically. The GitHub edition checks for releases daily while in use. Select **Check for Updates** in Settings to check manually.

![Appearance panel with wallpaper previews and dashboard controls](docs/appearance.png)

![Notes with a sample list](docs/notes.png)

## Privacy and backups

Settings, shortcuts, notes and cached data stay in this browser profile. No sign-in or analytics. Clipboard access happens when you click Paste or Copy.

City searches and forecast coordinates go to Open-Meteo. The regional FMI option requests forecasts from the Finnish Meteorological Institute. The default feed is rss.legitti.com. Custom feeds and the article reader request site access as needed. Foreca tokens stay outside backups and go only to Foreca. Iltalehti feed refreshes may also fetch up to three older or live article pages without cookies to check for edits. Only the GitHub edition checks the public GitHub releases API for updates. Searches go to your selected engine.

In **Settings → Backup & Restore**, choose which sections to export or replace. A backup can contain your name, location, notes and private feed URLs. The JSON file is unencrypted. Keep it private.

## Source and credits

The [Legitti-Tab](Legitti-Tab) folder contains the complete Manifest V3 extension. No build step is required.

- Weather by [Open-Meteo](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Location data by [GeoNames](https://www.geonames.org/).
- Visual design and weather icons from [Weather by Legitti](https://github.com/Legitti/Weather-by-Legitti).
- [Comfortaa](Legitti-Tab/OFL.txt) and [Font Awesome Free](Legitti-Tab/FontAwesome.txt).


## Chrome Web Store build

Run `python3 chrome-store/build.py` from the repository root to generate a separate store upload ZIP with the manifest at its root. This edition uses Chrome-managed updates, starts with the browser’s default search engine, excludes The Pirate Bay search option and limits feeds to HTTPS. [Store edition privacy policy](chrome-store/PRIVACY.md)
