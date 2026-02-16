import { describe, it, expect, beforeAll } from 'vitest';
import {
    basemaps,
    overlays,
    basemapTree,
    overlayTree,
    defaultOverlays,
    defaultBasemapTree,
    defaultOverlayTree,
    defaultOpacities,
    terrainSources,
    setContourDemSource,
    getContourDemSource,
    type LayerTreeType,
} from './layers';

/**
 * Recursively collect all leaf keys from a LayerTreeType.
 */
function collectLeafKeys(tree: LayerTreeType): string[] {
    const keys: string[] = [];
    for (const [key, value] of Object.entries(tree)) {
        if (typeof value === 'boolean') {
            keys.push(key);
        } else {
            keys.push(...collectLeafKeys(value));
        }
    }
    return keys;
}

// Provide a mock DemSource so the overlay getters work
beforeAll(() => {
    setContourDemSource({
        sharedDemProtocolUrl: 'demtile://test/{z}/{x}/{y}',
        contourProtocolUrl: (opts: any) => 'contour://test/{z}/{x}/{y}?' + JSON.stringify(opts),
        setupMaplibre: () => {},
    });
});

describe('layers.ts — data integrity', () => {
    describe('basemaps', () => {
        it('contains all expected basemap keys', () => {
            const keys = Object.keys(basemaps);
            expect(keys).toContain('maptilerTopo');
            expect(keys).toContain('openStreetMap');
            expect(keys).toContain('openTopoMap');
        });

        it('contains the two new PMTiles basemaps', () => {
            expect(basemaps).toHaveProperty('pubmapTest');
            expect(basemaps).toHaveProperty('pubmapBugianen');
        });

        it('PMTiles basemaps use pmtiles:// protocol URLs', () => {
            expect(basemaps.pubmapTest).toBe('pmtiles://https://pubmap.montagne.top/Test.pmtiles');
            expect(basemaps.pubmapBugianen).toBe(
                'pmtiles://https://pubmap.montagne.top/Bugianen.pmtiles'
            );
        });
    });

    describe('overlays', () => {
        it('contains mapterhornHillshade overlay', () => {
            expect(overlays).toHaveProperty('mapterhornHillshade');
        });

        it('contains mapterhornContours overlay', () => {
            expect(overlays).toHaveProperty('mapterhornContours');
        });

        it('mapterhornHillshade has raster-dem source with shared DEM protocol URL', () => {
            const hillshade = overlays.mapterhornHillshade as any;
            expect(hillshade.version).toBe(8);
            const src = hillshade.sources.mapterhornHillshade;
            expect(src.type).toBe('raster-dem');
            expect(src.encoding).toBe('terrarium');
            expect(src.tiles).toHaveLength(1);
            expect(src.tiles[0]).toContain('://');
        });

        it('mapterhornContours has vector source with contour protocol URL', () => {
            const contours = overlays.mapterhornContours as any;
            expect(contours.version).toBe(8);
            const src = contours.sources.mapterhornContours;
            expect(src.type).toBe('vector');
            expect(src.tiles).toHaveLength(1);
            expect(src.tiles[0]).toContain('://');
        });

        it('mapterhornContours has line + symbol layers', () => {
            const contours = overlays.mapterhornContours as any;
            expect(contours.layers).toHaveLength(2);
            expect(contours.layers[0].type).toBe('line');
            expect(contours.layers[0]['source-layer']).toBe('contours');
            expect(contours.layers[1].type).toBe('symbol');
            expect(contours.layers[1]['source-layer']).toBe('contours');
        });

        it('mapterhornHillshade has a single hillshade layer', () => {
            const hillshade = overlays.mapterhornHillshade as any;
            expect(hillshade.layers).toHaveLength(1);
            expect(hillshade.layers[0].type).toBe('hillshade');
        });
    });

    describe('contourDemSource accessor', () => {
        it('getContourDemSource returns the source after setContourDemSource', () => {
            const src = getContourDemSource();
            expect(src).toBeDefined();
            expect(typeof src.sharedDemProtocolUrl).toBe('string');
            expect(typeof src.contourProtocolUrl).toBe('function');
        });
    });

    describe('tree consistency', () => {
        it('every leaf in basemapTree exists in basemaps', () => {
            const treeKeys = collectLeafKeys(basemapTree);
            const basemapKeys = Object.keys(basemaps);
            for (const key of treeKeys) {
                expect(basemapKeys, `basemapTree leaf "${key}" missing from basemaps`).toContain(
                    key
                );
            }
        });

        it('every leaf in overlayTree exists in overlays', () => {
            const treeKeys = collectLeafKeys(overlayTree);
            const overlayKeys = Object.keys(overlays);
            for (const key of treeKeys) {
                expect(overlayKeys, `overlayTree leaf "${key}" missing from overlays`).toContain(
                    key
                );
            }
        });

        it('defaultOverlays has same leaf keys as overlayTree', () => {
            const treeKeys = collectLeafKeys(overlayTree).sort();
            const defaultKeys = collectLeafKeys(defaultOverlays).sort();
            expect(defaultKeys).toEqual(treeKeys);
        });

        it('defaultBasemapTree has same leaf keys as basemapTree', () => {
            const treeKeys = collectLeafKeys(basemapTree).sort();
            const defaultKeys = collectLeafKeys(defaultBasemapTree).sort();
            expect(defaultKeys).toEqual(treeKeys);
        });

        it('defaultOverlayTree has same leaf keys as overlayTree', () => {
            const treeKeys = collectLeafKeys(overlayTree).sort();
            const defaultKeys = collectLeafKeys(defaultOverlayTree).sort();
            expect(defaultKeys).toEqual(treeKeys);
        });

        it('new PMTiles basemaps appear in basemapTree', () => {
            const treeKeys = collectLeafKeys(basemapTree);
            expect(treeKeys).toContain('pubmapTest');
            expect(treeKeys).toContain('pubmapBugianen');
        });

        it('new contour overlay appears in overlayTree', () => {
            const treeKeys = collectLeafKeys(overlayTree);
            expect(treeKeys).toContain('mapterhornContours');
            expect(treeKeys).toContain('mapterhornHillshade');
        });
    });

    describe('terrainSources', () => {
        it('contains mapterhorn terrain source', () => {
            expect(terrainSources).toHaveProperty('mapterhorn');
            expect(terrainSources.mapterhorn.type).toBe('raster-dem');
        });

        it('contains maptiler-dem terrain source', () => {
            expect(terrainSources).toHaveProperty('maptiler-dem');
            expect(terrainSources['maptiler-dem'].type).toBe('raster-dem');
        });
    });
});
