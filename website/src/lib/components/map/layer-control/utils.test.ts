import { describe, it, expect } from 'vitest';
import { getLayers, isSelected, toggle, remove, removeAll, anySelectedLayer } from './utils';
import type { LayerTreeType } from '$lib/assets/layers';

describe('layer-control/utils', () => {
    // Fixture: a small tree mimicking the overlay structure
    function makeTree(): LayerTreeType {
        return {
            overlays: {
                world: {
                    mapterhornHillshade: false,
                    mapterhornContours: false,
                    openRailwayMap: true,
                },
                countries: {
                    france: {
                        ignSlope: false,
                    },
                },
            },
        };
    }

    describe('getLayers', () => {
        it('flattens a nested tree into leaf key-value pairs', () => {
            const layers = getLayers(makeTree());
            expect(layers).toEqual({
                mapterhornHillshade: false,
                mapterhornContours: false,
                openRailwayMap: true,
                ignSlope: false,
            });
        });

        it('returns empty object for empty tree', () => {
            expect(getLayers({})).toEqual({});
        });
    });

    describe('isSelected', () => {
        it('returns true for a selected leaf', () => {
            expect(isSelected(makeTree(), 'openRailwayMap')).toBe(true);
        });

        it('returns false for an unselected leaf', () => {
            expect(isSelected(makeTree(), 'mapterhornContours')).toBe(false);
        });

        it('returns false for a non-existent key', () => {
            expect(isSelected(makeTree(), 'nonExistent')).toBe(false);
        });
    });

    describe('toggle', () => {
        it('toggles a false leaf to true', () => {
            const tree = makeTree();
            toggle(tree, 'mapterhornContours');
            expect(isSelected(tree, 'mapterhornContours')).toBe(true);
        });

        it('toggles a true leaf to false', () => {
            const tree = makeTree();
            toggle(tree, 'openRailwayMap');
            expect(isSelected(tree, 'openRailwayMap')).toBe(false);
        });

        it('does nothing for a non-existent key', () => {
            const tree = makeTree();
            const before = JSON.stringify(tree);
            toggle(tree, 'nonExistent');
            expect(JSON.stringify(tree)).toBe(before);
        });
    });

    describe('remove', () => {
        it('removes a leaf from the tree', () => {
            const tree = makeTree();
            remove(tree, 'mapterhornContours');
            const layers = getLayers(tree);
            expect(layers).not.toHaveProperty('mapterhornContours');
            // Other leaves remain
            expect(layers).toHaveProperty('mapterhornHillshade');
            expect(layers).toHaveProperty('openRailwayMap');
        });

        it('does nothing for a non-existent key', () => {
            const tree = makeTree();
            const before = JSON.stringify(tree);
            remove(tree, 'nonExistent');
            expect(JSON.stringify(tree)).toBe(before);
        });
    });

    describe('removeAll', () => {
        it('removes multiple leaves at once', () => {
            const tree = makeTree();
            removeAll(tree, ['mapterhornHillshade', 'mapterhornContours']);
            const layers = getLayers(tree);
            expect(layers).not.toHaveProperty('mapterhornHillshade');
            expect(layers).not.toHaveProperty('mapterhornContours');
            expect(layers).toHaveProperty('openRailwayMap');
        });
    });

    describe('anySelectedLayer', () => {
        it('returns true when at least one leaf is true', () => {
            expect(anySelectedLayer(makeTree())).toBe(true);
        });

        it('returns false when all leaves are false', () => {
            const tree: LayerTreeType = {
                a: { b: false, c: false },
            };
            expect(anySelectedLayer(tree)).toBe(false);
        });
    });
});
