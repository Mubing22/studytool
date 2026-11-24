import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { TreeNode, LearningPath } from '@types'

export interface PathsState {
  // Data
  currentPath: LearningPath | null
  treeNodes: Map<string, TreeNode>
  pathsList: LearningPath[]

  // Actions
  setCurrentPath: (path: LearningPath) => void
  setTreeNodes: (nodes: TreeNode[]) => void
  addTreeNode: (node: TreeNode) => void
  updateTreeNode: (nodeId: string, updates: Partial<TreeNode>) => void
  deleteTreeNode: (nodeId: string) => void
  addPath: (path: LearningPath) => void
  removePath: (pathId: string) => void
  updatePath: (pathId: string, updates: Partial<LearningPath>) => void

  // Selectors
  getNodeById: (nodeId: string) => TreeNode | undefined
  getNodesByPath: (pathId: string) => TreeNode[]
  getRootNodes: () => TreeNode[]
  getChildNodes: (parentId: string) => TreeNode[]
  getNodeAncestors: (nodeId: string) => TreeNode[]
  reset: () => void
}

export const usePathsStore = create<PathsState>()(
  persist(
    (set, get) => ({
      currentPath: null,
      treeNodes: new Map(),
      pathsList: [],

      setCurrentPath: (path) => set({ currentPath: path }),

      setTreeNodes: (nodes) => {
        const nodeMap = new Map<string, TreeNode>()
        const addNodes = (nodeList: TreeNode[]) => {
          nodeList.forEach((node) => {
            nodeMap.set(node.id, node)
            if (node.children) {
              addNodes(node.children)
            }
          })
        }
        addNodes(nodes)
        set({ treeNodes: nodeMap })
      },

      addTreeNode: (node) => {
        set((state) => {
          const newMap = new Map(state.treeNodes)
          newMap.set(node.id, node)
          return { treeNodes: newMap }
        })
      },

      updateTreeNode: (nodeId, updates) => {
        set((state) => {
          const node = state.treeNodes.get(nodeId)
          if (!node) return state
          const newMap = new Map(state.treeNodes)
          newMap.set(nodeId, { ...node, ...updates })
          return { treeNodes: newMap }
        })
      },

      deleteTreeNode: (nodeId) => {
        set((state) => {
          const newMap = new Map(state.treeNodes)
          newMap.delete(nodeId)
          return { treeNodes: newMap }
        })
      },

      addPath: (path) => {
        set((state) => ({
          pathsList: [...state.pathsList, path],
        }))
      },

      removePath: (pathId) => {
        set((state) => ({
          pathsList: state.pathsList.filter((p) => p.id !== pathId),
        }))
      },

      updatePath: (pathId, updates) => {
        set((state) => ({
          pathsList: state.pathsList.map((p) =>
            p.id === pathId ? { ...p, ...updates } : p
          ),
        }))
      },

      getNodeById: (nodeId) => {
        return get().treeNodes.get(nodeId)
      },

      getNodesByPath: (pathId) => {
        return Array.from(get().treeNodes.values()).filter(
          (node) => node.pathId === pathId
        )
      },

      getRootNodes: () => {
        return Array.from(get().treeNodes.values()).filter(
          (node) => node.parentId === null
        )
      },

      getChildNodes: (parentId) => {
        return Array.from(get().treeNodes.values()).filter(
          (node) => node.parentId === parentId
        )
      },

      getNodeAncestors: (nodeId) => {
        const ancestors: TreeNode[] = []
        let currentNode = get().treeNodes.get(nodeId)

        while (currentNode && currentNode.parentId) {
          const parent = get().treeNodes.get(currentNode.parentId)
          if (parent) {
            ancestors.unshift(parent)
            currentNode = parent
          } else {
            break
          }
        }

        return ancestors
      },

      reset: () =>
        set({
          currentPath: null,
          treeNodes: new Map(),
          pathsList: [],
        }),
    }),
    {
      name: 'studytool-paths',
      version: 1,
      serialize: (state) => ({
        state: {
          ...state.state,
          treeNodes: Array.from(state.state.treeNodes.entries()),
        },
        version: state.version,
      }),
      deserialize: (data: any) => ({
        ...data.state,
        treeNodes: new Map(data.state.treeNodes || []),
      }),
    }
  )
)
