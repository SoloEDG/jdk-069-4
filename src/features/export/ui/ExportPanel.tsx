import { useState } from 'react';
import { ArrowDownToLine, FileImage, FileJson2, Table2 } from 'lucide-react';
import type { LoomDocument, Side } from '../../../shared/document';
import { downloadDraft, downloadSample, downloadGoldTable } from '../lib/sampleFiles';
import { sampleDimensions } from '../model/sampleExport';
import type { BrocadePlan } from '../../brocade';

interface Props {
  document: LoomDocument;
  side: Side;
  brocadePlan: BrocadePlan;
}

export function ExportPanel({ document, side, brocadePlan }: Props) {
  const [status, setStatus] = useState<'idle' | 'saving' | 'failed'>('idle');
  const { width, height } = sampleDimensions(document);

  async function savePng() {
    setStatus('saving');
    try {
      await downloadSample(document, side, brocadePlan);
      setStatus('idle');
    } catch {
      setStatus('failed');
    }
  }

  return (
    <section className="panel export-panel" aria-labelledby="export-heading">
      <header className="panel-head">
        <div><p className="kicker">EXPORT</p><h2 id="export-heading">织样导出</h2></div>
        <ArrowDownToLine size={18} aria-hidden="true" />
      </header>
      <button className="export-action" type="button" disabled={status === 'saving'} onClick={() => void savePng()}>
        <FileImage size={17} />
        <span><strong>当前{side === 'face' ? '正面' : '反面'} PNG</strong><small>{width} × {height} px · 含金线</small></span>
        <ArrowDownToLine size={15} />
      </button>
      <button className="export-action" type="button" onClick={() => downloadGoldTable(document, brocadePlan)}>
        <Table2 size={17} />
        <span><strong>金线用线表 CSV</strong><small>
          {brocadePlan.summary.mode === 'continuous' ? '连织' : '分段'} · {brocadePlan.summary.groupCount} 组 · 实耗 {brocadePlan.summary.requiredCells} 格
        </small></span>
        <ArrowDownToLine size={15} />
      </button>
      <button className="export-action" type="button" onClick={() => downloadDraft(document, side)}>
        <FileJson2 size={17} />
        <span><strong>提花指令 JSON</strong><small>经线、纬色、花瓣与金线方案</small></span>
        <ArrowDownToLine size={15} />
      </button>
      {status === 'failed' && <p role="alert">织样导出失败，请重试。</p>}
    </section>
  );
}
