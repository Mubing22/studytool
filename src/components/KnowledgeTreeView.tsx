import { useEffect, useRef, useState } from 'react'
import { Stage, Layer, Circle, Text, Line, Group } from 'react-konva'
import { useAppStore } from '../store'
import { TreeNode } from '@types'

interface TreeLayout {
  [nodeId: string]: { x: number; y: number }
}

const KnowledgeTreeView = () => {
  const treeNodes = useAppStore((state) => state.treeNodes)
  const selectedNodeId = useAppStore((state) => state.selectedNodeId)
  const treeScale = useAppStore((state) => state.treeScale)
  const treePosition = useAppStore((state) => state.treePosition)
  const setSelectedNode = useAppStore((state) => state.setSelectedNode)
  const setTreeTransform = useAppStore((state) => state.setTreeTransform)

  const stageRef = useRef<any>(null)
  const [layout, setLayout] = useState<TreeLayout>({})
  const [containerSize, setContainerSize] = useState({ width: 800, height: 600 })
  const containerRef = useRef<HTMLDivElement>(null)

  // Calculate hierarchical tree layout
  useEffect(() => {
    if (treeNodes.size === 0) return

    const newLayout: TreeLayout = {}
    const levelWidths: Map<number, number> = new Map()

    // Find root nodes and calculate positions
    const rootNodes = Array.from(treeNodes.values()).filter(
      (node) => node.nodeType === 'root'
    )

    const calculateLayout = (node: TreeNode, x: number, y: number) => {
      newLayout[node.id] = { x, y }
      
      const children = Array.from(treeNodes.values()).filter(
        (n) => n.parentId === node.id
      )
      
      const childSpacing = 200
      const verticalSpacing = 150
      const childStartX = x - (children.length * childSpacing) / 2

      children.forEach((child, index) => {
        const childX = childStartX + index * childSpacing
        const childY = y + verticalSpacing
        calculateLayout(child, childX, childY)
      })
    }

    // Position root nodes horizontally
    const rootSpacing = 250
    const rootStartX = 100
    rootNodes.forEach((node, index) => {
      calculateLayout(node, rootStartX + index * rootSpacing, 100)
    })

    setLayout(newLayout)
  }, [treeNodes])

  // Handle container resize
  useEffect(() => {
    const handleResize = () => {
      if (containerRef.current) {
        setContainerSize({
          width: containerRef.current.clientWidth,
          height: containerRef.current.clientHeight,
        })
      }
    }

    handleResize()
    window.addEventListener('resize', handleResize)
    return () => window.removeEventListener('resize', handleResize)
  }, [])

  // Handle zoom with mouse wheel
  const handleWheel = (e: any) => {
    e.evt.preventDefault()
    const stage = stageRef.current
    if (!stage) return

    const oldScale = treeScale
    const pointer = stage.getPointerPosition()
    const mousePointTo = {
      x: (pointer.x - treePosition.x) / oldScale,
      y: (pointer.y - treePosition.y) / oldScale,
    }

    const newScale = e.evt.deltaY > 0 ? oldScale * 0.9 : oldScale * 1.1
    const newPos = {
      x: pointer.x - mousePointTo.x * newScale,
      y: pointer.y - mousePointTo.y * newScale,
    }

    setTreeTransform(Math.max(0.5, Math.min(newScale, 3)), newPos)
  }

  // Handle node click
  const handleNodeClick = (nodeId: string) => {
    setSelectedNode(nodeId)
  }

  const renderNode = (node: TreeNode) => {
    const pos = layout[node.id]
    if (!pos) return null

    const color =
      node.nodeType === 'root'
        ? '#3b82f6'
        : node.nodeType === 'topic'
          ? '#8b5cf6'
          : '#10b981'
    const radius = node.nodeType === 'root' ? 40 : node.nodeType === 'topic' ? 30 : 20
    const isSelected = selectedNodeId === node.id

    return (
      <Group key={node.id}>
        {/* Draw edges to children */}
        {Array.from(treeNodes.values())
          .filter((n) => n.parentId === node.id)
          .map((child) => {
            const childPos = layout[child.id]
            if (!childPos) return null
            return (
              <Line
                key={`edge-${node.id}-${child.id}`}
                points={[pos.x, pos.y, childPos.x, childPos.y]}
                stroke="#666"
                strokeWidth={1}
              />
            )
          })}

        {/* Node circle */}
        <Circle
          x={pos.x}
          y={pos.y}
          radius={radius}
          fill={color}
          stroke={isSelected ? '#fbbf24' : 'transparent'}
          strokeWidth={isSelected ? 3 : 1}
          onClick={() => handleNodeClick(node.id)}
          className="tree-node"
        />

        {/* Node label */}
        <Text
          x={pos.x}
          y={pos.y - 50}
          text={node.title}
          fontSize={12}
          fill="white"
          align="center"
          width={100}
          offsetX={50}
          pointerEvents="none"
        />
      </Group>
    )
  }

  return (
    <div
      ref={containerRef}
      className="w-full h-full bg-gray-900 relative"
    >
      <Stage
        ref={stageRef}
        width={containerSize.width}
        height={containerSize.height}
        scaleX={treeScale}
        scaleY={treeScale}
        x={treePosition.x}
        y={treePosition.y}
        onWheel={handleWheel}
        draggable
        onDragEnd={(e) => {
          const stage = e.target
          setTreeTransform(treeScale, {
            x: stage.x(),
            y: stage.y(),
          })
        }}
      >
        <Layer>
          {Array.from(treeNodes.values()).map((node) =>
            renderNode(node)
          )}
        </Layer>
      </Stage>

      {/* Zoom controls */}
      <div className="absolute bottom-4 left-4 flex gap-2 bg-gray-800 p-2 rounded">
        <button
          onClick={() => setTreeTransform(Math.max(0.5, treeScale - 0.2), treePosition)}
          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded text-sm"
        >
          -
        </button>
        <span className="px-2 py-1 text-sm">{(treeScale * 100).toFixed(0)}%</span>
        <button
          onClick={() => setTreeTransform(Math.min(3, treeScale + 0.2), treePosition)}
          className="px-3 py-1 bg-blue-600 hover:bg-blue-700 rounded text-sm"
        >
          +
        </button>
      </div>

      {treeNodes.size === 0 && (
        <div className="absolute inset-0 flex items-center justify-center">
          <div className="text-gray-400 text-center">
            <p className="text-lg mb-2">No learning path yet</p>
            <p className="text-sm">Create a new learning direction to begin</p>
          </div>
        </div>
      )}
    </div>
  )
}

export default KnowledgeTreeView
