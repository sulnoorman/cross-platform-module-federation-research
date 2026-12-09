import { Component } from '@angular/core'
import { Router } from '@angular/router'
import { REPORTS, ReportItem } from '../report.data'

@Component({
  selector: 'app-report-list',
  template: `
    <div class="page">
      <div class="top">
        <div>
          <h2>Daftar Laporan (Angular 12)</h2>
          <p>Klik salah satu item untuk masuk ke sub-route detail.</p>
        </div>
        <span class="badge">Route: /</span>
      </div>

      <div class="add-row">
        <input
          type="text"
          [value]="newTitle"
          (input)="newTitle = $any($event.target).value"
          placeholder="Tambah judul laporan..."
        />
        <button type="button" (click)="addReport()">Tambah</button>
      </div>

      <ul class="list">
        <li *ngFor="let item of reports" (click)="openDetail(item)">
          <span>{{ item.title }}</span>
          <span class="status" [class.done]="item.status === 'Selesai'">
            {{ item.status }} →
          </span>
        </li>
      </ul>
    </div>
  `,
  styles: [
    `
      .page {
        background: #fff;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 20px;
        font-family: system-ui, sans-serif;
        color: #0f172a;
      }
      .top {
        display: flex;
        justify-content: space-between;
        align-items: flex-start;
        margin-bottom: 16px;
      }
      h2 { margin: 0 0 4px; font-size: 18px; }
      p { margin: 0; font-size: 13px; color: #64748b; }
      .badge {
        background: #e0e7ff;
        color: #3730a3;
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
      }
      .add-row { display: flex; gap: 8px; margin-bottom: 14px; }
      input {
        flex: 1;
        padding: 8px 10px;
        border: 1px solid #cbd5e1;
        border-radius: 6px;
        font-size: 13px;
      }
      button {
        cursor: pointer;
        border: none;
        border-radius: 6px;
        background: #4f46e5;
        color: #fff;
        padding: 8px 14px;
        font-size: 13px;
        font-weight: 600;
      }
      .list {
        list-style: none;
        margin: 0;
        padding: 0;
        display: flex;
        flex-direction: column;
        gap: 8px;
      }
      .list li {
        cursor: pointer;
        display: flex;
        justify-content: space-between;
        align-items: center;
        padding: 10px 12px;
        border: 1px solid #e2e8f0;
        border-radius: 6px;
        font-size: 13px;
      }
      .list li:hover { background: #f8fafc; }
      .status {
        font-size: 11px;
        font-weight: 600;
        padding: 2px 8px;
        border-radius: 999px;
        background: #fef3c7;
        color: #92400e;
      }
      .status.done { background: #d1fae5; color: #065f46; }
    `,
  ],
})
export class ReportListComponent {
  reports = REPORTS
  newTitle = ''

  constructor(private router: Router) {}

  addReport() {
    const title = this.newTitle.trim()
    if (!title) return
    this.reports.unshift({
      id: String(Date.now()),
      title,
      status: 'Proses',
      note: 'Ditambahkan dari halaman daftar laporan.',
    })
    this.newTitle = ''
  }

  openDetail(item: ReportItem) {
    this.router.navigate(['/detail', item.id], { skipLocationChange: true })
  }
}
