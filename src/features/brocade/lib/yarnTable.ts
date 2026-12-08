import type { LoomDocument } from '../../../shared/document';
import type { BrocadePlan, CutReason, GoldGroup } from '../model/planner';

const reasonText: Record<CutReason, string> = {
  void: '背面带线跨过透空区',
  'long-carry': '背面带线超过上限',
  bobbin: '共用线段耗尽梭管尾纱',
};

function download(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const link = window.document.createElement('a');
  link.download = name;
  link.href = url;
  link.click();
  window.setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function groupRows(plan: BrocadePlan): string[][] {
  const rows: string[][] = [];
  for (const rowPlan of plan.rows) {
    for (const group of rowPlan.groups) {
      rows.push([
        String(rowPlan.row + 1),
        group.id,
        group.mode === 'continuous' ? '连织' : '分段',
        group.petalNames.join(' → '),
        String(group.visibleCells),
        String(group.anchorCells),
        String(group.carryCells),
        String(group.tailCells),
        String(group.requiredCells),
        group.withinBobbin ? '是' : '否·需剪断重起',
        group.cutReasons.length ? group.cutReasons.map(reason => reasonText[reason]).join('；') : '—',
        group.carries.length
          ? group.carries.map(carry =>
              `${carry.start + 1}–${carry.end + 1} 经(${carry.cells}格${carry.blockedByVoid ? '·透空阻断' : ''}${carry.overlong ? '·超长' : ''})`).join('；')
          : '—',
      ]);
    }
  }
  return rows;
}

/** 用线表只导出当前模式下的可执行分组，逐组长度与画布、逐行面板完全一致 */
export function downloadGoldYarnTable(document: LoomDocument, plan: BrocadePlan) {
  const header = [
    '织造行', '金线组', '安排', '覆盖花瓣', '可见金线(格)', '编入点(格)', '背面带线(格)',
    '固定留尾(格)', '实际金线量(格)', '梭管够用', '剪断/重起原因', '背面带线路径',
  ];
  const summary = plan.summary;
  const totals = [
    '合计', '', summary.mode === 'continuous' ? '连织' : '分段',
    `${summary.segmentCount} 段 / ${summary.groupCount} 组`,
    String(summary.visibleCells),
    String(summary.anchorCells),
    String(summary.carryCells),
    String(summary.tailCells),
    String(summary.requiredCells),
    summary.bobbinBreaches === 0 ? '全部可织' : `${summary.bobbinBreaches} 组超管`,
    `透空剪断 ${summary.voidCuts}；超长剪断 ${summary.longCarryCuts}`,
    '',
  ];
  const lines = [header, ...groupRows(plan), totals]
    .map(line => line.map(cell => `"${cell.replace(/"/g, '""')}"`).join(','));
  const blob = new Blob(['﻿' + lines.join('\r\n')], { type: 'text/csv;charset=utf-8' });
  download(blob, `${document.title}-金线用线表-${summary.mode === 'continuous' ? '连织' : '分段'}.csv`);
}

export function groupRequired(group: GoldGroup): number {
  return group.requiredCells;
}

export { reasonText };
