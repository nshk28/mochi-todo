// Renders Mochi's face to assets/icon.png (512x512). Run: npx electron scripts/make-icon.js
const { app, BrowserWindow } = require('electron');
const fs = require('fs');
const path = require('path');

const SVG = `
<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 256 256" width="512" height="512">
  <defs>
    <radialGradient id="bg" cx="35%" cy="28%" r="80%">
      <stop offset="0" stop-color="#3a3a3e"/><stop offset=".6" stop-color="#232326"/><stop offset="1" stop-color="#141416"/>
    </radialGradient>
    <radialGradient id="fur" cx="42%" cy="34%" r="72%">
      <stop offset="0" stop-color="#fffdf8"/><stop offset=".7" stop-color="#fbeee0"/><stop offset="1" stop-color="#efd9c3"/>
    </radialGradient>
    <linearGradient id="leaf" x1="0" y1="0" x2="1" y2="1">
      <stop offset="0" stop-color="#b4f29a"/><stop offset="1" stop-color="#46b862"/>
    </linearGradient>
    <linearGradient id="shine" x1="0" y1="0" x2="0" y2="1">
      <stop offset="0" stop-color="#fff" stop-opacity=".12"/><stop offset=".5" stop-color="#fff" stop-opacity="0"/>
    </linearGradient>
  </defs>
  <circle cx="128" cy="128" r="122" fill="url(#bg)"/>
  <circle cx="128" cy="128" r="122" fill="url(#shine)"/>
  <circle cx="128" cy="128" r="121" fill="none" stroke="#fff" stroke-opacity=".14" stroke-width="2"/>

  <!-- sprout -->
  <path d="M128 82 C 127 70, 129 60, 134 52" stroke="#46b862" stroke-width="5" fill="none" stroke-linecap="round"/>
  <path d="M134 54 C 134 38, 150 32, 162 36 C 160 48, 148 56, 134 54 Z" fill="url(#leaf)"/>
  <path d="M131 58 C 123 46, 108 45, 100 51 C 106 60, 120 62, 131 58 Z" fill="url(#leaf)"/>

  <!-- ears -->
  <path d="M60 112 L72 46 L120 84 Z" fill="#fbeee0" stroke="#fbeee0" stroke-width="12" stroke-linejoin="round"/>
  <path d="M75 98 L80 64 L106 86 Z" fill="#ffb7c9" stroke="#ffb7c9" stroke-width="5" stroke-linejoin="round"/>
  <path d="M196 112 L184 46 L136 84 Z" fill="#fbeee0" stroke="#fbeee0" stroke-width="12" stroke-linejoin="round"/>
  <path d="M181 98 L176 64 L150 86 Z" fill="#ffb7c9" stroke="#ffb7c9" stroke-width="5" stroke-linejoin="round"/>

  <!-- head -->
  <ellipse cx="128" cy="150" rx="86" ry="70" fill="url(#fur)"/>
  <path d="M60 118 C 70 98, 96 96, 102 112 C 104 128, 82 136, 66 130 Z" fill="#f6c99a" opacity=".85"/>

  <!-- face -->
  <ellipse cx="98" cy="148" rx="9" ry="11.5" fill="#3b2b2f"/>
  <ellipse cx="158" cy="148" rx="9" ry="11.5" fill="#3b2b2f"/>
  <circle cx="101.5" cy="143" r="3.4" fill="#fff"/>
  <circle cx="161.5" cy="143" r="3.4" fill="#fff"/>
  <ellipse cx="78" cy="170" rx="12" ry="7" fill="#ffa9bf" opacity=".8"/>
  <ellipse cx="178" cy="170" rx="12" ry="7" fill="#ffa9bf" opacity=".8"/>
  <path d="M123 160 l5 4.5 l5 -4.5 Z" fill="#ff8aa8" stroke="#ff8aa8" stroke-width="3" stroke-linejoin="round"/>
  <path d="M114 168 q7 8 14 0 q7 8 14 0" stroke="#3b2b2f" stroke-width="4" fill="none" stroke-linecap="round"/>
</svg>`;

app.disableHardwareAcceleration();
app.whenReady().then(() => {
  const win = new BrowserWindow({
    width: 512, height: 512, show: false, transparent: true, frame: false,
    webPreferences: { offscreen: true },
  });
  const html = `<html><body style="margin:0;background:transparent">${SVG}</body></html>`;
  win.webContents.once('did-finish-load', () => setTimeout(async () => {
    const image = await win.webContents.capturePage();
    const out = path.join(__dirname, '..', 'assets', 'icon.png');
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, image.resize({ width: 512, height: 512, quality: 'best' }).toPNG());
    console.log('wrote', out, image.getSize());
    app.quit();
  }, 600));
  win.loadURL('data:text/html;charset=utf-8,' + encodeURIComponent(html));
  setTimeout(() => { console.error('timed out'); app.exit(1); }, 10000);
});
