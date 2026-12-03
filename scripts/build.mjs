import { copyFileSync, mkdirSync } from 'node:fs';
import { generatePwaIcons } from './generate-pwa-icons.mjs';

mkdirSync('www', { recursive: true });
mkdirSync('www/icons', { recursive: true });
copyFileSync('index.html', 'www/index.html');
copyFileSync('manifest.webmanifest', 'www/manifest.webmanifest');
copyFileSync('sw.js', 'www/sw.js');
generatePwaIcons('www/icons');
