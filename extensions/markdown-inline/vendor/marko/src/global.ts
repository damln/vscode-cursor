import * as Marko from './index';

declare global {
  interface Window {
    Marko: typeof Marko;
  }
}
window.Marko = Marko;
