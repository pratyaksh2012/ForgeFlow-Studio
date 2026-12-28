import type { AssetItem, Project } from '../types/ide';
import { normalizePath } from './id';

const BRIDGE_SCRIPT = `<script>
(function() {
  function serialize(args) {
    return Array.prototype.slice.call(args).map(function(a) {
      if (a instanceof Error) return a.name + ': ' + a.message;
      if (typeof a === 'object' && a !== null) {
        try { return JSON.stringify(a); } catch (e) { return String(a); }
      }
      return String(a);
    }).join(' ');
  }
  ['log', 'info', 'warn', 'error'].forEach(function(level) {
    var orig = console[level];
    console[level] = function() {
      try {
        window.parent.postMessage({
          source: 'forgeflow-preview',
          type: 'console',
          level: level,
          message: serialize(arguments)
        }, '*');
      } catch (e) {}
      if (orig) orig.apply(console, arguments);
    };
  });
  window.addEventListener('error', function(e) {
    window.parent.postMessage({
      source: 'forgeflow-preview',
      type: 'error',
      level: 'error',
      message: (e.message || 'Runtime Error') + (e.lineno ? ' (line ' + e.lineno + ')' : ''),
      line: e.lineno || 1,
      column: e.colno || 1
    }, '*');
  });
  window.addEventListener('unhandledrejection', function(e) {
    var reason = e.reason && e.reason.message ? e.reason.message : String(e.reason);
    window.parent.postMessage({
      source: 'forgeflow-preview',
      type: 'error',
      level: 'error',
      message: 'Unhandled Promise Rejection: ' + reason
    }, '*');
  });
  window.addEventListener('load', function() {
    window.parent.postMessage({
      source: 'forgeflow-preview',
      type: 'loaded'
    }, '*');
  });
})();
</script>`;

function resolveFile(project: Project, rawRef: string): string | null {
  const clean = normalizePath(rawRef.replace(/^\.\//, '').split('?')[0].split('#')[0]);
  if (!clean) return null;
  const exact = project.files.find((f) => !f.isDirectory && normalizePath(f.path) === clean);
  if (exact) return exact.content;
  const byName = project.files.find((f) => !f.isDirectory && f.name === clean.split('/').pop());
  return byName ? byName.content : null;
}

function resolveAssetUrl(assets: AssetItem[], projectId: string, rawRef: string): string | null {
  const clean = normalizePath(rawRef.replace(/^\.\//, ''));
  const fileName = clean.split('/').pop();
  const asset = assets.find(
    (a) =>
      a.projectId === projectId &&
      (normalizePath(a.folder ? `${a.folder}/${a.name}` : a.name) === clean || a.name === fileName)
  );
  return asset ? asset.dataUrl : null;
}

export function bundleProjectPreview(project: Project, assets: AssetItem[]): {
  html: string;
  runnable: boolean;
  notice?: string;
} {
  if (project.runtimeMode === 'external') {
    const entry = project.files.find((f) => !f.isDirectory && f.path === project.entryFile) || project.files.find((f) => !f.isDirectory);
    return {
      runnable: false,
      notice: project.runtimeNote,
      html: `<!doctype html><html><head><meta charset="utf-8"><style>
        body{margin:0;padding:32px;font-family:system-ui,-apple-system,sans-serif;background:#0d1017;color:#e6eaf2;line-height:1.6}
        .box{max-width:560px;margin:48px auto;padding:28px;border:1px solid #222938;border-radius:10px;background:#131720}
        h1{font-size:18px;margin:0 0 8px}
        p{color:#a1abbd;font-size:13px;margin:0 0 16px}
        code{background:#0b0e14;padding:2px 6px;border-radius:4px;font-family:ui-monospace,monospace;font-size:12px;color:#60a5fa}
      </style></head><body><div class="box">
        <h1>External runtime required (${project.framework})</h1>
        <p>${project.runtimeNote}</p>
        <p>Entry file: <code>${entry?.path ?? project.entryFile}</code>. You can edit, validate, snapshot, and export this project as a ZIP archive to run it locally.</p>
      </div></body></html>`,
    };
  }

  const htmlFile =
    project.files.find((f) => !f.isDirectory && normalizePath(f.path) === normalizePath(project.entryFile) && f.language === 'html') ||
    project.files.find((f) => !f.isDirectory && normalizePath(f.path) === 'index.html') ||
    project.files.find((f) => !f.isDirectory && f.language === 'html');

  if (!htmlFile) {
    return {
      runnable: false,
      notice: 'No HTML entry file found. Create index.html to preview this project.',
      html: `<!doctype html><html><body style="font-family:system-ui;background:#0d1017;color:#a1abbd;padding:40px;text-align:center">No HTML entry file found. Add <strong>index.html</strong> to run a live preview.</body></html>`,
    };
  }

  let html = htmlFile.content;

  // Inline local <link rel="stylesheet" href="...">
  html = html.replace(/<link\b[^>]*rel=["']stylesheet["'][^>]*href=["']([^"']+)["'][^>]*\/?>/gi, (full, href) => {
    if (/^(https?:|data:|\/\/)/i.test(href)) return full;
    const css = resolveFile(project, href);
    return css !== null ? `<style data-source="${href}">\n${css}\n</style>` : full;
  });

  // Also handle href before rel
  html = html.replace(/<link\b[^>]*href=["']([^"']+)["'][^>]*rel=["']stylesheet["'][^>]*\/?>/gi, (full, href) => {
    if (/^(https?:|data:|\/\/)/i.test(href)) return full;
    const css = resolveFile(project, href);
    return css !== null ? `<style data-source="${href}">\n${css}\n</style>` : full;
  });

  // Inline local <script src="...">
  html = html.replace(/<script\b[^>]*src=["']([^"']+)["'][^>]*>\s*<\/script>/gi, (full, src) => {
    if (/^(https?:|data:|\/\/)/i.test(src)) return full;
    const js = resolveFile(project, src);
    if (js === null) return full;
    // Escape closing script tag safely
    const safeJs = js.replace(/<\/script>/gi, '<\\/script>');
    return `<script data-source="${src}">\n${safeJs}\n</script>`;
  });

  // Inline uploaded assets referenced via src="assets/..." or src="images/..."
  html = html.replace(/src=["']([^"']+)["']/gi, (full, src) => {
    if (/^(https?:|data:|\/?\.?\/?src\/assets\/)/i.test(src)) return full;
    const dataUrl = resolveAssetUrl(assets, project.id, src);
    return dataUrl ? `src="${dataUrl}"` : full;
  });

  // Replace relative ./src/assets/ or /src/assets/ paths with absolute URLs resolved against current app base so sandboxed null-origin srcDoc iframe loads them on both root domains and GitHub Pages subpaths
  if (typeof window !== 'undefined') {
    const baseHref = window.location.href.split('#')[0].split('?')[0];
    const baseDir = baseHref.endsWith('/') ? baseHref : baseHref.slice(0, baseHref.lastIndexOf('/') + 1);
    html = html.replace(/src=["'](\.?\/?src\/assets\/[^"']+)["']/gi, (_, p) => {
      const clean = p.replace(/^\.?\//, '');
      return `src="${baseDir}${clean}"`;
    });
    html = html.replace(/url\(["']?(\.?\/?src\/assets\/[^"')]+)["']?\)/gi, (_, p) => {
      const clean = p.replace(/^\.?\//, '');
      return `url("${baseDir}${clean}")`;
    });
  }

  // Inject console & error bridge right after <head> (or prepend)
  if (/<head[^>]*>/i.test(html)) {
    html = html.replace(/<head[^>]*>/i, (m) => `${m}\n${BRIDGE_SCRIPT}`);
  } else {
    html = `${BRIDGE_SCRIPT}\n${html}`;
  }

  return { html, runnable: true };
}
