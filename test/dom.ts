// Um DOM de mentira no global. Importe antes de qualquer coisa do CodeMirror.
import { JSDOM } from 'jsdom';

const { window } = new JSDOM('<!doctype html><body></body>', { pretendToBeVisual: true });
for (const nome of ['window', 'Window', 'document', 'navigator', 'Node', 'NodeFilter', 'HTMLElement', 'MutationObserver', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame']) {
  Object.defineProperty(globalThis, nome, { value: nome === 'window' ? window : (window as any)[nome], configurable: true, writable: true });
}

export const esperar = (ms = 20) => new Promise((r) => setTimeout(r, ms));
