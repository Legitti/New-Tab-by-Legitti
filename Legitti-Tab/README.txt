New Tab by Legitti 1.5.0
Brave desktop · Manifest V3

To update an existing unpacked installation, copy the contents of New-Tab-by-Legitti into your original installation folder (previously Legitti-Tab) and click Reload on the extension card at brave://extensions. Keep the same folder path and do not remove the extension.
INSTALL
1. Extract the ZIP to a folder you can leave in place.
2. Open brave://extensions in Brave. Disable MaterialYouNewTab or any other new-tab replacement first. You can turn it back on later.
3. Enable Developer mode and click Load unpacked.
4. Choose the extracted New-Tab-by-Legitti folder containing manifest.json.
5. Open a new tab. If Brave asks whether to keep the new page, keep the change. If the stock dashboard persists, check brave://settings/getStarted and set New tab page shows to Dashboard, then reload the extension.
6. Keep the extracted folder in place. To switch back, disable New Tab by Legitti and enable your old extension.

CONTROLS
• The gear changes language (English or Suomi), your name, background, clock and optional seconds, temperature, search provider and the visible sections.
• Gold, Graphite and City follow the selected location’s sunlight and weather. City shows the Tampere waterfront. Black shows weather effects over AMOLED black. Switch off Wallpaper motion for a completely black background. Turn off Wallpaper motion in Settings or use your device's reduced motion preference for a still scene.
• Before you select a location, when weather is disabled, or after three hours without fresh data, the sky uses your computer's clock with approximate daylight from 06:00 to 18:00. No GPS is needed.
• Click Choose a weather location to set up a forecast. There is no preset name or location. The big clock uses your computer's time zone. The forecast uses the chosen city's time. Scroll through 24 hours or use the arrows. Select an hour to preview its weather and sky. Select Now to reset. Blue waves show rain and white waves show snow. The sun symbol shows the next sunrise or sunset.
• Press / when the page has focus to search. Brave can focus its address bar first. Click the search box to use your chosen provider. The search provider only applies to this page. Drag an engine row in the search menu to reorder providers. Alt + Up or Down also works with a focused provider. Use the switches in Settings → Search engines to hide or restore providers. Hiding the active provider selects the first visible one. One provider always stays visible. Settings backups include order and visibility.
• Use Add to create shortcuts. Paste a URL to see the domain and suggested icon. Automatic uses local icons for recognized sites and a globe for other sites. Hover over a shortcut and choose its pencil to edit or delete it.
• Open Tasks to add, check off, pin, edit or remove tasks. Pin moves the task to the top. Drag tasks or notes using the dotted grip, or focus the grip and press Alt + Up or Down.
• The bottom-right dock contains RSS, Notes, Tasks and Settings. Hover or focus to see labels.
• Open Notes for independent plain-text snippets with optional titles. Nonempty notes save automatically as you edit. Choose List or type a dash and space. Enter continues the list, Enter on an empty item ends it, and Shift + Enter starts an unmarked line. Clicking outside the editor leaves it open. Copying a list puts a dash directly before each item, for example -note123. Saved web links are clickable. Select a color chip to copy a hex, RGB or HSL color. Notes previously attached to tasks move here automatically with the original task title. Deleting a task leaves its note intact.
• Use Paste or Ctrl/Command+V, then Save or Ctrl/Command+Enter to finish. Paste only reads the clipboard when clicked. If the browser blocks it, use the keyboard shortcut. Use the Copy, Edit or Delete buttons on a note. Pin a note to see it on the dashboard. Use its pencil to edit the title and text in place. Edits save automatically. Click the checkmark when finished. Click the title for the full editor or the copy icon to copy the entire text. Drag anywhere on the note to move it. Drag the bottom-right corner to resize it. Double-click the note body to reset it. When focused, arrow keys move the note, Shift + arrows resize it, and Home resets it. Pinned notes are visible whenever a new tab opens.
• Open RSS to add RSS or Atom URLs one at a time. Select a feed to read, rename, refresh or remove it. Rename changes its local label and rotating headline credit. Clear the name and save to restore the site address. Enable Rotating headlines in RSS or Settings → Appearance. Scroll the mouse wheel over the headline to move forward or back. The dashboard cycles through feeds every ten seconds and pauses on hover or focus. Headlines are cached locally for ten minutes.
• Quotes from https://legitti.com/js/quotes.js are shuffled locally. Open another tab or click the quote for the next one.
• Right-click menus and display text selection are disabled. Use keyboard shortcuts for copying and pasting in editable fields.
• Escape closes dialogs. The footer logo links to Legitti.com. Settings links to the GitHub project.

SHORTCUTS AND BACKUPS
Drag a shortcut onto another position on the new tab page. Release to save or press Escape to cancel. With a shortcut focused, Alt + Left or Right moves it one place.
Open Settings → Backup & Restore → Export. Select any combination of settings, shortcuts, notes, tasks and RSS. Notes and tasks are opt-in and include order, pin status, positions and completion state. RSS is opt-in and includes feed addresses, names and headline rotation. Private feed URLs may contain access tokens. The JSON file contains readable data, including your name and selected weather location if you export settings. Keep it private.
Choose Import and open a Legitti Tab JSON backup. Review it and select which items to replace. Importing shortcuts replaces the full list and restores the saved order. Export a copy of the current list first if you want to keep it. Cached headlines and forecasts are excluded. After importing on a new profile, open RSS and add each restored address again if prompted to grant site access.

UPDATES
The extension checks the public GitHub releases API daily while in use. Choose Check for updates in Settings to check manually. A notice opens the latest release when a newer stable version is available. Unpacked installations require manual replacement of the files.

PRIVACY & CREDITS
The extension stores its preferences, shortcuts, tasks, notes and the last forecast in this browser profile. Removing it may clear that data. It does not import data from other extensions, access browsing history or read browser bookmarks.
Weather by Open-Meteo (https://open-meteo.com/), CC BY 4.0. Location data by GeoNames via Open-Meteo. The two host permissions allow forecast requests for the selected coordinates and city searches you submit. No GPS access, accounts, API keys or tracking scripts. Weather refreshes after 15 minutes while visible or when next opened. Disable Weather in settings to stop automatic requests.
Optional site permissions are requested when connecting a feed or choosing FMI. The browser grants access to the site, not just one path. Use HTTPS for private feeds. Open-Meteo also offers ECMWF IFS, DWD ICON and NOAA GFS. The regional FMI option overlays available Finnish Meteorological Institute open data (CC BY 4.0, https://en.ilmatieteenlaitos.fi/open-data) on Open-Meteo. If unavailable, the panel indicates the fallback.
Search words go to the selected provider on submission. URLs open directly.
The font and weather artwork are bundled from Weather by Legitti. Comfortaa and Font Awesome Free 6.7.2 licenses are included. Brand marks belong to their respective owners.
