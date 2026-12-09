# Panoloc

![panoloc: traffic signs from street-level pictures, triangulated to where they actually stand](docs/images/social-preview.png)

Panoloc places the traffic signs detected in [Panoramax](https://panoramax.fr) pictures **where they actually stand**, not where the picture was taken. It combines the detections of several pictures of the same sign to triangulate its position.

**[Live demo](https://panoloc.jdecorte.com/)** · [Codeberg (upstream)](https://codeberg.org/PierreBorine/panoloc) · [MIT license](LICENSE)

> This repository mirrors [codeberg.org/PierreBorine/panoloc](https://codeberg.org/PierreBorine/panoloc), where development happens.

| Signs of a city | Rays from the cameras | Mobile |
| --- | --- | --- |
| <img src="docs/images/demo-map.png" width="380" alt="Map of the traffic signs located in Strasbourg"> | <img src="docs/images/demo-rays.png" width="380" alt="Map with the rays from each camera to the signs it saw"> | <img src="docs/images/demo-mobile.png" width="150" alt="Map on a phone"> |

## Why

Panoramax is the open street-level imagery project of the OpenStreetMap community. Its pictures already come with automatic traffic sign detections, but each detection is placed at the camera, sometimes tens of meters from the sign. That is not precise enough to map the signs in OpenStreetMap. Panoloc turns those detections into one position per sign.

It was built during the **Digital Commons Week** hackathon, organised with **Free** and **Scaleway**.

## How signs are located

Every detection becomes a ray from the camera toward the sign. The rays then vote on a heat map, and the peaks are the signs:

| | |
| --- | --- |
| **1. Rays**<br>Turn each sign box into a line from the camera toward the sign, with an estimated distance. | <img src="docs/images/1-rays.png" width="400" alt="Rays cast from camera positions"> |
| **2. Group**<br>Split the rays by sign type and facing direction. | <img src="docs/images/2-group.png" width="400" alt="Rays grouped by sign type, one color per group"> |
| **3. Vote**<br>Each ray adds points to the 1 m cells it crosses, near its estimated distance. | <img src="docs/images/3-vote.png" width="400" alt="Rays voting on grid cells"> |
| **4. Grid**<br>The resulting heat map of scores. | <img src="docs/images/4-grid.png" width="400" alt="Heat map of votes"> |
| **5. Blur**<br>Smooth the grid to absorb GPS and compass noise. | <img src="docs/images/5-blur.png" width="400" alt="Blurred heat map"> |
| **6. Find peaks**<br>Keep the highest cells with enough votes: each one is a candidate sign. | <img src="docs/images/6-peaks.png" width="400" alt="Detected peaks, one marker per candidate sign"> |

7. **Rays near**: collect the rays pointing at each peak, at most one per picture.
8. **Least squares**: compute the point where those rays cross best.
9. **Sign**: save the sign with its type, position, facing and the pictures that see it.

A second method, **monocular depth** with [Depth Pro](https://github.com/apple-aiml-research/ml-depth-pro), estimates the distance along a single ray. The two are compared against the reference positions of Strasbourg's traffic signs.

## Repository layout

| Path | What it holds |
| --- | --- |
| `src/panoloc/` | The Python package: rays, triangulation, sign grouping (`deduplication.py`), batch location (`locate.py`, `push_signs.py`) |
| `src/panoloc/app.py`, `frontend/` | The Streamlit app used to explore and tune the algorithm |
| `src/depth/` | Monocular depth estimation with Depth Pro |
| `tests/` | pytest suite, with a Strasbourg fixture |
| `web/` | The public map: Next.js, MapLibre, 360° view ([web/README.md](web/README.md)) |
| `sql/` | Import of the Panoramax GeoParquet into MongoDB, indexes, fake dev data |
| `notebook/` | Exploration notebook |
| `docs/` | Images of this README, notes on the Strasbourg ground truth, TODO |

## Getting started

Requirements: [uv](https://docs.astral.sh/uv/) (Python 3.14), Docker for MongoDB, Node.js 22 and [pnpm](https://pnpm.io/) for the web map.

```sh
cp .env.example .env               # MongoDB credentials of docker-compose
cp web/.env.example web/.env.local
```

### Try the web map with fake data

No import needed: about 10,000 fake signs in Strasbourg and a few European cities.

```sh
make db-fake        # starts MongoDB, adds the fake pictures and signs
make web-install
make web-dev        # http://localhost:3000
make db-fake-clear  # removes the fake data, and only it
```

The fake pictures don't exist on Panoramax, so their 360° view doesn't load.

### With real data

```sh
make populate       # imports the Panoramax pictures into MongoDB (POPULATE_BBOX to limit the area)
make install        # the Python project
make push-signs     # locates every sign and writes them for the map (hours for the world)
make web-dev
```

### Streamlit app

```sh
make install
make run
```

Click **LOAD** to fetch the metadata of the requested pictures from the Panoramax API. Check **Download pictures** in the sidebar to download the HD pictures too. They are stored in `data/raw/<sequence_id>/<picture_id>.{jpg,json}`, which DuckDB can query:

```sql
SELECT * FROM read_json('data/raw/*/*.json');
```

### Commands

| Command | Does |
| --- | --- |
| `make test` / `make lint` / `make format` | pytest, ruff |
| `make db-up` / `make db-down` / `make db-shell` | MongoDB in Docker |
| `make db-index` | The indexes the map needs (run once after an old import) |
| `make locate` | Locates every sign into a cache, without writing them for the map |
| `make help` | Every command, with its options |

## Deployment

The live demo runs on [Dokploy](https://dokploy.com/) with Nixpacks (`nixpacks.toml`). It builds only the Next.js app of `web/`, which reads the signs that `make push-signs` wrote to MongoDB. Set `MONGODB_URI`, and `SIGNS_URI` when the signs live in another database.

## Python dependencies

| Package | Used for |
| --- | --- |
| `requests` | Panoramax API calls and picture downloads |
| `streamlit`, `pydeck`, `watchdog` | The local app, its map, its reload on save |
| `pillow` | Opening pictures, drawing the detection boxes |
| `scipy` | Triangulation |
| `depth-pro` | Monocular metric depth estimation |
| `pymongo` | Pictures and located signs in MongoDB |
| `tqdm` | Progress bars of the long jobs |

## Resources

- [maxspeed-map](https://source.cipherbliss.com/tykayn/maxspeed-map): deduplication of Panoramax sign detections
- [Strasbourg traffic signs](https://data.strasbourg.eu/explore/dataset/signalisation_verticale/table/): reference positions
- [Depth Pro](https://github.com/apple-aiml-research/ml-depth-pro): monocular metric depth and focal length estimation
- [Krylov et al. 2018](https://arxiv.org/abs/1708.08417): geotagging objects from street view imagery, combining depth and triangulation

## History

Pull requests merged on [Codeberg](https://codeberg.org/PierreBorine/panoloc/pulls?state=closed):

<details>
<summary>18 pull requests</summary>

| PR | Title | Author |
| --- | --- | --- |
| [#19](https://codeberg.org/PierreBorine/panoloc/pulls/19) | docs(depth): add note for future | PierreBorine |
| [#18](https://codeberg.org/PierreBorine/panoloc/pulls/18) | feat/nextjs-frontend | jdecorte |
| [#17](https://codeberg.org/PierreBorine/panoloc/pulls/17) | feat(depth): return coordinates instead of relative distances | PierreBorine |
| [#16](https://codeberg.org/PierreBorine/panoloc/pulls/16) | refactor/minor-fixes | Lykoro |
| [#15](https://codeberg.org/PierreBorine/panoloc/pulls/15) | feat/sign-grouping | jdecorte |
| [#14](https://codeberg.org/PierreBorine/panoloc/pulls/14) | feat: add depth estimation | PierreBorine |
| [#13](https://codeberg.org/PierreBorine/panoloc/pulls/13) | feat(panoloc): add an attribute for ray distance | Lykoro |
| [#12](https://codeberg.org/PierreBorine/panoloc/pulls/12) | fix(streamlit): disable telemetry | Lykoro |
| [#11](https://codeberg.org/PierreBorine/panoloc/pulls/11) | test(triangulation): improve display for triangulate_many tests | Lykoro |
| [#10](https://codeberg.org/PierreBorine/panoloc/pulls/10) | feat/heatmap-deduplication | jdecorte |
| [#9](https://codeberg.org/PierreBorine/panoloc/pulls/9) | feat: add triangulation algorithm | Lykoro |
| [#8](https://codeberg.org/PierreBorine/panoloc/pulls/8) | feat: cache pictures and metadata on disk in data/raw | perigoose |
| [#7](https://codeberg.org/PierreBorine/panoloc/pulls/7) | fix-previous-pr | perigoose |
| [#5](https://codeberg.org/PierreBorine/panoloc/pulls/5) | chore: add all base commiters to license copyrights | PierreBorine |
| [#4](https://codeberg.org/PierreBorine/panoloc/pulls/4) | feat(frontend): live Panoramax fetch, map and 360° view with annotations | jdecorte |
| [#3](https://codeberg.org/PierreBorine/panoloc/pulls/3) | Add fetch script and streamlit app | perigoose |
| [#2](https://codeberg.org/PierreBorine/panoloc/pulls/2) | feat(dataset): get dataset in a bbox radius of 10, sort them by timestamp | jdecorte |
| [#1](https://codeberg.org/PierreBorine/panoloc/pulls/1) | Init python project with uv | perigoose |

</details>

## License

[MIT](LICENSE)
