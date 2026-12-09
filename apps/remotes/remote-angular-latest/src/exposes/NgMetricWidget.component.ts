import { CommonModule } from '@angular/common'
import { Component, signal } from '@angular/core'

export interface NgWidgetActionPayload {
  source: string
  priority: string
  counter: number
  timestamp: string
}

@Component({
  selector: 'ng-metric-widget',
  standalone: true,
  imports: [CommonModule],
  template: `
    <div class="na-card">
      <div class="na-header">
        <span class="na-badge">Angular 19 Zoneless · :4203</span>
        <span class="na-host">Host: {{ hostName() }}</span>
      </div>

      <h3 class="na-title">NgMetricWidget</h3>
      <p class="na-desc">
        Komponen Angular 19 standalone (Zoneless, tanpa <code>zone.js</code>)
        di-mount via <code>createApplication()</code> +
        <code>createComponent()</code> di <code>remote-angular-latest/mountAdapter</code>.
      </p>

      <div class="na-metrics">
        <div class="na-metric-box">
          <span class="na-metric-label">Sync dari Host (React Modal)</span>
          <span class="na-metric-value">{{ selectedCount() }} anggota</span>
        </div>
        <div class="na-metric-box">
          <span class="na-metric-label">State Internal Angular Signal</span>
          <span class="na-metric-value">{{ priority() }} · #{{ counter() }}</span>
        </div>
      </div>

      <div class="na-actions">
        <div class="na-pills">
          <button
            *ngFor="let p of priorities"
            type="button"
            class="na-pill"
            [class.na-pill-active]="priority() === p"
            (click)="setPriority(p)"
          >
            {{ p }}
          </button>
        </div>

        <button type="button" class="na-btn" (click)="emitAction()">
          Kirim Event ke Host
        </button>
      </div>
    </div>
  `,
  styles: [
    `
      .na-card {
        box-sizing: border-box;
        border: 1px solid #fecaca;
        background: #ffffff;
        border-radius: 10px;
        padding: 16px;
        font-family: system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif;
        color: #0f172a;
      }
      .na-header {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .na-badge {
        display: inline-block;
        border-radius: 999px;
        background: #fee2e2;
        color: #991b1b;
        padding: 3px 10px;
        font-size: 11px;
        font-weight: 700;
      }
      .na-host {
        font-size: 11px;
        color: #64748b;
      }
      .na-title {
        margin: 10px 0 4px;
        font-size: 15px;
        font-weight: 700;
        color: #0f172a;
      }
      .na-desc {
        margin: 0 0 12px;
        font-size: 12px;
        color: #475569;
        line-height: 1.5;
      }
      .na-metrics {
        display: grid;
        grid-template-columns: repeat(2, minmax(0, 1fr));
        gap: 8px;
        margin-bottom: 12px;
      }
      .na-metric-box {
        background: #fef2f2;
        border: 1px solid #fecaca;
        border-radius: 6px;
        padding: 8px 10px;
        display: flex;
        flex-direction: column;
        gap: 2px;
      }
      .na-metric-label {
        font-size: 10px;
        text-transform: uppercase;
        letter-spacing: 0.04em;
        color: #b91c1c;
      }
      .na-metric-value {
        font-size: 13px;
        font-weight: 700;
        color: #7f1d1d;
      }
      .na-actions {
        display: flex;
        flex-wrap: wrap;
        align-items: center;
        justify-content: space-between;
        gap: 8px;
      }
      .na-pills {
        display: flex;
        gap: 4px;
      }
      .na-pill {
        cursor: pointer;
        border: 1px solid #cbd5e1;
        background: #f8fafc;
        color: #334155;
        border-radius: 6px;
        padding: 4px 9px;
        font-size: 11px;
        font-weight: 600;
      }
      .na-pill-active {
        background: #dc2626;
        border-color: #dc2626;
        color: #ffffff;
      }
      .na-btn {
        cursor: pointer;
        border: none;
        border-radius: 6px;
        background: #dc2626;
        color: #ffffff;
        padding: 7px 12px;
        font-size: 12px;
        font-weight: 600;
      }
      .na-btn:hover {
        background: #b91c1c;
      }
    `,
  ],
})
export class NgMetricWidgetComponent {
  readonly priorities = ['Low', 'Medium', 'High']
  readonly hostName = signal('Unknown Host')
  readonly selectedCount = signal(0)
  readonly priority = signal('Medium')
  readonly counter = signal(0)

  onAction: ((payload: NgWidgetActionPayload) => void) | null = null

  applyExternalProps(props: Record<string, unknown>): void {
    if (typeof props.hostName === 'string') {
      this.hostName.set(props.hostName)
    }
    if (typeof props.selectedCount === 'number') {
      this.selectedCount.set(props.selectedCount)
    }
    if (typeof props.onAction === 'function') {
      this.onAction = props.onAction as (payload: NgWidgetActionPayload) => void
    }
  }

  setPriority(value: string): void {
    this.priority.set(value)
  }

  emitAction(): void {
    this.counter.update((n) => n + 1)
    if (typeof this.onAction === 'function') {
      this.onAction({
        source: 'remote-angular-latest',
        priority: this.priority(),
        counter: this.counter(),
        timestamp: new Date().toLocaleTimeString(),
      })
    }
  }
}
