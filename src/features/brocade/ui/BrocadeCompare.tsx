import { GitBranch, Scissors } from 'lucide-react';
import type { BrocadeState } from '../../../shared/document';
import type { BrocadePlan } from '../model/planner';

interface Props {
  state: BrocadeState;
  continuous: BrocadePlan;
  segmented: BrocadePlan;
  onSelect: (mode: BrocadeState['mode']) => void;
}

export function BrocadeCompare({ state, continuous, segmented, onSelect }: Props) {
  const rows: Array<[string, string, string]> = [
    ['可见金线（格）', String(continuous.summary.visibleCells), String(segmented.summary.visibleCells)],
    ['编入点（格）', String(continuous.summary.anchorCells), String(segmented.summary.anchorCells)],
    ['背面带线（格）', String(continuous.summary.carryCells), String(segmented.summary.carryCells)],
    ['固定留尾（格）', String(continuous.summary.tailCells), String(segmented.summary.tailCells)],
    ['实际金线总量（格）', String(continuous.summary.requiredCells), String(segmented.summary.requiredCells)],
    ['金线组 / 重起次数', String(continuous.summary.groupCount), String(segmented.summary.groupCount)],
    ['透空区剪断', String(continuous.summary.voidCuts), '0'],
    ['超长带线剪断', String(continuous.summary.longCarryCuts), '0'],
  ];

  return (
    <section className="panel brocade-compare" aria-labelledby="brocade-compare-heading">
      <header className="panel-head">
        <div><p className="kicker">LAYOUT COMPARE</p><h2 id="brocade-compare-heading">连织 × 分段比较</h2></div>
        <GitBranch size={18} aria-hidden="true" />
      </header>
      <p className="field-label">
        两种安排的可见覆盖完全一致；差别只在背面带线、留尾与剪断。当前采用
        <strong>{state.mode === 'continuous' ? '连织带线' : '分段剪断'}</strong>。
      </p>
      <div className="compare-grid">
        <span />
        <button type="button" aria-pressed={state.mode === 'continuous'}
          onClick={() => onSelect('continuous')}><Scissors size={12} />连织</button>
        <button type="button" aria-pressed={state.mode === 'segmented'}
          onClick={() => onSelect('segmented')}>分段</button>
        {rows.map(([label, a, b]) => (
          <div className="compare-row" key={label}>
            <span>{label}</span>
            <b data-active={state.mode === 'continuous'}>{a}</b>
            <b data-active={state.mode === 'segmented'}>{b}</b>
          </div>
        ))}
      </div>
      <p className="field-label compare-note">
        连织在相邻花瓣间共用线段，带线越短越省金；一旦背面带线跨过透空区、超过 {state.maxCarryCells} 格或单管超过 {state.bobbinCells} 格，即自动剪断重起。分段每瓣独立成组、背面无跨瓣带线，但每组都要重扣 {state.tailCells * 2} 格留尾。
      </p>
    </section>
  );
}
