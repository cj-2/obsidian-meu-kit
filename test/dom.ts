// Um DOM de mentira no global. Importe antes de qualquer coisa do CodeMirror.
import { JSDOM } from 'jsdom';

const { window } = new JSDOM('<!doctype html><body></body>', { pretendToBeVisual: true });
for (const nome of ['window', 'Window', 'document', 'navigator', 'Node', 'NodeFilter', 'HTMLElement', 'MutationObserver', 'getComputedStyle', 'requestAnimationFrame', 'cancelAnimationFrame']) {
  Object.defineProperty(globalThis, nome, { value: nome === 'window' ? window : (window as any)[nome], configurable: true, writable: true });
}

// o jsdom não calcula layout; o CodeMirror pergunta mesmo assim
window.Range.prototype.getClientRects = () => [] as unknown as DOMRectList;
window.Range.prototype.getBoundingClientRect = () => new window.DOMRect();

export const esperar = (ms = 20) => new Promise((r) => setTimeout(r, ms));
