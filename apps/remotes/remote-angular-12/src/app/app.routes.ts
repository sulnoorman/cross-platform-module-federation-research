import { Routes } from '@angular/router'
import { ReportListComponent } from './pages/report-list.component'
import { ReportDetailComponent } from './pages/report-detail.component'

export const REPORT_ROUTES: Routes = [
  { path: '', component: ReportListComponent },
  { path: 'detail/:id', component: ReportDetailComponent },
  { path: '**', redirectTo: '' },
]
