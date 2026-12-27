import JSZip from 'jszip';
import type { AssetItem, Project, ProjectFile } from '../types/ide';
import { createId, getBaseName, getParentPath, normalizePath } from './id';
import { detectLanguage } from './fileIcons';

function sanitizeZipFilename(name: string): string {
  return name.toLowerCase().replace(/[^a-z0-9-_]+/g, '-').replace(/^-+|-+$/g, '') || 'forgeflow-project';
}

export async function exportProjectZip(project: Project, assets: AssetItem[] = []): Promise<void> {
  const zip = new JSZip();

  for (const file of project.files) {
    if (file.isDirectory) {
      zip.folder(normalizePath(file.path));
    } else {
      zip.file(normalizePath(file.path), file.content);
    }
  }

  for (const asset of assets) {
    if (asset.projectId !== project.id) continue;
    const folder = asset.folder ? normalizePath(asset.folder) : 'assets';
    const path = `${folder}/${asset.name}`;
    if (asset.dataUrl.startsWith('data:')) {
      const base64 = asset.dataUrl.split(',')[1];
      if (base64) {
        zip.file(path, base64, { base64: true });
      }
    }
  }

  zip.file(
    '.forgeflow.json',
    JSON.stringify(
      {
        name: project.name,
        description: project.description,
        language: project.language,
        framework: project.framework,
        runtimeMode: project.runtimeMode,
        entryFile: project.entryFile,
        exportedAt: new Date().toISOString(),
      },
      null,
      2
    )
  );

  const blob = await zip.generateAsync({ type: 'blob' });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = `${sanitizeZipFilename(project.name)}.zip`;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

const TEXT_EXTENSIONS = new Set([
  'html', 'htm', 'css', 'scss', 'js', 'mjs', 'cjs', 'jsx', 'ts', 'tsx',
  'json', 'md', 'markdown', 'txt', 'py', 'svg', 'xml', 'yml', 'yaml', 'env',
  'gitignore', 'csv', 'sql', 'sh', 'toml', 'ini',
]);

export async function importProjectZip(file: File): Promise<{
  name: string;
  description: string;
  files: ProjectFile[];
  entryFile: string;
  language: string;
  framework: string;
}> {
  const zip = await JSZip.loadAsync(file);
  const entries = Object.values(zip.files);
  const now = Date.now();
  const dirSet = new Set<string>();
  const projectFiles: ProjectFile[] = [];

  let meta: Partial<{
    name: string;
    description: string;
    entryFile: string;
    language: string;
    framework: string;
  }> = {};

  // Strip common single top-level wrapper folder (e.g., repo-main/index.html)
  const filePaths = entries
    .filter((e) => !e.dir && !e.name.startsWith('__MACOSX/'))
    .map((e) => normalizePath(e.name));
  const topSegments = new Set(filePaths.map((p) => p.split('/')[0]));
  const stripPrefix =
    topSegments.size === 1 && filePaths.every((p) => p.includes('/'))
      ? `${Array.from(topSegments)[0]}/`
      : '';

  for (const entry of entries) {
    if (entry.name.startsWith('__MACOSX/')) continue;
    let relPath = normalizePath(entry.name);
    if (stripPrefix && relPath.startsWith(stripPrefix)) {
      relPath = relPath.slice(stripPrefix.length);
    }
    if (!relPath) continue;

    if (relPath === '.forgeflow.json' && !entry.dir) {
      try {
        meta = JSON.parse(await entry.async('string'));
      } catch {
        // ignore invalid metadata
      }
      continue;
    }

    if (entry.dir) {
      dirSet.add(relPath);
      continue;
    }

    const ext = relPath.split('.').pop()?.toLowerCase() ?? '';
    const isText = TEXT_EXTENSIONS.has(ext) || !relPath.includes('.');
    if (!isText) continue;

    const parent = getParentPath(relPath);
    if (parent) {
      const parts = parent.split('/');
      let cur = '';
      for (const part of parts) {
        cur = cur ? `${cur}/${part}` : part;
        dirSet.add(cur);
      }
    }

    const content = await entry.async('string');
    projectFiles.push({
      id: createId('file'),
      path: relPath,
      name: getBaseName(relPath),
      isDirectory: false,
      content,
      language: detectLanguage(relPath),
      createdAt: now,
      updatedAt: now,
      protected: relPath === 'index.html' || relPath === 'package.json',
    });
  }

  for (const dirPath of Array.from(dirSet).sort()) {
    projectFiles.push({
      id: createId('dir'),
      path: dirPath,
      name: getBaseName(dirPath),
      isDirectory: true,
      content: '',
      language: 'text',
      createdAt: now,
      updatedAt: now,
    });
  }

  const fallbackName = file.name.replace(/\.zip$/i, '') || 'Imported Project';
  const entryCandidate =
    meta.entryFile ||
    projectFiles.find((f) => !f.isDirectory && f.path === 'index.html')?.path ||
    projectFiles.find((f) => !f.isDirectory)?.path ||
    'index.html';

  const hasPy = projectFiles.some((f) => f.language === 'python');
  const hasHtml = projectFiles.some((f) => f.language === 'html');

  return {
    name: meta.name || fallbackName,
    description: meta.description || `Imported from ${file.name}`,
    files: projectFiles,
    entryFile: entryCandidate,
    language: meta.language || (hasPy ? 'Python' : hasHtml ? 'HTML/CSS/JS' : 'JavaScript'),
    framework: meta.framework || (hasHtml ? 'Web' : hasPy ? 'Python' : 'Vanilla'),
  };
}

export function downloadSingleFile(filename: string, content: string, mime = 'text/plain;charset=utf-8'): void {
  const blob = new Blob([content], { type: mime });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function downloadDataUrl(filename: string, dataUrl: string): void {
  const a = document.createElement('a');
  a.href = dataUrl;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}
