// Native Windows helpers (via koffi FFI, no compiling needed):
//  - real acrylic blur behind a transparent window (stays blurred when unfocused)
//  - rounded corners from the Windows 11 compositor
//  - pushing a window to the bottom of the z-order ("sit on the desktop")
let koffi, SetWCA, DwmSet, SetWindowPos, ACCENT;
let available = false;

try {
  if (process.platform === 'win32') {
    koffi = require('koffi');
    const user32 = koffi.load('user32.dll');
    const dwmapi = koffi.load('dwmapi.dll');
    ACCENT = koffi.struct('ACCENT_POLICY', {
      AccentState: 'int', AccentFlags: 'int', GradientColor: 'uint32', AnimationId: 'int',
    });
    const WCAD = koffi.struct('WINCOMPATTRDATA', { Attribute: 'int', Data: 'void *', SizeOfData: 'size_t' });
    SetWCA = user32.func('bool __stdcall SetWindowCompositionAttribute(void *hwnd, WINCOMPATTRDATA *data)');
    SetWindowPos = user32.func('bool __stdcall SetWindowPos(void *hwnd, intptr_t after, int x, int y, int cx, int cy, uint32 flags)');
    DwmSet = dwmapi.func('long __stdcall DwmSetWindowAttribute(void *hwnd, uint32 attr, void *val, uint32 size)');
    available = true;
  }
} catch (err) {
  console.warn('[glass] native blur unavailable, using CSS fallback:', err.message);
}

function hwnd(win) {
  return koffi.decode(win.getNativeWindowHandle(), 'void *');
}

/** rgba (0-255 each, a 0-255) -> the ABGR uint32 Windows expects */
function abgr(r, g, b, a) {
  return ((a & 255) << 24 | (b & 255) << 16 | (g & 255) << 8 | (r & 255)) >>> 0;
}

/** Apply acrylic blur with a tint. Returns true when the native effect was applied. */
function applyAcrylic(win, [r, g, b, a]) {
  if (!available || win.isDestroyed()) return false;
  try {
    const buf = Buffer.alloc(koffi.sizeof(ACCENT));
    koffi.encode(buf, ACCENT, { AccentState: 4 /* ACRYLICBLURBEHIND */, AccentFlags: 2, GradientColor: abgr(r, g, b, a), AnimationId: 0 });
    const ok = SetWCA(hwnd(win), { Attribute: 19 /* WCA_ACCENT_POLICY */, Data: buf, SizeOfData: buf.length });
    const corner = Buffer.alloc(4);
    corner.writeInt32LE(2); // DWMWCP_ROUND
    DwmSet(hwnd(win), 33 /* DWMWA_WINDOW_CORNER_PREFERENCE */, corner, 4);
    return !!ok;
  } catch (err) {
    console.warn('[glass] acrylic failed:', err.message);
    return false;
  }
}

/** Send a window behind every other window without activating it. */
function sendToBottom(win) {
  if (!available || win.isDestroyed()) return;
  try {
    // HWND_BOTTOM = 1; SWP_NOSIZE | SWP_NOMOVE | SWP_NOACTIVATE
    SetWindowPos(hwnd(win), 1, 0, 0, 0, 0, 0x0001 | 0x0002 | 0x0010);
  } catch (err) {
    console.warn('[glass] sendToBottom failed:', err.message);
  }
}

module.exports = { applyAcrylic, sendToBottom, get available() { return available; } };
