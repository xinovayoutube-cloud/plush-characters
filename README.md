# Plush Characters

**Try all five:** [Open the interactive gallery](https://xinovayoutube-cloud.github.io/plush-characters/). [Play the live motion show](https://xinovayoutube-cloud.github.io/plush-characters/motion.html) to see the original choreography, or open a standalone demo to try a signature gesture and recolor the coat.

**Made something or got a suggestion?** [Share feedback or show what you built](https://github.com/xinovayoutube-cloud/plush-characters/issues/new?template=character-feedback.md). Screenshots and links to public demos are welcome.


Five stand-alone, interactive characters extracted from the original Sorbet source. The standalone modules do not include the original wordmark, lettering, logo, navigation, or hero layout. The live motion stage adapts the original character choreography as a separate demo without those elements.

| Entry | Character | Signature action |
|---|---|---|
| `src/purl.js` | Purl | Roll |
| `src/sprig.js` | Sprig | Wave |
| `src/nuzzle.js` | Nuzzle | Jump |
| `src/pip.js` | Pip | Wiggle |
| `src/mallow.js` | Mallow | Wink |

## Preview

Run `python -m http.server 8000 --bind 127.0.0.1` in this folder and open `http://127.0.0.1:8000`. No installs or network access are required. Use HTTP rather than double-clicking an HTML file, as browser module security restricts `file:` imports. There is a standalone page for each character under `demo/`.

## Embed one character

```html
<div id="plush"></div>
<script type="module">
  import mountNuzzle from './src/nuzzle.js';
  const nuzzle = mountNuzzle(document.getElementById('plush'));
  nuzzle.setPalette({hue: 100, saturation: 1.1, brightness: 1});
  // nuzzle.activate(); nuzzle.reset(); nuzzle.destroy();
</script>
```

Keep the adjacent `assets` folder when copying `src`. Each per-character import loads only the shared runtime and that actor’s assets. Package entry points are also provided: for example, after `npm install /path/to/plush-characters`, import `plush-characters/nuzzle` in an ESM-aware bundler that includes the adjacent asset URLs. The package is not published to a registry. You can mount different actors or multiple instances of the same actor; each uses its own shadow tree and input state. The mount API accepts optional `{draggable: false, aspectRatio: '4 / 3'}`. Click/tap or use Enter/Space to activate. Pointer movement drives gaze; pointer drag repositions within the preview stage. Reduced-motion mode disables spatial gestures and idle blinks, using a brief opacity acknowledgment. The host site controls the surrounding background and positioning.

## Recolour a character

Open any standalone demo to try the hue and saturation controls. Programmatically, use `setPalette({hue: 100, saturation: 1.1, brightness: 1})` or pass the same object as the initial `palette` option. Hue is in degrees; saturation and brightness are multipliers. An empty `setPalette()` restores the original palette.

The adjustment changes the **visible WebP coat pixels** for both their resting and motion frames and matching vector limbs where present. Eye whites and pupils stay unchanged. It preserves surface detail and transparency, but is a whole-coat colour transform, not arbitrary per-strand or per-part material editing. To supply a fundamentally different colour scheme, edit or replace the specific WebP files under `assets/` while keeping dimensions and alpha.

## What was preserved

The actor paths, baked rest/motion WebP coats (24 embedded asset references extracted byte-for-byte), pupils, blinks, gaze and five signature actions come from the original source. Each character is centered in a fresh, independent viewport with bounded drag instead of moving on the original hero. The Sprig chest monogram was omitted and the five characters were given new names. The character-specific motion computations were ported into the independent runtime; original cross-character entrances, section-edge travel and letter interactions do not belong to these stand-alone entries.

This extraction preserves the **Sorbet SVG plus baked raster implementation**, not a rigged 3D model, substitute reconstruction or new character design. No original character art was regenerated.

## Provenance

Source: VYQOOO’s original Sorbet prototype. Its fur renderer was adapted from [MelodicBloom’s MIT-licensed Fur Shader Playground](https://github.com/MelodicBloom/fur-shader-playground) to bake the character coats. The demos use the resulting WebP artwork rather than running that shader. See [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES) for the upstream software notice. `asset-fingerprints.json` records SHA-256 checksums of the extracted coats.

## License and credit

Code: [MIT](LICENSE). Character artwork: [CC BY 4.0](ASSET-LICENSE.md), credited to **VYQOOO**. Recolor and reuse the artwork, including commercially, with attribution and a note indicating changes. Upstream notices are preserved in [THIRD_PARTY_NOTICES](THIRD_PARTY_NOTICES).

## Roadmap

The first public release includes five characters. VYQOOO plans to use OpenAI's Astra to create and publish a new character daily, exploring different visual styles and motions. Each new addition will aim to include a standalone demo, palette controls, and clear reuse instructions. The project will also maintain the demos, document changes, and address compatibility or accessibility issues as they come up.
