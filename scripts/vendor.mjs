import { copyFile, mkdir } from 'node:fs/promises';

const root = new URL('../', import.meta.url);
const assets = {
    'bootstrap/dist/css/bootstrap.min.css': 'vendor/bootstrap.min.css',
    'bootstrap/dist/css/bootstrap.min.css.map': 'vendor/bootstrap.min.css.map',
    'bootstrap/dist/js/bootstrap.bundle.min.js': 'vendor/bootstrap.bundle.min.js',
    'bootstrap/dist/js/bootstrap.bundle.min.js.map': 'vendor/bootstrap.bundle.min.js.map',
    'bootstrap/LICENSE': 'vendor/bootstrap.LICENSE',
    'jquery/dist/jquery.min.js': 'vendor/jquery.min.js',
    'jquery/dist/jquery.min.map': 'vendor/jquery.min.map',
    'jquery/LICENSE.txt': 'vendor/jquery.LICENSE',
    'vue/dist/vue.global.prod.js': 'vendor/vue.global.prod.js',
    'vue/LICENSE': 'vendor/vue.LICENSE'
};

await mkdir(new URL('vendor/', root), { recursive: true });
await Promise.all(Object.entries(assets).map(([source, target]) =>
    copyFile(new URL('node_modules/' + source, root), new URL(target, root))
));
