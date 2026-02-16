import { describe, expect, it } from 'vitest';

import {
    buildPmtilesRasterStyle,
    detectCustomLayerResourceType,
    normalizePmtilesUrl,
} from '$lib/components/map/layer-control/custom-layer-style';

describe('custom layer pmtiles helpers', () => {
    it('detects pmtiles resource type', () => {
        expect(detectCustomLayerResourceType(['https://example.com/foo.pmtiles'])).toBe('pmtiles');
        expect(detectCustomLayerResourceType(['https://example.com/foo.PMTILES'])).toBe('pmtiles');
    });

    it('detects vector json resource type', () => {
        expect(detectCustomLayerResourceType(['https://example.com/style.json'])).toBe('vector');
    });

    it('defaults to raster', () => {
        expect(detectCustomLayerResourceType(['https://a.tile/{z}/{x}/{y}.png'])).toBe('raster');
    });

    it('normalizes pmtiles url protocol', () => {
        expect(normalizePmtilesUrl('https://example.com/foo.pmtiles')).toBe(
            'pmtiles://https://example.com/foo.pmtiles'
        );
        expect(normalizePmtilesUrl('pmtiles://https://example.com/foo.pmtiles')).toBe(
            'pmtiles://https://example.com/foo.pmtiles'
        );
    });

    it('builds a valid raster style spec using pmtiles:// url', () => {
        const style = buildPmtilesRasterStyle('layer1', 'https://example.com/foo.pmtiles');

        expect(style.version).toBe(8);
        expect((style.sources as any).layer1.type).toBe('raster');
        expect((style.sources as any).layer1.url).toBe('pmtiles://https://example.com/foo.pmtiles');
        expect(style.layers?.[0]?.id).toBe('layer1');
    });
});
