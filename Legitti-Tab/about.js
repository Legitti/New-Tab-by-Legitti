'use strict';
const manifest = chrome.runtime.getManifest();
document.querySelector('#version').textContent = 'v' + (manifest.version_name || manifest.version);
if (JSON.parse(localStorage.getItem('prefs'))?.lang === 'fi') {
  document.documentElement.lang = 'fi';
  document.querySelector('#credit').textContent = 'Suunnittelu ja toteutus';
  document.querySelector('#link').textContent = 'Avaa GitHubissa';
}
