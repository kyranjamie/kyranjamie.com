import { MarkerType, Position, ReactFlow, type Edge, type Node } from '@xyflow/react'
import { createElement, Fragment } from 'react'
import { renderToStaticMarkup } from 'react-dom/server'

const nodeWidth = 72
const nodeHeight = 36
const chartSize = { width: 264, height: 64 }
const nodes: Node[] = [
  { id: 'root-key', label: 'Root key', example: 'abandon...' },
  { id: 'account', label: 'Account', example: `m/84'/0'/0'` },
  { id: 'address', label: 'Address', example: 'bc1p...' },
].map(({ id, label, example }, index) => ({
  id,
  data: {
    label: createElement(
      Fragment,
      null,
      label,
      example && createElement('span', { className: 'key-derivation-flow__example' }, example),
    ),
  },
  position: { x: 4 + index * 92, y: 4 },
  width: nodeWidth,
  height: nodeHeight,
  sourcePosition: Position.Right,
  targetPosition: Position.Left,
  // Static rendering needs handle coordinates before React Flow can draw edges.
  handles: [
    { type: 'source', position: Position.Right, x: nodeWidth, y: nodeHeight / 2, width: 0, height: 0 },
    { type: 'target', position: Position.Left, x: 0, y: nodeHeight / 2, width: 0, height: 0 },
  ],
  draggable: false,
  connectable: false,
  selectable: false,
  focusable: false,
}))

const edges: Edge[] = [
  { id: 'root-to-account', source: 'root-key', target: 'account' },
  { id: 'account-to-address', source: 'account', target: 'address' },
].map((edge) => ({
  ...edge,
  type: 'straight',
  markerEnd: { type: MarkerType.ArrowClosed },
  selectable: false,
  focusable: false,
}))

export function renderKeyDerivationFlow() {
  return renderToStaticMarkup(
    createElement(
      'div',
      {
        className: 'key-derivation-flow',
        role: 'img',
        'aria-label': 'Key derivation: Root key (abandon...) → Account → Address (bc1p...)',
      },
      createElement(
        'div',
        { inert: true, style: chartSize },
        createElement(ReactFlow, {
          id: 'key-derivation',
          nodes,
          edges,
          ...chartSize,
          defaultMarkerColor: null,
          nodesDraggable: false,
          nodesConnectable: false,
          nodesFocusable: false,
          edgesFocusable: false,
          elementsSelectable: false,
          panOnDrag: false,
          zoomOnScroll: false,
          zoomOnPinch: false,
          zoomOnDoubleClick: false,
          proOptions: { hideAttribution: true },
        }),
      ),
    ),
  )
}
