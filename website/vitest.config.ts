import { sveltekit } from '@sveltejs/kit/vite';
import { defineConfig } from 'vitest/config';
import path from 'path';

export default defineConfig({
    plugins: [sveltekit()],
    resolve: {
        alias: {
            'maplibre-contour': path.resolve('node_modules/maplibre-contour/dist/index.mjs'),
        },
    },
    test: {
        include: ['src/**/*.test.ts'],
        environment: 'node',
        setupFiles: ['src/test-setup.ts'],
    },
});
