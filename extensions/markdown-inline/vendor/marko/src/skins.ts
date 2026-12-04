import type { ThemeMode } from './themes';

export interface MarkoSkin {
  id: string;
  css?: string;
  variables?: Record<string, string>;
  base?: 'default' | 'none';
  scheme?: ThemeMode;
}

const LAYERS = '@layer marko.core, marko.theme, marko.skin;';

function validId(id: string) {
  if (!/^[a-z0-9][a-z0-9-]*$/i.test(id))
    throw new Error(`Invalid Marko skin id: ${JSON.stringify(id)}`);
  return id;
}

export function skinCss(skin: MarkoSkin) {
  const variables = Object.entries(skin.variables ?? {})
    .map(([name, value]) => {
      if (!/^--[\w-]+$/.test(name))
        throw new Error(`Skin variables must be custom properties: ${name}`);
      return `    ${name}: ${value};\n`;
    })
    .join('');
  return `${LAYERS}\n@layer marko.skin {\n  :is(.marko, .marko-overlay)[data-marko-skin="${validId(skin.id)}"] {\n${variables}${skin.css ?? ''}\n  }\n}\n`;
}

const sheets = new Map<string, { css: string; sheet: CSSStyleSheet | HTMLStyleElement }>();

export function installSkin(skin: MarkoSkin) {
  const css = skinCss(skin);
  const installed = sheets.get(skin.id);
  if (installed?.css === css) return;
  if (installed) {
    if (installed.sheet instanceof CSSStyleSheet) installed.sheet.replaceSync(css);
    else installed.sheet.textContent = css;
    installed.css = css;
    return;
  }
  if ('adoptedStyleSheets' in Document.prototype && 'replaceSync' in CSSStyleSheet.prototype) {
    const sheet = new CSSStyleSheet();
    sheet.replaceSync(css);
    document.adoptedStyleSheets = [...document.adoptedStyleSheets, sheet];
    sheets.set(skin.id, { css, sheet });
  } else {
    const style = document.createElement('style');
    style.dataset.markoSkin = skin.id;
    style.textContent = css;
    document.head.append(style);
    sheets.set(skin.id, { css, sheet: style });
  }
}
