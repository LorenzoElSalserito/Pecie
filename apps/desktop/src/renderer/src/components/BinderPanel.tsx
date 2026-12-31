import { useEffect, useMemo, useRef, useState } from 'react'

import type { AddBinderNodeResponse } from '@pecie/schemas'
import { Button, Chip, Dialog, Icon } from '@pecie/ui'

import { t } from '../i18n'
import { ConfirmDialog } from './ConfirmDialog'
import type { BinderNodeDialogProps, BinderPanelProps, BinderTemplateId, VisibleBinderNode } from './types'
import { FOCUS_EDITOR_EVENT, getInsertionOptions, getTemplatePreview, isSupportNoteNode } from './utils'

export function BinderNodeDialog({
  open,
  language,
  locale,
  projectPath,
  parentTitle,
  documentOptions,
  placementOptions,
  onClose,
  onCreate
}: BinderNodeDialogProps): React.JSX.Element | null {
  const [nodeType, setNodeType] = useState<'folder' | 'document'>('document')
  const [title, setTitle] = useState('')
  const [description, setDescription] = useState('')
  const [template, setTemplate] = useState<BinderTemplateId>('blank')
  const [contentSource, setContentSource] = useState<'template' | 'duplicate'>('template')
  const [duplicateFromDocumentId, setDuplicateFromDocumentId] = useState('')
  const [placement, setPlacement] = useState<'inside-end' | 'inside-start' | 'before' | 'after'>('inside-end')
  const [previewText, setPreviewText] = useState(getTemplatePreview('', 'blank', language))
  const [previewLoading, setPreviewLoading] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!open) {
      return
    }

    setNodeType('document')
    setTitle('')
    setDescription('')
    setTemplate('blank')
    setContentSource('template')
    setDuplicateFromDocumentId(documentOptions[0]?.documentId ?? '')
    setPlacement(placementOptions[0]?.value ?? 'inside-end')
    setPreviewText(getTemplatePreview('', 'blank', language))
    setPreviewLoading(false)
    setBusy(false)
  }, [documentOptions, language, open, placementOptions])

  useEffect(() => {
    if (!open || nodeType !== 'document') {
      setPreviewLoading(false)
      return
    }

    if (contentSource === 'template') {
      setPreviewLoading(false)
      setPreviewText(getTemplatePreview(title, template, language))
      return
    }

    if (!duplicateFromDocumentId) {
      setPreviewLoading(false)
      setPreviewText('')
      return
    }

    let cancelled = false
    setPreviewLoading(true)
    void window.pecie
      .invokeSafe('document:load', {
        projectPath,
        documentId: duplicateFromDocumentId
      })
      .then((response) => {
        if (!cancelled) {
          setPreviewText(response.document.body)
        }
      })
      .catch(() => {
        if (!cancelled) {
          setPreviewText('')
        }
      })
      .finally(() => {
        if (!cancelled) {
          setPreviewLoading(false)
        }
      })

    return () => {
      cancelled = true
    }
  }, [contentSource, duplicateFromDocumentId, language, nodeType, open, projectPath, template, title])

  if (!open) {
    return null
  }

  const isDuplicateMode = nodeType === 'document' && contentSource === 'duplicate'
  const canCreate = !busy && (!isDuplicateMode || Boolean(duplicateFromDocumentId))

  return (
    <Dialog open={open} onClose={onClose} size="compact" icon="plus-circle" title={t(locale, 'newNodeTitle')}>
      <div className="dialog-form">
        <section className="context-card">
          <h3>{t(locale, 'newNodeDestination')}</h3>
          <p>{parentTitle}</p>
        </section>
        <div className="field-grid">
          <label className="field">
            <span>{t(locale, 'newNodeType')}</span>
            <select value={nodeType} onChange={(event) => setNodeType(event.target.value as 'folder' | 'document')}>
              <option value="document">{t(locale, 'nodeTypeDocumentShort')}</option>
              <option value="folder">{t(locale, 'nodeTypeFolderShort')}</option>
            </select>
          </label>
          <label className="field">
            <span>{t(locale, 'newNodeMeaning')}</span>
            <input
              placeholder={nodeType === 'document' ? t(locale, 'newNodeMeaningDocument') : t(locale, 'newNodeMeaningFolder')}
              value={title}
              onChange={(event) => setTitle(event.target.value)}
            />
            <small className="field-hint">
              {nodeType === 'document' ? t(locale, 'newNodeHintDocument') : t(locale, 'newNodeHintFolder')}
            </small>
          </label>
        </div>
        <section className="context-card context-card--soft">
          <h3>{nodeType === 'document' ? t(locale, 'nodeTypeDocumentShort') : t(locale, 'nodeTypeFolderShort')}</h3>
          <p>{nodeType === 'document' ? t(locale, 'nodeTypeDocumentBody') : t(locale, 'nodeTypeFolderBody')}</p>
        </section>
        <div className="field-grid">
          <label className="field">
            <span>{t(locale, 'description')}</span>
            <textarea
              placeholder={t(locale, 'newNodeDescriptionPlaceholder')}
              value={description}
              onChange={(event) => setDescription(event.target.value)}
            />
          </label>
          <label className="field">
            <span>{t(locale, 'newNodePosition')}</span>
            <select value={placement} onChange={(event) => setPlacement(event.target.value as typeof placement)}>
              {placementOptions.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>
        </div>
        {nodeType === 'document' ? (
          <>
            <div className="field-grid">
              <label className="field">
                <span>{t(locale, 'newNodeContentSource')}</span>
                <select value={contentSource} onChange={(event) => setContentSource(event.target.value as 'template' | 'duplicate')}>
                  <option value="template">{t(locale, 'newNodeContentSourceTemplate')}</option>
                  <option value="duplicate">{t(locale, 'newNodeContentSourceDuplicate')}</option>
                </select>
              </label>
              {contentSource === 'template' ? (
                <label className="field">
                  <span>{t(locale, 'newNodeTemplate')}</span>
                  <select value={template} onChange={(event) => setTemplate(event.target.value as BinderTemplateId)}>
                    <option value="blank">{t(locale, 'newNodeTemplateBlank')}</option>
                    <option value="chapter">{t(locale, 'newNodeTemplateChapter')}</option>
                    <option value="notes">{t(locale, 'newNodeTemplateNotes')}</option>
                    <option value="scene">{t(locale, 'newNodeTemplateScene')}</option>
                  </select>
                </label>
              ) : (
                <label className="field">
                  <span>{t(locale, 'newNodeDuplicateSource')}</span>
                  <select value={duplicateFromDocumentId} onChange={(event) => setDuplicateFromDocumentId(event.target.value)}>
                    {documentOptions.length === 0 ? <option value="">{t(locale, 'newNodeDuplicateSourceEmpty')}</option> : null}
                    {documentOptions.map((option) => (
                      <option key={option.documentId} value={option.documentId}>
                        {option.label}
                      </option>
                    ))}
                  </select>
                </label>
              )}
            </div>
            <section className="context-card context-card--soft">
              <div className="template-preview__header">
                <h3>{t(locale, 'newNodeTemplatePreview')}</h3>
                {previewLoading ? <Chip>{t(locale, 'loadingDocument')}</Chip> : null}
              </div>
              <pre className="template-preview">
                {previewLoading ? t(locale, 'newNodePreviewLoading') : previewText.trim() || t(locale, 'newNodePreviewEmpty')}
              </pre>
            </section>
          </>
        ) : null}
        <div className="dialog-actions">
          <Button onClick={onClose} size="sm" type="button" variant="ghost">
            {t(locale, 'cancel')}
          </Button>
          <Button
            disabled={!canCreate}
            onClick={async () => {
              setBusy(true)
              try {
                await onCreate({
                  nodeType,
                  title,
                  description,
                  template,
                  placement,
                  duplicateFromDocumentId: isDuplicateMode ? duplicateFromDocumentId : undefined
                })
              } finally {
                setBusy(false)
              }
            }}
            size="sm"
            type="button"
          >
            {t(locale, 'createNode')}
          </Button>
        </div>
      </div>
    </Dialog>
  )
}

export function BinderPanel({
  locale,
  project,
  projectTitle,
  attachments,
  attachmentsBusy,
  attachmentsLoading,
  selectedNode,
  selectedId,
  setSelectedId,
  toggleFolder,
  visibleNodes,
  collapsed,
  onToggleCollapsed,
  onBinderChange,
  onOpenAttachment,
  onImportAttachments,
  onOpenGlobalSearch,
  onAbsorbSupportNode,
  dirtyDocumentId,
  countIncomingTextLinks
}: BinderPanelProps): React.JSX.Element {
  const treeRef = useRef<HTMLDivElement>(null)
  const [busy, setBusy] = useState(false)
  const [isCreateDialogOpen, setIsCreateDialogOpen] = useState(false)
  const [draggedNodeId, setDraggedNodeId] = useState<string | null>(null)
  const [dropTarget, setDropTarget] = useState<{ nodeId: string; placement: 'before' | 'after' | 'inside' } | null>(null)
  const [recentlyExpandedFolderId, setRecentlyExpandedFolderId] = useState<string | null>(null)
  const [pendingDeletion, setPendingDeletion] = useState<{
    nodeId: string
    title: string
    documentCount: number
    isFolder: boolean
    incomingLinks: number
  } | null>(null)
  const placementOptions = useMemo(() => getInsertionOptions(locale, selectedNode, project.binder.rootId), [locale, project.binder.rootId, selectedNode])
  const manuscriptNodeCount = useMemo(
    () => visibleNodes.filter((node) => node.type === 'document' && !isSupportNoteNode(node)).length,
    [visibleNodes]
  )
  const supportNodeCount = useMemo(
    () => visibleNodes.filter((node) => node.type === 'document' && isSupportNoteNode(node)).length,
    [visibleNodes]
  )
  const documentOptions = useMemo(
    () =>
      visibleNodes
        .filter((node): node is VisibleBinderNode & { documentId: string } => node.type === 'document' && Boolean(node.documentId))
        .map((node) => ({
          documentId: node.documentId,
          label: `${'  '.repeat(node.depth)}${node.title}`
        })),
    [visibleNodes]
  )

  useEffect(() => {
    if (!recentlyExpandedFolderId) {
      return
    }

    const timer = window.setTimeout(() => {
      setRecentlyExpandedFolderId(null)
    }, 240)

    return () => window.clearTimeout(timer)
  }, [recentlyExpandedFolderId])

  function resolveInsertion(placement: 'inside-end' | 'inside-start' | 'before' | 'after'): { parentId: string; targetIndex?: number } {
    if (!selectedNode) {
      return { parentId: project.binder.rootId, targetIndex: placement === 'inside-start' ? 0 : undefined }
    }
    if (placement === 'inside-start' || placement === 'inside-end') {
      const parentId = selectedNode.type === 'folder' ? selectedNode.id : selectedNode.parentId ?? project.binder.rootId
      const parentNode = project.binder.nodes.find((node) => node.id === parentId)
      return { parentId, targetIndex: placement === 'inside-start' ? 0 : parentNode?.children?.length }
    }
    const parentId = selectedNode.parentId ?? project.binder.rootId
    const parentNode = project.binder.nodes.find((node) => node.id === parentId)
    const siblingIndex = parentNode?.children?.findIndex((childId) => childId === selectedNode.id) ?? -1
    return { parentId, targetIndex: siblingIndex === -1 ? undefined : placement === 'before' ? siblingIndex : siblingIndex + 1 }
  }

  async function createNode(payload: BinderNodeDialogProps['onCreate'] extends (arg: infer T) => Promise<void> ? T : never): Promise<void> {
    const insertion = resolveInsertion(payload.placement)
    setBusy(true)
    try {
      const response: AddBinderNodeResponse = await window.pecie.invokeSafe('binder:add-node', {
        projectPath: project.projectPath,
        parentId: insertion.parentId,
        nodeType: payload.nodeType,
        title: payload.title.trim() || undefined,
        description: payload.description.trim() || undefined,
        template: payload.nodeType === 'document' ? payload.template : undefined,
        duplicateFromDocumentId: payload.nodeType === 'document' ? payload.duplicateFromDocumentId : undefined,
        targetIndex: insertion.targetIndex
      })
      onBinderChange(response.binder)
      setSelectedId(response.createdNode.id)
      setIsCreateDialogOpen(false)
    } finally {
      setBusy(false)
    }
  }

  function childrenOf(parentId: string): string[] {
    return project.binder.nodes.find((node) => node.id === parentId)?.children ?? []
  }

  async function moveNode(nodeId: string, targetParentId: string, targetIndex: number): Promise<void> {
    setBusy(true)
    try {
      const response = await window.pecie.invokeSafe('binder:move-node', {
        projectPath: project.projectPath,
        nodeId,
        targetParentId,
        targetIndex
      })
      onBinderChange(response.binder)
      setSelectedId(nodeId)
    } finally {
      setBusy(false)
    }
  }

  /** Where the selected node can go with one keyboard step or toolbar button; `null` when it cannot. */
  function resolveStep(direction: 'up' | 'down' | 'into' | 'out', node: VisibleBinderNode | null = selectedNode): { parentId: string; index: number } | null {
    if (!node?.parentId) {
      return null
    }
    const siblings = childrenOf(node.parentId)
    const index = siblings.indexOf(node.id)
    if (index === -1) {
      return null
    }
    if (direction === 'up') return index > 0 ? { parentId: node.parentId, index: index - 1 } : null
    if (direction === 'down') return index < siblings.length - 1 ? { parentId: node.parentId, index: index + 1 } : null
    if (direction === 'into') {
      // Into the folder just above, at its end: the usual "indent" of an outline.
      const previous = project.binder.nodes.find((entry) => entry.id === siblings[index - 1])
      return previous?.type === 'folder' ? { parentId: previous.id, index: previous.children?.length ?? 0 } : null
    }
    const parent = project.binder.nodes.find((entry) => entry.id === node.parentId)
    const grandparentId = visibleNodes.find((entry) => entry.id === parent?.id)?.parentId
    if (!parent || !grandparentId) {
      return null
    }
    return { parentId: grandparentId, index: childrenOf(grandparentId).indexOf(parent.id) + 1 }
  }

  async function moveSelected(direction: 'up' | 'down' | 'into' | 'out', node: VisibleBinderNode | null = selectedNode): Promise<void> {
    const step = resolveStep(direction, node)
    if (!node || !step) {
      return
    }
    await moveNode(node.id, step.parentId, step.index)
    const nextElement = treeRef.current?.querySelector(`[data-node-id="${node.id}"]`) as HTMLElement | null
    nextElement?.focus()
  }

  async function moveNodeToDropTarget(nodeId: string, targetNode: VisibleBinderNode, placement: 'before' | 'after' | 'inside'): Promise<void> {
    const draggedNode = visibleNodes.find((node) => node.id === nodeId)
    if (!draggedNode || nodeId === targetNode.id) {
      return
    }
    // A support note dropped on a manuscript page hands its text over to that page.
    if (isSupportNoteNode(draggedNode) && targetNode.type === 'document' && !isSupportNoteNode(targetNode)) {
      setBusy(true)
      try {
        const response = await onAbsorbSupportNode({
          sourceNodeId: nodeId,
          targetDocumentId: targetNode.documentId ?? '',
          insertion: placement === 'before' ? 'prepend' : 'append'
        })
        if (response) setSelectedId(targetNode.id)
      } finally {
        setBusy(false)
        setDraggedNodeId(null)
        setDropTarget(null)
      }
      return
    }
    let targetParentId = targetNode.parentId ?? project.binder.rootId
    let targetIndex = 0
    if (placement === 'inside' && targetNode.type === 'folder') {
      targetParentId = targetNode.id
      targetIndex = childrenOf(targetNode.id).length
    } else {
      const siblings = childrenOf(targetParentId).filter((childId) => childId !== nodeId)
      const siblingIndex = siblings.indexOf(targetNode.id)
      if (siblingIndex === -1) {
        return
      }
      targetIndex = placement === 'before' ? siblingIndex : siblingIndex + 1
    }
    if (isDescendant(targetParentId, nodeId)) {
      setDraggedNodeId(null)
      setDropTarget(null)
      return
    }
    try {
      await moveNode(nodeId, targetParentId, targetIndex)
    } finally {
      setDraggedNodeId(null)
      setDropTarget(null)
    }
  }

  function isDescendant(candidateId: string, ancestorId: string): boolean {
    let current = visibleNodes.find((node) => node.id === candidateId)
    while (current) {
      if (current.id === ancestorId) return true
      current = current.parentId ? visibleNodes.find((node) => node.id === current?.parentId) : undefined
    }
    return false
  }

  function getDropPlacement(event: React.DragEvent<HTMLButtonElement>, node: VisibleBinderNode): 'before' | 'after' | 'inside' {
    if (node.type === 'folder') {
      const bounds = event.currentTarget.getBoundingClientRect()
      const offsetY = event.clientY - bounds.top
      if (offsetY < bounds.height * 0.28) return 'before'
      if (offsetY > bounds.height * 0.72) return 'after'
      return 'inside'
    }
    const bounds = event.currentTarget.getBoundingClientRect()
    return event.clientY - bounds.top < bounds.height / 2 ? 'before' : 'after'
  }

  function requestDeletion(node: VisibleBinderNode | null = selectedNode): void {
    if (!node?.parentId) {
      return
    }
    const nodeMap = new Map(project.binder.nodes.map((node) => [node.id, node]))
    let documentCount = 0
    const subtree = new Set<string>()
    const pending = [node.id]
    while (pending.length > 0) {
      const node = nodeMap.get(pending.pop() ?? '')
      if (!node) continue
      subtree.add(node.id)
      if (node.type === 'document') documentCount += 1
      pending.push(...(node.children ?? []))
    }
    setPendingDeletion({
      nodeId: node.id,
      title: node.title,
      documentCount,
      isFolder: node.type === 'folder',
      incomingLinks: countIncomingTextLinks(subtree)
    })
  }

  async function confirmDeletion(): Promise<void> {
    if (!pendingDeletion) {
      return
    }
    const deletedNode = visibleNodes.find((node) => node.id === pendingDeletion.nodeId)
    setBusy(true)
    try {
      const response = await window.pecie.invokeSafe('binder:delete-node', {
        projectPath: project.projectPath,
        nodeId: pendingDeletion.nodeId
      })
      onBinderChange(response.binder)
      setSelectedId(deletedNode?.parentId ?? project.binder.rootId)
    } finally {
      setBusy(false)
      setPendingDeletion(null)
    }
  }

  function handleKeyDown(event: React.KeyboardEvent<HTMLDivElement>): void {
    const focusedId = (event.target as HTMLElement).closest<HTMLElement>('[data-node-id]')?.dataset.nodeId
    const currentIndex = visibleNodes.findIndex((node) => node.id === (focusedId ?? selectedId))
    if (currentIndex === -1) {
      return
    }
    const currentNode = visibleNodes[currentIndex]
    if (currentNode.id !== selectedId) {
      // Keyboard commands act on the item that has focus, which becomes the selection.
      treeRef.current?.setAttribute('data-navigation', 'keyboard')
      setSelectedId(currentNode.id)
    }
    if (event.altKey && !busy) {
      const direction = ({ ArrowUp: 'up', ArrowDown: 'down', ArrowRight: 'into', ArrowLeft: 'out' } as const)[event.key as 'ArrowUp']
      if (direction) {
        event.preventDefault()
        void moveSelected(direction, currentNode)
      }
      return
    }
    if (event.key === 'Delete' && !busy) {
      event.preventDefault()
      requestDeletion(currentNode)
      return
    }
    if (event.key === 'Enter' && currentNode.type === 'document') {
      // Arrow keys only browse the tree; Enter hands the keyboard to the page that is already open.
      event.preventDefault()
      window.dispatchEvent(new Event(FOCUS_EDITOR_EVENT))
      return
    }
    if ((event.key === 'ArrowRight' || event.key === 'ArrowLeft') && currentNode.type === 'folder') {
      event.preventDefault()
      if (currentNode.isExpanded !== (event.key === 'ArrowRight')) toggleFolder(currentNode.id)
      return
    }
    if (event.key === 'ArrowLeft' && currentNode.parentId) {
      const parentIndex = visibleNodes.findIndex((node) => node.id === currentNode.parentId)
      if (parentIndex !== -1) {
        event.preventDefault()
        setSelectedId(visibleNodes[parentIndex].id)
        ;(treeRef.current?.querySelector(`[data-node-id="${visibleNodes[parentIndex].id}"]`) as HTMLElement | null)?.focus()
      }
      return
    }
    let nextIndex = currentIndex
    if (event.key === 'ArrowDown') nextIndex = Math.min(currentIndex + 1, visibleNodes.length - 1)
    else if (event.key === 'ArrowUp') nextIndex = Math.max(currentIndex - 1, 0)
    else if (event.key === 'Home') nextIndex = 0
    else if (event.key === 'End') nextIndex = visibleNodes.length - 1
    else return
    event.preventDefault()
    const nextNode = visibleNodes[nextIndex]
    treeRef.current?.setAttribute('data-navigation', 'keyboard')
    setSelectedId(nextNode.id)
    const nextElement = treeRef.current?.querySelector(`[data-node-id="${nextNode.id}"]`) as HTMLElement | null
    nextElement?.focus()
  }

  return (
    <>
      <ConfirmDialog
        body={
          pendingDeletion
            ? [
                pendingDeletion.isFolder
                  ? t(locale, 'binderDeleteFolderBody', { title: pendingDeletion.title, count: String(pendingDeletion.documentCount) })
                  : t(locale, 'binderDeleteDocumentBody', { title: pendingDeletion.title }),
                pendingDeletion.incomingLinks > 0
                  ? t(locale, 'binderDeleteLinkedWarning', { count: String(pendingDeletion.incomingLinks) })
                  : ''
              ]
                .filter(Boolean)
                .join(' ')
            : ''
        }
        busy={busy}
        confirmLabel={t(locale, 'deleteNode')}
        locale={locale}
        onCancel={() => setPendingDeletion(null)}
        onConfirm={() => void confirmDeletion()}
        open={Boolean(pendingDeletion)}
        title={t(locale, 'binderDeleteTitle', { title: pendingDeletion?.title ?? '' })}
      />
      <BinderNodeDialog
        documentOptions={documentOptions}
        language={project.project.defaultLanguage}
        locale={locale}
        onClose={() => setIsCreateDialogOpen(false)}
        onCreate={createNode}
        open={isCreateDialogOpen}
        parentTitle={selectedNode?.title ?? projectTitle}
        placementOptions={placementOptions}
        projectPath={project.projectPath}
      />
      <aside aria-label={t(locale, 'binder')} className={`workspace-binder${collapsed ? ' workspace-binder--collapsed' : ''}`}>
        <div className="panel-chrome">
          {!collapsed ? <h2>{t(locale, 'binder')}</h2> : null}
          <div className="panel-chrome__actions">
            {!collapsed ? <Chip>{`${visibleNodes.length} ${t(locale, 'nodes')}`}</Chip> : null}
            <button aria-label={collapsed ? t(locale, 'expandSidebar') : t(locale, 'collapseSidebar')} className="panel-toggle" onClick={onToggleCollapsed} type="button">
              <Icon name={collapsed ? 'chevron-double-right' : 'chevron-double-left'} />
            </button>
          </div>
        </div>
        {/* ── Search always accessible ── */}
        {!collapsed ? (
          <div className="binder-search binder-search--actions">
            <button className="binder-search-launch" onClick={onOpenGlobalSearch} type="button">
              <Icon className="binder-search__icon" name="search" />
              <span>{t(locale, 'globalSearchTitle')}</span>
            </button>
            <Button disabled={attachmentsBusy} onClick={() => void onImportAttachments()} size="sm" variant="ghost">
              {t(locale, 'importAttachment')}
            </Button>
          </div>
        ) : (
          <button
            aria-label={t(locale, 'searchDocuments')}
            className="binder-search-collapsed"
            onClick={onToggleCollapsed}
            type="button"
          >
            <Icon name="search" />
          </button>
        )}
        <div className={`binder-actions${collapsed ? ' binder-actions--collapsed' : ''}`}>
          <Button aria-label={collapsed ? t(locale, 'newNode') : undefined} disabled={busy} onClick={() => setIsCreateDialogOpen(true)} size="sm" title={t(locale, 'newNode')} variant="secondary">
            <Icon name="plus-lg" />
            {collapsed ? null : <span>{t(locale, 'newNode')}</span>}
          </Button>
        </div>
        <div className={`binder-actions binder-actions--secondary binder-actions--icons${collapsed ? ' binder-actions--collapsed' : ''}`}>
          {(
            [
              ['up', 'moveUp', 'arrow-up', 'Alt+↑'],
              ['down', 'moveDown', 'arrow-down', 'Alt+↓'],
              ['out', 'binderMoveOut', 'arrow-left', 'Alt+←'],
              ['into', 'binderMoveInto', 'arrow-right', 'Alt+→']
            ] as const
          ).map(([direction, labelKey, icon, shortcut]) => (
            <Button
              aria-keyshortcuts={shortcut.replace('↑', 'ArrowUp').replace('↓', 'ArrowDown').replace('←', 'ArrowLeft').replace('→', 'ArrowRight')}
              aria-label={t(locale, labelKey)}
              disabled={busy || !resolveStep(direction)}
              key={direction}
              onClick={() => void moveSelected(direction)}
              size="sm"
              title={`${t(locale, labelKey)} (${shortcut})`}
              variant="ghost"
            >
              <Icon name={icon} />
            </Button>
          ))}
          <Button aria-keyshortcuts="Delete" aria-label={t(locale, 'deleteNode')} className="binder-actions__danger" disabled={busy || !selectedNode?.parentId} onClick={() => requestDeletion()} size="sm" title={`${t(locale, 'deleteNode')} (Del)`} variant="ghost">
            <Icon name="trash3" />
          </Button>
        </div>
        <div
          aria-label={t(locale, 'binder')}
          className="binder-tree"
          onKeyDown={handleKeyDown}
          onPointerDown={() => treeRef.current?.setAttribute('data-navigation', 'pointer')}
          ref={treeRef}
          role="tree"
          tabIndex={-1}
        >
          {/* Section labels are visual only: a tree may hold tree items alone, and each item names itself. */}
          {visibleNodes.map((node, index) => {
            const isSupport = isSupportNoteNode(node)
            const previousNode = visibleNodes[index - 1]
            const startsSupportSection = isSupport && (!previousNode || !isSupportNoteNode(previousNode))

            return (
              <div key={node.id}>
                {!collapsed && startsSupportSection ? (
                  <div className="binder-tree__section-divider" aria-hidden="true">
                    <Icon className="binder-tree__section-divider-icon binder-tree__section-divider-icon--support" name="journal-bookmark" />
                    <span>{`${t(locale, 'binderSupport')} · ${supportNodeCount}`}</span>
                  </div>
                ) : null}
                {!collapsed && index === 0 ? (
                  <div className="binder-tree__section-divider binder-tree__section-divider--top" aria-hidden="true">
                    <Icon className="binder-tree__section-divider-icon binder-tree__section-divider-icon--manuscript" name="journal-text" />
                    <span>{`${t(locale, 'binderManuscript')} · ${manuscriptNodeCount}`}</span>
                  </div>
                ) : null}
                <button
                  aria-label={node.title}
                  aria-expanded={node.type === 'folder' ? node.isExpanded : undefined}
                  aria-level={Math.max(1, node.depth)}
                  aria-posinset={index + 1}
                  aria-selected={selectedId === node.id}
                  className={`binder-tree__item${collapsed ? ' binder-tree__item--collapsed' : ''}${draggedNodeId === node.id ? ' binder-tree__item--dragging' : ''}${dropTarget?.nodeId === node.id ? ` binder-tree__item--drop-${dropTarget.placement}` : ''}${isSupport ? ' binder-tree__item--support' : ''}${recentlyExpandedFolderId && node.parentId === recentlyExpandedFolderId ? ' binder-tree__item--revealed' : ''}`}
                  data-node-id={node.id}
                  draggable={!collapsed && !busy}
                  onClick={() => {
                    setSelectedId(node.id)
                    if (node.type === 'folder') {
                      const expanded = toggleFolder(node.id)
                      setRecentlyExpandedFolderId(expanded ? node.id : null)
                    }
                  }}
                  onDragEnd={() => {
                    setDraggedNodeId(null)
                    setDropTarget(null)
                  }}
                  onDragOver={(event) => {
                    if (!draggedNodeId || draggedNodeId === node.id || isDescendant(node.id, draggedNodeId)) return
                    event.preventDefault()
                    setDropTarget({ nodeId: node.id, placement: getDropPlacement(event, node) })
                  }}
                  onDragStart={(event) => {
                    setDraggedNodeId(node.id)
                    event.dataTransfer.effectAllowed = 'move'
                    event.dataTransfer.setData('text/plain', node.id)
                    // A support note can also be dropped into the open page, at the pointer.
                    if (isSupportNoteNode(node)) event.dataTransfer.setData('application/x-pecie-support-node', node.id)
                  }}
                  onDrop={(event) => {
                    if (!draggedNodeId || draggedNodeId === node.id) return
                    event.preventDefault()
                    void moveNodeToDropTarget(draggedNodeId, node, getDropPlacement(event, node))
                  }}
                  role="treeitem"
                  style={
                    {
                      '--binder-depth': node.depth,
                      '--reveal-index': node.parentId === recentlyExpandedFolderId ? (node.parentId ? (project.binder.nodes.find((entry) => entry.id === node.parentId)?.children?.findIndex((childId) => childId === node.id) ?? 0) : 0) : 0,
                      paddingInlineStart: collapsed ? undefined : `${0.5 + node.depth * 1}rem`
                    } as React.CSSProperties
                  }
                  tabIndex={selectedId === node.id ? 0 : -1}
                  title={node.type === 'document' && node.path ? `${node.title}\n${node.path}` : node.title}
                  type="button"
                >
                  {!collapsed && node.type === 'folder' ? (
                    <span aria-hidden="true" className={`binder-tree__disclosure${node.isExpanded ? ' binder-tree__disclosure--expanded' : ''}`}>
                      <Icon name="chevron-right" />
                    </span>
                  ) : null}
                  <span
                    aria-hidden="true"
                    className={`binder-tree__marker ${
                      node.type === 'folder'
                        ? 'binder-tree__marker--folder'
                        : isSupport
                          ? 'binder-tree__marker--support'
                          : 'binder-tree__marker--document'
                    }`}
                  >
                    <Icon name={node.type === 'folder' ? 'folder2-open' : isSupport ? 'journal-bookmark' : 'file-earmark-text'} />
                  </span>
                  {collapsed ? (
                    selectedId === node.id ? <span className="binder-tree__dot-active" aria-hidden="true"></span> : null
                  ) : (
                    <span className="binder-tree__content">
                      <span className="binder-tree__title">{node.title}</span>
                      {node.documentId && dirtyDocumentId === node.documentId ? (
                        <span aria-label={t(locale, 'unsavedChanges')} className="binder-tree__dirty-dot" role="img" title={t(locale, 'unsavedChanges')}></span>
                      ) : null}
                    </span>
                  )}
                </button>
              </div>
            )
          })}
        </div>
        {!collapsed ? (
          <section
            className={`binder-attachments${attachmentsBusy ? ' binder-attachments--busy' : ''}`}
            onDragOver={(event) => {
              if (event.dataTransfer.types.includes('Files')) {
                event.preventDefault()
              }
            }}
            onDrop={(event) => {
              const droppedPaths = Array.from(event.dataTransfer.files)
                .map((file) => (file as File & { path?: string }).path)
                .filter((value): value is string => Boolean(value))
              if (droppedPaths.length === 0) {
                return
              }
              event.preventDefault()
              void onImportAttachments(droppedPaths)
            }}
          >
            <div className="binder-tree__section-divider" role="separator">
              <span>{t(locale, 'attachmentsSectionTitle')}</span>
            </div>
            <div className="binder-attachments__dropzone">
              <strong>{t(locale, 'attachmentsDropzoneTitle')}</strong>
              <span>{t(locale, 'attachmentsDropzoneBody')}</span>
            </div>
            {attachmentsLoading ? (
              <p className="muted-copy">{t(locale, 'loadingAttachments')}</p>
            ) : attachments.length > 0 ? (
              <div className="binder-attachments__list">
                {attachments.map((attachment) => (
                  <button
                    className="binder-attachments__item"
                    key={attachment.absolutePath}
                    onClick={() => onOpenAttachment(attachment)}
                    type="button"
                  >
                    <strong>{attachment.name}</strong>
                    <small>{attachment.extension || t(locale, 'notAvailable')}</small>
                  </button>
                ))}
              </div>
            ) : (
              <p className="muted-copy">{t(locale, 'writingHubEmptyUploads')}</p>
            )}
          </section>
        ) : null}
      </aside>
    </>
  )
}
