import { APP_BASE_HREF } from '@angular/common'
import { NgModule } from '@angular/core'
import { BrowserModule } from '@angular/platform-browser'
import { RouterModule } from '@angular/router'
import { REPORT_ROUTES } from '../app/app.routes'
import { ReportPagesModule } from '../app/report-pages.module'
import { RemoteShellComponent } from './remote-shell.component'
import { StatusCardComponent } from './status-card.component'

@NgModule({
  declarations: [StatusCardComponent, RemoteShellComponent],
  imports: [
    BrowserModule,
    ReportPagesModule,
    RouterModule.forRoot(REPORT_ROUTES, {
      initialNavigation: 'disabled',
      onSameUrlNavigation: 'reload',
    }),
  ],
  // Wajib agar Angular Router tidak error "No base href set" saat di-mount di host React
  providers: [{ provide: APP_BASE_HREF, useValue: '/' }],
})
export class RemoteModule {
  ngDoBootstrap(): void {}
}
