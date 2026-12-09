import {
  AfterViewInit,
  Component,
  ElementRef,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild,
  inject,
  signal,
} from '@angular/core'
import { REMOTES, RemoteName } from '../config/remotes'
import {
  MountedReactInstance,
  RemoteReactLoaderService,
} from '../services/remote-react-loader.service'

@Component({
  selector: 'app-remote-component',
  standalone: true,
  template: `
    @if (errorMessage()) {
      <div class="remote-error">
        <div class="remote-error-title">
          Gagal memuat {{ remote }}/{{ component }}
        </div>
        @if (devCommand) {
          <p class="remote-error-hint">
            Jalankan <code>{{ devCommand }}</code> terlebih dahulu.
          </p>
        }
        <pre class="remote-error-pre">{{ errorMessage() }}</pre>
      </div>
    } @else if (isLoading()) {
      <div class="remote-loading">Memuat {{ remote }}/{{ component }}...</div>
    }
    <div #container class="remote-container"></div>
  `,
  styles: [
    `
      .remote-container {
        width: 100%;
      }
      .remote-loading {
        padding: 0.25rem 0;
        font-size: 0.75rem;
        color: #94a3b8;
      }
      .remote-error {
        border: 1px solid #fca5a5;
        background: #fef2f2;
        color: #991b1b;
        border-radius: 0.5rem;
        padding: 1rem;
        font-size: 0.875rem;
      }
      .remote-error-title {
        font-weight: 600;
      }
      .remote-error-hint {
        margin: 0.25rem 0 0;
        font-size: 0.75rem;
      }
      .remote-error-pre {
        margin: 0.5rem 0 0;
        padding: 0.5rem;
        border-radius: 0.25rem;
        background: rgba(255, 255, 255, 0.8);
        font-size: 0.75rem;
        overflow: auto;
      }
    `,
  ],
})
export class RemoteComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input({ required: true }) remote!: RemoteName
  @Input({ required: true }) component!: string
  @Input() props: Record<string, unknown> = {}

  @ViewChild('container', { static: true })
  containerRef!: ElementRef<HTMLDivElement>

  private readonly loader = inject(RemoteReactLoaderService)
  private readonly ngZone = inject(NgZone)

  private mountedInstance: MountedReactInstance | null = null
  private isDestroyed = false

  readonly isLoading = signal(true)
  readonly errorMessage = signal<string | null>(null)

  get devCommand(): string {
    return REMOTES[this.remote]?.devCommand ?? ''
  }

  async ngAfterViewInit(): Promise<void> {
    try {
      const entry = REMOTES[this.remote]
      if (!entry) {
        throw new Error(`Unknown remote "${this.remote}"`)
      }

      const mountFn = await this.loader.loadMountAdapter(entry.url)
      if (this.isDestroyed) return

      const wrappedProps = this.wrapCallbacksWithZone(this.props)
      this.ngZone.runOutsideAngular(() => {
        this.mountedInstance = mountFn(
          this.containerRef.nativeElement,
          this.component,
          wrappedProps
        )
      })
      this.errorMessage.set(null)
    } catch (err) {
      const message = err instanceof Error ? err.message : String(err)
      this.errorMessage.set(message)
    } finally {
      this.isLoading.set(false)
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes['props'] && this.mountedInstance) {
      const wrappedProps = this.wrapCallbacksWithZone(this.props)
      this.ngZone.runOutsideAngular(() => {
        this.mountedInstance?.update(wrappedProps)
      })
    }
  }

  ngOnDestroy(): void {
    this.isDestroyed = true
    if (this.mountedInstance) {
      this.mountedInstance.unmount()
      this.mountedInstance = null
    }
  }

  private wrapCallbacksWithZone(
    rawProps: Record<string, unknown>
  ): Record<string, unknown> {
    const wrapped: Record<string, unknown> = {}
    for (const [key, value] of Object.entries(rawProps ?? {})) {
      if (typeof value === 'function') {
        wrapped[key] = (...args: unknown[]) =>
          this.ngZone.run(() =>
            (value as (...fnArgs: unknown[]) => unknown)(...args)
          )
      } else {
        wrapped[key] = value
      }
    }
    return wrapped
  }
}
