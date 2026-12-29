# New Tab by Legitti

A black and gold new tab for Brave on desktop. Check the next few hours of weather, open your favorite sites, or save a quick note without leaving the page.

**[Download v1.3.0 for Brave](https://github.com/Legitti/New-Tab-by-Legitti/releases/download/v1.3.0/New-Tab-by-Legitti-1.3.0.zip)** · [Release notes and checksum](https://github.com/Legitti/New-Tab-by-Legitti/releases/tag/v1.3.0)

![Gold mountain panorama with a clock, shortcuts and a sample hourly forecast](docs/dashboard.png)

The preview uses sample weather. A fresh installation starts without a name or location.

## Install

1. Download the extension ZIP above and extract it to a permanent folder.
2. Open `brave://extensions` and disable any other new-tab extension.
3. Enable **Developer mode**, click **Load unpacked**, and select the **Legitti-Tab** folder containing `manifest.json`.
4. Open a new tab. If Brave asks, confirm that you want to keep the new page.

To update an existing installation, replace the files in the same folder and click **Reload** in `brave://extensions`. Removing the extension can erase local data.

## Make it yours

- **Weather** · Select a city for current conditions and the next few hours. Hover over an hour for precipitation probability. Choose metric or imperial readings in Settings.
- **Appearance** · Choose Gold, Graphite or Black, use a 12- or 24-hour clock, and add an optional greeting name.
- **Search** · Choose Brave, Google, DuckDuckGo, Bing or YouTube. Press `/` when the page has focus.
- **Shortcuts** · Drag to rearrange, or focus a link and use Alt + Left or Right. Hover over a shortcut to edit it.
- **Tasks** · Add, pin, edit and check off items.
- **Notes** · Paste plain text and press Ctrl + Enter or Command + Enter to save. Copy, edit or delete individual notes.
- **Quotes** · Click the daily quote to cycle through the bundled collection from [Legitti.com](https://legitti.com/).
- **Backup & Restore** · Export settings, shortcuts or both as JSON. Review the selected sections before importing.

![The separate Notes panel with sample text](docs/notes.png)

## Privacy

Your settings, shortcuts, tasks, notes and cached forecast stay in this browser profile. No sign-in or analytics. Notes are stored as plain text. The extension only reads clipboard text when you click **Paste**. Keyboard paste also works.

The extension requests access to two Open-Meteo hosts. City searches send the text you submit to the geocoding service. Forecast requests send the coordinates of the city you choose. The extension does not request GPS access. Search queries go to your selected search engine.

Backups exclude tasks, notes and forecast data. A settings export can contain your name and selected location. Keep backup files private.

## Source and credits

The [Legitti-Tab](Legitti-Tab) folder contains the complete Manifest V3 extension. No build step is required.

- Weather by [Open-Meteo](https://open-meteo.com/) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Location data by [GeoNames](https://www.geonames.org/).
- Visual design and weather icons from [Weather by Legitti](https://github.com/Legitti/Weather-by-Legitti).
- [Comfortaa](Legitti-Tab/OFL.txt) and [Font Awesome Free](Legitti-Tab/FontAwesome.txt).
