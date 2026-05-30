import React from 'react';
import { Panel, useReactFlow, getNodesBounds, getViewportForBounds } from '@xyflow/react';
import { toPng, toSvg } from 'html-to-image';
import { Download } from 'lucide-react';

function downloadImage(dataUrl: string, extension: string) {
  const a = document.createElement('a');
  a.setAttribute('download', `xsd-diagram.${extension}`);
  a.setAttribute('href', dataUrl);
  a.click();
}

export const DownloadButton = () => {
  const { getNodes } = useReactFlow();

  const onClick = (format: 'png' | 'svg') => {
    const nodes = getNodes();
    if (nodes.length === 0) return;
    
    // We get the bounds of all nodes
    const nodesBounds = getNodesBounds(nodes);
    const imageWidth = nodesBounds.width + 100;
    const imageHeight = nodesBounds.height + 100;

    const viewport = getViewportForBounds(
      nodesBounds,
      imageWidth,
      imageHeight,
      0.5,
      2,
      0.1
    );

    const viewportNode = document.querySelector('.react-flow__viewport') as HTMLElement;
    if (!viewportNode) return;

    const exportOptions = {
        backgroundColor: '#f8fafc',
        width: imageWidth,
        height: imageHeight,
        style: {
          width: `${imageWidth}px`,
          height: `${imageHeight}px`,
          transform: `translate(${viewport.x}px, ${viewport.y}px) scale(${viewport.zoom})`,
        },
    };

    if (format === 'png') {
        toPng(viewportNode, exportOptions).then((dataUrl) => downloadImage(dataUrl, 'png'));
    } else {
        toSvg(viewportNode, exportOptions).then((dataUrl) => downloadImage(dataUrl, 'svg'));
    }
  };

  return (
    <div className="bg-white/90 backdrop-blur shadow-sm border border-slate-200 rounded-lg p-2 flex gap-2">
      <button
        onClick={() => onClick('png')}
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded transition-colors"
      >
        <Download className="w-3.5 h-3.5" />
        PNG
      </button>
      <button
        onClick={() => onClick('svg')}
        className="flex items-center gap-1.5 px-3 py-1.5 text-xs font-medium text-slate-700 bg-white hover:bg-slate-50 border border-slate-200 rounded transition-colors"
      >
        <Download className="w-3.5 h-3.5" />
        SVG
      </button>
    </div>
  );
};
