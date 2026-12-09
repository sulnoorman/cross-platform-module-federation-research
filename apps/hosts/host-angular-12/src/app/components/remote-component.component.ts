import {
  AfterViewInit,
  ChangeDetectorRef,
  Component,
  ElementRef,
  Input,
  NgZone,
  OnChanges,
  OnDestroy,
  SimpleChanges,
  ViewChild,
} from '@angular/core'
import { REMOTES, RemoteName } from '../config/remotes'
import {
  MountedRemote,
  RemoteLoaderService,
} from '../services/remote-loader.service'

@Component({
  selector: 'app-remote-component',
  template: `
    <div *ngIf="error" class="remote-error">
      <strong>Gagal memuat {{ remote }}/{{ component }}</strong>
      <p *ngIf="devCommand">Jalankan <code>{{ devCommand }}</code> dulu.</p>
      <pre>{{ error }}</pre>
    </div>

    <div *ngIf="!error && loading" class="remote-loading">
      Memuat {{ remote }}/{{ component }}...
    </div>

    <div #container></div>
  `,
  styles: [
    `
      .remote-loading {
        font-size: 12px;
        color: #6b7280;
        padding: 4px 0;
      }
      .remote-error {
        border: 1px solid #fca5a5;
        background: #fef2f2;
        color: #991b1b;
        border-radius: 6px;
        padding: 12px;
        font-size: 13px;
      }
      .remote-error pre {
        margin: 8px 0 0;
        padding: 8px;
        background: #fff;
        border-radius: 4px;
        font-size: 12px;
        overflow: auto;
      }
    `,
  ],
})
export class RemoteComponent implements AfterViewInit, OnChanges, OnDestroy {
  @Input() remote: RemoteName = 'remoteReact'
  @Input() component = ''
  @Input() props: Record<string, any> = {}

  @ViewChild('container', { static: true })
  containerRef!: ElementRef<HTMLDivElement>

  loading = true
  error: string | null = null

  private instance: MountedRemote | null = null
  private destroyed = false

  constructor(
    private loader: RemoteLoaderService,
    private ngZone: NgZone,
    private cdr: ChangeDetectorRef
  ) {}

  get devCommand(): string {
    return REMOTES[this.remote]?.devCommand || ''
  }

  async ngAfterViewInit(): Promise<void> {
    try {
      const mount = await this.loader.load(REMOTES[this.remote].url)
      if (this.destroyed) return

      // Render remote outside NgZone to avoid unnecessary Angular change detection cycles
      this.ngZone.runOutsideAngular(() => {
        this.instance = mount(
          this.containerRef.nativeElement,
          this.component,
          this.wrapWithZone(this.props)
        )
      })
    } catch (err: any) {
      this.error = err?.message || String(err)
    } finally {
      this.loading = false
      this.cdr.detectChanges()
    }
  }

  ngOnChanges(changes: SimpleChanges): void {
    if (changes.props && this.instance) {
      this.ngZone.runOutsideAngular(() => {
        this.instance?.update(this.wrapWithZone(this.props))
      })
    }
  }

  ngOnDestroy(): void {
    this.destroyed = true
    this.instance?.unmount()
  }

  // Bungkus semua fungsi callback dengan ngZone.run() agar klik di remote meng-update UI Angular
  private wrapWithZone(rawProps: Record<string, any>): Record<string, any> {
    const result: Record<string, any> = {}
    for (const [key, val] of Object.entries(rawProps || {})) {
      result[key] =
        typeof val === 'function'
          ? (...args: any[]) => this.ngZone.run(() => val(...args))
          : val
    }
    return result
  }
}
