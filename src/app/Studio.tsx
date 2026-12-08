import { Layers, RotateCcw } from 'lucide-react';
import { DraftPanel } from '../features/draft';
import { BrocadeCompare, BrocadePanel, GoldRowStrip, setBrocadeMode } from '../features/brocade';
import { ExportPanel } from '../features/export';
import { InspectionPanel, SideSwitch } from '../features/inspection';
import { WarpPanel } from '../features/warp';
import { FabricCanvas, ReplayBar } from '../features/weave';
import { useLoom } from './useLoom';

export function Studio() {
  const loom = useLoom();
  const { document, cell } = loom;
  const wovenRow = loom.replay && loom.replay.woven < loom.replay.last ? loom.replay.woven : null;

  return (
    <>
      <header className="topbar">
        <div className="wrap topbar-inner">
          <div className="wordmark"><span className="brand-mark" aria-hidden="true"><Layers size={19} /></span><span>织间 <i>Loomwork</i></span></div>
          <button type="button" className="button reset" onClick={loom.reset}><RotateCcw size={15} /> 还原示例</button>
        </div>
      </header>

      <main className="wrap">
        <header className="page-heading">
          <div><p className="kicker">JACQUARD STUDIO</p><h1>提花织机工坊</h1></div>
          <div className="sample-name"><span>{document.title}</span><small>{document.warp.length} 经 × {document.picks.length} 纬</small></div>
        </header>

        <div className="bench">
          <div className="controls">
            <WarpPanel document={document} end={cell.end} onEnd={loom.selectEnd} onSize={loom.onSize} onDye={loom.onDye} />
            <DraftPanel document={document} row={cell.row} end={cell.end} onRow={loom.selectRow} onLift={loom.onLift}
              onWeft={loom.onWeft} onPlain={loom.onPlain} />
            <BrocadePanel document={document} plan={loom.brocadePlan} onEdit={loom.onBrocadeEdit} />
          </div>

          <section className="stage panel" aria-labelledby="stage-heading">
            <header className="stage-head">
              <div><p className="kicker">WOVEN SAMPLE</p><h2 id="stage-heading">织样预览</h2></div>
              <SideSwitch side={loom.side} onSide={loom.setSide} />
            </header>
            <div className="cloth-board">
              <div className="cloth-horizontal" aria-hidden="true">
                <span>{loom.side === 'face' ? '01' : document.warp.length}</span><span>经线 →</span>
                <span>{loom.side === 'face' ? document.warp.length : '01'}</span>
              </div>
              <FabricCanvas document={document} side={loom.side} active={cell} issues={loom.issues}
                replay={loom.replay} brocadePlan={loom.brocadePlan} onSelect={loom.select} />
              <div className="fabric-labels">
                <span data-testid="active-cell">第 {cell.row + 1} 行 · 第 {cell.end + 1} 根经线</span>
                <span><i />过长浮线</span>
              </div>
              <GoldRowStrip document={document} plan={loom.brocadePlan} row={cell.row} wovenRow={wovenRow} />
            </div>
            <ReplayBar replay={loom.replay} row={cell.row} rows={document.picks.length} onRow={loom.selectRow}
              onPlay={loom.play} onStep={loom.step} onClose={loom.closeReplay} />
          </section>

          <aside className="results">
            <InspectionPanel issues={loom.issues} side={loom.side} limit={document.floatLimit} selected={loom.issueId}
              onLimit={loom.onLimit} onIssue={issue => {
                loom.selectIssue(issue);
                window.document.getElementById('draft-row')?.focus();
              }} />
            <BrocadeCompare state={document.brocade}
              continuous={loom.brocadeCompare.continuous}
              segmented={loom.brocadeCompare.segmented}
              onSelect={mode => loom.onBrocadeEdit(current => setBrocadeMode(current, mode))} />
            <ExportPanel document={document} side={loom.side} brocadePlan={loom.brocadePlan} />
          </aside>
        </div>
      </main>
    </>
  );
}
