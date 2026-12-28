# Stroke learning inside the ward portal

The existing Express portal serves the learning application at `/learning/` using the same ward login. The homepage contains an entry to the lessons; the lesson header contains a full-navigation link back to `/index.html`. Order pages and API behavior are unchanged.

## Existing Render web service

- Repository root: leave blank (the repository root, not `stroke-learning`).
- Branch: `main`.
- Node: 22 or 24 (declared in root package.json).
- Build command: `npm ci` (or the existing `npm install`). The root postinstall installs the build dependencies of `landing` and `stroke-learning`, bundles the public page into `landing/out`, then exports the lessons with `NEXT_PUBLIC_BASE_PATH=/learning`.
- Start command: `npm start`.
- Preserve all existing portal environment variables. No new patient data, database or external service is needed.
- Do not use `--ignore-scripts` for the deployment installation: it skips the learning build. If lifecycle scripts are intentionally disabled, explicitly run `npm ci --prefix stroke-learning --include=dev`, `npm ci --prefix landing` and `npm run build` afterward.

The generated `stroke-learning/out` directory is a deployment artifact, excluded from Git. Express serves only this directory beneath `/learning`, behind `requireAuth`. Source files and environment files are not mounted.

## Local checks

```powershell
npm.cmd ci
npm.cmd test
npm.cmd --prefix stroke-learning run lint
npm.cmd --prefix stroke-learning test
```

Root tests exercise the actual Express login, protected lesson routes, static JavaScript/CSS, 3D/CT assets and missing-file behavior using synthetic environment values without contacting a database.

Standalone development remains available inside `stroke-learning` using `npm run dev` with no base-path environment variable. Do not overwrite a portal export with a standalone root-path export before deployment.

Existing educational labels and review limitations remain in the lessons. Technical publication is not clinical validation.

## Public page (`landing/`)

`login.html` is plain HTML: the login form works without the bundle or WebGL. `landing/` (React, TypeScript, Three.js, D3, GSAP) adds the particle structure and the sections below the form. Express serves only `landing/out` at `/landing`, without login, so nothing in it may contain ward or patient data.

```powershell
npm.cmd ci --prefix landing
npm.cmd run build --prefix landing
```
