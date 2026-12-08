import type { LoomDocument } from '../../../shared/document';
import type { BrocadePlan, GoldGroup } from '../model/planner';

interface Props {
  document: LoomDocument;
  plan: BrocadePlan;
  row: number;
  wovenRow: number | null;
}

export function GoldRowStrip({ document, plan, row, wovenRow }: Props) {
  const shownRow = wovenRow === null ? row : Math.min(row, wovenRow);
  const rowPlan = plan.rows[shownRow];
  const anchor = document.brocade.anchorCells;

  if (!rowPlan || !rowPlan.active) {
    return (
      <div className="gold-row-strip" data-testid="gold-row-strip">
        <p className="field-label">第 {shownRow + 1} 行无金线：指定花瓣未覆盖本行</p>
      </div>
    );
  }

  return (
    <div className="gold-row-strip" data-testid="gold-row-strip">
      <div className="gold-row-head">
        <strong>第 {shownRow + 1} 行金线</strong>
        <span>可见 {rowPlan.visibleCells} 格 · 编入 {rowPlan.anchorCells} 格 · 背带 {rowPlan.carryCells} 格 · 留尾 {rowPlan.tailCells} 格 · 实耗 <b>{rowPlan.requiredCells}</b> 格</span>
      </div>
      <ul className="gold-group-list">
        {rowPlan.groups.map(group => (
          <GoldGroupItem key={group.id} group={group} anchor={anchor} bobbin={document.brocade.bobbinCells} />
        ))}
      </ul>
    </div>
  );
}

function GoldGroupItem({ group, anchor, bobbin }: { group: GoldGroup; anchor: number; bobbin: number }) {
  return (
    <li className={`gold-group ${group.withinBobbin ? '' : 'over-bobbin'}`}>
      <header>
        <strong>{group.petalNames.join(' → ')}</strong>
        <span>{group.mode === 'continuous' ? '连织' : '分段'} · {group.requiredCells}/{bobbin} 格</span>
      </header>
      <p className="gold-points">
        {group.segmentKeys.length} 段，每段起收各 2 个编入点（锚点 {anchor} 格/端）
        {group.carries.map((carry, index) => (
          <em key={index} className={carry.blockedByVoid ? 'blocked' : carry.overlong ? 'overlong' : ''}>
            背面带线 {carry.start + 1}–{carry.end + 1} 经 · {carry.cells} 格
            {carry.blockedByVoid ? '（透空阻断，剪断）' : carry.overlong ? '（超长，剪断）' : ''}
          </em>
        ))}
      </p>
      {!group.withinBobbin && <p className="gold-bobbin-alert">共用线段用尽尾纱：该组超管，需剪断重起</p>}
    </li>
  );
}
