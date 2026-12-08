export type Side = 'face' | 'back';

export interface Yarn {
  name: string;
  color: string;
}

export interface Pick {
  yarn: number;
  lift: boolean[];
}

export interface FabricCell {
  row: number;
  end: number;
}

export type BrocadeMode = 'continuous' | 'segmented';

export interface Petal {
  id: string;
  name: string;
  rowTop: number;
  rowBottom: number;
  endLeft: number;
  endRight: number;
  gold: boolean;
}

export interface VoidZone {
  id: string;
  name: string;
  rowTop: number;
  rowBottom: number;
  endLeft: number;
  endRight: number;
}

export interface BrocadeState {
  mode: BrocadeMode;
  goldYarn: number;
  anchorCells: number;
  tailCells: number;
  maxCarryCells: number;
  bobbinCells: number;
  petals: Petal[];
  voids: VoidZone[];
}

export interface LoomDocument {
  title: string;
  yarns: Yarn[];
  warp: number[];
  picks: Pick[];
  floatLimit: number;
  brocade: BrocadeState;
}

export interface FloatIssue {
  id: string;
  side: Side;
  axis: 'warp' | 'weft';
  start: FabricCell;
  length: number;
}
