# PWA Icons

This folder contains the icons for the Progressive Web App (PWA).

## Required Sizes

The following icon sizes are required for the PWA manifest:

- `icon-72.svg` (72x72)
- `icon-96.svg` (96x96)
- `icon-128.svg` (128x128)
- `icon-144.svg` (144x144)
- `icon-152.svg` (152x152)
- `icon-192.svg` (192x192) - **Required for manifest**
- `icon-384.svg` (384x384)
- `icon-512.svg` (512x512) - **Required for manifest**

## Usage

For production, convert these SVG files to PNG format at the exact pixel dimensions. You can use tools like:

- ImageMagick: `magick convert icon-192.svg icon-192.png`
- Online converters like svg2png.com
- Sharp (Node.js): `sharp('icon-192.svg').resize(192, 192).png().toFile('icon-192.png')`

The `next-pwa` plugin will automatically use these icons for the PWA manifest and service worker.

## Maskable Icons

For better Android support, consider creating maskable versions (with padding) for each size. The manifest already includes `purpose: "any maskable"` for all icons.