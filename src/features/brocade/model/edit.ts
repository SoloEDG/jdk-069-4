import type { BrocadeMode, LoomDocument, Petal, VoidZone } from '../../../shared/document';
import type { Rect } from './planner';

export type PetalEdge = 'rowTop' | 'rowBottom' | 'endLeft' | 'endRight';

const edgeLabels: Record<PetalEdge, string> = {
  rowTop: '上缘行',
  rowBottom: '下缘行',
  endLeft: '左缘经',
  endRight: '右缘经',
};

export function petalEdgeLabel(edge: PetalEdge): string {
  return edgeLabels[edge];
}

function updatePetal(document: LoomDocument, petalId: string, patch: Partial<Petal>): LoomDocument {
  return {
    ...document,
    brocade: {
      ...document.brocade,
      petals: document.brocade.petals.map(petal => petal.id === petalId ? { ...petal, ...patch } : petal),
    },
  };
}

/**
 * 移动花瓣边缘。引擎会在下一次渲染时按新几何重算全部编入位置；
 * 这里只负责把边缘夹在合法范围内，保证至少保留 1 个可见织点。
 */
export function movePetalEdge(document: LoomDocument, petalId: string, edge: PetalEdge, delta: number): LoomDocument {
  const petal = document.brocade.petals.find(item => item.id === petalId);
  if (!petal) return document;
  const ends = document.warp.length;
  const rows = document.picks.length;
  const next = { ...petal };

  if (edge === 'rowTop') next.rowTop = clamp(petal.rowTop + delta, 0, petal.rowBottom);
  if (edge === 'rowBottom') next.rowBottom = clamp(petal.rowBottom + delta, petal.rowTop, rows - 1);
  if (edge === 'endLeft') next.endLeft = clamp(petal.endLeft + delta, 0, petal.endRight);
  if (edge === 'endRight') next.endRight = clamp(petal.endRight + delta, petal.endLeft, ends - 1);

  if (next[edge] === petal[edge]) return document;
  return updatePetal(document, petalId, { [edge]: next[edge] } as Partial<Petal>);
}

export function togglePetalGold(document: LoomDocument, petalId: string): LoomDocument {
  const petal = document.brocade.petals.find(item => item.id === petalId);
  return petal ? updatePetal(document, petalId, { gold: !petal.gold }) : document;
}

export function setBrocadeMode(document: LoomDocument, mode: BrocadeMode): LoomDocument {
  return document.brocade.mode === mode
    ? document
    : { ...document, brocade: { ...document.brocade, mode } };
}

export function setGoldYarn(document: LoomDocument, yarn: number): LoomDocument {
  if (!document.yarns[yarn] || document.brocade.goldYarn === yarn) return document;
  return { ...document, brocade: { ...document.brocade, goldYarn: yarn } };
}

function setNumber(document: LoomDocument, key: 'tailCells' | 'maxCarryCells' | 'bobbinCells', value: number): LoomDocument {
  if (!Number.isInteger(value) || value < 0 || document.brocade[key] === value) return document;
  return { ...document, brocade: { ...document.brocade, [key]: value } };
}

export const tailOptions = [1, 2, 3, 4];
export const maxCarryOptions = [2, 3, 4, 5, 6, 8];
export const bobbinOptions = [18, 22, 26, 30, 36, 44];

export const setTailCells = (document: LoomDocument, value: number) => setNumber(document, 'tailCells', value);
export const setMaxCarryCells = (document: LoomDocument, value: number) => setNumber(document, 'maxCarryCells', value);
export const setBobbinCells = (document: LoomDocument, value: number) => setNumber(document, 'bobbinCells', value);

/** 经幅变化后把花瓣与透空区夹回新边界，并保持区间方向有效，编入位置由规划引擎重算 */
export function clampBrocadeToSize(document: LoomDocument, ends: number, rows: number): LoomDocument {
  const clampRect = <T extends Rect>(rect: T): T => ({
    ...rect,
    rowTop: clamp(rect.rowTop, 0, rows - 1),
    rowBottom: clamp(rect.rowBottom, 0, rows - 1),
    endLeft: clamp(rect.endLeft, 0, ends - 1),
    endRight: clamp(rect.endRight, 0, ends - 1),
  });
  const keepOrder = <T extends Rect>(rect: T): T => ({
    ...rect,
    rowTop: Math.min(rect.rowTop, rect.rowBottom),
    rowBottom: Math.max(rect.rowTop, rect.rowBottom),
    endLeft: Math.min(rect.endLeft, rect.endRight),
    endRight: Math.max(rect.endLeft, rect.endRight),
  });
  return {
    ...document,
    brocade: {
      ...document.brocade,
      petals: document.brocade.petals.map(clampRect).map(keepOrder) as Petal[],
      voids: document.brocade.voids.map(clampRect).map(keepOrder) as VoidZone[],
    },
  };
}

function clamp(value: number, min: number, max: number): number {
  return Math.max(min, Math.min(max, value));
}
