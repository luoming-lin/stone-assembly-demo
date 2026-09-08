# Stone Assembly

Standalone Three.js prototype for selecting GLB beads, arranging them into a bracelet, and presenting the result.

Open the page through an HTTP server. Browsers block module and GLB loading when `index.html` is opened directly from disk.

## Run

Serve this directory over HTTP, then open the local URL. For example:

```powershell
python -m http.server 4173 --bind 127.0.0.1
```

## Add team models

1. Put each `.glb` file in `models/`.
2. Add one record to the `BEADS` array at the top of `app.js`.
3. Set its `id`, Chinese and English names, family, swatch color, file path, and price.

The UI currently defaults to 10 mm, while every placed bead stores its own adjustable `size` value from 6 to 14 mm.

The **Import GLB** control can also load one or more local `.glb` files for the current browser session. Imported files are not written back into this folder.
