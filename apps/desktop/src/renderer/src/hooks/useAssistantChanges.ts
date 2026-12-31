import { useEffect, useRef } from 'react'

import type { RefreshProjectResponse } from '@pecie/schemas'

/** An assistant often makes several changes in a row: the project is read again once, after the last. */
const SETTLE_MS = 300

/** Calls `onChange` with the project as it is on the disk after an AI assistant changed it. */
export function useAssistantChanges(projectPath: string, onChange: (project: RefreshProjectResponse) => void): void {
  const onChangeRef = useRef(onChange)
  onChangeRef.current = onChange

  useEffect(() => {
    let active = true
    let timer: number | undefined
    let documentIds = new Set<string>()

    const refresh = async (): Promise<void> => {
      const changed = [...documentIds]
      documentIds = new Set()
      // A project that cannot be read now is read again at the next change, or when it is opened.
      const project = await window.pecie.invokeSafe('project:refresh', { projectPath, documentIds: changed }).catch(() => null)
      if (active && project) onChangeRef.current(project)
    }
    const stop = window.pecie.onProjectChanged((change) => {
      if (change.projectPath !== projectPath) return
      for (const documentId of change.documentIds) documentIds.add(documentId)
      window.clearTimeout(timer)
      timer = window.setTimeout(() => void refresh(), SETTLE_MS)
    })
    return () => {
      active = false
      window.clearTimeout(timer)
      stop()
    }
  }, [projectPath])
}
