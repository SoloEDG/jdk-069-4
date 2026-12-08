import type { LoomDocument, Side } from '../../../shared/document';
import { screenEnd } from '../../../shared/coordinates';
import type { BrocadePlan, GoldRowPlan } from '../model/planner';

const goldCore = '#e8c36b';
const goldEdge = '#9a6c22';

function xOf(end: number, ends: number, side: Side): number {
  return screenEnd(end, ends, side);
}

export function drawBrocade(
  context: CanvasRenderingContext2D,
  document: LoomDocument,
  side: Side,
  unit: number,
  plan: BrocadePlan,
  upToRow: number | null,
) {
  const ends = document.warp.length;
  context.clearRect(0, 0, context.canvas.width, context.canvas.height);
  drawVoids(context, document, side, unit, upToRow);
  drawPetalFrames(context, document, side, unit, upToRow);

  const rows = upToRow === null ? plan.rows : plan.rows.filter(planRow => planRow.row <= upToRow);
  for (const rowPlan of rows) {
    if (!rowPlan.active) continue;
    if (side === 'back') {
      drawBackSpans(context, rowPlan, ends, side, unit);
      drawCarries(context, rowPlan, ends, side, unit);
    } else {
      drawRelief(context, rowPlan, ends, side, unit);
      drawAnchors(context, rowPlan, ends, side, unit);
    }
  }
}

/** 反面：金线在背面只是夹在地纬与经线之间，用淡金底纹标出存在区与四个编入点 */
function drawBackSpans(
  context: CanvasRenderingContext2D,
  rowPlan: GoldRowPlan,
  ends: number,
  side: Side,
  unit: number,
) {
  for (const segment of rowPlan.segments) {
    for (let end = segment.spanStart; end <= segment.spanEnd; end++) {
      const screen = xOf(end, ends, side);
      context.save();
      context.fillStyle = '#e8c36b33';
      context.fillRect(screen * unit, segment.row * unit + unit * 0.3, unit, unit * 0.4);
      context.restore();
    }
  }
}

/** 正面编入点：起收各两个，用深色小方点标出锚点位置 */
function drawAnchors(
  context: CanvasRenderingContext2D,
  rowPlan: GoldRowPlan,
  ends: number,
  side: Side,
  unit: number,
) {
  const points = rowPlan.segments.flatMap(segment => [...segment.inPoints, ...segment.outPoints]);
  for (const end of points) {
    const screen = xOf(end, ends, side);
    context.save();
    context.fillStyle = goldEdge;
    context.beginPath();
    context.arc(screen * unit + unit * 0.5, rowPlan.row * unit + unit * 0.5, Math.max(1.2, unit * 0.1), 0, Math.PI * 2);
    context.fill();
    context.restore();
  }
}

function drawVoids(
  context: CanvasRenderingContext2D,
  document: LoomDocument,
  side: Side,
  unit: number,
  upToRow: number | null,
) {
  for (const zone of document.brocade.voids) {
    if (upToRow !== null && zone.rowTop > upToRow) continue;
    const left = xOf(zone.endLeft, document.warp.length, side);
    const right = xOf(zone.endRight, document.warp.length, side);
    const x = Math.min(left, right) * unit;
    const width = (Math.abs(right - left) + 1) * unit;
    const top = zone.rowTop * unit;
    const height = (zone.rowBottom - zone.rowTop + 1) * unit;
    context.save();
    context.fillStyle = '#8e3b2c2e';
    context.fillRect(x, top, width, height);
    context.strokeStyle = '#b0553c';
    context.lineWidth = Math.max(1, unit * 0.05);
    context.setLineDash([unit * 0.18, unit * 0.12]);
    context.strokeRect(x + 1.5, top + 1.5, width - 3, height - 3);
    context.restore();
  }
}

function drawPetalFrames(
  context: CanvasRenderingContext2D,
  document: LoomDocument,
  side: Side,
  unit: number,
  upToRow: number | null,
) {
  for (const petal of document.brocade.petals) {
    if (upToRow !== null && petal.rowTop > upToRow) continue;
    const left = xOf(petal.endLeft, document.warp.length, side);
    const right = xOf(petal.endRight, document.warp.length, side);
    const x = Math.min(left, right) * unit;
    const width = (Math.abs(right - left) + 1) * unit;
    const top = petal.rowTop * unit;
    const height = (petal.rowBottom - petal.rowTop + 1) * unit;
    context.save();
    context.strokeStyle = petal.gold ? goldEdge : '#8a7d63';
    context.lineWidth = Math.max(1, unit * 0.055);
    context.setLineDash([unit * 0.16, unit * 0.1]);
    context.strokeRect(x + 1, top + 1, width - 2, height - 2);
    context.restore();
  }
}

function drawRelief(
  context: CanvasRenderingContext2D,
  rowPlan: GoldRowPlan,
  ends: number,
  side: Side,
  unit: number,
) {
  for (const segment of rowPlan.segments) {
    for (let end = segment.visibleStart; end <= segment.visibleEnd; end++) {
      const screen = xOf(end, ends, side);
      const x = screen * unit;
      const y = segment.row * unit;
      context.save();
      context.shadowColor = '#3d2a08aa';
      context.shadowBlur = unit * 0.28;
      context.shadowOffsetY = unit * 0.08;
      context.fillStyle = goldCore;
      context.beginPath();
      context.roundRect(x + unit * 0.1, y + unit * 0.16, unit * 0.8, unit * 0.68, unit * 0.18);
      context.fill();
      context.shadowColor = 'transparent';
      context.strokeStyle = goldEdge;
      context.lineWidth = Math.max(0.6, unit * 0.05);
      context.stroke();
      context.strokeStyle = '#fff0bd88';
      context.lineWidth = Math.max(0.4, unit * 0.03);
      context.beginPath();
      context.moveTo(x + unit * 0.22, y + unit * 0.34);
      context.lineTo(x + unit * 0.78, y + unit * 0.34);
      context.stroke();
      context.restore();
    }
  }
}

function drawCarries(
  context: CanvasRenderingContext2D,
  rowPlan: GoldRowPlan,
  ends: number,
  side: Side,
  unit: number,
) {
  for (const group of rowPlan.groups) {
    for (const carry of group.carries) {
      const from = xOf(carry.start, ends, side);
      const to = xOf(carry.end, ends, side);
      const x = Math.min(from, to) * unit;
      const width = (Math.abs(to - from) + 1) * unit;
      const y = carry.row * unit;
      context.save();
      context.strokeStyle = carry.blockedByVoid ? '#c4543a' : '#caa14f';
      context.lineWidth = Math.max(1, unit * 0.14);
      context.setLineDash(carry.blockedByVoid ? [unit * 0.14, unit * 0.12] : [unit * 0.3, unit * 0.18]);
      context.beginPath();
      context.moveTo(x, y + unit * 0.5);
      context.lineTo(x + width, y + unit * 0.5);
      context.stroke();
      context.restore();
    }
  }
}
