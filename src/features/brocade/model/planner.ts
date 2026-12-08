import type { BrocadeState, BrocadeMode, Petal, VoidZone } from '../../../shared/document';

export interface GoldSegment {
  key: string;
  petalId: string;
  petalName: string;
  row: number;
  /** 浮凸可见区间（只覆盖花瓣自身宽度） */
  visibleStart: number;
  visibleEnd: number;
  /** 起始编入点（两个，含 petal 外缘的锚点） */
  inPoints: [number, number];
  /** 收束编入点（两个，含 petal 外缘的锚点） */
  outPoints: [number, number];
  /** 该段金线在本行占用的完整区间（含编入锚点） */
  spanStart: number;
  spanEnd: number;
  visibleCells: number;
  anchorCells: number;
  /** 花瓣过窄，放不下四个编入点 */
  invalid: boolean;
}

export type CutReason = 'void' | 'long-carry' | 'bobbin';

export interface GoldCarry {
  fromGroup: string;
  toGroup: string;
  row: number;
  start: number;
  end: number;
  cells: number;
  blockedByVoid: boolean;
  overlong: boolean;
}

export interface GoldGroup {
  id: string;
  row: number;
  mode: BrocadeMode;
  segmentKeys: string[];
  petalNames: string[];
  /** 每段金线起收固定留尾（两次编入）合计扣减 */
  tailCells: number;
  /** 可见织点合计 */
  visibleCells: number;
  /** 编入点占用织点合计 */
  anchorCells: number;
  /** 背面带线合计（仅连织） */
  carryCells: number;
  carries: GoldCarry[];
  /** 实际需要的金线长度（织点单位，已扣固定留尾） */
  requiredCells: number;
  /** 一只梭管容量是否够用 */
  withinBobbin: boolean;
  /** 连织被剪断的原因（分段模式恒为空） */
  cutReasons: CutReason[];
}

export interface GoldRowPlan {
  row: number;
  active: boolean;
  segments: GoldSegment[];
  groups: GoldGroup[];
  visibleCells: number;
  anchorCells: number;
  carryCells: number;
  tailCells: number;
  requiredCells: number;
  restartCount: number;
  voidCuts: number;
  longCarryCuts: number;
  bobbinCuts: number;
}

export interface BrocadeSummary {
  mode: BrocadeMode;
  activeRows: number;
  segmentCount: number;
  groupCount: number;
  restartCount: number;
  visibleCells: number;
  anchorCells: number;
  carryCells: number;
  tailCells: number;
  requiredCells: number;
  voidCuts: number;
  longCarryCuts: number;
  bobbinBreaches: number;
  invalidPetals: string[];
  executable: boolean;
}

export interface BrocadePlan {
  mode: BrocadeMode;
  rows: GoldRowPlan[];
  summary: BrocadeSummary;
}

export interface Rect {
  rowTop: number;
  rowBottom: number;
  endLeft: number;
  endRight: number;
}

export function rectsOverlapRows(a: Rect, b: Rect): boolean {
  return a.rowTop <= b.rowBottom && b.rowTop <= a.rowBottom;
}

export function rectsOverlap(a: Rect, b: Rect): boolean {
  return rectsOverlapRows(a, b) && a.endLeft <= b.endRight && b.endLeft <= a.endRight;
}

/**
 * 背面带线区间是否跨过任一透空区。
 * start/end 为带线首末列；end < start 表示两编入锚点被一列（透空列）直接隔开，
 * 该夹在中间的列即带线无法安全经过的位置，仍判定为阻断。
 */
export function carryHitsVoid(start: number, end: number, row: number, voids: VoidZone[]): VoidZone | null {
  if (row < 0) return null;
  const from = Math.min(start, end);
  const to = Math.max(start, end);
  return voids.find(zone => {
    if (row < zone.rowTop || row > zone.rowBottom) return false;
    // 正常带线：列区间相交即跨过
    if (start <= end) return from <= zone.endRight && zone.endLeft <= to;
    // 零间隙：检查夹在两个锚点之间的那一列
    const gap = start - 1;
    return gap >= zone.endLeft && gap <= zone.endRight;
  }) ?? null;
}

function segmentFor(petal: Petal, row: number, anchor: number): GoldSegment {
  const visibleCells = petal.endRight - petal.endLeft + 1;
  const spanStart = petal.endLeft - anchor;
  const spanEnd = petal.endRight + anchor;
  const inPoints: [number, number] = [spanStart, spanStart + anchor - 1];
  const outPoints: [number, number] = [spanEnd - anchor + 1, spanEnd];
  return {
    key: `${petal.id}-r${row}`,
    petalId: petal.id,
    petalName: petal.name,
    row,
    visibleStart: petal.endLeft,
    visibleEnd: petal.endRight,
    inPoints,
    outPoints,
    spanStart,
    spanEnd,
    visibleCells,
    anchorCells: anchor * 2,
    invalid: visibleCells < anchor * 2,
  };
}

function measureGroup(
  id: string,
  row: number,
  mode: BrocadeMode,
  segments: GoldSegment[],
  state: BrocadeState,
  cutReasons: CutReason[],
): GoldGroup {
  const carries: GoldCarry[] = [];
  let carryCells = 0;
  for (let index = 1; index < segments.length; index++) {
    const previous = segments[index - 1];
    const current = segments[index];
    const start = previous.spanEnd + 1;
    const end = current.spanStart - 1;
    const cells = Math.max(0, end - start + 1);
    const zone = carryHitsVoid(start, end, row, state.voids);
    const overlong = cells > state.maxCarryCells;
    carries.push({
      fromGroup: previous.petalName,
      toGroup: current.petalName,
      row,
      start,
      end,
      cells,
      blockedByVoid: zone !== null,
      overlong,
    });
    carryCells += cells;
  }

  const visibleCells = segments.reduce((sum, segment) => sum + segment.visibleCells, 0);
  const anchorCells = segments.reduce((sum, segment) => sum + segment.anchorCells, 0);
  const tailCells = state.tailCells * 2;
  const requiredCells = visibleCells + anchorCells + carryCells + tailCells;

  return {
    id,
    row,
    mode,
    segmentKeys: segments.map(segment => segment.key),
    petalNames: segments.map(segment => segment.petalName),
    tailCells,
    visibleCells,
    anchorCells,
    carryCells,
    carries,
    requiredCells,
    withinBobbin: requiredCells <= state.bobbinCells,
    cutReasons,
  };
}

function emptyRow(row: number): GoldRowPlan {
  return {
    row,
    active: false,
    segments: [],
    groups: [],
    visibleCells: 0,
    anchorCells: 0,
    carryCells: 0,
    tailCells: 0,
    requiredCells: 0,
    restartCount: 0,
    voidCuts: 0,
    longCarryCuts: 0,
    bobbinCuts: 0,
  };
}

function planRow(row: number, segments: GoldSegment[], state: BrocadeState): GoldRowPlan {
  if (!segments.length) return emptyRow(row);

  let groups: GoldGroup[] = [];
  let voidCuts = 0;
  let longCarryCuts = 0;
  let bobbinCuts = 0;
  if (state.mode === 'segmented') {
    groups = segments.map((segment, index) =>
      measureGroup(`g-r${row}-${index}`, row, 'segmented', [segment], state, []));
  } else {
    let bucket: GoldSegment[] = [];
    let reasons: CutReason[] = [];
    let groupIndex = 0;
    const flush = () => {
      if (!bucket.length) return;
      groups.push(measureGroup(`g-r${row}-${groupIndex++}`, row, 'continuous', bucket, state, reasons));
      bucket = [];
      reasons = [];
    };
    for (const segment of segments) {
      if (!bucket.length) {
        bucket.push(segment);
        continue;
      }
      const previous = bucket[bucket.length - 1];
      const carryStart = previous.spanEnd + 1;
      const carryEnd = segment.spanStart - 1;
      const carry = Math.max(0, carryEnd - carryStart + 1);
      // 零带线表示两编入锚点被透空列直接隔开，仍需透空检测；普通超长只看实际格数
      const zone = carryHitsVoid(carryStart, carryEnd, row, state.voids);
      const tentative = measureGroup('tentative', row, 'continuous', [...bucket, segment], state, []);
      const nextReasons: CutReason[] = [];
      if (zone) nextReasons.push('void');
      if (carry > state.maxCarryCells) nextReasons.push('long-carry');
      if (!tentative.withinBobbin) nextReasons.push('bobbin');
      if (nextReasons.length) {
        // 一次剪断事件，可能同时命中多条规则，各规则计数各记一次
        if (nextReasons.includes('void')) voidCuts += 1;
        if (nextReasons.includes('long-carry')) longCarryCuts += 1;
        if (nextReasons.includes('bobbin')) bobbinCuts += 1;
        flush();
        bucket = [segment];
        reasons = nextReasons;
      } else {
        bucket.push(segment);
      }
    }
    flush();
  }

  return {
    row,
    active: true,
    segments,
    groups,
    visibleCells: groups.reduce((sum, group) => sum + group.visibleCells, 0),
    anchorCells: groups.reduce((sum, group) => sum + group.anchorCells, 0),
    carryCells: groups.reduce((sum, group) => sum + group.carryCells, 0),
    tailCells: groups.reduce((sum, group) => sum + group.tailCells, 0),
    requiredCells: groups.reduce((sum, group) => sum + group.requiredCells, 0),
    restartCount: groups.length,
    voidCuts,
    longCarryCuts,
    bobbinCuts,
  };
}

export function buildBrocadePlan(document: {
  warp: { length: number };
  picks: unknown[];
  brocade: BrocadeState;
}): BrocadePlan {
  const state = document.brocade;
  const rows = document.picks.length;
  const ends = document.warp.length;
  const anchor = state.anchorCells;
  const invalidPetals = new Set<string>();

  const rowPlans: GoldRowPlan[] = Array.from({ length: rows }, (_, row) => {
    const petals = state.petals
      .filter(petal => petal.gold && row >= petal.rowTop && row <= petal.rowBottom)
      .filter(petal => {
        const visible = petal.endRight - petal.endLeft + 1;
        const inBounds = petal.endLeft - anchor >= 0 && petal.endRight + anchor < ends;
        const valid = visible >= anchor * 2 && inBounds;
        if (!valid) invalidPetals.add(petal.id);
        return valid;
      })
      .sort((a, b) => a.endLeft - b.endLeft);
    return planRow(row, petals.map(petal => segmentFor(petal, row, anchor)), state);
  });

  const active = rowPlans.filter(plan => plan.active);
  const allGroups = active.flatMap(plan => plan.groups);
  const summary: BrocadeSummary = {
    mode: state.mode,
    activeRows: active.length,
    segmentCount: active.reduce((sum, plan) => sum + plan.segments.length, 0),
    groupCount: allGroups.length,
    restartCount: allGroups.length,
    visibleCells: sum(rowPlans, plan => plan.visibleCells),
    anchorCells: sum(rowPlans, plan => plan.anchorCells),
    carryCells: sum(rowPlans, plan => plan.carryCells),
    tailCells: sum(rowPlans, plan => plan.tailCells),
    requiredCells: sum(rowPlans, plan => plan.requiredCells),
    voidCuts: sum(rowPlans, plan => plan.voidCuts),
    longCarryCuts: sum(rowPlans, plan => plan.longCarryCuts),
    bobbinBreaches: allGroups.filter(group => !group.withinBobbin).length,
    invalidPetals: [...invalidPetals],
    executable: invalidPetals.size === 0,
  };
  return { mode: state.mode, rows: rowPlans, summary };
}

function sum(plans: GoldRowPlan[], pick: (plan: GoldRowPlan) => number): number {
  return plans.reduce((total, plan) => total + pick(plan), 0);
}

/** 两种安排并排比较：可见覆盖完全相同，差异只在带线、留尾与剪断次数 */
export function compareModes(document: {
  warp: { length: number };
  picks: unknown[];
  brocade: BrocadeState;
}): Record<BrocadeMode, BrocadePlan> {
  const base = document.brocade;
  const continuous = buildBrocadePlan({ ...document, brocade: { ...base, mode: 'continuous' } });
  const segmented = buildBrocadePlan({ ...document, brocade: { ...base, mode: 'segmented' } });
  return { continuous, segmented };
}
