import { useEffect, useMemo, useRef, useState } from 'react'

import type { LoadedProject, VisibleBinderNode } from '../components/types'
import { flattenVisibleNodes, getInitialExpandedFolderIds } from '../components/utils'

function allFolderIds(nodes: NonNullable<LoadedProject>['binder']['nodes']): Set<string> {
  return new Set(nodes.filter((node) => node.type === 'folder').map((node) => node.id))
}

export function useBinderSelection(project: NonNullable<LoadedProject>): {
  selectedNode: VisibleBinderNode | null
  selectedId: string
  setSelectedId: (nodeId: string) => void
  toggleFolder: (nodeId: string) => boolean
  visibleNodes: VisibleBinderNode[]
} {
  const [expandedFolderIds, setExpandedFolderIds] = useState<Set<string>>(
    () => getInitialExpandedFolderIds(project.binder.nodes, project.binder.rootId)
  )
  const visibleNodes = useMemo(
    () => flattenVisibleNodes(project.binder.nodes, project.binder.rootId, expandedFolderIds),
    [expandedFolderIds, project.binder.nodes, project.binder.rootId]
  )

  const defaultSelectedId =
    visibleNodes.find((node) => node.type === 'document')?.id ?? visibleNodes[0]?.id ?? project.binder.rootId
  const [selectedId, setSelectedId] = useState(defaultSelectedId)

  // A new project starts on its first page. Within a project the selection only falls back when the
  // selected node disappears (below): collapsing a folder must not jump the editor to another page.
  const defaultSelectedIdRef = useRef(defaultSelectedId)
  defaultSelectedIdRef.current = defaultSelectedId
  useEffect(() => {
    setSelectedId(defaultSelectedIdRef.current)
  }, [project.projectPath])

  // Folders the writer opened or closed keep their state across edits of the binder; folders that
  // appear (a new section, a moved one) start as a new project would show them.
  const knownFolderIdsRef = useRef<{ projectPath: string; ids: Set<string> } | null>(null)
  useEffect(() => {
    const initial = getInitialExpandedFolderIds(project.binder.nodes, project.binder.rootId)
    const folderIds = new Set(project.binder.nodes.filter((node) => node.type === 'folder').map((node) => node.id))
    const known = knownFolderIdsRef.current
    knownFolderIdsRef.current = { projectPath: project.projectPath, ids: folderIds }
    if (!known || known.projectPath !== project.projectPath) {
      setExpandedFolderIds(initial)
      return
    }
    setExpandedFolderIds((current) => {
      const next = new Set([...current].filter((id) => folderIds.has(id)))
      for (const id of folderIds) {
        if (!known.ids.has(id) && initial.has(id)) next.add(id)
      }
      return next
    })
  }, [project.binder.nodes, project.binder.rootId, project.projectPath])

  useEffect(() => {
    if (selectedId === project.binder.rootId) {
      return
    }
    // A page inside a collapsed folder stays selected; only a deleted node gives way.
    if (project.binder.nodes.some((node) => node.id === selectedId)) {
      return
    }

    setSelectedId(defaultSelectedId)
  }, [defaultSelectedId, project.binder.nodes, project.binder.rootId, selectedId])

  function toggleFolder(nodeId: string): boolean {
    let expanded = false

    setExpandedFolderIds((currentIds) => {
      const nextIds = new Set(currentIds)
      if (nextIds.has(nodeId)) {
        nextIds.delete(nodeId)
        expanded = false
      } else {
        nextIds.add(nodeId)
        expanded = true
      }
      return nextIds
    })

    return expanded
  }

  const selectedNode = useMemo(
    () => visibleNodes.find((node) => node.id === selectedId) ?? flattenVisibleNodes(project.binder.nodes, project.binder.rootId, allFolderIds(project.binder.nodes)).find((node) => node.id === selectedId) ?? null,
    [project.binder.nodes, project.binder.rootId, selectedId, visibleNodes]
  )

  return {
    selectedNode,
    selectedId,
    setSelectedId,
    toggleFolder,
    visibleNodes
  }
}
