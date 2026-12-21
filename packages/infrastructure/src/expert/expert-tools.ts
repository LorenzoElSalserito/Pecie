import { UserFacingError } from '@pecie/schemas'
import type {
  ExpertCreateTagRequest,
  ExpertHistoryRequest,
  ExpertHistoryResponse,
  ExpertResetPreviewRequest,
  ExpertResetPreviewResponse,
  ExpertResetRequest,
  ExpertResetResponse
} from '@pecie/schemas'

import { ProjectFileSystem } from '../fs/project-file-system'
import { parseCommitMessage } from '../history/commit-message-format'
import { GitAdapter } from '../history/git-adapter'
import type { HistoryService } from '../history/history-service'

const DERIVED_PATHS = new Set(['history/timeline.json', 'history/milestones.json'])

/** A tag name git accepts and a person can read: letters, digits, dot, dash, underscore. */
const TAG_NAME = /^[A-Za-z0-9][A-Za-z0-9._-]{0,62}$/

/**
 * Read-mostly views of a project's local history for expert mode. The only writes are explicit
 * tags and the guided reset, which never erases a commit.
 */
export class ExpertToolsService {
  public constructor(
    private readonly historyService: HistoryService,
    private readonly git: GitAdapter = new GitAdapter(),
    private readonly fileSystem: ProjectFileSystem = new ProjectFileSystem()
  ) {}

  public async history(input: ExpertHistoryRequest): Promise<ExpertHistoryResponse> {
    this.fileSystem.assertProjectPath(input.projectPath)
    const [commits, tags, branch] = await Promise.all([
      this.git.log(input.projectPath),
      this.git.listTags(input.projectPath),
      this.git.currentBranch(input.projectPath)
    ])
    const head = commits[0]?.hash
    return {
      branch,
      tags,
      commits: commits.map((commit) => {
        const parsed = parseCommitMessage(commit.subject)
        return {
          hash: commit.hash,
          kind: parsed.kind,
          label: parsed.label || commit.subject,
          createdAt: commit.createdAt,
          authorName: commit.authorName,
          touchedPaths: commit.touchedPaths,
          refs: [...(commit.hash === head && branch ? [branch] : []), ...tags.filter((tag) => tag.hash === commit.hash).map((tag) => tag.name)]
        }
      })
    }
  }

  public async createTag(input: ExpertCreateTagRequest): Promise<ExpertHistoryResponse> {
    this.fileSystem.assertProjectPath(input.projectPath)
    const name = input.name.trim()
    if (!TAG_NAME.test(name) || name.includes('..') || name.endsWith('.')) {
      throw new UserFacingError('tag-invalid', { name })
    }
    if ((await this.git.listTags(input.projectPath)).some((tag) => tag.name === name)) {
      throw new UserFacingError('tag-exists', { name })
    }
    await this.assertCommit(input.projectPath, input.commitHash)
    await this.git.createTag(input.projectPath, name, input.commitHash)
    return this.history({ projectPath: input.projectPath })
  }

  public async resetPreview(input: ExpertResetPreviewRequest): Promise<ExpertResetPreviewResponse> {
    this.fileSystem.assertProjectPath(input.projectPath)
    await this.assertCommit(input.projectPath, input.commitHash)
    const head = await this.git.revParseHead(input.projectPath)
    const changes = await this.git.changedPaths(input.projectPath, head, input.commitHash)
    return {
      // The timeline files are rebuilt after every reset: listing them would only add noise.
      changes: changes.filter((change) => !DERIVED_PATHS.has(change.path)),
      hasUnsavedWork: await this.git.hasChanges(input.projectPath)
    }
  }

  public async reset(input: ExpertResetRequest): Promise<ExpertResetResponse> {
    this.fileSystem.assertProjectPath(input.projectPath)
    const manifest = await this.fileSystem.readJson<{ title?: unknown }>(input.projectPath, 'manifest.json')
    if (typeof manifest.title !== 'string' || input.confirmation.trim() !== manifest.title.trim()) {
      throw new UserFacingError('reset-confirmation-mismatch')
    }
    await this.assertCommit(input.projectPath, input.commitHash)
    return this.historyService.guidedReset(input)
  }

  private async assertCommit(projectPath: string, commitHash: string): Promise<void> {
    if (!/^[0-9a-f]{40}$/.test(commitHash) || !(await this.git.commitExists(projectPath, commitHash))) {
      throw new Error(`Commit not in this project's history: ${commitHash}`)
    }
  }
}
