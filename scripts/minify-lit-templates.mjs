// Post-tsc TypeScript AST minifier for Lit `css`, `html`, and `svg` tagged template literals.
//
// - Only transforms tagged template literals whose tag identifier is imported from `lit` or `lit/*`.
// - Preserves quoted CSS strings, `calc(...)` operator spacing, and descendant pseudo-class spaces before `:`.
// - Skips any `html` / `svg` template containing `<pre>`, `<code>`, `<textarea>`, `<script>`, or `<style>`.
// - Composes companion `.js.map` source maps (or emits a fresh v3 map for Vite build transforms).
//
// Usage:
//   node scripts/minify-lit-templates.mjs [dist-dir]
import { existsSync, mkdirSync, readdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, relative, resolve, sep } from "node:path";
import { fileURLToPath } from "node:url";
import ts from "typescript";

const VLQ_CHARS = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789+/";
const VLQ_LOOKUP = new Int8Array(128).fill(-1);
for (let i = 0; i < VLQ_CHARS.length; i += 1) {
  VLQ_LOOKUP[VLQ_CHARS.charCodeAt(i)] = i;
}

function encodeVlq(value) {
  let vlq = value < 0 ? (-value << 1) + 1 : value << 1;
  let out = "";
  do {
    let digit = vlq & 31;
    vlq >>>= 5;
    if (vlq > 0) digit |= 32;
    out += VLQ_CHARS[digit];
  } while (vlq > 0);
  return out;
}

function decodeMappings(mappings) {
  const lines = mappings.split(";");
  const decoded = [];
  let srcIdx = 0;
  let srcLine = 0;
  let srcCol = 0;
  let nameIdx = 0;

  for (let lineIdx = 0; lineIdx < lines.length; lineIdx += 1) {
    const raw = lines[lineIdx];
    const segs = [];
    if (!raw) {
      decoded.push(segs);
      continue;
    }
    let genCol = 0;
    let i = 0;
    while (i < raw.length) {
      const nums = [];
      while (i < raw.length && raw[i] !== ",") {
        let result = 0;
        let shift = 0;
        let cont = true;
        while (cont && i < raw.length) {
          const code = raw.charCodeAt(i++);
          const digit = code < 128 ? VLQ_LOOKUP[code] : -1;
          if (digit < 0) break;
          cont = (digit & 32) !== 0;
          result += (digit & 31) << shift;
          shift += 5;
        }
        const neg = (result & 1) === 1;
        nums.push(neg ? -(result >> 1) : result >> 1);
      }
      if (i < raw.length && raw[i] === ",") i += 1;
      if (nums.length >= 4) {
        genCol += nums[0];
        srcIdx += nums[1];
        srcLine += nums[2];
        srcCol += nums[3];
        if (nums.length >= 5) {
          nameIdx += nums[4];
          segs.push([genCol, srcIdx, srcLine, srcCol, nameIdx]);
        } else {
          segs.push([genCol, srcIdx, srcLine, srcCol]);
        }
      } else if (nums.length === 1) {
        genCol += nums[0];
        segs.push([genCol]);
      }
    }
    decoded.push(segs);
  }
  return decoded;
}

function encodeMappings(lineSegments) {
  let prevSrcIdx = 0;
  let prevSrcLine = 0;
  let prevSrcCol = 0;
  let prevNameIdx = 0;
  const encodedLines = new Array(lineSegments.length);

  for (let lineIdx = 0; lineIdx < lineSegments.length; lineIdx += 1) {
    const segs = lineSegments[lineIdx];
    if (!segs || segs.length === 0) {
      encodedLines[lineIdx] = "";
      continue;
    }
    segs.sort((a, b) => a[0] - b[0]);
    let prevGenCol = 0;
    const parts = [];
    for (const seg of segs) {
      let s = encodeVlq(seg[0] - prevGenCol);
      prevGenCol = seg[0];
      if (seg.length >= 4) {
        s += encodeVlq(seg[1] - prevSrcIdx);
        prevSrcIdx = seg[1];
        s += encodeVlq(seg[2] - prevSrcLine);
        prevSrcLine = seg[2];
        s += encodeVlq(seg[3] - prevSrcCol);
        prevSrcCol = seg[3];
        if (seg.length >= 5) {
          s += encodeVlq(seg[4] - prevNameIdx);
          prevNameIdx = seg[4];
        }
      }
      parts.push(s);
    }
    encodedLines[lineIdx] = parts.join(",");
  }
  return encodedLines.join(";");
}

function computeLineStarts(text) {
  const starts = [0];
  for (let i = 0; i < text.length; i += 1) {
    if (text.charCodeAt(i) === 10) starts.push(i + 1);
  }
  return starts;
}

function offsetToLineCol(lineStarts, offset) {
  let lo = 0;
  let hi = lineStarts.length - 1;
  while (lo <= hi) {
    const mid = (lo + hi) >> 1;
    if (lineStarts[mid] <= offset) lo = mid + 1;
    else hi = mid - 1;
  }
  const line = Math.max(0, hi);
  return [line, offset - lineStarts[line]];
}

function mapOrigOffset(origOffset, edits) {
  let delta = 0;
  for (let i = 0; i < edits.length; i += 1) {
    const e = edits[i];
    if (origOffset < e.start) break;
    if (origOffset >= e.end) {
      delta += e.text.length - (e.end - e.start);
    } else {
      return e.start + delta;
    }
  }
  return origOffset + delta;
}

function composeSourceMap(existingMap, origCode, newCode, edits) {
  const origStarts = computeLineStarts(origCode);
  const newStarts = computeLineStarts(newCode);
  const decoded = decodeMappings(existingMap.mappings ?? "");
  const outLines = Array.from({ length: newStarts.length }, () => []);

  for (let origLine = 0; origLine < decoded.length; origLine += 1) {
    const lineStart = origStarts[origLine] ?? origCode.length;
    for (const seg of decoded[origLine]) {
      const origOffset = lineStart + seg[0];
      const newOffset = mapOrigOffset(origOffset, edits);
      const [newLine, newCol] = offsetToLineCol(newStarts, newOffset);
      if (newLine < outLines.length) {
        if (seg.length >= 5) {
          outLines[newLine].push([newCol, seg[1], seg[2], seg[3], seg[4]]);
        } else if (seg.length >= 4) {
          outLines[newLine].push([newCol, seg[1], seg[2], seg[3]]);
        } else {
          outLines[newLine].push([newCol]);
        }
      }
    }
  }

  return {
    ...existingMap,
    mappings: encodeMappings(outLines),
  };
}

function buildDirectSourceMap(filename, origCode, newCode, edits) {
  const origStarts = computeLineStarts(origCode);
  const newStarts = computeLineStarts(newCode);
  const outLines = Array.from({ length: newStarts.length }, () => []);

  // Map start of every original line to its corresponding position in newCode
  for (let origLine = 0; origLine < origStarts.length; origLine += 1) {
    const origOffset = origStarts[origLine];
    const newOffset = mapOrigOffset(origOffset, edits);
    const [newLine, newCol] = offsetToLineCol(newStarts, newOffset);
    if (newLine < outLines.length) {
      outLines[newLine].push([newCol, 0, origLine, 0]);
    }
  }
  // Map the exact character after each edit so post-template code on the same line maps accurately
  for (const e of edits) {
    const [origLine, origCol] = offsetToLineCol(origStarts, e.end);
    const newOffset = mapOrigOffset(e.end, edits);
    const [newLine, newCol] = offsetToLineCol(newStarts, newOffset);
    if (newLine < outLines.length) {
      outLines[newLine].push([newCol, 0, origLine, origCol]);
    }
  }

  return {
    version: 3,
    file: basename(filename),
    sources: [basename(filename)],
    names: [],
    mappings: encodeMappings(outLines),
  };
}

const PLACEHOLDER_PREFIX = "\uE000LIT_EXPR_";
const PLACEHOLDER_SUFFIX = "\uE001";

function joinChunks(chunks) {
  if (chunks.length === 1) return chunks[0];
  let out = chunks[0];
  for (let i = 1; i < chunks.length; i += 1) {
    out += `${PLACEHOLDER_PREFIX}${i - 1}${PLACEHOLDER_SUFFIX}${chunks[i]}`;
  }
  return out;
}

function splitChunks(text, count) {
  if (count === 1) return [text];
  const out = new Array(count);
  let cursor = 0;
  for (let i = 0; i < count - 1; i += 1) {
    const marker = `${PLACEHOLDER_PREFIX}${i}${PLACEHOLDER_SUFFIX}`;
    const idx = text.indexOf(marker, cursor);
    if (idx < 0) return null;
    out[i] = text.slice(cursor, idx);
    cursor = idx + marker.length;
  }
  out[count - 1] = text.slice(cursor);
  return out;
}

/**
 * Minifies CSS chunks safely while preserving quoted strings, `calc(...)` operator spacing,
 * and descendant pseudo-class spaces before `:`.
 */
export function minifyCssChunks(chunks) {
  const joined = joinChunks(chunks);
  // Tokenize into quoted strings (preserved verbatim) vs unquoted CSS segments.
  let out = "";
  let i = 0;
  const len = joined.length;

  const flushUnquoted = (seg) => {
    if (!seg) return "";
    // Collapse whitespace runs to a single space
    let s = seg.replace(/[ \t\r\n\f]+/g, " ");
    // Remove whitespace around safe structural punctuation ({ } ; ,) and after : and ( and before )
    // Note: intentionally NEVER strip space BEFORE `:` (preserves `.a :hover`, `.a ::part(x)`),
    // and NEVER strip spaces around `+` or `-` (preserves `calc(100% - 4px)` and `a + b`).
    s = s.replace(/\s*([{};,])\s*/g, "$1");
    s = s.replace(/:\s+/g, ":");
    s = s.replace(/\(\s+/g, "(");
    s = s.replace(/\s+\)/g, ")");
    // Drop redundant trailing semicolons immediately before `}`
    s = s.replace(/;+\}/g, "}");
    return s;
  };

  let buf = "";
  while (i < len) {
    const ch = joined[i];
    if (ch === '"' || ch === "'") {
      out += flushUnquoted(buf);
      buf = "";
      const quote = ch;
      let j = i + 1;
      while (j < len) {
        if (joined[j] === "\\") {
          j += 2;
          continue;
        }
        if (joined[j] === quote) {
          j += 1;
          break;
        }
        j += 1;
      }
      out += joined.slice(i, j);
      i = j;
      continue;
    }
    if (ch === "/" && joined[i + 1] === "*") {
      const end = joined.indexOf("*/", i + 2);
      if (end >= 0) {
        // Insert a space separator if comment sat between two identifier chars
        const prev = buf[buf.length - 1] ?? out[out.length - 1] ?? "";
        const next = joined[end + 2] ?? "";
        if (/[A-Za-z0-9_-]/.test(prev) && /[A-Za-z0-9_-]/.test(next)) {
          buf += " ";
        }
        i = end + 2;
        continue;
      }
    }
    buf += ch;
    i += 1;
  }
  out += flushUnquoted(buf);
  out = out.trim();
  const split = splitChunks(out, chunks.length);
  return split ?? chunks;
}

const WHITESPACE_SENSITIVE_TAG_RE = /<(?:pre|code|textarea|script|style)\b/i;
const INLINE_TAG_NAMES = new Set([
  "a",
  "abbr",
  "b",
  "bdi",
  "bdo",
  "cite",
  "data",
  "del",
  "dfn",
  "em",
  "i",
  "ins",
  "kbd",
  "label",
  "mark",
  "q",
  "s",
  "samp",
  "small",
  "span",
  "strong",
  "sub",
  "sup",
  "time",
  "u",
  "var",
  "lustrous-badge",
  "lustrous-icon",
  "lustrous-kbd",
  "lustrous-link",
  "lustrous-text",
]);

/**
 * Minifies HTML / SVG template chunks safely.
 * Returns `null` when the template contains whitespace-sensitive tags (`<pre>`, `<code>`,
 * `<textarea>`, `<script>`, `<style>`).
 */
export function minifyHtmlChunks(chunks) {
  const joined = joinChunks(chunks);
  if (WHITESPACE_SENSITIVE_TAG_RE.test(joined)) return null;

  // Strip author HTML comments (keep any `<!--lit-...` markers if ever present)
  let s = joined.replace(/<!--(?!\s*lit-)[\s\S]*?-->/g, "");

  // Process tag interiors and text runs separately so quoted attribute values stay intact
  let out = "";
  let i = 0;
  const len = s.length;
  let lastTagName = "";
  let lastWasClose = false;

  while (i < len) {
    const lt = s.indexOf("<", i);
    if (lt < 0) {
      out += s.slice(i).replace(/[ \t\r\n]+/g, " ");
      break;
    }
    if (lt > i) {
      const text = s.slice(i, lt);
      const hasNewline = text.includes("\n") || text.includes("\r");
      const nextTagMatch = /^<\/?([A-Za-z][A-Za-z0-9-]*)/.exec(s.slice(lt));
      const nextTagName = nextTagMatch ? nextTagMatch[1].toLowerCase() : "";
      if (
        hasNewline &&
        /^\s+$/.test(text) &&
        !(lastWasClose && INLINE_TAG_NAMES.has(lastTagName)) &&
        !INLINE_TAG_NAMES.has(nextTagName)
      ) {
        // Pure inter-tag indentation between non-inline elements
      } else {
        out += text.replace(/[ \t\r\n]+/g, " ");
      }
    }

    // Scan to closing `>` of this tag, respecting quoted attribute values
    let j = lt + 1;
    let inQuote = "";
    while (j < len) {
      const c = s[j];
      if (inQuote) {
        if (c === inQuote) inQuote = "";
      } else if (c === '"' || c === "'") {
        inQuote = c;
      } else if (c === ">") {
        j += 1;
        break;
      }
      j += 1;
    }
    const rawTag = s.slice(lt, j);
    const tagMatch = /^<(\/?)([A-Za-z][A-Za-z0-9-]*)/.exec(rawTag);
    lastWasClose = Boolean(tagMatch && tagMatch[1] === "/");
    lastTagName = tagMatch ? tagMatch[2].toLowerCase() : "";

    // Minify whitespace inside tag outside quoted attribute values
    let compactTag = "";
    let k = 0;
    let q = "";
    let segStart = 0;
    const flushTagSeg = (seg) => seg.replace(/[ \t\r\n]+/g, " ").replace(/\s*=\s*/g, "=");
    while (k < rawTag.length) {
      const c = rawTag[k];
      if (q) {
        if (c === q) {
          compactTag += rawTag.slice(segStart, k + 1);
          segStart = k + 1;
          q = "";
        }
      } else if (c === '"' || c === "'") {
        compactTag += flushTagSeg(rawTag.slice(segStart, k));
        segStart = k;
        q = c;
      }
      k += 1;
    }
    compactTag += flushTagSeg(rawTag.slice(segStart));
    compactTag = compactTag.replace(/\s+(\/?>)$/, "$1");
    out += compactTag;
    i = j;
  }

  out = out.trim();
  const split = splitChunks(out, chunks.length);
  return split ?? chunks;
}

function collectLitTagImports(sourceFile) {
  const tags = new Map();
  for (const stmt of sourceFile.statements) {
    if (!ts.isImportDeclaration(stmt)) continue;
    if (!ts.isStringLiteral(stmt.moduleSpecifier)) continue;
    const spec = stmt.moduleSpecifier.text;
    if (spec !== "lit" && !spec.startsWith("lit/")) continue;
    const bindings = stmt.importClause?.namedBindings;
    if (!bindings || !ts.isNamedImports(bindings)) continue;
    for (const el of bindings.elements) {
      const imported = (el.propertyName ?? el.name).text;
      if (imported === "css" || imported === "html" || imported === "svg") {
        tags.set(el.name.text, imported);
      }
    }
  }
  return tags;
}

const TS_DECORATE_HELPER_SOURCE = `export function __decorate(decorators, target, key, desc) {
  var c = arguments.length, r = c < 3 ? target : desc === null ? (desc = Object.getOwnPropertyDescriptor(target, key)) : desc, d;
  if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
  else for (var i = decorators.length - 1; i >= 0; i--) if ((d = decorators[i])) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
  return c > 3 && r && Object.defineProperty(target, key, r), r;
}
`;

function findInlineTsDecorate(sourceFile, code) {
  for (const stmt of sourceFile.statements) {
    if (!ts.isVariableStatement(stmt)) continue;
    if (stmt.declarationList.declarations.length !== 1) continue;
    const decl = stmt.declarationList.declarations[0];
    if (!ts.isIdentifier(decl.name) || decl.name.text !== "__decorate") continue;
    if (!decl.initializer) continue;
    const initText = code.slice(decl.initializer.getStart(sourceFile), decl.initializer.getEnd());
    if (initText.startsWith("(this && this.__decorate)")) {
      return { start: stmt.getStart(sourceFile), end: stmt.getEnd() };
    }
  }
  return null;
}

/**
 * Minifies all Lit `css`, `html`, and `svg` tagged template literals in `code`,
 * and optionally hoists TypeScript's inline `var __decorate = ...` helper to a
 * shared ESM import (`options.decorateImportPath`).
 * When `existingMap` is provided, composes the updated sourcemap; otherwise emits
 * a direct v3 sourcemap when `changed` is true.
 */
export function minifyLitTemplates(code, filename = "module.js", existingMap = null, options = {}) {
  const scriptKind = filename.endsWith(".ts") ? ts.ScriptKind.TS : ts.ScriptKind.JS;
  const sf = ts.createSourceFile(filename, code, ts.ScriptTarget.ESNext, true, scriptKind);
  const tagMap = collectLitTagImports(sf);
  const stats = { cssCount: 0, htmlCount: 0, svgCount: 0, skippedCount: 0, decorateHoisted: false, changed: false };
  const edits = [];

  if (options.decorateImportPath) {
    const inlineDecorate = findInlineTsDecorate(sf, code);
    if (inlineDecorate) {
      edits.push({
        start: inlineDecorate.start,
        end: inlineDecorate.end,
        text: `import { __decorate } from "${options.decorateImportPath}";`,
      });
      stats.decorateHoisted = true;
    }
  }

  if (tagMap.size > 0) {
    const visit = (node) => {
      if (ts.isTaggedTemplateExpression(node) && ts.isIdentifier(node.tag)) {
        const kind = tagMap.get(node.tag.text);
        if (kind) {
          const tmpl = node.template;
          const ranges = [];
          const rawChunks = [];
          if (ts.isNoSubstitutionTemplateLiteral(tmpl)) {
            const start = tmpl.getStart(sf) + 1;
            const end = tmpl.getEnd() - 1;
            ranges.push({ start, end });
            rawChunks.push(code.slice(start, end));
          } else if (ts.isTemplateExpression(tmpl)) {
            const headStart = tmpl.head.getStart(sf) + 1;
            const headEnd = tmpl.head.getEnd() - 2;
            ranges.push({ start: headStart, end: headEnd });
            rawChunks.push(code.slice(headStart, headEnd));
            for (const span of tmpl.templateSpans) {
              const lit = span.literal;
              const litStart = lit.getStart(sf) + 1;
              const litEnd = lit.getEnd() - (ts.isTemplateMiddle(lit) ? 2 : 1);
              ranges.push({ start: litStart, end: litEnd });
              rawChunks.push(code.slice(litStart, litEnd));
            }
          }

          if (rawChunks.length > 0) {
            const minified = kind === "css" ? minifyCssChunks(rawChunks) : minifyHtmlChunks(rawChunks);
            if (minified === null) {
              stats.skippedCount += 1;
            } else {
              if (kind === "css") stats.cssCount += 1;
              else if (kind === "html") stats.htmlCount += 1;
              else stats.svgCount += 1;

              for (let i = 0; i < ranges.length; i += 1) {
                if (minified[i] !== rawChunks[i]) {
                  edits.push({ start: ranges[i].start, end: ranges[i].end, text: minified[i] });
                }
              }
            }
          }
        }
      }
      ts.forEachChild(node, visit);
    };

    visit(sf);
  }

  if (edits.length === 0) {
    return { code, map: existingMap, stats };
  }

  edits.sort((a, b) => a.start - b.start);
  let out = "";
  let cursor = 0;
  for (const e of edits) {
    out += code.slice(cursor, e.start) + e.text;
    cursor = e.end;
  }
  out += code.slice(cursor);

  stats.changed = out !== code;
  if (!stats.changed) {
    return { code, map: existingMap, stats };
  }

  const map = existingMap
    ? composeSourceMap(existingMap, code, out, edits)
    : buildDirectSourceMap(filename, code, out, edits);

  return { code: out, map, stats };
}

function collectJsFiles(dir, out = []) {
  for (const entry of readdirSync(dir, { withFileTypes: true })) {
    const full = join(dir, entry.name);
    if (entry.isDirectory()) collectJsFiles(full, out);
    else if (entry.isFile() && entry.name.endsWith(".js")) out.push(full);
  }
  return out;
}

export function minifyDistDirectory(distDir) {
  const helperPath = join(distDir, "internal", "ts-decorate.js");
  const files = collectJsFiles(distDir).filter((f) => resolve(f) !== resolve(helperPath));
  let totalSaved = 0;
  let filesModified = 0;
  let cssCount = 0;
  let htmlCount = 0;
  let svgCount = 0;
  let skippedCount = 0;
  let decorateHoistedCount = 0;

  for (const file of files) {
    const orig = readFileSync(file, "utf8");
    const mapPath = `${file}.map`;
    const existingMap = existsSync(mapPath) ? JSON.parse(readFileSync(mapPath, "utf8")) : null;
    let relHelper = relative(dirname(file), helperPath).split(sep).join("/");
    if (!relHelper.startsWith(".")) relHelper = `./${relHelper}`;
    const { code, map, stats } = minifyLitTemplates(orig, file, existingMap, {
      decorateImportPath: relHelper,
    });
    cssCount += stats.cssCount;
    htmlCount += stats.htmlCount;
    svgCount += stats.svgCount;
    skippedCount += stats.skippedCount;
    if (stats.decorateHoisted) decorateHoistedCount += 1;
    if (stats.changed) {
      writeFileSync(file, code, "utf8");
      if (existingMap && map) {
        writeFileSync(mapPath, JSON.stringify(map), "utf8");
      }
      totalSaved += Buffer.byteLength(orig, "utf8") - Buffer.byteLength(code, "utf8");
      filesModified += 1;
    }
  }

  if (decorateHoistedCount > 0) {
    mkdirSync(dirname(helperPath), { recursive: true });
    writeFileSync(helperPath, TS_DECORATE_HELPER_SOURCE, "utf8");
    totalSaved -= Buffer.byteLength(TS_DECORATE_HELPER_SOURCE, "utf8");
  }

  return { filesModified, totalSaved, cssCount, htmlCount, svgCount, skippedCount, decorateHoistedCount };
}

const isMain = process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url);
if (isMain) {
  const targetDir = resolve(process.argv[2] ?? fileURLToPath(new URL("../dist", import.meta.url)));
  const summary = minifyDistDirectory(targetDir);
  console.log(
    `Minified Lit templates in ${summary.filesModified} file(s): ` +
      `${summary.cssCount} css, ${summary.htmlCount} html, ${summary.svgCount} svg ` +
      `(${summary.skippedCount} whitespace-sensitive skipped, ${summary.decorateHoistedCount} __decorate hoisted), ` +
      `saved ${(summary.totalSaved / 1024).toFixed(1)} KiB.`,
  );
}
