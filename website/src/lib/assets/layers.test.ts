import { describe, expect, it } from 'vitest';

import { basemaps, overlays } from '$lib/assets/layers';

describe('layers registry', () => {
    it('exposes PMTiles basemaps', () => {
        expect(basemaps.pubmapTest).toBeTruthy();
        expect(basemaps.pubmapBugianen).toBeTruthy();

        const testStyle = basemaps.pubmapTest as any;
        expect(testStyle.sources.pubmapTest.url).toContain('pmtiles://');

        const bugStyle = basemaps.pubmapBugianen as any;
        expect(bugStyle.sources.pubmapBugianen.url).toContain('pmtiles://');
    });

    it('exposes contour overlay as a factory', () => {
        expect(typeof overlays.mapterhornContours).toBe('function');
    });
});
