# F32 widebody concept

Edition 04 · 18/12/2026

![Alpine Wide](renders/hero.png)

### Open the studio
Open **F32-Widebody-Studio.html** in a modern WebGL 2 browser. No account, server or internet connection is required. On a phone, download the file first and open it in a browser that runs local HTML.

1. Choose **My F32** for the reference appearance or **Alpine Wide** for the white widebody. The other four studies show different guard, aero, lighting, wheel and finish treatments.
2. Drag to orbit. Use the wheel or pinch to zoom. Shift-drag or use two fingers to pan. Tap a painted surface or select it in **Paint**. Custom graphics accept local PNG, JPEG and WebP images.
3. Open **Parts** to change the package. Use **Inspect** to separate the assembly, remove panels or look at the fixed reference drawing set. **2D** shows the live configuration in orthographic projection. **Compare** temporarily shows My F32.
4. Use **Save build** before closing the viewer. The JSON restores settings and custom images. CSV lists the build, PNG preserves the current view, and GLB exports a static mesh including its current assembly positions. Undo history and camera positions are local to the session.
5. Print **F32-Widebody-Studio.pdf** on A3 at 100%. Check the 50 mm calibration mark. Sheet 12 explains design dimensions and remaining measurements.

### Rebuild costs and quotes

Use **Costs** for the purchase list. It opens with the M4-style front package, including the smoked rear lamp, yellow DRL and centre cap allowances. The priced subtotal starts at A$2,714.28. Freight and import charges, panel work and paint remain unpriced. Restraint-system repairs are outside the estimate. The source prices are the saved 18/12/2026 research snapshot. They do not represent a live stock check, delivered total or confirmation of fitment. Follow the supplier links to check again.

1. Pick a base package, or start with a blank parts list. The menu shows original parts subtotals. The running subtotal includes edited prices and extra work. Changing packages retains matching items, custom lines and your expense history.
2. Use **Browse 130 parts** to find or swap a listing. Review replacements before committing a swap. Some parts only affect pricing, such as the headlamp support and liner. Other parts apply their closest visual option. An overlay still requires a sound guard underneath. Check the kidney grille allowance against the SY-668 manifest.
3. Select an estimate item to edit its unit price, quantity, supplier, link and public notes. Leave an unknown price blank. A zero means a known zero cost. Add workshop rates as custom lines, using quantity for whole hours or entering a quoted lump sum. Include taxes only once.
4. Open **Quote pack** to enter the workshop, reply details and scope. Save a version before making changes. Up to 12 versions are stored in the private project. A version captures the design, item list and quote fields. Restoring it leaves spending and budget intact. The pack does not automatically send or order anything.
5. Choose **Print / PDF** for a four-page A4 request with the default build, or choose **Quote ZIP** for the printable HTML, two rendered JPGs and two CSV files. The number of pages varies with the scope. The workshop can type in **Workshop response** in the extracted HTML and print to PDF before closing. It can also put unit prices and lead times into the final columns of the parts CSV. Recorded expenses and private budget stay out of these files. Any details you type into the quote fields, item descriptions or graphics are shared.
6. Use **Log payment** on an estimate item, or open **Expenses** to enter unlinked costs, refunds and a budget. A payment changes net spend only. Add invoice or receipt references as text. Keep the underlying receipt files separately. Export the ledger as CSV for your own records.
7. Save a **private backup** regularly. The app saves to browser storage when available. File location changes, private browsing, clearing storage or large artwork may interrupt persistence. The private JSON is unencrypted and contains expenses, versions, artwork and contact information. Use **Open** to restore it. Design-only JSON from the older studio can still be opened without replacing your finances. Keep the private file away from the workshop pack.

Visual controls and the six look presets remain available independently of the estimate. Changes there do not imply a purchase. The studio highlights differences in mapped settings. Use **Match 3D to selected parts** to resolve them, or describe the variation in the quote. The app does not verify fabrication, lighting compliance or roadworthiness. It cannot determine concealed collision damage. Without WebGL, the cost and expense tools still work and the quote omits the two views.

**F32-Quote-Pack.pdf** and **F32-Quote-Pack.zip** are examples generated from the default build. They contain no payment history. Run **python test_rebuild.py** for the integrated catalogue, model, estimate, quote, private backup and ledger checks.

### Files
- Models contains three editable static GLBs in metres and six studio JSON configurations.
- Drawings contains seven standalone SVG references with physical sizes and outlines.
- renders contains 22 separate PNG views including the four corners, roof, details and exploded assembly.
- src contains the local WebGL runtime, parameter controls, geometry, render assets, a reduced drawing source for the book and software credits. The master prompt records the design direction.

### Scope
The artwork uses an adapted F82 mesh with an F32 envelope. It shows design intent. The photographed car was not scanned. Measurements for fasteners, brackets, panel edges and physical clearance are outstanding. A qualified repairer must inspect the car and verify the proposed geometry separately. No mechanical, safety, registration or roadworthiness approval is implied. Wheel designs are visual approximations. The 337 mm rolling radius is a modelling convention. The width targets exclude mirrors and added arch trim.

The original bumper shells take add-on treatments. Vents and glass inserts are exterior geometry. Sills, mirror caps and handles use paired materials. A rear-quarter finish follows the connected pillar and roof rail. The drawings preserve the dimensioned Alpine Wide study. The GLBs use exportable materials so reflections, light output and finish effects can differ from the studio.

### Rebuild
Run from this directory using Python 3.12, Node.js and the packages in requirements.txt. Set the CHROMIUM environment variable if Chromium is outside your search path. Python build.py assembles the HTML from local files. Python book.py regenerates the A3 set from the renders and reference linework. Run python qa.py for edit and export checks, and python finalcheck.py for the phone and panel test. The QA scripts use software WebGL. Python models.py regenerates the JSON and GLB pack. For a Blender import check run the command below.

```sh
blender -b --python-exit-code 2 -P check_models.py -- "$PWD"/Models/*.glb
```

Python render.py regenerates the 22 standard views. The 3D positions use millimetres internally. To add a component, define defaults, typed controls and a geometry update function using one of the existing modules as a reference. Update preset values and repeat the export tests. Keep the engine and decoder matched.

### Credits
The car is adapted from [BMW M4 f82 by Black Snow](https://sketchfab.com/3d-models/bmw-m4-f82-8e87379f40fd40dcac0a751e22c1a188) under [CC BY 4.0](https://creativecommons.org/licenses/by/4.0/). Changes include body reshaping, wheel geometry, panel segmentation, paint, lights, aero components and configurable accessories. Preserve attribution if you redistribute the model or imagery. Licence notices for Three.js and Manrope are in src/credits.html. Additional font licences are in src/fonts. This is an independent design study.

### Hosted build
Run `npm run restore` after cloning to recover the six large original assets from integrity-checked payload chunks. Run `npm run build` to prepare the static `dist/` website. The enhanced F32 studio opens at / (also /studio.html and /F32-Widebody-Studio.html). The donor reference library is secondary at /references.html; the original pre-upgrade studio remains at /legacy-studio.html. Reference downloads are at /downloads.html. The shopping guide and parts calculator are independent pages. Original supplier prices remain a historical snapshot.

### BMW Model Archive

The catalogue is an independent, non-commercial enthusiast collection. Each entry uses an official public Sketchfab embed, with the original creator, source and published asset licence (or viewer-only status), not copied model files. Search by name/chassis, filter by series/body, save models locally, compare two models, and share deep links. The F32 studio is the primary configurator and retains its original downloads. Model metadata is a curated snapshot; an external model can become unavailable or change independently. No manufacturer specifications or model accuracy are certified.

Run npm run build and serve dist/ with a static HTTP server. The archive requires network access for external previews and viewers; the existing F32 studio remains self-contained.

### F32 donor lab — Edition 05

The default Build panel offers nine independently selectable component zones and nine original donor-inspired styling recipes: F32 OEM+, F82, F90, G90, G80, G87, F92, G82 GT3 Evo and E30 DTM. The donor shapes are procedural treatments on the existing F32-envelope mesh, not OEM panel transplants. Front and rear arch profiles, width and blend depths are independently editable; the front intakes, bonnet profiles, side skirts, rear aero and wheel faces have additional geometry. Full recipes preserve paint, decals and the current estimate. Individual components can be mixed and fine-tuned in Parts. Quote part opens an explicit RFQ workflow for the unpriced design; no donor fitment, supplier stock or physical engineering is inferred. Existing cost, ledger, export, undo, comparison and backward-compatible backup workflows remain. The original split assets remain integrity checked and untouched.

The public 63-model reference library is secondary and its original creators and licence information remain visible. Use it for visual comparison, not donor geometry. The F32 studio itself has no external runtime dependencies.

### Optional WebGL regression test

After `npm test`, install the optional browser-only test tooling: `npm install --no-save --package-lock=false playwright-core`, then `npx playwright-core install chromium` and `npm run test:browser`. The browser test checks independent geometry, preset validation, backward migration, quote/pricing retention, undo/redo, GLB export, saved builds and mobile layout. It runs against the local built site by default. Set `QA_URL` to a deployed site URL to test production instead. Screenshots are saved under `tmp/qa/` (or `QA_SCREENSHOTS`).
