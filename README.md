# Browser games

Four games that run in the browser on phones and computers. There is nothing to install or build.

| Game | What it is | Folder |
|---|---|---|
| Ruinrunners | Arcade kart racing with drifting, items and collapsing tracks | `ruinrunners/` |
| Wickfall | Hidden-role mystery for one player and nine bots, plus a free-for-all mode | `wickfall/` |
| Sniper | First-person wave survival shooter | `sniper/` |
| Ziki | A chameleon who helps children put the screen down, ages 4 to 12, English and Hebrew | `ziki/` |

## Publish with GitHub Pages

Open **Settings**, then **Pages**. Under **Build and deployment** choose **Deploy from a branch**, pick `main` and `/ (root)`, and save.

## Run on your own computer

The games use JavaScript modules, so open them through a local web server, not by double-clicking the files:

    python3 -m http.server 8000

Then visit http://localhost:8000.

## Third-party parts

- [three.js](https://threejs.org), MIT licence, in each game's `vendor/` folder.
- Alegreya Sans and Grenze Gotisch, SIL Open Font License, in `wickfall/fonts/`.
- Fredoka and Rubik, SIL Open Font License, in `ziki/fonts/`. Voice credits are in `ziki/audio/CREDITS.txt`.
- Ruinrunners and Sniper load a font from Google Fonts when they start.
