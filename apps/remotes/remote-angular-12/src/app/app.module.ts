import { NgModule } from "@angular/core";
import { BrowserModule } from "@angular/platform-browser";
import { RouterModule } from "@angular/router";
import { AppComponent } from "./app.component";
import { REPORT_ROUTES } from "./app.routes";
import { ReportPagesModule } from "./report-pages.module";

@NgModule({
  declarations: [AppComponent],
  imports: [
    BrowserModule,
    ReportPagesModule,
    RouterModule.forRoot(REPORT_ROUTES),
  ],
  bootstrap: [AppComponent],
})
export class AppModule {}
