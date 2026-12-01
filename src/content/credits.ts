export interface AssetCredit {
  title: string;
  author: string;
  license: string;
  source: string;
  url: string;
}

/** Только ассеты, которые действительно лежат в public/assets. */
export const ASSET_CREDITS: readonly AssetCredit[] = [
  {
    title: 'Covered Car',
    author: 'MP',
    license: 'Poly Haven · CC0 1.0',
    source: '3D Valley',
    url: 'https://3dvalley.com/3d-models?asset=ph%3Acovered_car',
  },
  {
    title: 'Utility Box 01',
    author: 'James Ray Cock',
    license: 'Poly Haven · CC0 1.0',
    source: '3D Valley',
    url: 'https://3dvalley.com/3d-models?asset=ph%3Autility_box_01',
  },
  {
    title: 'Street Lights',
    author: 'Quaternius',
    license: 'CC0 1.0',
    source: '3D Valley',
    url: 'https://3dvalley.com/3d-models?asset=qt%3Azombieapocalypsekit.StreetLights',
  },
  {
    title: 'Pallet',
    author: 'Quaternius',
    license: 'CC0 1.0',
    source: '3D Valley',
    url: 'https://3dvalley.com/3d-models?asset=qt%3Azombieapocalypsekit.Pallet',
  },
  {
    title: 'Concrete Panels',
    author: 'Amal Kumar',
    license: 'Poly Haven · CC0 1.0',
    source: '3D Valley',
    url: 'https://3dvalley.com/textures?asset=ph%3Aconcrete_panels',
  },
  {
    title: 'Concrete Wall 004',
    author: 'Dario Barresi',
    license: 'Poly Haven · CC0 1.0',
    source: '3D Valley',
    url: 'https://3dvalley.com/textures?asset=ph%3Aconcrete_wall_004',
  },
];
