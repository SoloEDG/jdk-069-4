import type { BrocadeState } from '../../../shared/document';

export function defaultBrocade(): BrocadeState {
  return {
    mode: 'continuous',
    goldYarn: 3,
    anchorCells: 2,
    tailCells: 2,
    maxCarryCells: 4,
    bobbinCells: 44,
    petals: [
      { id: 'p1', name: '左菱花瓣', rowTop: 7, rowBottom: 16, endLeft: 3, endRight: 8, gold: true },
      { id: 'p2', name: '右菱花瓣', rowTop: 7, rowBottom: 16, endLeft: 14, endRight: 17, gold: true },
      { id: 'p3', name: '邻瓣·落金', rowTop: 7, rowBottom: 16, endLeft: 25, endRight: 29, gold: true },
      { id: 'p4', name: '边缘素瓣', rowTop: 7, rowBottom: 16, endLeft: 0, endRight: 2, gold: false },
    ],
    voids: [
      { id: 'v1', name: '透空菱眼', rowTop: 8, rowBottom: 15, endLeft: 11, endRight: 12 },
    ],
  };
}
