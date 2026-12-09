import { Component, OnInit } from '@angular/core'
import { ActivatedRoute, Router } from '@angular/router'
import { REPORTS, ReportItem } from '../report.data'

@Component({
  selector: 'app-report-detail',
  template: `
    <div class="page">
      <button type="button" class="back" (click)="goBack()">
        ← Kembali ke Daftar
      </button>

      <div *ngIf="item; else notFound" class="content">
        <div class="top">
          <h2>{{ item.title }}</h2>
          <span class="badge">Route: /detail/{{ item.id }}</span>
        </div>
        <p>{{ item.note }}</p>
        <div class="row">
          <span>Status: <strong>{{ item.status }}</strong></span>
          <button type="button" class="toggle" (click)="toggleStatus()">
            Ubah Status
          </button>
        </div>
      </div>

      <ng-template #notFound>
        <p>Laporan tidak ditemukan.</p>
      </ng-template>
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
      .back {
        cursor: pointer;
        border: none;
        background: none;
        color: #4f46e5;
        font-size: 13px;
        font-weight: 600;
        padding: 0;
        margin-bottom: 12px;
      }
      .top {
        display: flex;
        justify-content: space-between;
        align-items: center;
        gap: 12px;
      }
      h2 { margin: 0 0 8px; font-size: 18px; }
      p { margin: 0 0 16px; font-size: 13px; color: #475569; }
      .badge {
        background: #e0e7ff;
        color: #3730a3;
        padding: 4px 10px;
        border-radius: 999px;
        font-size: 11px;
        font-weight: 700;
      }
      .row { display: flex; align-items: center; gap: 12px; font-size: 13px; }
      .toggle {
        cursor: pointer;
        border: none;
        border-radius: 6px;
        background: #0f172a;
        color: #fff;
        padding: 6px 12px;
        font-size: 12px;
      }
    `,
  ],
})
export class ReportDetailComponent implements OnInit {
  item: ReportItem | undefined

  constructor(private route: ActivatedRoute, private router: Router) {}

  ngOnInit() {
    this.route.paramMap.subscribe((params) => {
      const id = params.get('id')
      this.item = REPORTS.find((r) => r.id === id)
    })
  }

  toggleStatus() {
    if (!this.item) return
    this.item.status = this.item.status === 'Selesai' ? 'Proses' : 'Selesai'
  }

  goBack() {
    this.router.navigate(['/'], { skipLocationChange: true })
  }
}
