# CursorMC Skin Studio

A standalone dark-themed Minecraft skin editor and live skin discovery gallery.

## Run it
1. Extract the ZIP.
2. Open `index.html` in a modern browser.
3. Internet access is required for the optional 3D preview library and web fonts. The pixel editor, gallery, import and PNG export are local.

## Included
- Dark responsive CursorMC interface
- Skin gallery with category filters and search
- 64×64 PNG import and export
- Pixel editor with pencil, eraser, fill and eyedropper
- Color picker, palette, undo/redo and zoom
- Optional 3D character preview using skinview3d
- Live published-skin catalogue powered by Mosaicary, with search, category filters, sorting, pagination, and creator attribution\n- Local demo skins as a fallback when the catalogue is unavailable

## Notes
- This is a frontend-only project. It does not include accounts, cloud saves, public uploads, likes, comments, or its own server-side skin database. The discover page reads published skins from Mosaicary's public API.
- Imported skins must be 64×64 PNG files.\n- Live catalogue access requires an internet connection. Skin creators and their licence terms remain the source of attribution and usage rights.
- The Base/Overlay buttons are currently presentation controls; the editor currently edits the full texture as one canvas.
