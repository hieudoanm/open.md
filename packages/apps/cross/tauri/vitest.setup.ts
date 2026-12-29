import '@testing-library/jest-dom/vitest';
import { configure } from '@testing-library/react';
import { TextDecoder, TextEncoder } from 'node:util';
import { vi } from 'vitest';

global.TextEncoder = TextEncoder as unknown as typeof global.TextEncoder;
global.TextDecoder = TextDecoder as unknown as typeof global.TextDecoder;

if (typeof Element !== 'undefined') {
  Element.prototype.scrollIntoView = () => {};
  Element.prototype.scrollTo = () => {};
  Element.prototype.setPointerCapture = () => {};
  Element.prototype.releasePointerCapture = () => {};
}

global.requestAnimationFrame = (callback: FrameRequestCallback): number =>
  setTimeout(() => callback(Date.now()), 0) as unknown as number;
global.cancelAnimationFrame = (id: number): void =>
  clearTimeout(id as unknown as NodeJS.Timeout);

class MockObserver {
  observe() {}
  unobserve() {}
  disconnect() {}
}

global.ResizeObserver = MockObserver as unknown as typeof ResizeObserver;
global.IntersectionObserver = Object.assign(new MockObserver(), {
  root: null,
  rootMargin: '',
  thresholds: [],
}) as unknown as typeof IntersectionObserver;

Object.defineProperty(window, 'matchMedia', {
  configurable: true,
  writable: true,
  value: vi.fn().mockImplementation((query: string) => ({
    matches: false,
    media: query,
    addEventListener: vi.fn(),
    removeEventListener: vi.fn(),
    addListener: vi.fn(),
    removeListener: vi.fn(),
    dispatchEvent: vi.fn(),
  })),
});

Object.defineProperty(window, 'confirm', {
  configurable: true,
  writable: true,
  value: vi.fn(() => true),
});

configure({ asyncUtilTimeout: 5000 });

(globalThis as Record<string, unknown>).jest = {
  advanceTimersByTime: (ms: number) => vi.advanceTimersByTime(ms),
};
