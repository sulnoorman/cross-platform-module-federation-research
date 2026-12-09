import { Component, HostListener, computed, signal } from '@angular/core'
import { RemoteComponent } from './components/remote-component.component'
import { DocsPageComponent } from './components/docs-page.component'

interface DirectoryItem {
  id: string
  name: string
  title: string
}

@Component({
  selector: 'app-root',
  standalone: true,
  imports: [RemoteComponent, DocsPageComponent],
  template: `
    <div class="shell">
      <header class="header">
        <div class="header-inner">
          <div>
            <h1 class="title">host-angular-latest (Angular 19 Host)</h1>
            <p class="subtitle">
              Port 4201 → Remotes: React (:5174) · Vue (:5176) · Angular 19 (:4203)
            </p>
          </div>
          <nav class="nav">
            <a
              href="/"
              class="nav-link"
              [class.nav-link-active]="!isDocsPage()"
              (click)="navigate($event, '/')"
            >
              Demo
            </a>
            <a
              href="/docs"
              class="nav-link"
              [class.nav-link-active]="isDocsPage()"
              (click)="navigate($event, '/docs')"
            >
              Docs
            </a>
          </nav>
        </div>
      </header>

      <main class="main">
        @if (isDocsPage()) {
          <app-docs-page />
        } @else {
          <section class="card">
            <div class="card-header">
              <div>
                <h2 class="card-title">Component-Level Remote Demo</h2>
                <p class="card-desc">
                  Mengonsumsi <code>remoteReact/DirectoryPickerModal</code> &amp;
                  <code>remoteReact/DirectoryItemRow</code> lewat
                  <code>&lt;app-react-wrapper /&gt;</code> tanpa plugin Module
                  Federation.
                </p>
              </div>
              <button type="button" class="btn-primary" (click)="openModal()">
                Pilih Anggota (Remote Modal)
              </button>
            </div>

            <div class="list-section">
              <div class="list-label">
                Item Terpilih ({{ selectedItems().length }})
              </div>

              @if (selectedItems().length === 0) {
                <div class="empty-state">Belum ada item dipilih.</div>
              } @else {
                <div class="item-list">
                  @for (item of selectedItems(); track item.id) {
                    <app-remote-component
                      remote="remoteReact"
                      component="DirectoryItemRow"
                      [props]="getRowProps(item)"
                    />
                  }
                </div>
              }

              <app-remote-component
                remote="remoteReact"
                component="DirectoryPickerModal"
                [props]="modalProps()"
              />
            </div>
          </section>

          <section class="cross-section">
            <h2 class="cross-title">
              Multi-Framework Remotes di Host Angular 19 (via Universal
              <code>./mountAdapter</code>)
            </h2>
            <p class="cross-desc">
              Satu <code>&lt;app-react-wrapper&gt;</code> yang sama memuat
              <strong>Vue 3 (:5176)</strong> &amp;
              <strong>Angular 19 Zoneless (:4203)</strong> tanpa plugin Module
              Federation.
            </p>
            <div class="cross-grid">
              <app-remote-component
                remote="remoteVue"
                component="VueActivityCard"
                [props]="vueRemoteProps()"
              />
              <app-remote-component
                remote="remoteAngular"
                component="NgMetricWidget"
                [props]="angularRemoteProps()"
              />
            </div>

            @if (eventLog().length > 0) {
              <div class="event-log">
                <div class="event-log-title">
                  Event Diterima oleh Host Angular 19 dari Remote:
                </div>
                <ul class="event-log-list">
                  @for (ev of eventLog(); track $index) {
                    <li>[{{ ev.timestamp }}] <strong>{{ ev.source }}</strong> → {{ ev.summary }}</li>
                  }
                </ul>
              </div>
            }
          </section>
        }
      </main>
    </div>
  `,
  styles: [
    `
      .shell {
        min-height: 100vh;
      }
      .header {
        background: #ffffff;
        border-bottom: 1px solid #e2e8f0;
      }
      .header-inner {
        max-width: 56rem;
        margin: 0 auto;
        padding: 1rem 1.5rem;
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 1rem;
      }
      .title {
        margin: 0;
        font-size: 1rem;
        font-weight: 700;
      }
      .subtitle {
        margin: 0.25rem 0 0;
        font-size: 0.75rem;
        color: #64748b;
      }
      .nav {
        display: flex;
        align-items: center;
        gap: 0.5rem;
      }
      .nav-link {
        text-decoration: none;
        border-radius: 0.375rem;
        padding: 0.4rem 0.85rem;
        font-size: 0.875rem;
        font-weight: 500;
        color: #475569;
      }
      .nav-link:hover {
        background: #f1f5f9;
        color: #0f172a;
      }
      .nav-link-active {
        background: #dc2626;
        color: #ffffff;
      }
      .nav-link-active:hover {
        background: #b91c1c;
        color: #ffffff;
      }
      .main {
        max-width: 56rem;
        margin: 0 auto;
        padding: 1.5rem;
      }
      .card {
        background: #ffffff;
        border: 1px solid #e2e8f0;
        border-radius: 0.5rem;
        padding: 1.5rem;
        box-shadow: 0 1px 2px rgba(0, 0, 0, 0.05);
      }
      .card-header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 0.75rem;
      }
      .card-title {
        margin: 0;
        font-size: 1.125rem;
        font-weight: 600;
      }
      .card-desc {
        margin: 0.25rem 0 0;
        font-size: 0.875rem;
        color: #64748b;
      }
      .btn-primary {
        cursor: pointer;
        border: none;
        border-radius: 0.375rem;
        background: #dc2626;
        color: #ffffff;
        padding: 0.5rem 1rem;
        font-size: 0.875rem;
        font-weight: 500;
      }
      .btn-primary:hover {
        background: #b91c1c;
      }
      .list-section {
        margin-top: 1.25rem;
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }
      .list-label {
        font-size: 0.75rem;
        font-weight: 600;
        text-transform: uppercase;
        letter-spacing: 0.05em;
        color: #64748b;
      }
      .item-list {
        display: flex;
        flex-direction: column;
        gap: 0.5rem;
      }
      .empty-state {
        border: 1px dashed #cbd5e1;
        border-radius: 0.375rem;
        padding: 1rem;
        text-align: center;
        font-size: 0.875rem;
        color: #94a3b8;
      }
      .cross-section {
        margin-top: 1.5rem;
        display: flex;
        flex-direction: column;
        gap: 0.75rem;
      }
      .cross-title {
        margin: 0;
        font-size: 1rem;
        font-weight: 700;
      }
      .cross-desc {
        margin: 0;
        font-size: 0.75rem;
        color: #64748b;
      }
      .cross-grid {
        display: grid;
        grid-template-columns: repeat(auto-fit, minmax(280px, 1fr));
        gap: 1rem;
      }
      .event-log {
        border-radius: 0.5rem;
        background: #0f172a;
        color: #f1f5f9;
        padding: 1rem;
        font-size: 0.75rem;
      }
      .event-log-title {
        font-weight: 600;
        color: #34d399;
      }
      .event-log-list {
        margin: 0.5rem 0 0;
        padding-left: 1rem;
        font-family: ui-monospace, SFMono-Regular, Menlo, Consolas, monospace;
      }
    `,
  ],
})
export class AppComponent {
  readonly currentPath = signal(window.location.pathname)
  readonly isDocsPage = computed(() => this.currentPath().startsWith('/docs'))

  readonly isModalOpen = signal(false)
  readonly selectedItems = signal<DirectoryItem[]>([
    { id: 'USR-001', name: 'Alya Pratama', title: 'Product Designer' },
  ])
  readonly eventLog = signal<
    Array<{ source: string; timestamp: string; summary: string }>
  >([])

  readonly pushLog = (payload: unknown): void => {
    const p = (payload ?? {}) as Record<string, unknown>
    const entry = {
      source: String(p['source'] ?? 'remote'),
      timestamp: String(p['timestamp'] ?? new Date().toLocaleTimeString()),
      summary: JSON.stringify(p),
    }
    this.eventLog.update((prev) => [entry, ...prev].slice(0, 4))
  }

  @HostListener('window:popstate')
  onPopState(): void {
    this.currentPath.set(window.location.pathname)
  }

  navigate(event: Event, path: string): void {
    event.preventDefault()
    if (this.currentPath() === path) return
    window.history.pushState({}, '', path)
    this.currentPath.set(path)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  readonly handleClose = (): void => {
    this.isModalOpen.set(false)
  }

  readonly handleSubmit = (result: unknown): void => {
    if (Array.isArray(result)) {
      this.selectedItems.set(result as DirectoryItem[])
    } else if (result) {
      this.selectedItems.set([result as DirectoryItem])
    } else {
      this.selectedItems.set([])
    }
  }

  readonly handleDelete = (id: unknown): void => {
    const targetId = String(id)
    this.selectedItems.update((items) =>
      items.filter((item) => item.id !== targetId)
    )
  }

  readonly modalProps = computed<Record<string, unknown>>(() => ({
    open: this.isModalOpen(),
    handleClose: this.handleClose,
    config: {
      title: 'Pilih Anggota Tim (dari Angular 19)',
      selectedData: this.selectedItems(),
      multiple: true,
    },
    handleSubmit: this.handleSubmit,
  }))

  readonly vueRemoteProps = computed<Record<string, unknown>>(() => ({
    hostName: 'host-angular-latest (:4201)',
    selectedCount: this.selectedItems().length,
    onPing: this.pushLog,
  }))

  readonly angularRemoteProps = computed<Record<string, unknown>>(() => ({
    hostName: 'host-angular-latest (:4201)',
    selectedCount: this.selectedItems().length,
    onAction: this.pushLog,
  }))

  openModal(): void {
    this.isModalOpen.set(true)
  }

  getRowProps(item: DirectoryItem): Record<string, unknown> {
    return {
      id: item.id,
      name: item.name,
      title: item.title,
      handleDelete: this.handleDelete,
    }
  }
}
