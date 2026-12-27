import beautify from 'js-beautify';
import type { FileLanguage } from '../types/ide';

export function formatCode(
  content: string,
  language: FileLanguage,
  tabSize: number = 2
): { formatted: string; changed: boolean; error?: string } {
  try {
    let formatted = content;
    switch (language) {
      case 'html':
        formatted = beautify.html(content, {
          indent_size: tabSize,
          wrap_line_length: 100,
          preserve_newlines: true,
          max_preserve_newlines: 2,
          indent_inner_html: true,
        });
        break;
      case 'css':
        formatted = beautify.css(content, {
          indent_size: tabSize,
          newline_between_rules: true,
        });
        break;
      case 'javascript':
      case 'typescript':
        formatted = beautify.js(content, {
          indent_size: tabSize,
          space_in_empty_paren: false,
          preserve_newlines: true,
          max_preserve_newlines: 2,
          brace_style: 'collapse',
        });
        break;
      case 'json':
        formatted = JSON.stringify(JSON.parse(content), null, tabSize);
        break;
      case 'markdown':
      case 'python':
      case 'text':
      default:
        // Trim trailing whitespace safely for whitespace-sensitive formats
        formatted = content
          .split('\n')
          .map((line) => line.replace(/[ \t]+$/, ''))
          .join('\n');
        break;
    }
    return { formatted, changed: formatted !== content };
  } catch (err) {
    return {
      formatted: content,
      changed: false,
      error: err instanceof Error ? err.message : 'Unable to format file',
    };
  }
}
