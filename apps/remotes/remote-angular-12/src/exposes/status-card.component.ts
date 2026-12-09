import { Component } from '@angular/core'

@Component({
  selector: 'app-status-card',
  template: `
    <div class="card">
      <div class="top">
        <span class="badge">Angular 12 Remote · :4204</span>
        <span class="host">Host: {{ hostName }}</span>
      </div>

      <h3>StatusCard (Angular 12)</h3>
      <p>Anggota terpilih dari host: <strong>{{ selectedCount }}</strong></p>

      <button type="button" (click)="sendEvent()">
        Kirim Event ke Host ({{ count }})
      </button>
    </div>
  `,
  styles: [
    `
      .card {
        border: 1px solid #c7d2fe;
        background: #fff;
        border-radius: 8px;
        padding: 16px;
        font-family: system-ui, sans-serif;
        color: #0f172a;
      }
      .top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 8px;
      }
      .badge {
        background: #e0e7ff;
        color: #3730a3;
        padding: 3px 10px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
      }
      .host {
        font-size: 11px;
        color: #64748b;
      }
      h3 {
        margin: 10px 0 4px;
        font-size: 15px;
      }
      p {
        margin: 0 0 12px;
        font-size: 13px;
        color: #475569;
      }
      button {
        cursor: pointer;
        border: none;
        border-radius: 6px;
        background: #4f46e5;
        color: #fff;
        padding: 7px 12px;
        font-size: 12px;
        font-weight: 600;
      }
    `,
  ],
})
export class StatusCardComponent {
  hostName = 'Unknown'
  selectedCount = 0
  count = 0
  onAction?: (payload: any) => void

  sendEvent(): void {
    this.count += 1
    this.onAction?.({
      source: 'remote-angular-12',
      count: this.count,
      timestamp: new Date().toLocaleTimeString(),
    })
  }
}
