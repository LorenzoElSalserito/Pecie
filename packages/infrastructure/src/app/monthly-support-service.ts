import { mkdir, readFile, rename, writeFile } from 'node:fs/promises'
import path from 'node:path'

type SupportState = { schemaVersion: 1; lastMonth: string }
const MONTH = /^\d{4}-(0[1-9]|1[0-2])$/

/** One calendar check per process, independent of projects and editable preferences. */
export class MonthlySupportService {
  private initialization?: Promise<void>
  private state?: SupportState
  private startupMonth = ''
  private queue: Promise<unknown> = Promise.resolve()

  public constructor(
    private readonly userDataDirectory: string,
    private readonly now: () => Date = () => new Date()
  ) {}

  public initialize(): Promise<void> {
    this.initialization ??= this.load()
    return this.initialization
  }

  public claim(): Promise<{ show: boolean }> {
    const operation = this.queue.then(async () => {
      await this.initialize()
      if (!this.state || this.startupMonth <= this.state.lastMonth) return { show: false }
      const nextState: SupportState = { schemaVersion: 1, lastMonth: this.startupMonth }
      // Persist before returning permission to show, including concurrent renderer requests.
      await this.persist(nextState)
      this.state = nextState
      return { show: true }
    })
    this.queue = operation.catch(() => undefined)
    return operation
  }

  private async load(): Promise<void> {
    const now = this.now()
    this.startupMonth = `${now.getFullYear()}-${String(now.getMonth() + 1).padStart(2, '0')}`
    let candidate: unknown
    try {
      candidate = JSON.parse(await readFile(this.filePath, 'utf8'))
    } catch (error) {
      if (!(error instanceof SyntaxError) && (error as NodeJS.ErrnoException).code !== 'ENOENT') throw error
    }
    if (
      candidate && typeof candidate === 'object' &&
      'schemaVersion' in candidate && candidate.schemaVersion === 1 &&
      'lastMonth' in candidate && typeof candidate.lastMonth === 'string' && MONTH.test(candidate.lastMonth)
    ) {
      this.state = { schemaVersion: 1, lastMonth: candidate.lastMonth }
    } else {
      // New installations and damaged state get a quiet first month.
      const initialState: SupportState = { schemaVersion: 1, lastMonth: this.startupMonth }
      await this.persist(initialState)
      this.state = initialState
    }
  }

  private get filePath(): string {
    return path.join(this.userDataDirectory, 'monthly-support.json')
  }

  private async persist(state: SupportState): Promise<void> {
    await mkdir(this.userDataDirectory, { recursive: true })
    const temporaryPath = `${this.filePath}.tmp`
    await writeFile(temporaryPath, JSON.stringify(state, null, 2), { encoding: 'utf8', mode: 0o600 })
    await rename(temporaryPath, this.filePath)
  }
}
