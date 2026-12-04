import type { EditorView } from '@milkdown/kit/prose/view';

export interface MermaidResult {
  url: string;
  width: number;
  height: number;
  description: string;
}
export type MermaidRenderer = (source: string, dark: boolean) => Promise<MermaidResult>;

export interface MarkoHost {
  openLink(href: string): void;
  resolveImage(src: string, signal: AbortSignal): Promise<string>;
  copyText(text: string, signal: AbortSignal): Promise<void>;
  loadMermaid?: () => Promise<MermaidRenderer>;
}

export interface MarkoScope {
  root: HTMLElement;
  surface: HTMLElement;
  overlay: HTMLElement;
  host: MarkoHost;
  dark(): boolean;
}

export const defaultHost: MarkoHost = {
  openLink(href) {
    if (/^(https?|mailto):/i.test(href)) window.open(href, '_blank', 'noopener,noreferrer');
  },
  resolveImage: (src) => Promise.resolve(src),
  copyText: (text) =>
    navigator.clipboard?.writeText(text) ??
    Promise.reject(new Error('The clipboard is unavailable on this page.')),
};

let sequence = 0;
export function uniqueId(prefix: string) {
  return `${prefix}-${(++sequence).toString(36)}`;
}

const scopes = new WeakMap<Element, MarkoScope>();

export function registerScope(scope: MarkoScope) {
  scopes.set(scope.root, scope);
  scopes.set(scope.overlay, scope);
  return () => {
    scopes.delete(scope.root);
    scopes.delete(scope.overlay);
  };
}

const fallbackScope: MarkoScope = {
  get root() {
    return document.body;
  },
  get surface() {
    return document.body;
  },
  get overlay() {
    return document.body;
  },
  host: defaultHost,
  dark: () => matchMedia('(prefers-color-scheme: dark)').matches,
};

export function scopeOf(target: EditorView | Element | null | undefined): MarkoScope {
  let node: Element | null = target && 'dom' in target ? target.dom : (target ?? null);
  for (; node; node = node.parentElement) {
    const scope = scopes.get(node);
    if (scope) return scope;
  }
  return fallbackScope;
}

const mermaidLoads = new WeakMap<MarkoHost, Promise<MermaidRenderer>>();

export function loadMermaid(host: MarkoHost): Promise<MermaidRenderer> {
  if (!host.loadMermaid) return Promise.reject(new Error('Mermaid previews are not enabled.'));
  let loading = mermaidLoads.get(host);
  if (!loading) {
    loading = host.loadMermaid();
    loading.catch(() => mermaidLoads.delete(host));
    mermaidLoads.set(host, loading);
  }
  return loading;
}
