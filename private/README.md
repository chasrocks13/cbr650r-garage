# Private files

Your scans, photos, manuals and records go here. **Git ignores everything in this folder** except this page and the empty folders, and `moto/serve.py` refuses to serve it.

| Folder | What goes in |
|---|---|
| `scans/` | Raw 3D scans as GLB, OBJ or PLY, one folder for each state of the bike |
| `photos/` | Photos. `fasteners/`: each bolt with a ruler beside it. `connectors/`: each plug, before you pull it |
| `documents/` | Owner's manual, service manual, parts catalog, instructions that came with accessories |
| `models/downloaded/` | 3D models from other people, with their license page saved in `models/licenses/` |
| `records/` | Backups from My garage, receipts, title, anything with the VIN |

Names that help: `side_fairing_left_bolt_2_M6x20.jpg` says part, side, number and size.

Never move a file from here to another folder of the repo. The app's 3D parts are modeled to a scan, the scan itself stays here.
