import { beforeEach, describe, expect, it, vi } from 'vitest';

// NOTE: We mock protocols so the style factory can be tested without instantiating maplibre.
vi.mock('$lib/components/map/protocols', () => {
    return {
        ensureContourProtocols: vi.fn(),
        getMapterhornDemSource: () => {
            return {
                contourProtocolUrl: () => 'contour://mock/{z}/{x}/{y}',
            };
        },
    };
});

import { overlays } from '$lib/assets/layers';

describe('mapterhornContours overlay style factory', () => {
    beforeEach(() => {
        vi.clearAllMocks();
    });

    it('returns a style spec with a vector source and a line layer', async () => {
        const styleFactory = overlays.mapterhornContours;
        expect(typeof styleFactory).toBe('function');

        const style = await (styleFactory as any)();

        expect(style.version).toBe(8);
        expect(style.sources.mapterhornContours.type).toBe('vector');
        expect(style.sources.mapterhornContours.tiles[0]).toContain('contour://mock');
        expect(style.layers[0].type).toBe('line');
        expect(style.layers[0]['source-layer']).toBe('contours');
    });
});
