// Reads the words in a picture using the text reader that is already part of macOS (Vision) or Windows.
// Nothing is installed and nothing leaves the computer.
const { execFile } = require('child_process');
const { winTool, isWin } = require('./windows');

const SCRIPT = `
ObjC.import('Vision'); ObjC.import('Foundation');
function run(argv) {
  const req = $.VNRecognizeTextRequest.alloc.init;
  req.recognitionLevel = 0;               // accurate
  req.usesLanguageCorrection = true;
  const h = $.VNImageRequestHandler.alloc.initWithURLOptions($.NSURL.fileURLWithPath(argv[0]), $.NSDictionary.dictionary);
  h.performRequestsError($.NSArray.arrayWithObject(req), Ref());
  const rs = req.results, out = [];
  for (let i = 0; i < rs.count; i++) { const c = rs.objectAtIndex(i).topCandidates(1); if (c.count) out.push(ObjC.unwrap(c.objectAtIndex(0).string)); }
  return out.join('\\n');
}`;

function readText(pngPath) {
  if (isWin) return winTool(['read', pngPath], 40000).then((out) => out.trim());
  return new Promise((resolve, reject) => {
    execFile('osascript', ['-l', 'JavaScript', '-e', SCRIPT, pngPath], { timeout: 40000, maxBuffer: 8e6 }, (err, out) => {
      if (err) reject(err); else resolve(String(out).trim());
    });
  });
}

module.exports = { readText };
