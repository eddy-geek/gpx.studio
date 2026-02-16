import { describe, it, expect, vi, beforeEach } from 'vitest';

/**
 * Tests for StyleManager logic.
 *
 * StyleManager depends heavily on maplibregl globals and Svelte stores,
 * so we mock those and test the extractable logic:
 *   - get() routing: pmtiles:// vs maptiler key vs plain URL vs object
 *   - getPmtilesStyle(): vector and raster fallback
 *   - merge(): source/layer/sprite/glyph merging
 */

// --- Mocks ---

// Mock $lib/logic/settings (Svelte stores)
vi.mock('$lib/logic/settings', () => {
    const { writable } = require('svelte/store');
    return {
        settings: {
            currentBasemap: { subscribe: vi.fn() },
            currentOverlays: { subscribe: vi.fn() },
            customLayers: { subscribe: vi.fn() },
            opacities: { subscribe: vi.fn() },
            terrainSource: { subscribe: vi.fn() },
        },
    };
});

// Mock $lib/i18n.svelte
vi.mock('$lib/i18n.svelte', () => ({
    i18n: { lang: 'en', _: (k: string) => k },
}));

// Mock $lib/assets/layers
vi.mock('$lib/assets/layers', () => ({
    basemaps: {
        testBasemap: {
            version: 8,
            sources: { s: { type: 'raster', tiles: ['https://example.com/{z}/{x}/{y}.png'] } },
            layers: [{ id: 'l', type: 'raster', source: 's' }],
        },
    },
    defaultBasemap: 'testBasemap',
    maptilerKeyPlaceHolder: 'MAPTILER_KEY',
    overlays: {},
    terrainSources: {
        'maptiler-dem': { type: 'raster-dem', url: 'https://example.com/dem' },
    },
}));

// Mock pmtiles (dynamic import in getPmtilesStyle)
vi.mock('pmtiles', () => {
    class MockPMTiles {
        url: string;
        constructor(url: string) {
            this.url = url;
        }
        async getMetadata() {
            if (this.url.includes('vector')) {
                return {
                    json: {
                        vector_layers: [
                            { id: 'roads' },
                            { id: 'buildings' },
                        ],
                    },
                };
            }
            return {};
        }
        async getHeader() {
            if (this.url.includes('vector')) {
                return { tileType: 1 }; // MVT
            }
            return { tileType: 2 }; // raster
        }
    }
    return { PMTiles: MockPMTiles };
});

import { StyleManager } from './style';
import { writable } from 'svelte/store';

describe('StyleManager', () => {
    let sm: StyleManager;

    beforeEach(() => {
        // Create with a null map store and dummy key
        const mapStore = writable(null);
        sm = new StyleManager(mapStore, 'test-key');
    });

    describe('get()', () => {
        it('returns the object directly when given a StyleSpecification', async () => {
            const spec = {
                version: 8 as const,
                sources: {},
                layers: [],
            };
            const result = await sm.get(spec);
            expect(result).toBe(spec);
        });

        it('routes pmtiles:// URLs to getPmtilesStyle', async () => {
            const result = await sm.get('pmtiles://https://example.com/raster.pmtiles');
            // Should return a raster style (our mock returns tileType=2 for non-vector)
            expect(result.version).toBe(8);
            expect(Object.values(result.sources)[0]).toHaveProperty('type', 'raster');
        });

        it('replaces MAPTILER_KEY placeholder in URLs', async () => {
            // Mock fetch for this test
            const mockFetch = vi.fn().mockResolvedValue({
                json: async () => ({ version: 8, sources: {}, layers: [] }),
            });
            vi.stubGlobal('fetch', mockFetch);

            await sm.get('https://api.maptiler.com/style.json?key=MAPTILER_KEY');
            expect(mockFetch).toHaveBeenCalledWith(
                'https://api.maptiler.com/style.json?key=test-key',
                { cache: 'force-cache' }
            );

            vi.unstubAllGlobals();
        });
    });

    describe('getPmtilesStyle()', () => {
        it('generates vector style for MVT pmtiles', async () => {
            const result = await sm.getPmtilesStyle('pmtiles://https://example.com/vector.pmtiles');
            expect(result.version).toBe(8);

            const sourceKeys = Object.keys(result.sources);
            expect(sourceKeys).toHaveLength(1);
            const source = result.sources[sourceKeys[0]] as any;
            expect(source.type).toBe('vector');
            expect(source.url).toBe('pmtiles://https://example.com/vector.pmtiles');

            // Should have 2 layers (roads, buildings from mock)
            expect(result.layers).toHaveLength(2);
            expect(result.layers[0].type).toBe('line');
            expect((result.layers[0] as any)['source-layer']).toBe('roads');
            expect((result.layers[1] as any)['source-layer']).toBe('buildings');
        });

        it('generates raster fallback style for non-MVT pmtiles', async () => {
            const result = await sm.getPmtilesStyle('pmtiles://https://example.com/raster.pmtiles');
            expect(result.version).toBe(8);

            const sourceKeys = Object.keys(result.sources);
            expect(sourceKeys).toHaveLength(1);
            const source = result.sources[sourceKeys[0]] as any;
            expect(source.type).toBe('raster');
            expect(source.url).toBe('pmtiles://https://example.com/raster.pmtiles');

            expect(result.layers).toHaveLength(1);
            expect(result.layers[0].type).toBe('raster');
        });

        it('generates a deterministic sourceId from the URL', async () => {
            const result = await sm.getPmtilesStyle('pmtiles://https://example.com/raster.pmtiles');
            const sourceId = Object.keys(result.sources)[0];
            // sourceId is the URL with non-alphanumeric chars replaced by _
            expect(sourceId).toBe('pmtiles___https___example_com_raster_pmtiles');
        });
    });

    describe('merge()', () => {
        it('merges sources from other into style', () => {
            const style: any = { version: 8, sources: { a: {} }, layers: [] };
            const other: any = { version: 8, sources: { b: {} }, layers: [] };
            sm.merge(style, other);
            expect(style.sources).toHaveProperty('a');
            expect(style.sources).toHaveProperty('b');
        });

        it('appends layers from other into style', () => {
            const style: any = { version: 8, sources: {}, layers: [{ id: 'existing', type: 'raster', source: 's' }] };
            const other: any = {
                version: 8,
                sources: {},
                layers: [{ id: 'new', type: 'raster', source: 's2' }],
            };
            sm.merge(style, other);
            expect(style.layers).toHaveLength(2);
            expect(style.layers[1].id).toBe('new');
        });

        it('copies sprite from other if style has none', () => {
            const style: any = { version: 8, sources: {}, layers: [] };
            const other: any = { version: 8, sources: {}, layers: [], sprite: 'https://sprites.example.com' };
            sm.merge(style, other);
            expect(style.sprite).toBe('https://sprites.example.com');
        });

        it('does not overwrite existing sprite', () => {
            const style: any = { version: 8, sources: {}, layers: [], sprite: 'original' };
            const other: any = { version: 8, sources: {}, layers: [], sprite: 'other' };
            sm.merge(style, other);
            expect(style.sprite).toBe('original');
        });

        it('copies glyphs from other if style has none', () => {
            const style: any = { version: 8, sources: {}, layers: [] };
            const other: any = { version: 8, sources: {}, layers: [], glyphs: 'https://glyphs.example.com/{fontstack}/{range}.pbf' };
            sm.merge(style, other);
            expect(style.glyphs).toBe('https://glyphs.example.com/{fontstack}/{range}.pbf');
        });
    });
});
