# PartLine HTML template

Open `index.html` for a static preview. Each route has its own HTML file.
To use the original menus, forms, responsive controls and animations, serve this directory at the web root. For example, run `python -m http.server 8000` from this folder and open http://localhost:8000/. API-backed controls need the original backend mounted at /api.

The HTML files contain captured page markup. When served over HTTP, the bundled application takes over rendering. For lasting interactive design changes, edit the original React components and styles under `source/src`. The source directory includes the original package lock and build configuration.
