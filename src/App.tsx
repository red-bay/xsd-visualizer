import React, { useState, useCallback, useMemo, useEffect, useRef } from 'react';
import {
  ReactFlow,
  MiniMap,
  Controls,
  Background,
  useNodesState,
  useEdgesState,
  Edge,
  Panel,
} from '@xyflow/react';
import '@xyflow/react/dist/style.css';

import { UploadDropzone } from './components/UploadDropzone';
import { CustomNode } from './components/CustomNode';
import { parseXSD } from './utils/xsdParser';
import { getLayoutedElements } from './utils/layout';
import { FileCode2, Info, RefreshCw, Search, FoldVertical, UnfoldVertical, ChevronsUpDown, ChevronsDownUp, Play, Wand2, Plus, Minus, Settings2, ChevronUp, ChevronDown, List, Boxes, Component, KeySquare, Type as TypeIcon, ListTree, Tags, X, Target as TargetIcon, Moon, Sun } from 'lucide-react';
import { DownloadButton } from './components/DownloadButton';
import { AppNode } from './types';

function DraggablePropertiesWindow({ node, selectedNodePathList, onClose, onNavigate, onGoBack, canGoBack }: { node: AppNode, selectedNodePathList: { label: string }[], onClose: () => void, onNavigate: (id: string, e: React.MouseEvent) => void, onGoBack: (e: React.MouseEvent) => void, canGoBack: boolean }) {
  const [pos, setPos] = useState({ x: window.innerWidth - 320, y: window.innerHeight - 450 });
  const [isDragging, setIsDragging] = useState(false);
  const offset = useRef({ x: 0, y: 0 });

  const handlePointerDown = (e: React.PointerEvent) => {
    if ((e.target as HTMLElement).closest('.drag-handle')) {
      setIsDragging(true);
      offset.current = {
        x: e.clientX - pos.x,
        y: e.clientY - pos.y
      };
      e.currentTarget.setPointerCapture(e.pointerId);
    }
  };

  const handlePointerMove = (e: React.PointerEvent) => {
    if (isDragging) {
      setPos({
        x: e.clientX - offset.current.x,
        y: e.clientY - offset.current.y
      });
    }
  };

  const handlePointerUp = (e: React.PointerEvent) => {
    setIsDragging(false);
    e.currentTarget.releasePointerCapture(e.pointerId);
  };

  return (
    <div 
      className="absolute w-72 bg-white/95 dark:bg-slate-900/95 backdrop-blur shadow-xl border border-slate-200 dark:border-slate-800 rounded-lg overflow-hidden flex flex-col z-[100] transition-shadow duration-300"
      style={{ left: pos.x, top: pos.y, touchAction: 'none' }}
      onPointerDown={handlePointerDown}
      onPointerMove={handlePointerMove}
      onPointerUp={handlePointerUp}
      onPointerCancel={handlePointerUp}
    >
      <div className="bg-slate-100 dark:bg-slate-800/80 border-b border-slate-200 dark:border-slate-700/80 px-3 py-2 flex items-center justify-between cursor-move drag-handle">
        <div className="flex items-center gap-2 flex-1 overflow-hidden pr-2 pointer-events-none">
          {canGoBack && (
            <button
               onPointerDown={(e) => { e.stopPropagation(); onGoBack(e as any); }}
               className="p-0.5 -ml-1 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 hover:bg-slate-200 dark:hover:bg-slate-700/50 rounded transition-colors pointer-events-auto"
               title="Go Back"
            >
              <ChevronUp className="w-4 h-4 -rotate-90" />
            </button>
          )}
          <h3 className="text-sm font-semibold text-slate-800 dark:text-slate-100 flex-1 truncate">
            {node.data.label}
          </h3>
        </div>
        <button onPointerDown={(e) => { e.stopPropagation(); onClose(); }} className="text-slate-400 hover:text-slate-600 dark:hover:text-slate-300 transition-colors shrink-0 cursor-pointer">
          <X className="w-4 h-4" />
        </button>
      </div>
      <div className="p-3 overflow-y-auto max-h-60 text-xs flex flex-col gap-2">
        <div className="flex justify-between border-b border-slate-50 dark:border-slate-800/50 pb-1">
          <span className="font-medium text-slate-500 dark:text-slate-400">Type</span>
          <span className="text-slate-800 dark:text-slate-200 font-mono text-[10px] uppercase tracking-wide bg-slate-100 dark:bg-slate-800 px-1.5 py-0.5 rounded border border-slate-200 dark:border-slate-700">{node.data.type}</span>
        </div>

        {(() => {
          const isComplexElement = node.data.type === 'element' && ((node.data.details?.type && !node.data.details.type.startsWith('xs:') && !node.data.details.type.startsWith('xsd:')) || node.data.hasChildren);
          return node.data.details?.type ? (
            <div className="flex justify-between border-b border-slate-50 dark:border-slate-800/50 pb-1">
              <span className="font-medium text-slate-500 dark:text-slate-400">{isComplexElement ? 'Complex Type' : 'Data Type'}</span>
              <div className="flex items-center gap-1.5">
                  <span className="text-blue-700 dark:text-blue-400 font-mono">{node.data.details.type}</span>
                  {node.data.details.globalDefNodeId && (
                     <button
                       onClick={(e) => onNavigate(node.data.details!.globalDefNodeId, e)}
                       className="p-0.5 text-blue-500 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded transition-colors"
                       title="Go to Definition"
                     >
                       <TargetIcon className="w-3.5 h-3.5" />
                     </button>
                  )}
              </div>
            </div>
          ) : null;
        })()}
        
        {node.data.type !== 'schema' && (node.data.details?.minOccurs || node.data.details?.maxOccurs) && (
          <div className="flex justify-between border-b border-slate-50 dark:border-slate-800/50 pb-1">
            <span className="font-medium text-slate-500 dark:text-slate-400">Cardinality</span>
            <span className="text-slate-800 dark:text-slate-200 font-mono">
              [{node.data.details?.minOccurs || '1'}..{node.data.details?.maxOccurs || '1'}]
            </span>
          </div>
        )}

        {node.data.details?.base && (
          <div className="flex justify-between border-b border-slate-50 dark:border-slate-800/50 pb-1">
            <span className="font-medium text-slate-500 dark:text-slate-400">Base</span>
            <div className="flex items-center gap-1.5">
              <span className="text-slate-800 dark:text-slate-200 font-mono">{node.data.details?.base}</span>
              {node.data.details.globalDefNodeId && (
                 <button
                   onClick={(e) => onNavigate(node.data.details!.globalDefNodeId, e)}
                   className="p-0.5 text-blue-500 hover:text-blue-700 dark:hover:text-blue-300 hover:bg-blue-50 dark:hover:bg-blue-900/30 rounded transition-colors"
                   title="Go to Base Definition"
                 >
                   <TargetIcon className="w-3.5 h-3.5" />
                 </button>
              )}
            </div>
          </div>
        )}
        
        {node.data.details?.file && (
          <div className="flex justify-between border-b border-slate-50 dark:border-slate-800/50 pb-1">
            <span className="font-medium text-slate-500 dark:text-slate-400">File</span>
            <span className="text-slate-800 dark:text-slate-200 truncate pl-4" title={node.data.details?.file}>{node.data.details?.file}</span>
          </div>
        )}
        
        <div className="flex flex-col gap-1 mt-1">
          <span className="font-medium text-slate-500 dark:text-slate-400">Path</span>
          <div className="text-[10px] font-mono text-slate-500 dark:text-slate-400 bg-slate-50 dark:bg-slate-800 p-1.5 rounded border border-slate-100 dark:border-slate-700 break-all leading-tight">
            {selectedNodePathList.map(p => p.label).join(' / ')}
          </div>
        </div>
      </div>
    </div>
  );
}

const nodeTypes = {
  xsdNode: CustomNode,
};

export default function App() {
  const [fullNodes, setFullNodes] = useState<AppNode[]>([]);
  const [fullEdges, setFullEdges] = useState<Edge[]>([]);
  const [collapsedNodes, setCollapsedNodes] = useState<Set<string>>(new Set());
  const [searchQuery, setSearchQuery] = useState('');
  const [layoutTrigger, setLayoutTrigger] = useState(0);

  const [nodes, setNodes, onNodesChange] = useNodesState<AppNode>([]);
  const [edges, setEdges, onEdgesChange] = useEdgesState<Edge>([]);
  
  const [error, setError] = useState<string | null>(null);

  const [rfInstance, setRfInstance] = useState<any>(null);
  const [isSearchFocused, setIsSearchFocused] = useState(false);
  const [selectedNodeId, setSelectedNodeId] = useState<string | null>(null);
  const [autoZoom, setAutoZoom] = useState(false);
  const [zoomLevel, setZoomLevel] = useState(1.2);
  const [simplifiedView, setSimplifiedView] = useState(true);
  const [compactView, setCompactView] = useState(true);
  
  const [hSpacingLR, setHSpacingLR] = useState(65);
  const [vSpacingCompactLR, setVSpacingCompactLR] = useState(0);
  const [vSpacingNormalLR, setVSpacingNormalLR] = useState(60);
  
  const [hSpacingTB, setHSpacingTB] = useState(0);
  const [vSpacingCompactTB, setVSpacingCompactTB] = useState(90);
  const [vSpacingNormalTB, setVSpacingNormalTB] = useState(90);

  const [layoutDirection, setLayoutDirection] = useState<'LR' | 'TB'>('LR');
  const [autoRefreshLayout, setAutoRefreshLayout] = useState(true);
  const [isSettingsExpanded, setIsSettingsExpanded] = useState(false);
  const [isLegendExpanded, setIsLegendExpanded] = useState(true);
  const [showPropertiesWindow, setShowPropertiesWindow] = useState(false);
  const [expandComplexTypes, setExpandComplexTypes] = useState(true);
  const [isDarkMode, setIsDarkMode] = useState(false);
  
  const [navigationHistory, setNavigationHistory] = useState<string[]>([]);
  
  const hSpacing = layoutDirection === 'LR' ? hSpacingLR : hSpacingTB;
  const vSpacing = layoutDirection === 'LR' 
      ? (compactView ? vSpacingCompactLR : vSpacingNormalLR) 
      : (compactView ? vSpacingCompactTB : vSpacingNormalTB);
  
  const layoutStateRef = useRef({
      trigger: 0,
      simplified: false,
      compact: true,
      hSpacing: 65,
      vSpacing: 0,
      direction: 'LR',
      nodesCount: 0,
      hiddenHash: ''
  });

  const { parentMap, nodeMap, nodePaths } = useMemo(() => {
    const pMap: Record<string, string> = {};
    fullEdges.forEach(e => { pMap[e.target] = e.source; });

    const nMap: Record<string, AppNode> = {};
    fullNodes.forEach(n => { nMap[n.id] = n; });

    const paths: Record<string, string> = {};
    const getPath = (id: string): string => {
      if (paths[id]) return paths[id];
      const node = nMap[id];
      if (!node) return '';
      const parentId = pMap[id];
      let currentPath = node.data.label;
      if (parentId) {
        currentPath = getPath(parentId) + ' > ' + currentPath;
      }
      paths[id] = currentPath;
      return currentPath;
    };

    fullNodes.forEach(n => { getPath(n.id); });

    return { parentMap: pMap, nodeMap: nMap, nodePaths: paths };
  }, [fullNodes, fullEdges]);

  const selectedNodePathList = useMemo(() => {
    if (!selectedNodeId) return [];
    const pMap = parentMap;
    const nMap = nodeMap;
    const list: { id: string; label: string }[] = [];
    let currentId: string | undefined = selectedNodeId;
    const allowedTypes = new Set(['schema', 'element', 'complexType', 'simpleType', 'attribute', 'enumeration']);

    while (currentId && nMap[currentId]) {
      const node = nMap[currentId];
      let addToList = true;
      if (simplifiedView) {
        if (!allowedTypes.has(node.data.type)) addToList = false;
        if (node.data.type === 'complexType' && !node.data.details?.isNamed) addToList = false;
      }
      if (addToList) {
        list.unshift({ id: currentId, label: node.data.label });
      }
      currentId = pMap[currentId];
    }
    return list;
  }, [selectedNodeId, parentMap, nodeMap, simplifiedView]);

  const lowerSearch = searchQuery.trim().toLowerCase();
  
  const searchResults = useMemo(() => {
    if (!lowerSearch) return [];
    
    let pool = fullNodes;
    if (simplifiedView) {
      const allowedTypes = new Set(['schema', 'element', 'complexType', 'simpleType', 'attribute', 'enumeration']);
      pool = fullNodes.filter(n => {
          if (!allowedTypes.has(n.data.type)) return false;
          if (n.data.type === 'complexType' && !n.data.details?.isNamed) return false;
          return true;
      });
    }

    return pool.filter(n => 
      n.data.label.toLowerCase().includes(lowerSearch) || 
      n.data.type?.toLowerCase().includes(lowerSearch)
    );
  }, [fullNodes, lowerSearch, simplifiedView]);

  const matchedNodeIds = useMemo(() => new Set(searchResults.map(n => n.id)), [searchResults]);
  
  const [filesMap, setFilesMap] = useState<Record<string, string>>({});
  const [rootFile, setRootFile] = useState<string | null>(null);
  const [isSelectingRoot, setIsSelectingRoot] = useState(false);

  const handleNodeClick = useCallback((_: React.MouseEvent, node: AppNode) => {
    setSelectedNodeId(node.id);
    setNavigationHistory([]); 
  }, []);

  const handleNavigateToNode = useCallback((id: string, e: React.MouseEvent) => {
    e.stopPropagation();
    if (selectedNodeId) {
       setNavigationHistory(prev => [...prev, selectedNodeId]);
    }
    setSelectedNodeId(id);
    
    if (rfInstance) {
       const targetNode = rfInstance.getNode(id);
       if (targetNode) {
          rfInstance.setCenter(targetNode.position.x, targetNode.position.y, { zoom: rfInstance.getZoom(), duration: 800 });
       }
    }
  }, [selectedNodeId, rfInstance]);

  const handleNavigateBack = useCallback((e: React.MouseEvent) => {
     e.stopPropagation();
     setNavigationHistory(prev => {
        const next = [...prev];
        const lastId = next.pop();
        if (lastId) {
             setSelectedNodeId(lastId);
             if (rfInstance) {
                 const targetNode = rfInstance.getNode(lastId);
                 if (targetNode) {
                    rfInstance.setCenter(targetNode.position.x, targetNode.position.y, { zoom: rfInstance.getZoom(), duration: 800 });
                 }
             }
        }
        return next;
     });
  }, [rfInstance]);

  const toggleNode = useCallback((id: string) => {
    setCollapsedNodes(prev => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }, []);

  const handleParse = useCallback((files: Record<string, string>, root: string, expand: boolean) => {
    try {
      const { nodes: initialNodes, edges: initialEdges } = parseXSD(files, root, expand);
      setFullNodes(initialNodes);
      setFullEdges(initialEdges);
      setCollapsedNodes(new Set());
      setSearchQuery('');
      setSelectedNodeId(initialNodes[0]?.id || null);
      setError(null);
    } catch (err: any) {
      setError(err.message || 'Failed to parse XSD files.');
    }
  }, []);

  const onFilesDrop = useCallback((droppedFiles: { name: string; content: string }[]) => {
    setError(null);
    const map: Record<string, string> = {};
    droppedFiles.forEach(f => map[f.name] = f.content);
    setFilesMap(map);

    if (droppedFiles.length === 1) {
      setRootFile(droppedFiles[0].name);
      handleParse(map, droppedFiles[0].name, expandComplexTypes);
    } else if (droppedFiles.length > 1) {
      // Find files that are not included/imported by others to suggest as roots
      // For simplicity, just prompt user
      setRootFile(null);
      setIsSelectingRoot(true);
    }
  }, [handleParse, expandComplexTypes]);

  const selectRootAndParse = (name: string) => {
    setRootFile(name);
    setIsSelectingRoot(false);
    handleParse(filesMap, name, expandComplexTypes);
  };

  useEffect(() => {
    if (rootFile && Object.keys(filesMap).length > 0) {
      handleParse(filesMap, rootFile, expandComplexTypes);
    }
  }, [expandComplexTypes]);

  const handleReset = () => {
    setFullNodes([]);
    setFullEdges([]);
    setCollapsedNodes(new Set());
    setFilesMap({});
    setRootFile(null);
    setIsSelectingRoot(false);
    setError(null);
    setSearchQuery('');
    setSelectedNodeId(null);
  };

  const getDescendants = useCallback((nodeId: string): string[] => {
    const childrenMap: Record<string, string[]> = {};
    fullEdges.forEach(e => {
        if (!childrenMap[e.source]) childrenMap[e.source] = [];
        childrenMap[e.source].push(e.target);
    });

    const descendants: string[] = [];
    const stack = [nodeId];
    while (stack.length > 0) {
        const curr = stack.pop()!;
        const children = childrenMap[curr] || [];
        for (const c of children) {
            descendants.push(c);
            stack.push(c);
        }
    }
    return descendants;
  }, [fullEdges]);

  const foldSelected = () => {
    if (!selectedNodeId) return;
    const descendants = getDescendants(selectedNodeId);
    const parentIds = new Set(fullEdges.map(e => e.source));
    
    setCollapsedNodes(prev => {
        const next = new Set(prev);
        // Fold the selected node itself if it is a parent
        if (parentIds.has(selectedNodeId)) next.add(selectedNodeId);
        // Fold all descendant parents
        descendants.forEach(d => {
            if (parentIds.has(d)) next.add(d);
        });
        return next;
    });
  };

  const unfoldSelected = () => {
    if (!selectedNodeId) return;
    const descendants = getDescendants(selectedNodeId);
    
    setCollapsedNodes(prev => {
        const next = new Set(prev);
        // Unfold selected node
        next.delete(selectedNodeId);
        // Unfold all descendants
        descendants.forEach(d => next.delete(d));
        return next;
    });
  };

  const foldAll = () => {
    const parentIds = new Set(fullEdges.map(e => e.source));
    setCollapsedNodes(parentIds);
  };

  const unfoldAll = () => {
    setCollapsedNodes(new Set());
  };


  const recalculateLayout = () => {
    setLayoutTrigger(t => t + 1);
    if (rfInstance) {
      setTimeout(() => {
        rfInstance.fitView({ padding: 0.2, duration: 800 });
      }, 50);
    }
  };

  // Derive visible nodes based on active collapse state and search query
  useEffect(() => {
    if (fullNodes.length === 0) return;

    let processedNodes = fullNodes;
    let processedEdges = fullEdges;

    if (simplifiedView) {
      const allowedTypes = new Set(['schema', 'element', 'complexType', 'simpleType', 'attribute', 'enumeration']);
      const skippedNodes = new Set(fullNodes.filter(n => {
          if (!allowedTypes.has(n.data.type)) return true;
          if (n.data.type === 'complexType' && !n.data.details?.isNamed) return true;
          return false;
      }).map(n => n.id));
      
      const tempParentMap = new Map<string, string>();
      fullEdges.forEach(e => tempParentMap.set(e.target, e.source));
      
      const getActiveParent = (id: string): string | undefined => {
        let curr = tempParentMap.get(id);
        while (curr && skippedNodes.has(curr)) {
          curr = tempParentMap.get(curr);
        }
        return curr;
      };

      const newEdges: Edge[] = [];
      fullNodes.forEach(n => {
        if (!skippedNodes.has(n.id)) {
          const activeParent = getActiveParent(n.id);
          if (activeParent) {
            newEdges.push({
              id: `e-${activeParent}-${n.id}`,
              source: activeParent,
              target: n.id,
              type: 'default',
              animated: false
            });
          }
        }
      });

      processedNodes = fullNodes.filter(n => !skippedNodes.has(n.id));
      processedEdges = newEdges;
    }

    // 1. Build local Parent Map for hierarchy traversal
    const localParentMap: Record<string, string> = {};
    processedEdges.forEach(e => { localParentMap[e.target] = e.source; });
    const processedParentIds = new Set(processedEdges.map(e => e.source));

    let activeCollapsed = new Set(collapsedNodes);
    
    const targetNodesToUncollapse = selectedNodeId ? [selectedNodeId] : (lowerSearch ? Array.from(matchedNodeIds) : []);

    if (targetNodesToUncollapse.length > 0) {
      let changed = false;
      targetNodesToUncollapse.forEach(id => {
         let curr = localParentMap[id];
         while (curr) {
            if (activeCollapsed.has(curr)) {
               activeCollapsed.delete(curr);
               changed = true;
            }
            curr = localParentMap[curr];
         }
      });
      if (changed) setCollapsedNodes(activeCollapsed);
    }

    const hiddenNodes = new Set<string>();
    processedNodes.forEach(node => {
      let curr = localParentMap[node.id];
      while (curr) {
        if (activeCollapsed.has(curr)) {
          hiddenNodes.add(node.id);
          break;
        }
        curr = localParentMap[curr];
      }
    });

    const currentHiddenHash = Array.from(hiddenNodes).sort().join(',');

    const needsLayout = 
         layoutStateRef.current.trigger !== layoutTrigger || 
         layoutStateRef.current.simplified !== simplifiedView || 
         layoutStateRef.current.compact !== compactView || 
         layoutStateRef.current.hSpacing !== hSpacing || 
         layoutStateRef.current.vSpacing !== vSpacing || 
         layoutStateRef.current.direction !== layoutDirection ||
         layoutStateRef.current.nodesCount !== fullNodes.length ||
         (autoRefreshLayout && layoutStateRef.current.hiddenHash !== currentHiddenHash);

    let baseNodes = processedNodes;
    let baseEdges = processedEdges;

    if (needsLayout) {
        const visibleNodes = processedNodes.filter(n => !hiddenNodes.has(n.id));
        const visibleEdges = processedEdges.filter(e => !hiddenNodes.has(e.source) && !hiddenNodes.has(e.target));
        
        const { nodes: lNodes, edges: lEdges } = getLayoutedElements(visibleNodes, visibleEdges, layoutDirection, compactView, hSpacing, vSpacing);
        
        const lNodesMap = new Map(lNodes.map(n => [n.id, n]));
        baseNodes = processedNodes.map(n => {
             const layouted = lNodesMap.get(n.id);
             return layouted ? layouted : n;
        });
        baseEdges = processedEdges;

        layoutStateRef.current = {
            trigger: layoutTrigger,
            simplified: simplifiedView,
            compact: compactView,
            hSpacing: hSpacing,
            vSpacing: vSpacing,
            direction: layoutDirection,
            nodesCount: fullNodes.length,
            hiddenHash: currentHiddenHash
        };
        
        const finalNodes = baseNodes.map(n => ({
            ...n,
            hidden: hiddenNodes.has(n.id),
            data: {
              ...n.data,
              isCollapsed: activeCollapsed.has(n.id),
              isHighlighted: selectedNodeId ? n.id === selectedNodeId : matchedNodeIds.has(n.id),
              hasChildren: processedParentIds.has(n.id),
              onToggle: toggleNode,
              isCompact: compactView,
              direction: layoutDirection
            }
        }));

        const finalEdges = baseEdges.map(e => ({
            ...e,
            hidden: hiddenNodes.has(e.source) || hiddenNodes.has(e.target),
            style: { strokeWidth: 2, stroke: '#94a3b8' }
        }));

        setNodes(finalNodes);
        setEdges(finalEdges);
    } else {
        setNodes(currentNodes => {
            return currentNodes.map(cn => {
                const isHidden = hiddenNodes.has(cn.id);
                return {
                    ...cn,
                    hidden: isHidden,
                    data: {
                        ...cn.data,
                        isCollapsed: activeCollapsed.has(cn.id),
                        isHighlighted: selectedNodeId ? cn.id === selectedNodeId : matchedNodeIds.has(cn.id),
                        hasChildren: processedParentIds.has(cn.id),
                        onToggle: toggleNode,
                        isCompact: compactView,
                        direction: layoutDirection
                    }
                };
            });
        });

        setEdges(currentEdges => {
            return currentEdges.map(ce => ({
                ...ce,
                hidden: hiddenNodes.has(ce.source) || hiddenNodes.has(ce.target),
                style: { strokeWidth: 2, stroke: '#94a3b8' }
            }));
        });
    }

    if (selectedNodeId && rfInstance && autoZoom) {
      setTimeout(() => {
        setNodes(currentNodes => {
          const targetNode = currentNodes.find(n => n.id === selectedNodeId);
          if (targetNode) {
            rfInstance.setCenter(targetNode.position.x + 100, targetNode.position.y + 40, { zoom: zoomLevel, duration: 800 });
          }
          return currentNodes;
        });
      }, 50);
    }
  }, [fullNodes, fullEdges, collapsedNodes, searchQuery, selectedNodeId, toggleNode, matchedNodeIds, rfInstance, setNodes, setEdges, layoutTrigger, autoZoom, zoomLevel, simplifiedView, compactView, hSpacing, vSpacing, layoutDirection, autoRefreshLayout]);

  const hasContent = fullNodes.length > 0;

  return (
    <div className={`flex flex-col w-full h-screen relative font-sans transition-colors duration-200 ${isDarkMode ? 'dark bg-slate-900 text-slate-100' : 'bg-slate-50 text-slate-900'}`}>
      {/* Header */}
      <header className="flex-none bg-white dark:bg-slate-900 border-b border-slate-200 dark:border-slate-800 px-6 py-4 flex items-center justify-between shadow-sm z-20 w-full transition-colors duration-200">
        <div className="flex items-center gap-3">
          <div className="bg-blue-600 p-2 rounded-lg shadow-sm">
            <FileCode2 className="w-5 h-5 text-white" />
          </div>
          <div className="min-w-0 pr-4">
            <h1 className="text-xl font-semibold tracking-tight whitespace-nowrap">XSD Visualizer</h1>
            {rootFile && (
              <p className="text-xs text-slate-500 font-medium truncate">Viewing: {rootFile}</p>
            )}
          </div>
        </div>
        
        <div className="flex items-center gap-2 sm:gap-4 shrink-0">
          <button
            onClick={() => setIsDarkMode(!isDarkMode)}
            title="Toggle Night Mode"
            className="p-1 px-1.5 text-slate-500 hover:text-slate-800 dark:hover:text-slate-200 dark:text-slate-400 bg-slate-100 dark:bg-slate-800 hover:bg-slate-200 dark:hover:bg-slate-700 rounded-md transition-colors"
          >
            {isDarkMode ? <Sun className="w-5 h-5" /> : <Moon className="w-5 h-5" />}
          </button>
          
          {hasContent && (
            <>
              <div className="relative">
              <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
              <input 
                type="text" 
                placeholder="Search nodes..." 
                value={searchQuery}
                onChange={(e) => {
                  setSearchQuery(e.target.value);
                  setSelectedNodeId(null);
                }}
                onFocus={() => setIsSearchFocused(true)}
                onBlur={() => setTimeout(() => setIsSearchFocused(false), 200)}
                className="pl-9 pr-4 py-1.5 bg-slate-100 border-transparent focus:bg-white focus:border-blue-500 focus:ring-2 focus:ring-blue-200 rounded-lg text-sm w-48 sm:w-64 transition-all"
              />
              {isSearchFocused && searchResults.length > 0 && (
                <div className="absolute top-full left-0 mt-2 w-72 sm:w-96 max-h-[270px] overflow-y-auto bg-white border border-slate-200 shadow-xl rounded-lg py-2 z-[100]">
                  {searchResults.map(node => (
                    <button 
                       key={node.id} 
                       onMouseDown={(e) => {
                         e.preventDefault(); // Prevent input from losing focus immediately just in case
                         setIsSearchFocused(false);
                         setSelectedNodeId(node.id);
                       }}
                       className="w-full text-left px-4 py-2 hover:bg-slate-50 border-b border-slate-100 last:border-0"
                    >
                      <div className="font-medium text-sm text-slate-800">{node.data.label}</div>
                      <div className="text-xs text-slate-500 truncate mt-0.5" title={nodePaths[node.id]}>{nodePaths[node.id]}</div>
                    </button>
                  ))}
                </div>
              )}
            </div>

            <div className="h-6 w-px bg-slate-200 mx-1 hidden sm:block"></div>

            <button
              onClick={recalculateLayout}
              title="Recalculate Layout"
              className="flex items-center gap-1.5 p-1.5 px-3 bg-blue-50 text-blue-700 hover:bg-blue-100 rounded-md transition-colors font-medium text-sm"
            >
              <Wand2 className="w-4 h-4" />
              <span className="hidden sm:inline">Refresh Layout</span>
            </button>
            {selectedNodeId && (
              <div className="flex items-center bg-indigo-50 border border-indigo-100 rounded-md p-0.5 hidden sm:flex">
                <button
                  onClick={foldSelected}
                  title="Fold Selected Subtree"
                  className="p-1.5 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-100 rounded transition-colors"
                >
                  <FoldVertical className="w-5 h-5" />
                </button>
                <button
                  onClick={unfoldSelected}
                  title="Unfold Selected Subtree"
                  className="p-1.5 text-indigo-600 hover:text-indigo-800 hover:bg-indigo-100 rounded transition-colors"
                >
                  <UnfoldVertical className="w-5 h-5" />
                </button>
              </div>
            )}

            <div className="flex items-center bg-slate-100 rounded-md p-0.5">
              <button
                onClick={foldAll}
                title="Fold All (Global)"
                className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded transition-colors"
              >
                <ChevronsDownUp className="w-5 h-5" />
              </button>
              <button
                onClick={unfoldAll}
                title="Unfold All (Global)"
                className="p-1.5 text-slate-500 hover:text-slate-800 hover:bg-slate-200 rounded transition-colors"
              >
                <ChevronsUpDown className="w-5 h-5" />
              </button>
            </div>

            <button
              onClick={handleReset}
              className="ml-2 flex items-center gap-2 px-3 py-1.5 text-sm font-medium text-slate-600 bg-slate-100 hover:bg-slate-200 rounded-md transition-colors"
            >
              <RefreshCw className="w-4 h-4" />
              <span className="hidden sm:inline">Upload New</span>
            </button>
            </>
          )}
        </div>
      </header>

      {/* Breadcrumb Navigation */}
      {hasContent && selectedNodeId && (
        <div className="flex-none bg-slate-50 border-b border-slate-200 px-6 py-2 flex items-center overflow-x-auto whitespace-nowrap text-xs text-slate-500 font-medium z-0">
          {selectedNodePathList.map((item, index) => (
            <React.Fragment key={item.id}>
              {index > 0 && <span className="mx-2 text-slate-300">/</span>}
              <button
                onClick={() => setSelectedNodeId(item.id)}
                className={`hover:text-blue-600 hover:underline transition-colors ${
                  index === selectedNodePathList.length - 1 ? 'text-slate-800' : ''
                }`}
              >
                {item.label}
              </button>
            </React.Fragment>
          ))}
        </div>
      )}

      {/* Main Content Area */}
      <main className="flex-1 w-full h-full relative overflow-hidden">
        {!hasContent && !isSelectingRoot ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 pb-20 overflow-y-auto">
            <UploadDropzone onFilesDrop={onFilesDrop} />
            
            {error && (
              <div className="mt-6 flex items-start gap-3 p-4 bg-red-50 dark:bg-red-900/20 text-red-700 dark:text-red-400 rounded-lg max-w-2xl border border-red-200 dark:border-red-900/50">
                <Info className="w-5 h-5 flex-shrink-0 mt-0.5" />
                <p className="text-sm font-medium whitespace-pre-wrap word-break">{error}</p>
              </div>
            )}
            
            <div className="mt-12 max-w-lg text-center opacity-60">
              <p className="text-sm">
                Parsing and rendering happen entirely in your browser. 
                No data is sent to any server. Multi-file folders are supported for xs:include and xs:import dependencies.
              </p>
            </div>
          </div>
        ) : isSelectingRoot ? (
          <div className="absolute inset-0 flex flex-col items-center justify-center p-6 bg-slate-50/80 dark:bg-slate-900/80 backdrop-blur-sm z-20">
             <div className="bg-white dark:bg-slate-900 p-6 rounded-xl shadow-xl w-full max-w-lg border border-slate-200 dark:border-slate-800">
                <h2 className="text-xl font-bold mb-2">Select Root Schema</h2>
                <p className="text-sm text-slate-500 dark:text-slate-400 mb-6">
                  You uploaded multiple files. Which one is the main starting point?
                </p>
                <div className="space-y-2 max-h-96 overflow-y-auto pr-2">
                  {Object.keys(filesMap).filter(name => name.endsWith('.xsd') || name.endsWith('.xml')).map(name => (
                    <button 
                      key={name}
                      onClick={() => selectRootAndParse(name)}
                      className="w-full text-left px-4 py-3 border border-slate-200 dark:border-slate-700 rounded-lg hover:border-blue-500 dark:hover:border-blue-500 hover:bg-blue-50 dark:hover:bg-blue-900/20 flex items-center justify-between group transition-colors"
                    >
                      <span className="font-medium text-slate-800 dark:text-slate-200 truncate">{name}</span>
                      <Play className="w-4 h-4 text-blue-500 dark:text-blue-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                    </button>
                  ))}
                </div>
                <button 
                  onClick={handleReset}
                  className="mt-6 text-sm text-slate-500 dark:text-slate-400 hover:text-slate-800 dark:hover:text-slate-200"
                >
                  Cancel
               </button>
             </div>
          </div>
        ) : (
          <ReactFlow
            nodes={nodes}
            edges={edges}
            onNodesChange={onNodesChange}
            onEdgesChange={onEdgesChange}
            onNodeClick={handleNodeClick}
            nodeTypes={nodeTypes}
            onInit={setRfInstance}
            colorMode={isDarkMode ? 'dark' : 'light'}
            fitView
            minZoom={0.1}
            maxZoom={2}
            className={`transition-colors duration-200 ${isDarkMode ? 'bg-slate-900' : 'bg-slate-50'}`}
          >
            <Background color={isDarkMode ? '#334155' : '#cbd5e1'} gap={16} size={1} />
            <Controls className="bg-white dark:bg-slate-800 border-slate-200 dark:border-slate-700 shadow-sm rounded-lg overflow-hidden" />
            
            <MiniMap 
              nodeColor={(n) => {
                const data = n.data as any; // Using any or importing XsdNodeData
                if (data?.type === 'schema') return '#bfdbfe'; // blue-200
                if (data?.type === 'element') {
                   const isComplexElement = (data?.details?.type && !data.details.type.startsWith('xs:') && !data.details.type.startsWith('xsd:')) || data?.hasChildren;
                   if (isComplexElement) return '#6ee7b7'; // emerald-300
                   return '#bbf7d0'; // green-200
                }
                if (data?.type === 'complexType' || data?.type === 'simpleType') return '#fde68a'; // amber-200
                if (data?.type === 'sequence' || data?.type === 'choice') return '#e9d5ff'; // purple-200
                return '#cbd5e1'; // slate-300
              }} 
              maskColor="rgba(248, 250, 252, 0.7)"
              className="border border-slate-200 shadow-sm rounded-lg"
            />
            
            <Panel position="top-left" className="bg-white/90 dark:bg-slate-900/90 backdrop-blur shadow-sm border border-slate-200 dark:border-slate-800 rounded-lg flex flex-col z-50 transition-all duration-200 overflow-hidden w-64 mt-2 ml-2">
               <button 
                 onClick={() => setIsSettingsExpanded(!isSettingsExpanded)}
                 className="flex items-center justify-between w-full p-3 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
               >
                 <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100">
                   <Settings2 className="w-4 h-4 text-blue-600 dark:text-blue-400" />
                   <h3 className="text-xs font-semibold uppercase tracking-wider">
                       Settings
                   </h3>
                 </div>
                 {isSettingsExpanded ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronUp className="w-4 h-4 text-slate-500" />}
               </button>

               {isSettingsExpanded && (
                 <div className="p-3 pt-0 flex flex-col gap-3">
                   <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
                     <h4 className="text-[10px] font-semibold text-slate-500 dark:text-slate-400 uppercase tracking-wider mb-2">View</h4>
                     <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer mb-2">
                       <input 
                         type="checkbox" 
                         checked={simplifiedView} 
                         onChange={e => setSimplifiedView(e.target.checked)} 
                         className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 dark:bg-slate-800" 
                       />
                       Simplified View (Elements Only)
                     </label>
                     <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer mb-2">
                       <input 
                         type="checkbox" 
                         checked={compactView} 
                         onChange={e => setCompactView(e.target.checked)} 
                         className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 dark:bg-slate-800" 
                       />
                       Compact View (Hide Details)
                     </label>
                     <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer mb-2">
                       <input 
                         type="checkbox" 
                         checked={showPropertiesWindow} 
                         onChange={e => setShowPropertiesWindow(e.target.checked)} 
                         className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 dark:bg-slate-800" 
                       />
                       Show Properties Window
                     </label>
                     <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer mb-2">
                       <input 
                         type="checkbox" 
                         checked={expandComplexTypes} 
                         onChange={e => setExpandComplexTypes(e.target.checked)} 
                         className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 dark:bg-slate-800" 
                       />
                       Expand Complex Types
                     </label>
                     <label className="flex items-center gap-2 text-sm text-slate-700 dark:text-slate-300 cursor-pointer mb-2">
                       <input 
                         type="checkbox" 
                         checked={autoRefreshLayout} 
                         onChange={e => setAutoRefreshLayout(e.target.checked)} 
                         className="rounded border-slate-300 dark:border-slate-600 text-blue-600 focus:ring-blue-500 dark:bg-slate-800" 
                       />
                       Auto-Refresh Layout
                     </label>
                     <div className="flex flex-col gap-2 mt-3 pt-3 border-t border-slate-100 dark:border-slate-800">
                       <div className="flex items-center justify-between text-xs text-slate-600 dark:text-slate-400 font-medium mb-1">
                         <span>Horizontal Spacing</span>
                         <span>{hSpacing}</span>
                       </div>
                       <input
                         type="range"
                         min="0"
                         max="300"
                         step="5"
                         value={hSpacing}
                         onChange={(e) => {
                           const val = Number(e.target.value);
                           if (layoutDirection === 'LR') setHSpacingLR(val);
                           else setHSpacingTB(val);
                         }}
                         className="w-full accent-blue-600"
                       />
                     </div>
                     <div className="flex flex-col gap-2 mt-2">
                       <div className="flex items-center justify-between text-xs text-slate-600 font-medium mb-1">
                         <span>Vertical Spacing</span>
                         <span>{vSpacing}</span>
                       </div>
                       <input
                         type="range"
                         min="0"
                         max="200"
                         step="5"
                         value={vSpacing}
                         onChange={(e) => {
                           const val = Number(e.target.value);
                           if (layoutDirection === 'LR') {
                             if (compactView) setVSpacingCompactLR(val);
                             else setVSpacingNormalLR(val);
                           } else {
                             if (compactView) setVSpacingCompactTB(val);
                             else setVSpacingNormalTB(val);
                           }
                         }}
                         className="w-full accent-blue-600"
                       />
                     </div>
                     <div className="flex flex-col gap-1 mx-0 mt-3 pt-3 border-t border-slate-100">
                       <span className="text-xs text-slate-600 font-medium mb-2">Layout Direction</span>
                       <div className="flex bg-slate-50 border border-slate-200 rounded-lg p-0.5">
                         <button
                           onClick={() => setLayoutDirection('LR')}
                           className={`flex-1 py-1 px-2 text-xs font-medium rounded-md transition-colors ${layoutDirection === 'LR' ? 'bg-white text-blue-700 shadow-sm border border-slate-200/60' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'}`}
                         >
                           Left to Right
                         </button>
                         <button
                           onClick={() => setLayoutDirection('TB')}
                           className={`flex-1 py-1 px-2 text-xs font-medium rounded-md transition-colors ${layoutDirection === 'TB' ? 'bg-white text-blue-700 shadow-sm border border-slate-200/60' : 'text-slate-500 hover:text-slate-700 hover:bg-slate-100'}`}
                         >
                           Top to Bottom
                         </button>
                       </div>
                     </div>
                   </div>

                   <div className="pt-2 border-t border-slate-100">
                     <h4 className="text-[10px] font-semibold text-slate-500 uppercase tracking-wider mb-2">Zoom</h4>
                     <label className="flex items-center gap-2 text-sm text-slate-700 cursor-pointer">
                       <input 
                         type="checkbox" 
                         checked={autoZoom} 
                         onChange={e => setAutoZoom(e.target.checked)} 
                         className="rounded border-slate-300 text-blue-600 focus:ring-blue-500" 
                       />
                       Auto-zoom to selection
                     </label>
                     {autoZoom && (
                       <div className="flex flex-col gap-2 mt-2">
                         <div className="flex items-center justify-between text-xs text-slate-500 font-medium">
                           <span>Focus Zoom Level</span>
                           <span>{zoomLevel.toFixed(1)}x</span>
                         </div>
                         <div className="flex items-center gap-2">
                           <button 
                             onClick={() => setZoomLevel(z => Math.max(0.5, z - 0.1))} 
                             className="p-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                           >
                              <Minus className="w-3.5 h-3.5" />
                           </button>
                           <input 
                             type="range" 
                             min="0.5" 
                             max="2" 
                             step="0.1" 
                             value={zoomLevel} 
                             onChange={e => setZoomLevel(parseFloat(e.target.value))} 
                             className="flex-1 w-full" 
                           />
                           <button 
                             onClick={() => setZoomLevel(z => Math.min(2, z + 0.1))} 
                             className="p-1 rounded-md bg-slate-100 hover:bg-slate-200 text-slate-600 transition-colors"
                           >
                              <Plus className="w-3.5 h-3.5" />
                           </button>
                         </div>
                       </div>
                     )}
                   </div>
                 </div>
               )}
            </Panel>

            <Panel position="top-right" className="flex flex-col items-end gap-2 z-50 transition-all duration-200 mt-2 mr-2">
              <DownloadButton />
              <div className="bg-white/90 dark:bg-slate-900/90 backdrop-blur shadow-sm border border-slate-200 dark:border-slate-800 rounded-lg flex flex-col overflow-hidden w-48">
                <button 
                  onClick={() => setIsLegendExpanded(!isLegendExpanded)}
                  className="flex items-center justify-between w-full p-2.5 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
                >
                  <div className="flex items-center gap-2 text-slate-800 dark:text-slate-100">
                    <List className="w-4 h-4 text-slate-600 dark:text-slate-400" />
                    <h3 className="text-xs font-semibold uppercase tracking-wider">Legend</h3>
                  </div>
                  {isLegendExpanded ? <ChevronDown className="w-4 h-4 text-slate-500" /> : <ChevronUp className="w-4 h-4 text-slate-500" />}
                </button>
                {isLegendExpanded && (
                  <div className="p-2.5 pt-2 flex flex-col gap-2 border-t border-slate-100 dark:border-slate-800 bg-white dark:bg-slate-900">
                    <div className="flex items-center gap-2 text-xs">
                      <div className="flex items-center justify-center w-6 h-6 rounded bg-blue-100 dark:bg-blue-900/50 text-blue-800 dark:text-blue-300 border border-blue-200 dark:border-blue-800"><Boxes className="w-3.5 h-3.5"/></div>
                      <span className="text-slate-600 dark:text-slate-400 font-medium">Schema (SCH)</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <div className="flex items-center justify-center w-6 h-6 rounded bg-green-50 dark:bg-green-900/40 text-green-700 dark:text-green-400 border border-green-200 dark:border-green-800/60"><Component className="w-3.5 h-3.5"/></div>
                      <span className="text-slate-600 dark:text-slate-400 font-medium">Element (E)</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <div className="flex items-center justify-center w-6 h-6 rounded bg-emerald-200 dark:bg-emerald-900/50 text-emerald-900 dark:text-emerald-300 border border-emerald-300 dark:border-emerald-800"><KeySquare className="w-3.5 h-3.5"/></div>
                      <span className="text-slate-600 dark:text-slate-400 font-medium">Complex Element (CE)</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <div className="flex items-center justify-center w-6 h-6 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"><KeySquare className="w-3.5 h-3.5"/></div>
                      <span className="text-slate-600 dark:text-slate-400 font-medium">Complex Type (CT)</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <div className="flex items-center justify-center w-6 h-6 rounded bg-amber-100 dark:bg-amber-900/50 text-amber-800 dark:text-amber-300 border border-amber-200 dark:border-amber-800"><TypeIcon className="w-3.5 h-3.5"/></div>
                      <span className="text-slate-600 dark:text-slate-400 font-medium">Simple Type (ST)</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <div className="flex items-center justify-center w-6 h-6 rounded bg-purple-100 dark:bg-purple-900/50 text-purple-800 dark:text-purple-300 border border-purple-200 dark:border-purple-800"><ListTree className="w-3.5 h-3.5"/></div>
                      <span className="text-slate-600 dark:text-slate-400 font-medium">Sequence (SEQ) / Choice (CHO)</span>
                    </div>
                    <div className="flex items-center gap-2 text-xs">
                      <div className="flex items-center justify-center w-6 h-6 rounded bg-slate-100 dark:bg-slate-800 text-slate-700 dark:text-slate-300 border border-slate-200 dark:border-slate-700"><KeySquare className="w-3.5 h-3.5"/></div>
                      <span className="text-slate-600 dark:text-slate-400 font-medium">Attribute (ATTR)</span>
                    </div>
                  </div>
                )}
              </div>
            </Panel>
          </ReactFlow>
        )}
        
        {hasContent && showPropertiesWindow && selectedNodeId && nodeMap[selectedNodeId] && (
          <DraggablePropertiesWindow 
            node={nodeMap[selectedNodeId]}
            selectedNodePathList={selectedNodePathList}
            onClose={() => setShowPropertiesWindow(false)}
            onNavigate={handleNavigateToNode}
            onGoBack={handleNavigateBack}
            canGoBack={navigationHistory.length > 0}
          />
        )}
      </main>
    </div>
  );
}
