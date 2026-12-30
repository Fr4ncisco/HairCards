# HairCards

**[Open the app](https://fr4ncisco.github.io/HairCards/)**

Browser tool that generates hair card texture atlases. Everything runs locally on the GPU (WebGL2); there is no server.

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

The view can also show two hairstyles on a mannequin head. The densest cards of the atlas go next to the skin and the sparsest on top. In that mode the GLB holds the hair as one object, plus the head if it is visible.

## Code

- `src/core`: strands, atlas layout and project format. No DOM.
- `src/render`: WebGL2 renderer and shaders.
- `src/export`: PNG encoder and ZIP.
- `src/ui`: interface. All text is in `src/ui/i18n.ts`.
- `tools`: Blender scripts that generate the head (`build_head.py`) and the hairstyle curves (`build_hair.py`) in `src/assets`. Only needed to change them.
