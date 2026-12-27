import type { ExtensionItem } from '../types/ide';

export const DEFAULT_EXTENSIONS: ExtensionItem[] = [
  {
    id: 'ext-auto-format',
    name: 'Format on Save',
    publisher: 'ForgeFlow Core',
    version: '1.4.0',
    latestVersion: '1.4.0',
    category: 'Formatting',
    description: 'Automatically formats HTML, CSS, JavaScript, and JSON files when saving.',
    longDescription:
      'Runs the bundled synchronous formatter whenever you press Ctrl/Cmd+S or trigger manual save. Keeps indentation aligned with your workspace tab size.',
    permissions: ['workspace.files.write', 'editor.format'],
    installed: true,
    enabled: true,
    featureKey: 'auto-format-on-save',
  },
  {
    id: 'ext-a11y-audit',
    name: 'HTML Accessibility Audit',
    publisher: 'ForgeFlow Labs',
    version: '2.1.0',
    latestVersion: '2.2.0',
    category: 'Diagnostics',
    description: 'Flags missing alt text, missing html lang attributes, and unsafe blank links.',
    longDescription:
      'Performs static HTML inspection inside the Problems panel with plain-language explanations and one-click navigation to the line needing attention.',
    permissions: ['workspace.files.read', 'diagnostics.publish'],
    installed: true,
    enabled: true,
    featureKey: 'a11y-audit',
  },
  {
    id: 'ext-json-validator',
    name: 'Strict JSON Validator',
    publisher: 'ForgeFlow Core',
    version: '1.2.3',
    latestVersion: '1.2.3',
    category: 'Diagnostics',
    description: 'Real-time JSON syntax checking with trailing comma and quote hints.',
    longDescription:
      'Validates package.json, manifest files, and custom JSON data files on every edit, surfacing exact line and column positions.',
    permissions: ['workspace.files.read', 'diagnostics.publish'],
    installed: true,
    enabled: true,
    featureKey: 'json-validator',
  },
  {
    id: 'ext-snippet-pack',
    name: 'Web Component Snippets',
    publisher: 'ForgeFlow Community',
    version: '1.0.5',
    latestVersion: '1.1.0',
    category: 'Snippets',
    description: 'Curated HTML5, CSS Grid, Flexbox, and JavaScript snippets in the Inspector.',
    longDescription:
      'Adds one-click insertable boilerplate snippets directly in the right Inspector panel so you can scaffold responsive cards, navbars, forms, and fetch helpers quickly.',
    permissions: ['editor.insert'],
    installed: true,
    enabled: true,
    featureKey: 'snippet-pack',
  },
  {
    id: 'ext-word-count',
    name: 'Document Statistics',
    publisher: 'ForgeFlow Utilities',
    version: '0.9.4',
    latestVersion: '1.0.0',
    category: 'Productivity',
    description: 'Shows line count, word count, and byte size for the active file in the status bar.',
    longDescription:
      'Helpful when writing documentation, Markdown posts, or tracking script bundle footprints as you code.',
    permissions: ['editor.selection.read', 'statusBar.contribute'],
    installed: false,
    enabled: false,
    featureKey: 'word-count',
  },
  {
    id: 'ext-markdown-outline',
    name: 'Outline Navigator',
    publisher: 'ForgeFlow Core',
    version: '1.3.1',
    latestVersion: '1.3.1',
    category: 'Productivity',
    description: 'Displays headings, CSS selectors, and JS function symbols in the Inspector.',
    longDescription:
      'Extracts a live structural outline of the active file so you can jump directly to sections, CSS rules, or JavaScript functions.',
    permissions: ['workspace.files.read', 'inspector.contribute'],
    installed: true,
    enabled: true,
    featureKey: 'markdown-outline',
  },
  {
    id: 'ext-color-hints',
    name: 'CSS Palette Extractor',
    publisher: 'ForgeFlow Visuals',
    version: '1.1.2',
    latestVersion: '1.2.0',
    category: 'Preview',
    description: 'Extracts hex colors used in your CSS files into an inspectable palette swatch list.',
    longDescription:
      'Scans active CSS stylesheets for hex colors so you can verify contrast and copy exact color codes quickly.',
    permissions: ['workspace.files.read', 'inspector.contribute'],
    installed: false,
    enabled: false,
    featureKey: 'color-hints',
  },
  {
    id: 'ext-zen-mode',
    name: 'Zen Focus Toggle',
    publisher: 'ForgeFlow Studio',
    version: '1.0.0',
    latestVersion: '1.0.0',
    category: 'Themes',
    description: 'Adds a quick distraction-free mode toggle collapsing explorer, terminal, and inspector.',
    longDescription:
      'Keeps only the editor and slim status bar visible while writing code, then restores your previous panel layout with one click.',
    permissions: ['workspace.layout.write'],
    installed: false,
    enabled: false,
    featureKey: 'zen-mode',
  },
];

export interface CodeSnippet {
  id: string;
  title: string;
  language: string;
  code: string;
}

export const SNIPPET_LIBRARY: CodeSnippet[] = [
  {
    id: 'snip-html-section',
    title: 'Responsive Section',
    language: 'HTML',
    code: `<section class="section">\n  <div class="container">\n    <h2>Section Heading</h2>\n    <p>Concise supporting copy goes here.</p>\n  </div>\n</section>`,
  },
  {
    id: 'snip-html-form',
    title: 'Contact Form',
    language: 'HTML',
    code: `<form class="contact-form">\n  <label>\n    Name\n    <input type="text" name="name" placeholder="Jane Doe" required />\n  </label>\n  <label>\n    Email\n    <input type="email" name="email" placeholder="jane@example.com" required />\n  </label>\n  <button type="submit">Send Message</button>\n</form>`,
  },
  {
    id: 'snip-css-grid',
    title: 'Auto-Fit Card Grid',
    language: 'CSS',
    code: `.card-grid {\n  display: grid;\n  grid-template-columns: repeat(auto-fit, minmax(260px, 1fr));\n  gap: 1.5rem;\n}`,
  },
  {
    id: 'snip-css-vars',
    title: 'Theme Tokens',
    language: 'CSS',
    code: `:root {\n  --bg: #0c0f16;\n  --surface: #141923;\n  --text: #f3f6fc;\n  --accent: #3b82f6;\n  --radius: 10px;\n}`,
  },
  {
    id: 'snip-js-listener',
    title: 'DOM Ready Listener',
    language: 'JavaScript',
    code: `document.addEventListener('DOMContentLoaded', () => {\n  console.log('App initialized');\n});`,
  },
  {
    id: 'snip-js-store',
    title: 'LocalStorage Helper',
    language: 'JavaScript',
    code: `function saveState(key, value) {\n  localStorage.setItem(key, JSON.stringify(value));\n}\n\nfunction loadState(key, fallback = null) {\n  try {\n    const raw = localStorage.getItem(key);\n    return raw ? JSON.parse(raw) : fallback;\n  } catch {\n    return fallback;\n  }\n}`,
  },
];
