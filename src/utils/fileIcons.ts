import type { FileLanguage } from '../types/ide';

export function detectLanguage(filePath: string): FileLanguage {
  const ext = filePath.split('.').pop()?.toLowerCase() ?? '';
  switch (ext) {
    case 'html':
    case 'htm':
    case 'svg':
      return 'html';
    case 'css':
    case 'scss':
      return 'css';
    case 'js':
    case 'mjs':
    case 'cjs':
    case 'jsx':
      return 'javascript';
    case 'ts':
    case 'tsx':
      return 'typescript';
    case 'json':
    case 'map':
      return 'json';
    case 'md':
    case 'mdx':
    case 'markdown':
      return 'markdown';
    case 'py':
      return 'python';
    default:
      return 'text';
  }
}

export function getLanguageLabel(lang: FileLanguage): string {
  switch (lang) {
    case 'html': return 'HTML';
    case 'css': return 'CSS';
    case 'javascript': return 'JavaScript';
    case 'typescript': return 'TypeScript';
    case 'json': return 'JSON';
    case 'markdown': return 'Markdown';
    case 'python': return 'Python';
    default: return 'Plain Text';
  }
}

export function getFileAccentColor(filePath: string): string {
  const ext = filePath.split('.').pop()?.toLowerCase() ?? '';
  switch (ext) {
    case 'html':
    case 'htm':
      return 'text-orange-500 dark:text-orange-400';
    case 'css':
    case 'scss':
      return 'text-sky-500 dark:text-sky-400';
    case 'js':
    case 'mjs':
    case 'cjs':
      return 'text-amber-500 dark:text-amber-400';
    case 'jsx':
    case 'tsx':
      return 'text-cyan-500 dark:text-cyan-400';
    case 'ts':
      return 'text-blue-500 dark:text-blue-400';
    case 'json':
      return 'text-emerald-500 dark:text-emerald-400';
    case 'md':
    case 'markdown':
      return 'text-violet-500 dark:text-violet-400';
    case 'py':
      return 'text-yellow-600 dark:text-yellow-300';
    case 'svg':
      return 'text-pink-500 dark:text-pink-400';
    default:
      return 'ff-text-subtle';
  }
}
