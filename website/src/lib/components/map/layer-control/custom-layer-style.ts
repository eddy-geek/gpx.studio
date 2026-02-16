import type { StyleSpecification } from 'maplibre-gl';

export type CustomLayerResourceType = 'raster' | 'vector' | 'pmtiles';

export function detectCustomLayerResourceType(tileUrls: string[]): CustomLayerResourceType {
    const url = (tileUrls[0] ?? '').toLowerCase();

    if (url.includes('.pmtiles')) {
        return 'pmtiles';
    }
    if (url.includes('.json')) {
        return 'vector';
    }
    return 'raster';
}

export function normalizePmtilesUrl(rawUrl: string): string {
    return rawUrl.startsWith('pmtiles://') ? rawUrl : `pmtiles://${rawUrl}`;
}

export function buildPmtilesRasterStyle(layerId: string, rawUrl: string): StyleSpecification {
    const pmtilesUrl = normalizePmtilesUrl(rawUrl);

    return {
        version: 8,
        sources: {
            [layerId]: {
                type: 'raster',
                url: pmtilesUrl,
            },
        },
        layers: [
            {
                id: layerId,
                type: 'raster',
                source: layerId,
            },
        ],
    };
}
