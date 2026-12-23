# Junqi Jing — Personal Research Website

Personal academic portfolio focused on Embodied AI, World Action Models, VLA
systems, and real-world robot learning.

The site is built with Hugo Blox and deployed to GitHub Pages.

## Main content

- Homepage content and ordering: `data/portfolio.yaml`
- Homepage layout: `layouts/partials/blox/research-portfolio.html`
- Visual system and responsive behavior: `assets/css/portfolio.css`
  (type and colour tokens sit at the top in `:root`)
- Banner handwriting, page-to-page photo transitions, navigation state, and
  viewport video playback: `assets/js/portfolio.js`
- Light and dark themes: the colour tokens in `:root` and their `.dark`
  overrides at the end of `portfolio.css`. The site follows the visitor's
  system setting until they use the toggle (`appearance.mode` in
  `config/_default/params.yaml`).
- Paper cards: `teaser_video` in `data/portfolio.yaml` adds a hover clip;
  a `cite.bib` beside a paper's `index.md` adds the BibTeX panel.
- Paper without a page yet (under anonymous review): leave out `page` and
  give `cover_logo` (with `cover_alt`) for the method's own logo, or
  `cover_wall` for the Drill cover (`layouts/partials/drill-cover.html`, a
  loop of real-robot clips behind the animated wordmark), or
  `cover_text` for a typeset cover (Shrikhand, `static/fonts`, OFL), and
  `coming_soon` for the animated line (`layouts/partials/coming-soon.html`).
- Hobbies photo wall: put the photographs in one folder and run
  `python3 scripts/build_gallery.py <folder>` (needs ffmpeg). It strips
  metadata, resizes to 1440 px, orders the photos round the colour wheel and
  writes `assets/media/gallery/` and `data/gallery.yaml`. Add an `alt:` line
  to any photo in `data/gallery.yaml` to caption it in the viewer.
- Links between a paper and its demos: `demo_url` on a publication adds a
  "Watch demos" link; `paper_url` on `robot_demos.drill` links back. A
  publication's `id` sets its anchor (`#paper-<id>`).
- Paper and news pages: the rail marks their section, and
  `layouts/partials/components/breadcrumb.html` adds the link back to it
  (switched on by `cascade.show_breadcrumb` in the section's `_index.md`).
- Motion: rows and cards below the fold rise in as they are reached, and the
  Experiences rail fills with scrolling. Both are skipped when the visitor
  prefers reduced motion.
- Profile photo and author information: `content/authors/admin/`
- Robot demo media: `static/videos/`

Research directions live on About me, between Biography and News. The
Experiences navigation item opens `/experience/`; the former `/research/`
address redirects to the research directions on About me.

The head hook embeds the minified portfolio CSS in each page so cached HTML
always carries its matching layout. Font paths include the site's base path.
Keep the two historical bundles in `static/css/`: cached pages from before this
change still reference those URLs, and deleting them breaks their layout.

## Experience logos

Edit `journey.items` in `data/portfolio.yaml` to update experiences and their
right-aligned logos. Keep each asset's intrinsic dimensions in `width` and
`height`; use `wordmark` for wide logos, `seal` for emblems, and `leap` for the
LEAP mark. The layout preserves proportions and shares a right edge across
all rows, including entries with two logos. Assets are served locally from
`assets/media/institutions/`. Set `resource` to reuse an existing asset elsewhere
under `assets/`, such as the CoCoMatrix logo shared with the Publications page.

| Asset | Source |
| --- | --- |
| CoCoMatrix | Existing `assets/media/coco-matrix-logo.png`, shared with the CO01 publication. |
| HIT, POSTECH | SVG files supplied by Junqi; POSTECH has an explicit viewBox for responsive scaling. |
| CUHK | [Emblem of CU.png](https://commons.wikimedia.org/wiki/File:Emblem_of_CU.png) on Wikimedia Commons, marked public domain; resized to 256 px wide. |
| LEAP Lab | [Official logo](https://www.leaplab.ai/images/logo.png) |
| KNOWIN AI | [Official product page logo](https://knowinai.com/assets/images/figma/shared/logo.svg); intrinsic dimensions normalized and its monochrome fill set to dark ink for the light background. |
| Tsinghua University | [Purple university seal, Wikimedia Commons](https://commons.wikimedia.org/wiki/File:Tsinghua_University_Logo.svg), attributed there to Tsinghua University. |
| Nanjing University | [Official university identity page](https://www.nju.edu.cn/ndgk/ndbs/ndxb.htm) |
| Westlake University | [Official English website logo](https://en.westlake.edu.cn/images/header_icon_color.png) |

The Experiences page shows CoCoMatrix (Sep 2026–present), KNOWIN AI (Apr–Sep 2026),
Tsinghua University, POSTECH, and a single
HIT entry combining the degree and undergraduate research. Add advisor or leader
links through each item's `mentorship.label` and `mentorship.people` fields.

## Add another robot demo

1. Put a web-ready MP4 in `static/videos/`, for example:
   `static/videos/grasping-demo.mp4`.
2. Open `data/portfolio.yaml`.
3. Add an entry to `robot_demos.items`; set `featured: true` on the single lead demo:

```yaml
- number: "02"
  id: object-grasping        # anchor for the jump links
  nav_label: Grasping        # text of the jump link under the page heading
  title: Object Grasping
  description: A concise description of the task, method, and your role.
  poster: ""
  video: videos/grasping-demo.mp4
  status: Real robot video
  tags:
    - Dexterous manipulation
```

A demo with `orientation: portrait` and a `poster` gets a blurred copy of the
poster behind the clip instead of flat side bars.

The page automatically switches the slot from its placeholder to the real
player. Phones show the poster and native play controls. On desktop, a video can
start one muted preview when half visible. Leaving the viewport or hiding the
tab pauses playback. A paused video resumes through its native controls.
Reduced-motion and data-saver preferences disable automatic previews.

Direct HTTPS MP4 URLs are also supported in the `video` field. Keep homepage
videos short and compressed; use external object storage or a CDN for large
files.

## Add a publication

Add a page bundle under `content/publication/` with author metadata and a `featured.jpg` figure. Add its page path, venue, year, summary, and resource links to `publication.items` in `data/portfolio.yaml`, newest first. Set `status: Under review` for submissions; omit it for accepted papers. Cards share the same layout and display only available resource links.

`teaser_video` adds a muted clip that plays over the cover on hover. A card without a `venue`
or `logo` shows no mark.

## Prepare phone or MOV footage

This command bakes orientation into the pixels, removes rotation metadata,
creates a broadly compatible H.264/AAC file, and moves MP4 metadata to the front
for faster playback:

```bash
ffmpeg -i input.mov \
  -map_metadata -1 \
  -vf "format=yuv420p" \
  -c:v libx264 -preset slow -crf 22 \
  -c:a aac -b:a 128k \
  -movflags +faststart \
  -metadata:s:v:0 rotate=0 \
  output.mp4
```

Always check the resulting orientation before publishing.

## Local preview

Use Hugo Extended `0.136.5`:

```bash
hugo server
```

Create a production build:

```bash
hugo --gc --minify
```

Pushing to `main` runs the GitHub Pages workflow in
`.github/workflows/publish.yaml`.

### LEAF publication assets

- LEAF was called LFF-Bench until its arXiv release; the page keeps the address `/publication/lff-bench/`.
- Cover: Figure 1(b), cropped from the overview figure on https://peter-cuhk.github.io/LEAF/; shows failure categories and a long-horizon task.
- CVPR mark: official conference navigation logo, https://cvpr.thecvf.com/static/core/img/cvpr-navbar-logo.svg.
- `conference_logo` overrides the default ICLR mark for a publication card.
- LEAF intentionally has an empty author list and is labeled CVPR 2027 (under review). It links to the project page, arXiv (2611.36670), and OpenReview.

### XSteer and DexFly publication assets

- XSteer cover: the task wall from https://xsteerbench.github.io/ (`cover_poster.jpg`) with the wordmark redrawn in the film's typeface. The preview clip is cut from the project film.
- DexFly cover and preview clip: cut from the project film at https://ruoqu.cc/dexfly/; the cover is its closing shot.
