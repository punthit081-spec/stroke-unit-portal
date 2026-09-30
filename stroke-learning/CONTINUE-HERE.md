# Stroke learning — continue on another computer

**Portal integration update:** the repository root now builds and serves these lessons at `/learning/` behind the ward login. See `../LEARNING-DEPLOYMENT.md` for the current Render/root-project workflow. The standalone instructions below still apply when running this folder on its own.

This folder contains the current Next.js learning project copied from the working project on 30 September 2026. The repository root remains the existing Express Stroke Unit Portal. Run all learning-project commands inside **stroke-learning**.

## Open locally

Use Node.js 22 LTS or a compatible newer version. After checking out this branch:

```powershell
cd stroke-learning
npm.cmd ci
npm.cmd run dev
```

Open http://localhost:3000/ or http://localhost:3000/territories/ (use the port printed by Next.js if 3000 is occupied).

## Verify and build

```powershell
npm.cmd run lint
npm.cmd test
npm.cmd run build
```

On macOS/Linux use npm instead of npm.cmd. Static production output is generated in out/. The project is configured for static export; do not use next start for this output.

## Current work

- Learning progress, resume and module completion stored in the current browser.
- Brain anatomy viewer and authored arterial teaching schematic, perforator examples, hover labels and separate microcirculation concept view.
- PC-focused screen simplification: one primary start/continue action, compact lesson list, camera/exposure dropdowns and collapsed additional tools.
- Existing simulator improvements from the original working project are preserved.
- Model/texture attribution and CT source notices are included with public assets. CT teaching derivatives are described as de-identified pixel-only assets in their manifest; raw DICOM and environment files are excluded.

## Validation and limits

The upload copy was installed with npm ci and independently passed lint, 41 tests and production build/TypeScript on 30 September 2026, without copying .env.local from the source machine. Latest visual QA was limited by browser-tool access; do not treat these checks as full runtime/accessibility/performance or medical validation. The arteries and ischemia visualization are teaching schematics, not validated diagnostic models.

The existing Portal at repository root has a separate package.json/server.js and deployment setup. This upload does not configure or trigger a new Render deployment; check the service root directory, branch and build/publish settings before deploying the learning project.

No .env, raw DICOM, node_modules, .next, out, browser progress or Git history from the local source project is copied. README.md and DEPLOYMENT.md retain the project's existing documentation; this file describes the repository subfolder location.
