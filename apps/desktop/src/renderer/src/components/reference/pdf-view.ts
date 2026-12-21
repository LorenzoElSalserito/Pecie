import type { PDFDocumentProxy, PDFPageProxy } from 'pdfjs-dist/legacy/build/pdf.mjs'

type PdfJsModule = typeof import('pdfjs-dist/legacy/build/pdf.mjs')

let pdfjsPromise: Promise<PdfJsModule> | null = null

/**
 * Loads pdf.js on demand. The legacy build runs on this Electron's Chromium, and registering the worker
 * module on `globalThis.pdfjsWorker` makes pdf.js parse on the page thread: no worker script has to be
 * served over `file://`, and the CSP needs no `worker-src` or `blob:` exception.
 */
export function loadPdfJs(): Promise<PdfJsModule> {
  pdfjsPromise ??= (async () => {
    const [pdfjs, worker] = await Promise.all([
      import('pdfjs-dist/legacy/build/pdf.mjs'),
      import('pdfjs-dist/legacy/build/pdf.worker.mjs')
    ])
    ;(globalThis as { pdfjsWorker?: unknown }).pdfjsWorker = worker
    return pdfjs
  })()
  return pdfjsPromise
}

export async function openPdfDocument(data: Uint8Array): Promise<PDFDocumentProxy> {
  const pdfjs = await loadPdfJs()
  // CMaps and standard fonts are copied next to the renderer at build time (see electron.vite.config.ts).
  const assets = (folder: string): string => new URL(`pdfjs/${folder}/`, document.baseURI).href
  return pdfjs.getDocument({
    data,
    isEvalSupported: false,
    cMapUrl: assets('cmaps'),
    cMapPacked: true,
    standardFontDataUrl: assets('standard_fonts'),
    verbosity: 0
  }).promise
}

export type PdfZoom = { mode: 'fit' } | { mode: 'scale'; scale: number }

type PageSlot = {
  element: HTMLDivElement
  renderedScale: number | null
  cancel: (() => void) | null
}

const PAGE_GAP_PX = 12
const FIT_PADDING_PX = 24

/**
 * Renders a PDF as a column of pages inside `scroller`. Pages are drawn only when they come near the
 * viewport, at the device pixel ratio, with a transparent text layer on top so text can be selected
 * and copied. Pages far from view keep their size but drop their canvas to bound memory.
 */
export class PdfPageView {
  private readonly slots: PageSlot[] = []
  private readonly observer: IntersectionObserver
  private readonly visible = new Set<number>()
  private baseWidth = 612
  private baseHeight = 792
  private scale = 1
  private destroyed = false

  public constructor(
    private readonly pdfjs: PdfJsModule,
    private readonly pdf: PDFDocumentProxy,
    private readonly scroller: HTMLElement,
    private readonly pageLabel: (page: number) => string
  ) {
    this.observer = new IntersectionObserver((entries) => this.onIntersect(entries), {
      root: scroller,
      rootMargin: '150% 0px'
    })
  }

  public async mount(zoom: PdfZoom): Promise<void> {
    const first = await this.pdf.getPage(1)
    const viewport = first.getViewport({ scale: 1 })
    this.baseWidth = viewport.width
    this.baseHeight = viewport.height
    this.scale = this.resolveScale(zoom)

    const column = document.createElement('div')
    column.className = 'pdf-view__pages'
    column.style.gap = `${PAGE_GAP_PX}px`
    for (let index = 0; index < this.pdf.numPages; index += 1) {
      const element = document.createElement('div')
      element.className = 'pdf-view__page'
      element.dataset.pageNumber = String(index + 1)
      element.setAttribute('role', 'img')
      element.setAttribute('aria-label', this.pageLabel(index + 1))
      this.sizeElement(element, this.baseWidth, this.baseHeight)
      column.appendChild(element)
      this.slots.push({ element, renderedScale: null, cancel: null })
      this.observer.observe(element)
    }
    this.scroller.replaceChildren(column)
  }

  public get pageCount(): number {
    return this.pdf.numPages
  }

  public get currentScale(): number {
    return this.scale
  }

  public setZoom(zoom: PdfZoom): void {
    const next = this.resolveScale(zoom)
    if (Math.abs(next - this.scale) < 0.001) {
      return
    }
    const page = this.currentPage()
    this.scale = next
    for (const slot of this.slots) {
      slot.cancel?.()
      slot.cancel = null
      const width = Number(slot.element.dataset.baseWidth ?? this.baseWidth)
      const height = Number(slot.element.dataset.baseHeight ?? this.baseHeight)
      this.sizeElement(slot.element, width, height)
    }
    this.goToPage(page, 'instant')
    for (const index of this.visible) {
      void this.renderPage(index)
    }
  }

  /** The page whose area covers the top third of the viewport. */
  public currentPage(): number {
    const probe = this.scroller.scrollTop + this.scroller.clientHeight / 3
    for (let index = 0; index < this.slots.length; index += 1) {
      const element = this.slots[index]!.element
      if (element.offsetTop + element.offsetHeight >= probe) {
        return index + 1
      }
    }
    return this.slots.length
  }

  public goToPage(page: number, behavior: ScrollBehavior = 'auto'): void {
    const slot = this.slots[Math.min(Math.max(page, 1), this.slots.length) - 1]
    if (slot) {
      this.scroller.scrollTo({ top: slot.element.offsetTop - PAGE_GAP_PX, behavior })
    }
  }

  public destroy(): void {
    this.destroyed = true
    this.observer.disconnect()
    for (const slot of this.slots) {
      slot.cancel?.()
    }
    this.scroller.replaceChildren()
  }

  private resolveScale(zoom: PdfZoom): number {
    if (zoom.mode === 'scale') {
      return zoom.scale
    }
    const available = Math.max(this.scroller.clientWidth - FIT_PADDING_PX, 120)
    return available / this.baseWidth
  }

  private sizeElement(element: HTMLDivElement, baseWidth: number, baseHeight: number): void {
    element.dataset.baseWidth = String(baseWidth)
    element.dataset.baseHeight = String(baseHeight)
    element.style.width = `${Math.floor(baseWidth * this.scale)}px`
    element.style.height = `${Math.floor(baseHeight * this.scale)}px`
    element.style.setProperty('--total-scale-factor', String(this.scale))
  }

  private onIntersect(entries: IntersectionObserverEntry[]): void {
    for (const entry of entries) {
      const index = Number((entry.target as HTMLElement).dataset.pageNumber) - 1
      if (entry.isIntersecting) {
        this.visible.add(index)
        void this.renderPage(index)
      } else {
        this.visible.delete(index)
        this.releasePage(index)
      }
    }
  }

  private releasePage(index: number): void {
    const slot = this.slots[index]
    if (!slot) return
    slot.cancel?.()
    slot.cancel = null
    slot.renderedScale = null
    slot.element.replaceChildren()
  }

  private async renderPage(index: number): Promise<void> {
    const slot = this.slots[index]
    if (!slot || this.destroyed || slot.renderedScale === this.scale || slot.cancel) {
      return
    }
    const scale = this.scale
    let cancelled = false
    let page: PDFPageProxy | null = null
    let renderTask: { cancel: () => void } | null = null
    let textLayer: { cancel: () => void } | null = null
    slot.cancel = () => {
      cancelled = true
      renderTask?.cancel()
      textLayer?.cancel()
    }

    try {
      page = await this.pdf.getPage(index + 1)
      if (cancelled) return
      const viewport = page.getViewport({ scale })
      const base = page.getViewport({ scale: 1 })
      this.sizeElement(slot.element, base.width, base.height)

      const outputScale = window.devicePixelRatio || 1
      const canvas = document.createElement('canvas')
      canvas.width = Math.floor(viewport.width * outputScale)
      canvas.height = Math.floor(viewport.height * outputScale)
      canvas.className = 'pdf-view__canvas'
      const task = page.render({
        canvas,
        viewport,
        transform: outputScale === 1 ? undefined : [outputScale, 0, 0, outputScale, 0, 0]
      })
      renderTask = task
      await task.promise
      if (cancelled) return

      // pdf.js fills the layer with positioned spans, grouping tagged content in `.markedContent`
      // wrappers; reference.css carries the rules both need (pdf.js's own viewer CSS is not bundled).
      const textLayerElement = document.createElement('div')
      textLayerElement.className = 'textLayer'
      const layer = new this.pdfjs.TextLayer({
        textContentSource: page.streamTextContent(),
        container: textLayerElement,
        viewport
      })
      textLayer = layer
      await layer.render()
      if (cancelled) return

      slot.element.replaceChildren(canvas, textLayerElement)
      slot.renderedScale = scale
    } catch (error) {
      if (!cancelled && !(error instanceof Error && error.name === 'RenderingCancelledException')) {
        slot.element.dataset.renderError = 'true'
      }
    } finally {
      if (slot.renderedScale === scale || !cancelled) {
        slot.cancel = null
      }
    }
  }
}
