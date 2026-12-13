// The list of windows on screen, front to back. Only names and sizes: nothing is captured here.
const path = require('path');
const { execFile } = require('child_process');

const isWin = process.platform === 'win32';

const SCRIPT = `
ObjC.import('CoreGraphics');
function run() {
  const o = $.kCGWindowListOptionOnScreenOnly | $.kCGWindowListExcludeDesktopElements;
  const l = ObjC.deepUnwrap(ObjC.castRefToObject($.CGWindowListCopyWindowInfo(o, $.kCGNullWindowID)));
  return JSON.stringify(l.map((w) => ({ id: w.kCGWindowNumber, owner: w.kCGWindowOwnerName || '', name: w.kCGWindowName || '',
    layer: w.kCGWindowLayer, pid: w.kCGWindowOwnerPID, w: w.kCGWindowBounds ? w.kCGWindowBounds.Width : 0, h: w.kCGWindowBounds ? w.kCGWindowBounds.Height : 0 })));
}`;

// Windows: everything is done by one small script that uses only what Windows already has
function winTool(args, timeout = 20000) {
  const script = path.join(__dirname, 'windows-tools.ps1').replace('app.asar', 'app.asar.unpacked');       // PowerShell cannot read inside the packed app
  return new Promise((resolve, reject) => {
    execFile('powershell.exe', ['-NoProfile', '-NonInteractive', '-ExecutionPolicy', 'Bypass', '-File', script, ...args],
      { timeout, maxBuffer: 8e6, windowsHide: true }, (err, out) => (err ? reject(err) : resolve(String(out))));
  });
}

function list() {
  if (isWin) return winTool(['list']).then((out) => JSON.parse(out));     // if this fails she does not look at all
  return new Promise((resolve) => {
    execFile('osascript', ['-l', 'JavaScript', '-e', SCRIPT], { timeout: 8000, maxBuffer: 4e6 }, (err, out) => {
      if (err) return resolve([]);
      try { resolve(JSON.parse(out)); } catch (_) { resolve([]); }
    });
  });
}

// real application windows (not menu bar, dock or overlays), excluding our own app, frontmost first
async function appWindows(ownPid) {
  return (await list()).filter((w) => w.layer === 0 && w.pid !== ownPid && w.w > 120 && w.h > 80);
}

module.exports = { appWindows, winTool, isWin };
