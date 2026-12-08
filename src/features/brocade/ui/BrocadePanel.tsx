import { AlertTriangle, Gem, MoveHorizontal, MoveVertical } from 'lucide-react';
import type { LoomDocument } from '../../../shared/document';
import {
  bobbinOptions,
  maxCarryOptions,
  movePetalEdge,
  setBobbinCells,
  setBrocadeMode,
  setGoldYarn,
  setMaxCarryCells,
  setTailCells,
  tailOptions,
  togglePetalGold,
  type PetalEdge,
} from '../model/edit';
import type { BrocadePlan } from '../model/planner';

interface Props {
  document: LoomDocument;
  plan: BrocadePlan;
  onEdit: (update: (current: LoomDocument) => LoomDocument) => void;
}

export function BrocadePanel({ document, plan, onEdit }: Props) {
  const brocade = document.brocade;
  const summary = plan.summary;

  return (
    <section className="panel brocade-panel" aria-labelledby="brocade-heading">
      <header className="panel-head">
        <div><p className="kicker">SUPPLEMENTARY WEFT</p><h2 id="brocade-heading">补充纬线 · 浮凸金线</h2></div>
        <Gem size={18} aria-hidden="true" />
      </header>

      <div className="segmented brocade-mode" aria-label="金线安排">
        {([['continuous', '连织带线'], ['segmented', '分段剪断']] as const).map(([mode, label]) => (
          <button type="button" key={mode} aria-pressed={brocade.mode === mode}
            onClick={() => onEdit(current => setBrocadeMode(current, mode))}>{label}</button>
        ))}
      </div>

      <div className="field">
        <span>金线色</span>
        <select value={brocade.goldYarn} onChange={event => onEdit(current => setGoldYarn(current, Number(event.target.value)))}>
          {document.yarns.map((yarn, index) => <option key={yarn.name} value={index}>{yarn.name}</option>)}
        </select>
      </div>
      <div className="field">
        <span>固定留尾（每端）</span>
        <select value={brocade.tailCells} onChange={event => onEdit(current => setTailCells(current, Number(event.target.value)))}>
          {tailOptions.map(value => <option key={value} value={value}>{value} 格</option>)}
        </select>
      </div>
      <div className="field">
        <span>背面带线上限</span>
        <select value={brocade.maxCarryCells} onChange={event => onEdit(current => setMaxCarryCells(current, Number(event.target.value)))}>
          {maxCarryOptions.map(value => <option key={value} value={value}>{value} 格</option>)}
        </select>
      </div>
      <div className="field">
        <span>单管金线容量</span>
        <select value={brocade.bobbinCells} onChange={event => onEdit(current => setBobbinCells(current, Number(event.target.value)))}>
          {bobbinOptions.map(value => <option key={value} value={value}>{value} 格</option>)}
        </select>
      </div>

      <p className="field-label brocade-rule">
        每段金线起、收各两个编入点（{brocade.anchorCells} 格锚点）；两点间背面带线不得跨过透空区，超出上限或梭管即剪断重起，每次重起扣 {brocade.tailCells * 2} 格留尾。
      </p>

      {summary.invalidPetals.length > 0 && (
        <p className="brocade-warning" role="alert">
          <AlertTriangle size={14} />
          花瓣过窄或贴边，编入点越界：{summary.invalidPetals.map(id =>
            brocade.petals.find(petal => petal.id === id)?.name).join('、')}，请移动边缘。
        </p>
      )}

      <div className="petal-list">
        <p className="field-label">指定织金花瓣与边缘（移动后编入位置自动重算）</p>
        {brocade.petals.map(petal => (
          <article className={`petal-card ${petal.gold ? 'is-gold' : ''}`} key={petal.id}>
            <div className="petal-card-head">
              <label>
                <input type="checkbox" checked={petal.gold} onChange={() => onEdit(current => togglePetalGold(current, petal.id))} />
                <strong>{petal.name}</strong>
              </label>
              <small>{petal.endRight - petal.endLeft + 1} 经 × {petal.rowBottom - petal.rowTop + 1} 行</small>
            </div>
            <div className="petal-edges">
              <EdgeStepper icon={<MoveVertical size={12} />} label="上缘" value={petal.rowTop + 1}
                onMove={delta => onEdit(current => movePetalEdge(current, petal.id, 'rowTop', delta))} />
              <EdgeStepper icon={<MoveVertical size={12} />} label="下缘" value={petal.rowBottom + 1}
                onMove={delta => onEdit(current => movePetalEdge(current, petal.id, 'rowBottom', delta))} />
              <EdgeStepper icon={<MoveHorizontal size={12} />} label="左缘" value={petal.endLeft + 1}
                onMove={delta => onEdit(current => movePetalEdge(current, petal.id, 'endLeft', delta))} />
              <EdgeStepper icon={<MoveHorizontal size={12} />} label="右缘" value={petal.endRight + 1}
                onMove={delta => onEdit(current => movePetalEdge(current, petal.id, 'endRight', delta))} />
            </div>
          </article>
        ))}
      </div>
    </section>
  );
}

function EdgeStepper({ icon, label, value, onMove }: {
  icon: React.ReactNode;
  label: string;
  value: number;
  onMove: (delta: number) => void;
}) {
  return (
    <div className="edge-stepper" title={`${label}（当前第 ${value} 位）`}>
      <span>{icon}{label}</span>
      <div>
        <button type="button" aria-label={`${label}向内`} onClick={() => onMove(-1)}>−</button>
        <b>{value}</b>
        <button type="button" aria-label={`${label}向外`} onClick={() => onMove(1)}>＋</button>
      </div>
    </div>
  );
}

export type { PetalEdge };
