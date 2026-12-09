import { Component } from '@angular/core'

// Khusus mode remote: hanya merender <router-outlet> tanpa layout standalone
@Component({
  selector: 'app-remote-shell',
  template: `<router-outlet></router-outlet>`,
})
export class RemoteShellComponent {}
