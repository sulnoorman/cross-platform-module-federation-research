import { Component } from '@angular/core'

@Component({
  selector: 'app-root',
  template: `
    <div class="standalone-layout">
      <header class="standalone-header">
        <strong>Angular 12 Standalone Layout</strong>
        <span>http://localhost:4204</span>
      </header>
      <div class="standalone-body">
        <aside class="standalone-sidebar">
          <div class="menu-title">Menu Standalone</div>
          <a routerLink="/">Daftar Laporan</a>
          <a routerLink="/detail/1">Contoh Detail #1</a>
        </aside>
        <main class="standalone-main">
          <router-outlet></router-outlet>
        </main>
      </div>
    </div>
  `,
  styles: [
    `
      .standalone-layout {
        min-height: 100vh;
        background: #f1f5f9;
        font-family: system-ui, sans-serif;
      }
      .standalone-header {
        background: #1e1b4b;
        color: #fff;
        padding: 14px 20px;
        display: flex;
        justify-content: space-between;
        font-size: 14px;
      }
      .standalone-body {
        display: flex;
        max-width: 960px;
        margin: 20px auto;
        gap: 16px;
        padding: 0 16px;
      }
      .standalone-sidebar {
        width: 200px;
        background: #fff;
        border: 1px solid #e2e8f0;
        border-radius: 8px;
        padding: 14px;
        display: flex;
        flex-direction: column;
        gap: 8px;
        height: fit-content;
      }
      .menu-title {
        font-size: 11px;
        font-weight: 700;
        text-transform: uppercase;
        color: #64748b;
        margin-bottom: 4px;
      }
      .standalone-sidebar a {
        text-decoration: none;
        color: #334155;
        font-size: 13px;
        padding: 6px 8px;
        border-radius: 6px;
      }
      .standalone-sidebar a:hover { background: #eef2ff; color: #3730a3; }
      .standalone-main { flex: 1; }
    `,
  ],
})
export class AppComponent {}
