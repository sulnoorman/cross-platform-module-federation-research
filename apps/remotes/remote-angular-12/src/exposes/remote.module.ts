import { NgModule } from '@angular/core'
import { BrowserModule } from '@angular/platform-browser'
import { StatusCardComponent } from './status-card.component'

@NgModule({
  declarations: [StatusCardComponent],
  imports: [BrowserModule],
})
export class RemoteModule {
  // Kosong agar Angular tidak mencari tag HTML di index.html milik host
  ngDoBootstrap(): void {}
}
