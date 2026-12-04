import { renderMermaid } from './mermaid';

declare global {
  interface Window {
    MarkoMermaid: { renderMermaid: typeof renderMermaid };
  }
}
window.MarkoMermaid = { renderMermaid };
