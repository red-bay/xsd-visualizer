import React, { memo } from 'react';
import { Handle, Position } from '@xyflow/react';
import { XsdNodeData } from '../types';
import { Boxes, KeySquare, Component, Type, ListTree, HelpCircle, ChevronDown, ChevronRight } from 'lucide-react';

const iconMap: Record<string, React.ReactNode> = {
  schema: <Boxes className="w-4 h-4" />,
  element: <Component className="w-4 h-4" />,
  complexType: <KeySquare className="w-4 h-4" />,
  simpleType: <Type className="w-4 h-4" />,
  sequence: <ListTree className="w-4 h-4" />,
  choice: <ListTree className="w-4 h-4" />,
  attribute: <KeySquare className="w-4 h-4" />
};

const abbrMap: Record<string, string> = {
  schema: 'SCH',
  element: 'E',
  complexType: 'CT',
  simpleType: 'ST',
  sequence: 'SEQ',
  choice: 'CHO',
  attribute: 'ATTR'
};

export const CustomNode = memo(({ id, data, isConnectable }: { id: string, data: XsdNodeData, isConnectable: boolean }) => {
  const isComplexElement = data.type === 'element' && ((data.details?.type && !data.details.type.startsWith('xs:') && !data.details.type.startsWith('xsd:')) || data.hasChildren);
  const isBasicElement = data.type === 'element' && !isComplexElement;

  const Icon = isComplexElement ? <KeySquare className="w-4 h-4" /> : (iconMap[data.type] || <HelpCircle className="w-4 h-4" />);
  const typeAbbr = isComplexElement ? 'CE' : (abbrMap[data.type] || data.type);
  
  // Choose color theme based on type
  let bgClass = "bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700";
  let headerClass = "bg-slate-100 dark:bg-slate-900 text-slate-700 dark:text-slate-300";
  
  if (data.type === 'schema') {
    bgClass = "bg-blue-50 dark:bg-blue-950/40 border-blue-200 dark:border-blue-900";
    headerClass = "bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300";
  } else if (isComplexElement) {
    bgClass = "bg-emerald-100 dark:bg-emerald-950/40 border-emerald-300 dark:border-emerald-900";
    headerClass = "bg-emerald-200 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-300";
  } else if (isBasicElement) {
    bgClass = "bg-white dark:bg-slate-800 border-green-200 dark:border-green-800/60";
    headerClass = "bg-green-50 dark:bg-green-950/40 text-green-700 dark:text-green-400";
  } else if (data.type === 'complexType' || data.type === 'simpleType') {
    bgClass = "bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-900";
    headerClass = "bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300";
  } else if (data.type === 'sequence' || data.type === 'choice') {
    bgClass = "bg-purple-50 dark:bg-purple-950/40 border-purple-200 dark:border-purple-900";
    headerClass = "bg-purple-100 dark:bg-purple-900/50 text-purple-800 dark:text-purple-300";
  }

  // Highlight override
  const ringClass = data.isHighlighted ? "ring-4 ring-yellow-400 border-yellow-500 shadow-md transform scale-105 transition-transform" : "shadow-sm";

  const isCompact = !!data.isCompact;
  const paddingClass = isCompact ? "px-2 py-1.5" : "px-3 py-2";

  const targetPosition = data.direction === 'TB' ? Position.Top : Position.Left;
  const sourcePosition = data.direction === 'TB' ? Position.Bottom : Position.Right;

  return (
    <div className={`rounded-lg min-w-[200px] border ${bgClass} ${ringClass}`}>
      <Handle
        type="target"
        position={targetPosition}
        isConnectable={isConnectable}
        className="w-2 h-2 !bg-slate-400 dark:!bg-slate-500"
      />
      
      <div className={`${paddingClass} flex items-center justify-between rounded-t-lg border-b border-inherit ${headerClass} ${isCompact ? 'rounded-b-lg border-b-0' : ''}`}>
        <div className="flex items-center gap-2 overflow-hidden mr-2">
          {Icon}
          {isCompact && (
            <div className="font-medium text-slate-900 dark:text-slate-100 truncate max-w-[120px] flex items-baseline gap-1" title={data.label}>
              <span className="truncate">{data.label}</span>
            </div>
          )}
          {!isCompact && (
             <span className="text-xs font-semibold uppercase tracking-wider opacity-90" title={data.type}>{typeAbbr}</span>
          )}
          {isCompact && ['element', 'sequence', 'choice', 'group', 'any'].includes(data.type) && (
            <span className="text-[10px] font-mono text-slate-500 dark:text-slate-400 opacity-70 shrink-0" title={`Occurrences: min ${data.details?.minOccurs || '1'}, max ${data.details?.maxOccurs || '1'}`}>
              [{data.details?.minOccurs || '1'}..{data.details?.maxOccurs === 'unbounded' ? '∞' : (data.details?.maxOccurs || '1')}]
            </span>
          )}
        </div>
        <div className="flex items-center gap-1 shrink-0">
          {isCompact && (
             <span className="text-[10px] font-semibold uppercase tracking-wider opacity-60 mr-1" title={data.type}>{typeAbbr}</span>
          )}
          {data.hasChildren && (
            <button 
              onClick={(e) => { e.stopPropagation(); data.onToggle?.(id); }}
              className="p-0.5 hover:bg-black/10 dark:hover:bg-white/10 rounded-md transition-colors"
            >
              {data.isCollapsed ? <ChevronRight className="w-4 h-4" /> : <ChevronDown className="w-4 h-4" />}
            </button>
          )}
        </div>
      </div>
      
      {!isCompact && (
        <div className="p-3">
          <div className="flex items-center justify-between gap-2">
            <div className="font-medium text-slate-900 dark:text-slate-100 truncate flex items-baseline gap-1" title={data.label + (isComplexElement && data.details?.type ? ` : ${data.details.type}` : '')}>
              <span className="truncate">{data.label}</span>
              {isComplexElement && data.details?.type && (
                <span className="text-xs font-mono text-slate-500 dark:text-slate-400 truncate max-w-[100px] shrink-0">: {data.details.type}</span>
              )}
            </div>
            {['element', 'sequence', 'choice', 'group', 'any'].includes(data.type) && (
              <div 
                className="text-[10px] font-mono text-slate-500 dark:text-slate-400 bg-slate-100/50 dark:bg-slate-900/50 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700/50 shrink-0"
                title={`Occurrences: min ${data.details?.minOccurs || '1'}, max ${data.details?.maxOccurs || '1'}`}
              >
                [{data.details?.minOccurs || '1'}..{data.details?.maxOccurs === 'unbounded' ? '∞' : (data.details?.maxOccurs || '1')}]
              </div>
            )}
          </div>
          
          {data.details && Object.keys(data.details).filter(k => !['tag', 'minOccurs', 'maxOccurs', 'isGlobalDefinition', 'globalDefNodeId', 'expansionTarget'].includes(k)).length > 0 && (
            <div className="mt-2 space-y-1 pt-2 border-t border-slate-100/50 dark:border-slate-700/50">
              {Object.entries(data.details).map(([key, value]) => {
                if (['tag', 'minOccurs', 'maxOccurs', 'isGlobalDefinition', 'globalDefNodeId', 'expansionTarget'].includes(key)) return null; 
                return (
                  <div key={key} className="flex text-xs">
                    <span className="text-slate-500 dark:text-slate-400 w-16 shrink-0">{key}:</span>
                    <span className="text-slate-700 dark:text-slate-300 font-mono font-medium truncate" title={value}>{value}</span>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      <Handle
        type="source"
        position={sourcePosition}
        isConnectable={isConnectable}
        className="w-2 h-2 !bg-slate-400 dark:!bg-slate-500"
      />
    </div>
  );
});

CustomNode.displayName = 'CustomNode';
