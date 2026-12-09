import { NgModule } from '@angular/core'
import { BrowserModule } from '@angular/platform-browser'
import { BrowserAnimationsModule } from '@angular/platform-browser/animations'
import { MatIconModule } from '@angular/material/icon'

import { AppComponent } from './app.component'
import { RemoteComponent } from './components/remote-component.component'
import { DocsPageComponent } from './components/docs-page.component'

@NgModule({
  declarations: [AppComponent, RemoteComponent, DocsPageComponent],
  imports: [BrowserModule, BrowserAnimationsModule, MatIconModule],
  providers: [],
  bootstrap: [AppComponent],
})
export class AppModule {}
