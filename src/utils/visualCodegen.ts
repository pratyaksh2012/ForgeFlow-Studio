import type { VisualBlock, VisualBlockStyle, VisualBlockType } from '../types/ide';
import { createId } from './id';

const HERO_IMG = './src/assets/images/template_landing_hero_1798373737965.jpg';
const WORK_IMG = './src/assets/images/template_portfolio_shot_1798373736807.jpg';

export function defaultStyleForType(type: VisualBlockType): VisualBlockStyle {
  const base: VisualBlockStyle = {
    width: '100%',
    height: 'auto',
    padding: '24px',
    margin: '0px',
    background: 'transparent',
    color: '#e6eaf2',
    border: 'none',
    borderRadius: '0px',
    fontFamily: "'Plus Jakarta Sans', system-ui, sans-serif",
    fontSize: '15px',
    textAlign: 'left',
    position: 'relative',
    visible: true,
    responsiveStack: true,
    gap: '16px',
  };

  switch (type) {
    case 'navbar':
      return {
        ...base,
        padding: '16px 32px',
        background: '#0f131c',
        border: '1px solid #222938',
      };
    case 'section':
      return {
        ...base,
        padding: '64px 32px',
        background: '#0c0f16',
        textAlign: 'center',
      };
    case 'heading':
      return {
        ...base,
        padding: '8px 0px',
        fontSize: '36px',
        color: '#f8fafc',
      };
    case 'paragraph':
      return {
        ...base,
        padding: '6px 0px',
        fontSize: '16px',
        color: '#a1abbd',
      };
    case 'button':
      return {
        ...base,
        width: 'auto',
        padding: '12px 24px',
        background: '#3b82f6',
        color: '#ffffff',
        borderRadius: '8px',
        fontSize: '14px',
        textAlign: 'center',
      };
    case 'image':
      return {
        ...base,
        padding: '0px',
        height: '260px',
        borderRadius: '10px',
        border: '1px solid #222938',
      };
    case 'card':
      return {
        ...base,
        padding: '24px',
        background: '#131720',
        border: '1px solid #222938',
        borderRadius: '10px',
      };
    case 'form':
      return {
        ...base,
        padding: '24px',
        background: '#131720',
        border: '1px solid #222938',
        borderRadius: '10px',
      };
    case 'container':
      return {
        ...base,
        padding: '24px',
        background: '#10141d',
        border: '1px dashed #2a3347',
        borderRadius: '8px',
      };
    case 'columns':
    case 'grid':
      return {
        ...base,
        padding: '20px',
        background: 'transparent',
        gap: '20px',
      };
    case 'footer':
      return {
        ...base,
        padding: '28px 32px',
        background: '#0a0d13',
        border: '1px solid #222938',
        color: '#6f7a90',
        fontSize: '13px',
        textAlign: 'center',
      };
  }
}

export function createVisualBlock(type: VisualBlockType): VisualBlock {
  const id = createId('blk');
  const style = defaultStyleForType(type);
  switch (type) {
    case 'navbar':
      return {
        id,
        type,
        label: 'Navigation Bar',
        content: 'Studio',
        secondaryContent: 'Work, About, Contact',
        href: '#',
        style,
      };
    case 'section':
      return {
        id,
        type,
        label: 'Hero Section',
        content: 'Build software faster in the browser',
        secondaryContent: 'Design responsive layouts visually and edit clean HTML and CSS side by side.',
        style,
      };
    case 'heading':
      return { id, type, label: 'Heading', content: 'Section Heading', style };
    case 'paragraph':
      return {
        id,
        type,
        label: 'Paragraph',
        content: 'Write concise, readable copy describing your product, feature, or release update.',
        style,
      };
    case 'button':
      return { id, type, label: 'Button', content: 'Get Started', href: '#', style };
    case 'image':
      return {
        id,
        type,
        label: 'Image',
        content: 'Architectural studio workspace',
        src: HERO_IMG,
        style,
      };
    case 'card':
      return {
        id,
        type,
        label: 'Feature Card',
        content: 'Fast local builds',
        secondaryContent: 'Bundle HTML, stylesheets, scripts, and assets without waiting on remote servers.',
        style,
      };
    case 'form':
      return {
        id,
        type,
        label: 'Contact Form',
        content: 'Request Early Access',
        secondaryContent: 'Send Message',
        style,
      };
    case 'container':
      return {
        id,
        type,
        label: 'Container',
        content: 'Content wrapper container',
        style,
      };
    case 'columns':
      return {
        id,
        type,
        label: 'Two Columns',
        content: 'Left column title | Detailed explanation of the left column content.',
        secondaryContent: 'Right column title | Complementary detail or visual metric summary.',
        style,
      };
    case 'grid':
      return {
        id,
        type,
        label: 'Three-Column Grid',
        content: 'Design | Visual layout editor\nDevelop | Live code editing\nExport | Clean ZIP bundle',
        style,
      };
    case 'footer':
      return {
        id,
        type,
        label: 'Footer',
        content: '© 2026 Studio. Built with ForgeFlow.',
        style,
      };
  }
}

export const INITIAL_VISUAL_BLOCKS: VisualBlock[] = [
  createVisualBlock('navbar'),
  {
    ...createVisualBlock('section'),
    content: 'Ship sharper interfaces',
    secondaryContent: 'A clean workspace built for modern web projects, visual layout drafting, and direct code control.',
  },
  {
    ...createVisualBlock('image'),
    src: WORK_IMG,
    content: 'Minimal industrial laptop flatlay',
  },
  createVisualBlock('grid'),
  createVisualBlock('form'),
  createVisualBlock('footer'),
];

function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function styleToCssProps(s: VisualBlockStyle): string[] {
  const props: string[] = [
    `width: ${s.width}`,
    `height: ${s.height}`,
    `padding: ${s.padding}`,
    `margin: ${s.margin}`,
    `background: ${s.background}`,
    `color: ${s.color}`,
    `border: ${s.border}`,
    `border-radius: ${s.borderRadius}`,
    `font-family: ${s.fontFamily}`,
    `font-size: ${s.fontSize}`,
    `text-align: ${s.textAlign}`,
    `position: ${s.position}`,
  ];
  if (!s.visible) props.push('display: none');
  return props;
}

export function generateHtmlAndCssFromBlocks(blocks: VisualBlock[], pageTitle = 'Visual Layout'): {
  html: string;
  css: string;
} {
  const cssRules: string[] = [
    `* { box-sizing: border-box; }`,
    `body { margin: 0; font-family: 'Plus Jakarta Sans', system-ui, sans-serif; background: #090b10; color: #e6eaf2; line-height: 1.6; }`,
    `.ff-nav-inner { max-width: 1120px; margin: 0 auto; display: flex; align-items: center; justify-content: space-between; gap: 24px; }`,
    `.ff-nav-brand { font-weight: 700; font-size: 16px; color: #f8fafc; text-decoration: none; }`,
    `.ff-nav-links { display: flex; gap: 20px; }`,
    `.ff-nav-links a { color: #a1abbd; text-decoration: none; font-size: 14px; }`,
    `.ff-nav-links a:hover { color: #ffffff; }`,
    `.ff-inner { max-width: 1120px; margin: 0 auto; }`,
    `.ff-btn { display: inline-block; text-decoration: none; font-weight: 600; cursor: pointer; }`,
    `.ff-form-stack { max-width: 480px; margin: 0 auto; display: grid; gap: 12px; }`,
    `.ff-form-stack input { width: 100%; padding: 10px 12px; border-radius: 6px; border: 1px solid #2b3346; background: #0b0e14; color: #e6eaf2; font-size: 14px; }`,
    `.ff-form-stack button { padding: 11px 18px; border-radius: 6px; border: none; background: #3b82f6; color: #fff; font-weight: 600; cursor: pointer; }`,
    `@media (max-width: 768px) { .ff-responsive-stack { grid-template-columns: 1fr !important; } .ff-nav-links { display: none; } }`,
  ];

  const htmlParts: string[] = [];

  blocks.forEach((b, index) => {
    const cls = `ff-block-${index + 1}`;
    const props = styleToCssProps(b.style);
    cssRules.push(`.${cls} { ${props.join('; ')}; }`);

    switch (b.type) {
      case 'navbar': {
        const links = (b.secondaryContent || 'Home, About, Contact')
          .split(',')
          .map((l) => l.trim())
          .filter(Boolean)
          .map((l) => `<a href="#${encodeURIComponent(l.toLowerCase())}">${escapeHtml(l)}</a>`)
          .join('');
        htmlParts.push(`  <header class="${cls}">\n    <div class="ff-nav-inner">\n      <a class="ff-nav-brand" href="${escapeHtml(b.href || '#')}">${escapeHtml(b.content)}</a>\n      <nav class="ff-nav-links">${links}</nav>\n    </div>\n  </header>`);
        break;
      }
      case 'section':
        htmlParts.push(`  <section class="${cls}">\n    <div class="ff-inner">\n      <h1 style="font-size: clamp(28px, 4vw, 44px); margin: 0 0 12px; line-height: 1.15;">${escapeHtml(b.content)}</h1>\n      <p style="max-width: 600px; margin: 0 auto; color: #a1abbd;">${escapeHtml(b.secondaryContent || '')}</p>\n    </div>\n  </section>`);
        break;
      case 'heading':
        htmlParts.push(`  <div class="ff-inner"><h2 class="${cls}" style="margin:0;">${escapeHtml(b.content)}</h2></div>`);
        break;
      case 'paragraph':
        htmlParts.push(`  <div class="ff-inner"><p class="${cls}" style="margin:0;">${escapeHtml(b.content)}</p></div>`);
        break;
      case 'button':
        htmlParts.push(`  <div class="ff-inner" style="padding: 12px 0; text-align: ${b.style.textAlign};"><a class="ff-btn ${cls}" href="${escapeHtml(b.href || '#')}">${escapeHtml(b.content)}</a></div>`);
        break;
      case 'image':
        htmlParts.push(`  <div class="ff-inner" style="padding: 16px 32px;">\n    <img class="${cls}" src="${escapeHtml(b.src || HERO_IMG)}" alt="${escapeHtml(b.content)}" style="display:block; object-fit:cover;" />\n  </div>`);
        break;
      case 'card':
        htmlParts.push(`  <div class="ff-inner" style="padding: 16px 32px;">\n    <article class="${cls}">\n      <h3 style="margin:0 0 8px;">${escapeHtml(b.content)}</h3>\n      <p style="margin:0; color:#a1abbd;">${escapeHtml(b.secondaryContent || '')}</p>\n    </article>\n  </div>`);
        break;
      case 'form':
        htmlParts.push(`  <div class="ff-inner" style="padding: 24px 32px;">\n    <form class="${cls} ff-form-stack" onsubmit="event.preventDefault(); this.querySelector('.ff-form-msg').textContent='Message submitted.'; console.log('Form submitted');">\n      <h3 style="margin:0 0 4px;">${escapeHtml(b.content)}</h3>\n      <input type="text" placeholder="Your name" required />\n      <input type="email" placeholder="you@company.com" required />\n      <button type="submit">${escapeHtml(b.secondaryContent || 'Submit')}</button>\n      <p class="ff-form-msg" style="margin:0; font-size:12px; color:#10b981;"></p>\n    </form>\n  </div>`);
        break;
      case 'container':
        htmlParts.push(`  <div class="ff-inner" style="padding: 16px 32px;">\n    <div class="${cls}">${escapeHtml(b.content)}</div>\n  </div>`);
        break;
      case 'columns': {
        const [leftT, leftD] = (b.content || 'Left Column | Details').split('|').map((s) => s.trim());
        const [rightT, rightD] = (b.secondaryContent || 'Right Column | Details').split('|').map((s) => s.trim());
        htmlParts.push(`  <div class="ff-inner">\n    <div class="${cls} ${b.style.responsiveStack ? 'ff-responsive-stack' : ''}" style="display:grid; grid-template-columns:1fr 1fr; gap:${b.style.gap};">\n      <div style="padding:20px; background:#131720; border:1px solid #222938; border-radius:8px;"><h3 style="margin:0 0 6px;">${escapeHtml(leftT || '')}</h3><p style="margin:0;color:#a1abbd;">${escapeHtml(leftD || '')}</p></div>\n      <div style="padding:20px; background:#131720; border:1px solid #222938; border-radius:8px;"><h3 style="margin:0 0 6px;">${escapeHtml(rightT || '')}</h3><p style="margin:0;color:#a1abbd;">${escapeHtml(rightD || '')}</p></div>\n    </div>\n  </div>`);
        break;
      }
      case 'grid': {
        const items = (b.content || 'Item 1 | Description')
          .split('\n')
          .map((line) => line.trim())
          .filter(Boolean)
          .map((line) => {
            const [t, d] = line.split('|').map((s) => s.trim());
            return `      <div style="padding:20px; background:#131720; border:1px solid #222938; border-radius:8px;"><h3 style="margin:0 0 6px;">${escapeHtml(t || '')}</h3><p style="margin:0;color:#a1abbd;font-size:14px;">${escapeHtml(d || '')}</p></div>`;
          })
          .join('\n');
        htmlParts.push(`  <div class="ff-inner">\n    <div class="${cls} ${b.style.responsiveStack ? 'ff-responsive-stack' : ''}" style="display:grid; grid-template-columns:repeat(3, minmax(0, 1fr)); gap:${b.style.gap};">\n${items}\n    </div>\n  </div>`);
        break;
      }
      case 'footer':
        htmlParts.push(`  <footer class="${cls}">${escapeHtml(b.content)}</footer>`);
        break;
    }
  });

  const html = `<!doctype html>
<html lang="en">
<head>
  <meta charset="UTF-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1.0" />
  <title>${escapeHtml(pageTitle)}</title>
  <link rel="stylesheet" href="styles.css" />
</head>
<body>
${htmlParts.join('\n')}
  <script src="script.js"></script>
</body>
</html>
`;

  return { html, css: cssRules.join('\n\n') + '\n' };
}
