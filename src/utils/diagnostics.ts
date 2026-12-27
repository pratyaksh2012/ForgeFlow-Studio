import type { Diagnostic, ProjectFile } from '../types/ide';
import { createId } from './id';

function lineColFromIndex(text: string, idx: number): { line: number; column: number } {
  const safe = Math.max(0, Math.min(idx, text.length));
  const slice = text.slice(0, safe);
  const lines = slice.split('\n');
  return { line: lines.length, column: lines[lines.length - 1].length + 1 };
}

export function validateJson(file: ProjectFile): Diagnostic[] {
  const out: Diagnostic[] = [];
  if (!file.content.trim()) return out;
  try {
    JSON.parse(file.content);
  } catch (err) {
    const msg = err instanceof Error ? err.message : 'Invalid JSON syntax';
    const posMatch = msg.match(/position\s+(\d+)/i);
    const lc = posMatch ? lineColFromIndex(file.content, Number(posMatch[1])) : { line: 1, column: 1 };
    let explanation = 'JSON requires double-quoted property names, double-quoted strings, and no trailing commas.';
    if (/trailing comma/i.test(msg) || /Unexpected token\s*\}/i.test(msg)) {
      explanation = 'You may have a trailing comma before a closing brace or bracket, which standard JSON does not allow.';
    } else if (/Unexpected token\s*'/i.test(msg)) {
      explanation = 'JSON only accepts double quotes (") around strings and keys, never single quotes.';
    }
    out.push({
      id: createId('diag'),
      filePath: file.path,
      line: lc.line,
      column: lc.column,
      severity: 'error',
      source: 'json',
      message: msg,
      explanation,
      suggestion: 'Run Format Document after removing trailing commas or fixing quotes.',
    });
  }
  return out;
}

export function validateHtml(file: ProjectFile, checkA11y: boolean): Diagnostic[] {
  const out: Diagnostic[] = [];
  const text = file.content;
  const lines = text.split('\n');

  if (file.path.endsWith('.html') && !/<!doctype\s+html>/i.test(text)) {
    out.push({
      id: createId('diag'),
      filePath: file.path,
      line: 1,
      column: 1,
      severity: 'warning',
      source: 'html',
      message: 'Missing <!DOCTYPE html> declaration',
      explanation: 'Without a DOCTYPE, browsers may enter quirks mode and render layout boxes inconsistently.',
      suggestion: 'Add <!DOCTYPE html> on line 1.',
    });
  }

  const voidTags = new Set([
    'area', 'base', 'br', 'col', 'embed', 'hr', 'img', 'input', 'link', 'meta', 'param', 'source', 'track', 'wbr',
  ]);
  const stack: Array<{ tag: string; line: number; column: number }> = [];
  const tagRe = /<!--[\s\S]*?-->|<\/?([a-zA-Z][\w-]*)([^>]*)>/g;
  let match: RegExpExecArray | null;
  const seenIds = new Map<string, number>();

  while ((match = tagRe.exec(text)) !== null) {
    const raw = match[0];
    if (raw.startsWith('<!--')) continue;
    const tag = match[1].toLowerCase();
    const attrs = match[2] ?? '';
    const isClosing = raw.startsWith('</');
    const isSelfClosing = raw.endsWith('/>') || voidTags.has(tag);
    const lc = lineColFromIndex(text, match.index);

    // Check script/style blocks by skipping inner content? Simple safe check for common tags
    if (!isClosing) {
      if (tag === 'img' && checkA11y && !/\balt\s*=/i.test(attrs)) {
        out.push({
          id: createId('diag'),
          filePath: file.path,
          line: lc.line,
          column: lc.column,
          severity: 'warning',
          source: 'a11y',
          message: '<img> element is missing an alt attribute',
          explanation: 'Screen readers announce alt text for images, and browsers display it if the image fails to load.',
          suggestion: 'Add alt="Describe this image" (or alt="" if purely decorative).',
        });
      }

      if (tag === 'a' && checkA11y && /target\s*=\s*["']_blank["']/i.test(attrs) && !/rel\s*=/i.test(attrs)) {
        out.push({
          id: createId('diag'),
          filePath: file.path,
          line: lc.line,
          column: lc.column,
          severity: 'info',
          source: 'a11y',
          message: 'External link with target="_blank" is missing rel="noopener noreferrer"',
          explanation: 'Adding rel="noopener noreferrer" protects visitors from reverse tabnabbing in older browsers.',
          suggestion: 'Add rel="noopener noreferrer" to the <a> tag.',
        });
      }

      const idMatch = attrs.match(/\bid\s*=\s*["']([^"']+)["']/i);
      if (idMatch) {
        const idVal = idMatch[1];
        if (seenIds.has(idVal)) {
          out.push({
            id: createId('diag'),
            filePath: file.path,
            line: lc.line,
            column: lc.column,
            severity: 'warning',
            source: 'html',
            message: `Duplicate id="${idVal}" (first used on line ${seenIds.get(idVal)})`,
            explanation: 'HTML IDs must be unique per page so CSS rules, labels, and document.getElementById target the right element.',
            suggestion: 'Rename one of the duplicate IDs or switch to a shared class name.',
          });
        } else {
          seenIds.set(idVal, lc.line);
        }
      }

      if (!isSelfClosing && tag !== 'script' && tag !== 'style') {
        stack.push({ tag, line: lc.line, column: lc.column });
      }
    } else if (tag !== 'script' && tag !== 'style') {
      const idx = [...stack].reverse().findIndex((s) => s.tag === tag);
      if (idx === -1) {
        out.push({
          id: createId('diag'),
          filePath: file.path,
          line: lc.line,
          column: lc.column,
          severity: 'error',
          source: 'html',
          message: `Unexpected closing tag </${tag}>`,
          explanation: `There is no matching open <${tag}> tag before this closing tag.`,
          suggestion: `Remove </${tag}> or add a matching <${tag}> opening tag.`,
        });
      } else {
        const popCount = idx + 1;
        for (let i = 0; i < popCount - 1; i++) {
          const orphan = stack.pop();
          if (orphan) {
            out.push({
              id: createId('diag'),
              filePath: file.path,
              line: orphan.line,
              column: orphan.column,
              severity: 'warning',
              source: 'html',
              message: `Unclosed <${orphan.tag}> tag before </${tag}>`,
              explanation: `<${orphan.tag}> was opened inside an outer element and never closed before the outer element ended.`,
              suggestion: `Add </${orphan.tag}> before </${tag}>.`,
            });
          }
        }
        stack.pop();
      }
    }
  }

  for (const unclosed of stack.slice(0, 5)) {
    out.push({
      id: createId('diag'),
      filePath: file.path,
      line: unclosed.line,
      column: unclosed.column,
      severity: 'warning',
      source: 'html',
      message: `Unclosed <${unclosed.tag}> tag`,
      explanation: `Opening tag <${unclosed.tag}> does not have a matching closing tag in this file.`,
      suggestion: `Close it with </${unclosed.tag}>.`,
    });
  }

  if (checkA11y && file.path.endsWith('.html') && !/<html[^>]*\blang=/i.test(text)) {
    const htmlLine = Math.max(1, lines.findIndex((l) => /<html/i.test(l)) + 1);
    out.push({
      id: createId('diag'),
      filePath: file.path,
      line: htmlLine,
      column: 1,
      severity: 'info',
      source: 'a11y',
      message: '<html> element is missing a lang attribute',
      explanation: 'Declaring the page language helps screen readers pronounce text accurately.',
      suggestion: 'Use <html lang="en">.',
    });
  }

  return out;
}

export function validateCss(file: ProjectFile): Diagnostic[] {
  const out: Diagnostic[] = [];
  const text = file.content;
  const cleaned = text.replace(/\/\*[\s\S]*?\*\//g, (m) => m.replace(/[^\n]/g, ' '));
  let depth = 0;
  let lastOpenIdx = 0;

  for (let i = 0; i < cleaned.length; i++) {
    const ch = cleaned[i];
    if (ch === '{') {
      depth++;
      lastOpenIdx = i;
    } else if (ch === '}') {
      depth--;
      if (depth < 0) {
        const lc = lineColFromIndex(text, i);
        out.push({
          id: createId('diag'),
          filePath: file.path,
          line: lc.line,
          column: lc.column,
          severity: 'error',
          source: 'css',
          message: 'Unexpected closing brace "}"',
          explanation: 'There are more closing braces than opening braces in this stylesheet.',
          suggestion: 'Remove the extra "}" or check the rule block above.',
        });
        depth = 0;
      }
    }
  }

  if (depth > 0) {
    const lc = lineColFromIndex(text, lastOpenIdx);
    out.push({
      id: createId('diag'),
      filePath: file.path,
      line: lc.line,
      column: lc.column,
      severity: 'error',
      source: 'css',
      message: `Unclosed CSS block (${depth} missing "}")`,
      explanation: 'A CSS selector or media query block opened with "{" is missing its matching closing brace "}".',
      suggestion: 'Add "}" at the end of the rule block.',
    });
  }

  // Flag empty declarations like "color: ;"
  const lines = cleaned.split('\n');
  lines.forEach((line, idx) => {
    const emptyProp = line.match(/^\s*([a-z-]+)\s*:\s*;/i);
    if (emptyProp) {
      out.push({
        id: createId('diag'),
        filePath: file.path,
        line: idx + 1,
        column: 1,
        severity: 'warning',
        source: 'css',
        message: `Empty value for CSS property "${emptyProp[1]}"`,
        explanation: 'A CSS property was declared without any value, so browsers will ignore it.',
        suggestion: `Provide a valid value for ${emptyProp[1]} or remove the line.`,
      });
    }
  });

  return out;
}

export function validateJs(file: ProjectFile): Diagnostic[] {
  const out: Diagnostic[] = [];
  const text = file.content;
  if (!text.trim()) return out;

  // Strip ES module import/export keywords carefully just for syntax check via Function constructor
  const isModuleLike = /^\s*(import|export)\s/m.test(text);
  if (!isModuleLike && !file.path.endsWith('.jsx') && !file.path.endsWith('.tsx')) {
    try {
      // Syntax parse only — never executes the function body
      new Function(text);
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'JavaScript syntax error';
      let explanation = 'The JavaScript parser encountered syntax it could not understand.';
      if (/Unexpected end of input/i.test(msg)) {
        explanation = 'A bracket, parenthesis, brace, or string literal is likely unclosed before the end of the file.';
      } else if (/Unexpected token/i.test(msg)) {
        explanation = 'Check for a missing comma, extra punctuation, or malformed statement near the reported line.';
      } else if (/already been declared/i.test(msg)) {
        explanation = 'A variable declared with let or const is declared more than once in the same scope.';
      }
      out.push({
        id: createId('diag'),
        filePath: file.path,
        line: 1,
        column: 1,
        severity: 'error',
        source: 'js',
        message: msg,
        explanation,
        suggestion: 'Inspect matching braces (), {}, [] and string quotes.',
      });
    }
  }

  // Check common bracket balance even for JSX/ES modules
  const pairs: Record<string, string> = { '(': ')', '[': ']', '{': '}' };
  const closeToOpen: Record<string, string> = { ')': '(', ']': '[', '}': '{' };
  const stack: Array<{ ch: string; idx: number }> = [];
  let inSingle = false;
  let inDouble = false;
  let inTemplate = false;
  let inLineComment = false;
  let inBlockComment = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];
    const prev = text[i - 1];

    if (inLineComment) {
      if (ch === '\n') inLineComment = false;
      continue;
    }
    if (inBlockComment) {
      if (ch === '*' && next === '/') {
        inBlockComment = false;
        i++;
      }
      continue;
    }
    if (!inSingle && !inDouble && !inTemplate) {
      if (ch === '/' && next === '/') {
        inLineComment = true;
        i++;
        continue;
      }
      if (ch === '/' && next === '*') {
        inBlockComment = true;
        i++;
        continue;
      }
    }
    if (ch === "'" && !inDouble && !inTemplate && prev !== '\\') {
      inSingle = !inSingle;
      continue;
    }
    if (ch === '"' && !inSingle && !inTemplate && prev !== '\\') {
      inDouble = !inDouble;
      continue;
    }
    if (ch === '`' && !inSingle && !inDouble && prev !== '\\') {
      inTemplate = !inTemplate;
      continue;
    }
    if (inSingle || inDouble || inTemplate) continue;

    if (pairs[ch]) {
      stack.push({ ch, idx: i });
    } else if (closeToOpen[ch]) {
      const top = stack[stack.length - 1];
      if (!top || top.ch !== closeToOpen[ch]) {
        const lc = lineColFromIndex(text, i);
        out.push({
          id: createId('diag'),
          filePath: file.path,
          line: lc.line,
          column: lc.column,
          severity: 'error',
          source: 'js',
          message: `Unmatched closing "${ch}"`,
          explanation: `The parser found "${ch}" without a matching opening "${closeToOpen[ch]}".`,
          suggestion: `Check the expression ending on line ${lc.line}.`,
        });
        break;
      }
      stack.pop();
    }
  }

  return out;
}

export function analyzeProject(
  files: ProjectFile[],
  options: { a11yAudit: boolean; jsonValidator: boolean }
): Diagnostic[] {
  const diagnostics: Diagnostic[] = [];
  for (const file of files) {
    if (file.isDirectory) continue;
    if (file.language === 'json' && options.jsonValidator) {
      diagnostics.push(...validateJson(file));
    } else if (file.language === 'html') {
      diagnostics.push(...validateHtml(file, options.a11yAudit));
    } else if (file.language === 'css') {
      diagnostics.push(...validateCss(file));
    } else if (file.language === 'javascript') {
      diagnostics.push(...validateJs(file));
    }
  }
  return diagnostics;
}
