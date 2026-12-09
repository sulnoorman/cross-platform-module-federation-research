import { CommonModule } from '@angular/common'
import { NgModule } from '@angular/core'
import { ReportListComponent } from './pages/report-list.component'
import { ReportDetailComponent } from './pages/report-detail.component'

@NgModule({
  declarations: [ReportListComponent, ReportDetailComponent],
  imports: [CommonModule],
  exports: [ReportListComponent, ReportDetailComponent],
})
export class ReportPagesModule {}
