import maplibregl from 'maplibre-gl';
import mlcontour from 'maplibre-contour';
import { Protocol as PMTilesProtocol } from 'pmtiles';

let pmtilesProtocol: PMTilesProtocol | null = null;
let pmtilesInstalled = false;

let mapterhornDemSource: InstanceType<typeof mlcontour.DemSource> | null = null;
let contourInstalled = false;

export function ensurePmtilesProtocol() {
    if (pmtilesInstalled) return;

    pmtilesProtocol = new PMTilesProtocol({ metadata: true });
    maplibregl.addProtocol('pmtiles', pmtilesProtocol.tile);
    pmtilesInstalled = true;
}

export function ensureContourProtocols() {
    if (contourInstalled) return;

    const demSource = getMapterhornDemSource();
    demSource.setupMaplibre(maplibregl);
    contourInstalled = true;
}

export function getMapterhornDemSource() {
    if (mapterhornDemSource) {
        return mapterhornDemSource;
    }

    mapterhornDemSource = new mlcontour.DemSource({
        url: 'https://tiles.mapterhorn.com/{z}/{x}/{y}.webp',
        encoding: 'terrarium',
        maxzoom: 12,
    });

    return mapterhornDemSource;
}
