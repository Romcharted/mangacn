# The mangacn trailer

A 48-second trailer made with [Remotion](https://www.remotion.dev/). The scenes are React: they render the kit's
own components (`registry/manga`) and the site's demos (`site/src/demos`) with the same aliases as the site, so
what you see is what `shadcn add` installs. The interfaces are screenshots of the built site.

- `Trailer`: the full video with music, 1920 × 1080, 30 fps (`out/mangacn-trailer.mp4`).
- `Readme`: a 14-second silent cut, turned into `docs/demo.gif` for the README.
- `Probe`: one demo per frame, to see how each one reads on screen before putting it in a scene.

## Make it

```bash
# at the repository root
npm run build

cd video
npm install
npm run shots          # screenshots of the built site into public/shots, and the art into public/art
# put the music in public/music/manga-opening-theme.mp3 (see Credits)
npm run render         # out/mangacn-trailer.mp4
npm run render:readme  # out/readme.mp4
npm run gif            # ../docs/demo.gif (needs ffmpeg)
npm run studio         # edit with a live preview
```

## How it is cut

The scenes start on the music's phrases (5.42, 14.76, 16.10, 27.26, 38.26 and 44.26 s); the boundaries are the
`CUT` table in `src/Root.tsx`. Motion follows Remotion's guidance: long eased moves (`Easing.bezier(0.16, 1, 0.3, 1)`
for entrances, ease-in-out for the camera), staggered reveals, one camera move at a time. Every frame is drawn from
the frame number: `src/style.css` switches the kit's own CSS animations off.

## Credits

- Music: “Manga Opening Theme — Energetic Japanese Instrumental” by SoundsByAmelia,
  [Pixabay](https://pixabay.com/music/main-title-manga-opening-theme-energetic-japanese-instrumental-439295/),
  under the Pixabay Content License. Not stored in this repository: download it from that page.
- Sound effects: [Kenney](https://www.kenney.nl/) (impact, interface and RPG packs), CC0, through
  [soundcn](https://github.com/kapishdima/soundcn). In `public/kenney`, with Kenney's license.
- Art: the kit's own demo art (`site/public/art`, see its CREDITS.md).
