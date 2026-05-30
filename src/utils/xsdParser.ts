import { AppNode } from '../types';
import { Edge } from '@xyflow/react';

export function parseXSD(files: Record<string, string>, rootFileName: string, expandComplexTypes: boolean = false) {
  const nodes: AppNode[] = [];
  const edges: Edge[] = [];
  let idCounter = 1;

  function generateId() {
    return `node-${idCounter++}`;
  }

  const parsedDocs: Record<string, Document> = {};
  const parser = new DOMParser();

  for (const [name, content] of Object.entries(files)) {
    const doc = parser.parseFromString(content, 'application/xml');
    const parseError = doc.querySelector('parsererror');
    if (parseError) {
      throw new Error(`Invalid XML/XSD in file ${name}: ` + parseError.textContent);
    }
    parsedDocs[name] = doc;
  }

  if (!parsedDocs[rootFileName]) {
      throw new Error(`Root file ${rootFileName} not found.`);
  }

  // Find prefix for 'http://www.w3.org/2001/XMLSchema' broadly
  const unprefix = (tagName: string) => {
      const idx = tagName.indexOf(':');
      if (idx !== -1) return tagName.substring(idx + 1);
      return tagName;
  }
  
  const globalTypes = new Map<string, { docFileName: string, element: Element }>();
  for (const [docName, doc] of Object.entries(parsedDocs)) {
      const root = doc.documentElement;
      if (root) {
          for (let i = 0; i < root.children.length; i++) {
              const child = root.children[i];
              const tag = unprefix(child.tagName);
              if ((tag === 'complexType' || tag === 'simpleType' || tag === 'group' || tag === 'attributeGroup' || tag === 'element') && child.hasAttribute('name')) {
                  globalTypes.set(child.getAttribute('name')!, { docFileName: docName, element: child });
              }
          }
      }
  }

  const rootId = generateId();
  const rootSchemaNode = parsedDocs[rootFileName].documentElement;

  nodes.push({
    id: rootId,
    position: { x: 0, y: 0 },
    data: { label: rootFileName, type: 'schema', details: { tag: rootSchemaNode?.tagName } },
    type: 'xsdNode'
  });

  const processedIncludes = new Set<string>();

  function traverse(docFileName: string, node: Element, parentId: string, visitStack: Set<string> = new Set()) {
    const children = node.children;
    for (let i = 0; i < children.length; i++) {
        const child = children[i];
        const rawTag = child.tagName;
        const tag = unprefix(rawTag);
        
        let label = tag;
        let typeInfo: string | undefined;

        let expansionTarget: string | undefined;

        if (tag === 'include' || tag === 'import') {
            const locationPath = child.getAttribute('schemaLocation');
            if (locationPath) {
                const location = locationPath.split('/').pop()!;
                if (files[location] && !processedIncludes.has(location)) {
                    processedIncludes.add(location);
                    const includeDoc = parsedDocs[location];
                    if (includeDoc && includeDoc.documentElement) {
                         traverse(location, includeDoc.documentElement, parentId, visitStack);
                    }
                }
            }
            continue; // don't render include node itself
        }

        const details: Record<string, string> = {
            tag: rawTag
        };

        if (child.hasAttribute('name')) {
            label = child.getAttribute('name')!;
            details.isNamed = 'true';
        } else if (tag === 'enumeration' && child.hasAttribute('value')) {
            label = `enum:${child.getAttribute('value')}`;
        } else if (child.hasAttribute('ref')) {
            label = `ref:${child.getAttribute('ref')}`;
            expansionTarget = child.getAttribute('ref')!;
        } else if (tag === 'extension' || tag === 'restriction') {
            label = `${tag} base:${child.getAttribute('base')}`;
            if (child.hasAttribute('base')) {
               expansionTarget = child.getAttribute('base')!;
            }
        }
        
        if (child.hasAttribute('type')) {
            typeInfo = child.getAttribute('type')!;
            expansionTarget = typeInfo;
        }

        if (typeInfo) details.type = typeInfo;
        if (child.hasAttribute('minOccurs')) details.minOccurs = child.getAttribute('minOccurs')!;
        if (child.hasAttribute('maxOccurs')) details.maxOccurs = child.getAttribute('maxOccurs')!;
        if (child.hasAttribute('base')) details.base = child.getAttribute('base')!;
        if (child.hasAttribute('value')) details.value = child.getAttribute('value')!;
        if (expansionTarget) details.expansionTarget = unprefix(expansionTarget);
        details.file = docFileName;

        const isGlobalDefinition = child.parentElement && child.parentElement === child.ownerDocument.documentElement;
        if (isGlobalDefinition && child.hasAttribute('name')) {
            details.isGlobalDefinition = 'true';
        }

        const nodeId = generateId();
        nodes.push({
            id: nodeId,
            position: { x: 0, y: 0 },
            data: { 
                label, 
                type: tag as any, 
                details 
            },
            type: 'xsdNode'
        });

        edges.push({
            id: `e-${parentId}-${nodeId}`,
            source: parentId,
            target: nodeId,
            type: 'default',
            animated: tag === 'complexType' || tag === 'sequence' || tag === 'choice' || tag === 'extension'
        });

        traverse(docFileName, child, nodeId, new Set(visitStack));

        if (expandComplexTypes && expansionTarget) {
            const typeName = unprefix(expansionTarget);
            if (globalTypes.has(typeName) && !visitStack.has(typeName)) {
                const targetType = globalTypes.get(typeName)!;
                const nextStack = new Set(visitStack);
                nextStack.add(typeName);
                traverse(targetType.docFileName, targetType.element, nodeId, nextStack);
            }
        }
    }
  }

  traverse(rootFileName, rootSchemaNode, rootId);

  // Mark parents
  const parentIds = new Set(edges.map(e => e.source));
  
  const globalDefNodes = new Map<string, string>();
  nodes.forEach(n => {
      if (n.data.details?.isGlobalDefinition === 'true' && n.data.details?.isNamed === 'true') {
          globalDefNodes.set(n.data.label, n.id);
      }
      n.data.hasChildren = parentIds.has(n.id);
  });

  nodes.forEach(n => {
      if (n.data.details?.expansionTarget) {
          const targetId = globalDefNodes.get(n.data.details.expansionTarget);
          if (targetId) {
              n.data.details.globalDefNodeId = targetId;
          }
      }
  });

  return { nodes, edges };
}
