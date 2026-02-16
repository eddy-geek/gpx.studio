// See https://kit.svelte.dev/docs/types#app
// for information about these interfaces
declare global {
    namespace App {
        // interface Error {}
        // interface Locals {}
        // interface PageData {}
        // interface PageState {}
        // interface Platform {}
    }
}

declare module 'mapillary-js/dist/mapillary.module' {
    export const Viewer: any;
    export type ViewerBearingEvent = any;
}

declare module 'mapillary-js/dist/mapillary.module.js' {
    export const Viewer: any;
    export type ViewerBearingEvent = any;
}

declare module '$env/static/public' {
    export const PUBLIC_MAPTILER_KEY: string;
}

declare global {
    interface Window {
        _map?: any;
    }
}

export {};
