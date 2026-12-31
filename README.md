# HairCards

**[Open the app](https://fr4ncisco.github.io/HairCards/)**

Make hair for your game characters without leaving the browser. HairCards generates the textures and the 3D cards, and you control the strands, clumps, waves, curls and color with sliders.

- **Nothing to install.** Open the page and start. No account is needed.
- **Your designs stay with you.** Everything runs on your own GPU (WebGL2); there is no server.
- **Ready for production.** Color, alpha, normal, depth, AO, flow and packed maps up to 4K, plus cards or a full hairstyle in GLB.
- **Free and open source.** What you make with it is yours, also for commercial work.

## Quick start

1. Pick a card on the left and move the sliders on the right. Select several to edit them together.
2. Press **3D** for an empty head. Fill an area with **Surface**, add single strips with **Draw**, or choose **Female** or **Male** from the list.
3. Press **Export** and choose where it goes: **Blender**, a **GLB file** or **only the textures** in a ZIP.

Already have hair? **Import hair** gives it your cards. See [Hair made elsewhere](#hair-made-elsewhere).

GLB files were checked in Blender 5.2. Unreal Engine has not been tested yet.

**Using an AI assistant?** Give it [llms.txt](https://fr4ncisco.github.io/HairCards/llms.txt). It explains the tool and the design format, so it can write a design that you load with **Open**.

## How it works

Strands are simulated as curves, and every map is drawn from those same curves, so all maps line up exactly. The same seed and settings always give the same design at any resolution.

## Run

```
npm install
npm run dev
```

`npm test` runs the tests and `npm run build` writes the static site to `dist/`.

`npm run deploy` tests, builds and publishes the online page through the `gh-pages` branch.

## Maps

| File | Content | Import as |
|---|---|---|
| `BaseColor` | Color, coverage in alpha | sRGB |
| `Alpha` | Coverage | Linear |
| `Normal` | Strands as cylinders, DirectX or OpenGL | Linear |
| `Depth` | White is closer | Linear |
| `AO` | Approximate occlusion from depth | Linear |
| `Root` | 0 at the root, 1 at the tip | Linear |
| `ID` | Random grey per strand | Linear |
| `Flow` | Root to tip direction (XYZ), same Y convention as the normal | Linear |
| `Packed` | A source of your choice per channel | Linear |

Values extend past the strand edges (except in `Alpha` and `Depth`) to avoid dark halos in mipmaps. The ZIP also holds a JSON file that reopens the design.

## 3D cards

The 3D view turns every card into a mesh with bend, twist and crossed planes. The GLB holds one object per card, in metres, with the pivot at the root and one shared material. Its normal map is always OpenGL, as glTF requires, whatever the format chosen for the ZIP.

The view can also show two hairstyles on a mannequin head. The densest cards of the atlas go next to the skin and the sparsest on top, or you choose the cards for the front, top, sides and back. The wave, twist, tip and cross curve of each card also apply there. **Add special card** has cards for bangs, neck hair, loose or crossed strands and soft roots; they only appear in the zones and strips where you choose them. **Edit strips** lets you click a strip and drag its points, twist or widen it at any point, change its width or card, copy it, mirror it or delete it. **Draw** adds strips by dragging over the head. **Surface** fills an area: draw a line where the hair grows and another where it ends, then move the points of the grid between them and set the number of strips, layers and randomness. All of them can be mixed in one hairstyle. On the head, the GLB holds the hair as one object, plus the head if it is visible.

## Hair made elsewhere

HairCards can put your textures on hair cards that you made or downloaded. It finds each card from the UVs of the mesh, works out where the root is, and makes new UVs. The shape does not change. Click a piece to choose its card, swap root and tip, mirror it or show only part of the card.

**With the Blender add-on** (Blender 4.2 or newer; tested in 5.2). Your mesh keeps its quads, weights, rig and old UVs.

1. In the page, open **Export** and choose **Blender** and drag **Drag into Blender to install** into the Blender window. The first time, Blender asks to allow online access and to add the page as a repository; then drag the button again. This way Blender also finds the updates. Without online access, press **Download the add-on** and drag the ZIP into Blender. Use only one of the two ways: if you change, uninstall the other copy first.
2. Select the hair and press **Send to HairCards** in the **HairCards** tab of the sidebar (N).
3. Adjust it in the page and press **Export > Send to Blender**. The hair gets a new UV map and material. **Restore Original** puts the old ones back.

To send hair made in the page, press **Open HairCards** in the same panel. It connects every open tab of the page with Blender. It arrives as a new object, and sending it again replaces its mesh.

The material uses Dithered transparency, so the layers of hair are sorted correctly in EEVEE. A node group called *Hair shine* adds the band of light of real hair; set *Shine* to 0 to turn it off. It is only for Blender and is not part of the textures. To export from Blender as glTF or FBX, connect the color texture straight to Base Color first.

The add-on talks to the page only inside your computer. The browser may ask for permission to do so; Safari does not allow it.

**With a GLB**, press **Import hair** and export it again as GLB. Quads become triangles, and the rig and weights are not kept.

The head is placed from the roots of the hair, and you can change its size and place. It is only a reference and is not exported with imported hair. Hair that starts low on the head, such as the nape, skips the dark root of its card so it does not show as a dark patch; **Low root shade** brings the root back.

It works best with cards that have their own place in the UVs. Without useful UVs, only loose parts can be told apart. The imported mesh stays in your browser and is not saved in the design file, so check that the license of the hair lets you use it.

## Code

- `src/core`: strands, atlas layout and project format. No DOM.
- `src/render`: WebGL2 renderer and shaders.
- `src/export`: PNG encoder and ZIP.
- `blender`: add-on that connects Blender with the page.
- `src/ui`: interface. All text is in `src/ui/i18n.ts`.
- `tools/addon-repo.ts`: makes the add-on file and the `index.json` that Blender reads, in every build. Raise `version` in `blender_manifest.toml` when the add-on changes.
- `tools`: Blender scripts that generate the head (`build_head.py`), its distance grid (`build_skull.py`) and the hairstyle curves (`build_hair.py`) in `src/assets`. They read the GNM head (`gnm_head.npz` of [gnm-v4](https://huggingface.co/google/gnm-v4)). Only needed to change them.

## License

[MIT](LICENSE). The mannequin head is made from Google's [GNM](https://github.com/google/GNM) model (Apache 2.0). Its license and those of the bundled libraries are in [third-party-licenses.txt](public/third-party-licenses.txt).
