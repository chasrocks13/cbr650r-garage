# CBR650R Interactive Garage

3D repair and maintenance guides for the 2026 Honda CBR650R E-Clutch, US model. Turn the bike around, take parts off, and follow a job step by step.

![The bike in the app, next to the list of guides](docs/images/cbr650r.webp)

> **This is a prototype.** Nothing in it was measured or tried on a real bike, and most torques are not verified for 2026. Check every value in Honda’s service manual before you use it. Don’t work from a guide marked “Outline only”.

## Start it

You need Python 3 and a web browser. Download the code (the green Code button, then Download ZIP), unpack it, and run this in its folder:

    python3 moto/serve.py

Then open http://localhost:8000/moto.html. To use a phone on the same Wi-Fi, add `--lan`.

## What’s in it

- **Ten guides** with tools, steps, animations and the source of each value
- **The bike in 3D**: click a part to see its name, hide the fairings, or pull everything apart
- **My garage**: mileage, service reminders, maintenance log, parts, tools and costs. In a claude.ai artifact they are saved to each person’s own Claude account, anywhere else only in the browser
- **An assistant**: in a claude.ai artifact a chat with Claude that knows the guides and your records and fills in log entries for you to save. Anywhere else it searches the guides and their sources

![A step of the chain adjustment, with tools and torque](docs/images/cbr650r-step.webp)

| Where it stands | Guides |
|---|---|
| From Honda’s 2026 owner’s manual | Chain cleaning, battery |
| From the maker’s fitting video | Frame sliders |
| Partly verified | Oil and filter, chain adjustment |
| Outline only | Air filter, fairings, mirrors, front turn signals, tail tidy |

## Built on Garage

This is a changed copy of [Garage by iprotsiuk and contributors](https://github.com/iprotsiuk/garage), which has 3D repair guides for the Mazdaspeed Miata. Their car is still in here as `index.html`. To add a car or report something about the Miata, go to their project.

The bike’s own files are `moto.html`, `moto/`, `cars/honda-cbr650r-eclutch-2026/` and `car-src/honda-cbr650r-eclutch-2026/`.

## License

| What | License |
|---|---|
| **The 3D bike**: `cars/honda-cbr650r-eclutch-2026/model/` and its pictures. Made from [“Honda CBR650R” by VTX](https://sketchfab.com/3d-models/honda-cbr650r-b9ec190f902d4180aa527659af3f5089) | [CC BY-NC-SA 4.0](https://creativecommons.org/licenses/by-nc-sa/4.0/), **no commercial use** |
| **The library**: the rest of `data/`, `cars/`, `model/`, `model-src/`, `docs/images/` and each car’s folder in `car-src/` | [CC BY-SA 4.0](LICENSE-CC-BY-SA) |
| **The code**: everything else | [MIT](LICENSE) |

Libraries and fonts by others keep their own licenses, listed in [THIRD-PARTY.md](THIRD-PARTY.md). Not connected with Honda or Mazda.
