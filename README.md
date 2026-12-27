# Open Wide

An interactive 3D tour of six advanced dental procedures: guided implants, All-on-Four, LANAP laser gum treatment, sinus lifts, porcelain veneers and oral appliances for sleep apnea.

**Live: https://poneill1989.github.io/open-wide/**

This is an unofficial fan project about the work of Dr. Amin Samadian, a dentist in San Francisco. It isn't run, reviewed or endorsed by him or by SF Dentistry. The models are simplified and the measurements are examples. Nothing here is medical advice.

## How it works

- **No scans, no stock models.** Every tooth, gum, jaw and airway is described as a signed distance function in `tools/`, turned into a mesh, then baked with ambient occlusion and tissue thickness. The compressed result is in `models/`.
- **The X-ray is real arithmetic.** Under the lens, each pixel adds up how far a ray travels through enamel, bone and metal, and turns that total into brightness.
- **Scrolling drives everything.** Each chapter is its own three.js scene, posed by how far you've scrolled.

Press `X`, or the X-ray button, to use the lens anywhere. Drag to turn a model.

## Run it

It's a static site, so any web server will do:

```sh
python3 -m http.server
```

To rebuild after a change:

```sh
npm install --no-save three meshoptimizer esbuild
node tools/build.mjs     # models/ and js/layout.js
tools/bundle.sh          # index.html and app.js
```

## Credits

[three.js](https://threejs.org) and [meshoptimizer](https://github.com/zeux/meshoptimizer) (MIT). Bodoni Moda and Hanken Grotesk (SIL Open Font License). Licences are in `vendor/` and `fonts/`. Medical sources are linked in each chapter.
