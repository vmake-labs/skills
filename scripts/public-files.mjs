import { isUtf8 } from "node:buffer";
import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

const rules = [
  ["non-production environment", /(?:\bCLI_(?:BUILD_)?ENV|--env)["']?(?:\s*[:=]\s*|\s+)["']?(?:dev|test|pre|beta|stage|staging|sandbox)\b|(?:^|[./\s])(?:dev|pre|beta|preprod|staging|sandbox|test)[.-][\w-]+\.[a-z]{2,}\b/i],
  ["private address", /\blocalhost\b|\.(?:internal|corp|intranet|local|lan)\b|\[::1\]|\b(?:10\.\d+|127\.\d+|192\.168|172\.(?:1[6-9]|2\d|3[01])|169\.254)\.\d+\.\d+\b/i],
  ["user path", /\/(?:Users|home)\/|[A-Z]:[\\/]Users[\\/]/i],
  ["possible credential", /(?:\b|_)(?:(?:api|access|secret)[_-]?key|(?:access|refresh|auth|id)?[_-]?token|client[_-]?secret|password|session[_-]?id|cookie|signature)["']?\s*[:=]\s*["']?[\w.+/%-]/i],
  ["possible credential", /-----BEGIN [^-]*PRIVATE KEY-----|\bBearer\s+[\w.-]+|Authorization:\s*Basic\s+\S+|https?:\/\/[^\s/]+:[^\s/]+@/i],
  ["possible credential", /\b(?:(?:sk-|gh[pousr]_|github_pat_|npm_|xox[baprs]-)[\w-]{12,}|AKIA[A-Z0-9]{16}|eyJ[\w-]+\.eyJ[\w-]+\.[\w-]+)/],
];

function scan(file, text) {
  for (const [index, line] of text.split(/\r\n?|\n/).entries()) {
    for (const [reason, pattern] of rules) {
      if (pattern.test(line)) throw new Error(`${file}:${index + 1}: ${reason}`);
    }
  }
}

function checkIcon(file, bytes) {
  let offset = 8;
  const signatureOk = bytes.subarray(0, 8).toString("hex") === "89504e470d0a1a0a";
  let hasData = false;
  while (signatureOk && offset + 12 <= bytes.length) {
    const size = bytes.readUInt32BE(offset);
    const type = bytes.toString("latin1", offset + 4, offset + 8);
    if (offset === 8 && (type !== "IHDR" || size !== 13)) break;
    const start = offset + 8;
    offset += 12 + size;
    if (type === "IEND" && !size && offset === bytes.length && hasData) return;
    if (type === "IDAT") hasData = true;
    if (type === "tEXt") {
      const text = bytes.toString("latin1", start, start + size);
      if (!text.startsWith("Software\0")) break;
      scan(file, text);
    } else if (!["IHDR", "PLTE", "IDAT", "tRNS", "pHYs", "sRGB", "gAMA"].includes(type)) break;
  }
  throw new Error(`${file}: invalid PNG or unexpected metadata`);
}

export function publicFiles(root) {
  const files = new Map();
  function walk(dir) {
    for (const entry of readdirSync(join(root, dir), { withFileTypes: true })) {
      if (!dir && [".git", "node_modules"].includes(entry.name)) continue;
      const file = dir ? dir + "/" + entry.name : entry.name;
      if (entry.isSymbolicLink()) throw new Error(`${file}: symlink`);
      if (/^(\.env(\..*)?|\.npmrc|credentials\.json|id_(rsa|ed25519)|.*\.(pem|key|p12))$/i.test(entry.name)) {
        throw new Error(`${file}: sensitive filename`);
      }
      if (entry.isDirectory()) {
        walk(file);
        continue;
      }
      if (!entry.isFile()) throw new Error(`${file}: unsupported file type`);
      const bytes = readFileSync(join(root, file));
      if (file.endsWith(".png")) {
        checkIcon(file, bytes);
        files.set(file, "");
      } else {
        if (!isUtf8(bytes) || bytes.includes(0)) throw new Error(`${file}: unexpected binary file`);
        const text = bytes.toString();
        scan(file, text);
        files.set(file, text);
      }
    }
  }
  walk("");
  return files;
}
