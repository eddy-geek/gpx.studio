/**
 * Global test setup for vitest.
 *
 * Stubs browser APIs that are unavailable in Node but required by dependencies:
 * - Worker: used by maplibre-contour's DemSource
 */
import { vi } from 'vitest';

// Minimal Worker stub — maplibre-contour creates a Worker in DemSource constructor
if (typeof globalThis.Worker === 'undefined') {
    globalThis.Worker = class MockWorker {
        onmessage: ((e: any) => void) | null = null;
        onerror: ((e: any) => void) | null = null;
        constructor(_url: string | URL) {}
        postMessage(_msg: any) {}
        terminate() {}
        addEventListener() {}
        removeEventListener() {}
        dispatchEvent() {
            return false;
        }
    } as any;
}
