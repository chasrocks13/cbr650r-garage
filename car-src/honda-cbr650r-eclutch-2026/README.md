# 2026 Honda CBR650R E-Clutch, US

**Nothing here was measured or tried on a real bike.** The app marks what is not confirmed.

## Where the shapes come from

- **Most of the bike**: ["Honda CBR650R" by VTX](https://sketchfab.com/3d-models/honda-cbr650r-b9ec190f902d4180aa527659af3f5089) on Sketchfab, [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/). Name the author, no commercial use, same license for changes. So `cars/honda-cbr650r-eclutch-2026/model/` has that license too, not the one of the code.
- **What we changed**: scaled, cut into named parts, second wheel set dropped, carbon panels painted, the factory graphics drawn on in the app (`data/livery.js`, after press pictures), red lamps and seams made plain, engine castings lightened, stand-ins added.
- **Stand-ins** from `build.py`: the E-Clutch unit, battery, air filter, fuse box, ECU, connectors, axle, front sprocket, frame sliders, tail tidy and all fasteners. Shape, place and number are guesses. `standins` in `data/list.js` names them.

The model has no year and no E-Clutch. Scaled to the published wheelbase, its length (213 cm) and tires (radius 301 and 314 mm) agree with the published 212.9 cm, 120/70-17 and 180/55-17. Everything else about it is unverified.

## Build

Needs `pip install bpy` and the model as GLB in `private/models/downloaded/vtx/` (a free Sketchfab login). From the top folder:

    C=honda-cbr650r-eclutch-2026
    python3 car-src/$C/build.py /tmp/standins
    python3 -I car-src/$C/import_model.py private/models/downloaded/vtx/model.glb /tmp/standins /tmp/bike
    for f in base exterior; do
      npx gltfpack -i /tmp/bike/$f.glb -o /tmp/bike/$f.small.glb -kn -km -cc -vp 15 -vtf -vn 10
      base64 -w0 /tmp/bike/$f.small.glb > cars/$C/model/$f.glb.txt
    done
    node scripts/check-data.mjs cars/$C

`import_model.py` sorts the loose pieces of the model by object, size and place. A piece without a rule goes to the part next to it. With `--blend` before the model it also saves `bike.blend` to look at.

## Still open

`needed` in `data/bike.js` lists the photos, scans and documents that would replace the stand-ins and guesses.
