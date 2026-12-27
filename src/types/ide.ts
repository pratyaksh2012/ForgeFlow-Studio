export type FileLanguage =
  | 'html'
  | 'css'
  | 'javascript'
  | 'typescript'
  | 'json'
  | 'markdown'
  | 'python'
  | 'text';

export interface ProjectFile {
  id: string;
  path: string; // e.g. "index.html", "src/app.js", "styles/main.css"
  name: string;
  isDirectory: boolean;
  content: string;
  language: FileLanguage;
  createdAt: number;
  updatedAt: number;
  protected?: boolean; // warn before deleting important files
}

export type RuntimeMode = 'browser' | 'browser-shim' | 'external';

export type ProjectTemplateId =
  | 'html-css-js'
  | 'react-starter'
  | 'vanilla-js'
  | 'python-edu'
  | 'node-starter'
  | 'static-site'
  | 'portfolio'
  | 'landing-page';

export interface Project {
  id: string;
  name: string;
  description: string;
  folderId: string | null;
  language: string;
  framework: string;
  runtimeMode: RuntimeMode;
  runtimeNote: string;
  templateId: ProjectTemplateId | 'custom';
  files: ProjectFile[];
  favorite: boolean;
  archived: boolean;
  createdAt: number;
  updatedAt: number;
  lastOpenedAt: number;
  entryFile: string;
}

export interface ProjectFolder {
  id: string;
  name: string;
  createdAt: number;
}

export interface ProjectTemplate {
  id: ProjectTemplateId | string;
  name: string;
  description: string;
  language: string;
  framework: string;
  runtimeMode: RuntimeMode;
  runtimeNote: string;
  entryFile: string;
  isCustom?: boolean;
  files: Array<{
    path: string;
    content: string;
    isDirectory?: boolean;
    protected?: boolean;
  }>;
}

export interface FileSnapshot {
  path: string;
  content: string;
  updatedAt: number;
}

export interface ProjectSnapshot {
  id: string;
  projectId: string;
  name: string;
  note: string;
  isCheckpoint: boolean;
  createdAt: number;
  files: FileSnapshot[];
  changedPaths: string[];
}

export type AssetKind = 'image' | 'icon' | 'font' | 'audio' | 'other';

export interface AssetItem {
  id: string;
  projectId: string;
  name: string;
  folder: string; // e.g. "", "images", "fonts", "audio", "icons"
  kind: AssetKind;
  mimeType: string;
  dataUrl: string;
  size: number;
  width?: number;
  height?: number;
  createdAt: number;
}

export type ExtensionCategory =
  | 'Formatting'
  | 'Diagnostics'
  | 'Productivity'
  | 'Preview'
  | 'Snippets'
  | 'Themes';

export interface ExtensionItem {
  id: string;
  name: string;
  publisher: string;
  version: string;
  latestVersion: string;
  category: ExtensionCategory;
  description: string;
  longDescription: string;
  permissions: string[];
  installed: boolean;
  enabled: boolean;
  featureKey:
    | 'auto-format-on-save'
    | 'a11y-audit'
    | 'color-hints'
    | 'snippet-pack'
    | 'word-count'
    | 'json-validator'
    | 'zen-mode'
    | 'markdown-outline';
}

export type DiagnosticSeverity = 'error' | 'warning' | 'info';

export interface Diagnostic {
  id: string;
  filePath: string;
  line: number;
  column: number;
  severity: DiagnosticSeverity;
  source: 'html' | 'css' | 'json' | 'js' | 'runtime' | 'a11y';
  message: string;
  explanation: string;
  suggestion?: string;
}

export interface ConsoleEntry {
  id: string;
  level: 'log' | 'info' | 'warn' | 'error' | 'system';
  message: string;
  timestamp: number;
  source?: string;
}

export interface TerminalTab {
  id: string;
  name: string;
  cwd: string;
  lines: TerminalLine[];
  history: string[];
  status: 'idle' | 'running' | 'error';
}

export interface TerminalLine {
  id: string;
  type: 'input' | 'output' | 'error' | 'info' | 'success' | 'warn';
  text: string;
  timestamp: number;
}

export interface TestChecklistItem {
  id: string;
  label: string;
  passed: boolean;
  auto?: boolean;
  detail?: string;
}

export type VisualBlockType =
  | 'navbar'
  | 'section'
  | 'heading'
  | 'paragraph'
  | 'button'
  | 'image'
  | 'card'
  | 'form'
  | 'container'
  | 'columns'
  | 'grid'
  | 'footer';

export interface VisualBlockStyle {
  width: string;
  height: string;
  padding: string;
  margin: string;
  background: string;
  color: string;
  border: string;
  borderRadius: string;
  fontFamily: string;
  fontSize: string;
  textAlign: 'left' | 'center' | 'right';
  position: 'relative' | 'static' | 'sticky';
  visible: boolean;
  responsiveStack: boolean;
  gap: string;
}

export interface VisualBlock {
  id: string;
  type: VisualBlockType;
  label: string;
  content: string;
  secondaryContent?: string;
  src?: string;
  href?: string;
  style: VisualBlockStyle;
  children?: VisualBlock[];
}

export type ActivityView =
  | 'explorer'
  | 'search'
  | 'visual'
  | 'history'
  | 'assets'
  | 'extensions'
  | 'debug'
  | 'settings';

export type WorkspaceMode = 'code' | 'split' | 'visual' | 'preview';

export type BottomPanelTab = 'terminal' | 'console' | 'problems' | 'output' | 'tests';

export type PreviewViewport = 'desktop' | 'tablet' | 'mobile';

export interface EditorSettings {
  theme: 'dark' | 'light';
  fontSize: number;
  fontFamily: 'JetBrains Mono' | 'IBM Plex Mono' | 'ui-monospace';
  tabSize: 2 | 4;
  wordWrap: boolean;
  lineNumbers: boolean;
  minimap: boolean;
  autoSave: boolean;
  autoSaveDelay: number;
  previewAutoRefresh: boolean;
  previewShowFrame: boolean;
  terminalFontSize: number;
  notifications: boolean;
  showRightPanel: boolean;
  showBottomPanel: boolean;
  showExplorer: boolean;
  sidebarWidth: number;
  bottomPanelHeight: number;
  rightPanelWidth: number;
  splitRatio: number;
}
