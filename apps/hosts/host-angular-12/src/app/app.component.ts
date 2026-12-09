import { Component, HostListener } from '@angular/core'

export interface DirectoryItem {
  id: string
  name: string
  title: string
}

@Component({
  selector: 'app-root',
  templateUrl: './app.component.html',
  styleUrls: ['./app.component.css'],
})
export class AppComponent {
  currentPath = window.location.pathname
  isModalOpen = false
  selectedItems: DirectoryItem[] = [
    { id: 'USR-001', name: 'Alya Pratama', title: 'Product Designer' },
  ]
  eventLog: Array<{ source: string; timestamp: string; summary: string }> = []

  modalProps: Record<string, any> = {}
  vueProps: Record<string, any> = {}
  angularProps: Record<string, any> = {}
  rowList: Array<{ id: string; props: Record<string, any> }> = []

  constructor() {
    this.updateAllProps()
  }

  get isDocsPage(): boolean {
    return this.currentPath.startsWith('/docs')
  }

  @HostListener('window:popstate')
  onPopState(): void {
    this.currentPath = window.location.pathname
  }

  navigate(event: Event, path: string): void {
    event.preventDefault()
    window.history.pushState({}, '', path)
    this.currentPath = path
  }

  openModal(): void {
    this.isModalOpen = true
    this.updateAllProps()
  }

  handleClose = (): void => {
    this.isModalOpen = false
    this.updateAllProps()
  }

  handleSubmit = (result: any): void => {
    this.selectedItems = Array.isArray(result) ? result : result ? [result] : []
    this.updateAllProps()
  }

  handleDelete = (id: string): void => {
    this.selectedItems = this.selectedItems.filter((item) => item.id !== id)
    this.updateAllProps()
  }

  handleRemoteEvent = (payload: any): void => {
    const entry = {
      source: payload?.source || 'remote',
      timestamp: payload?.timestamp || new Date().toLocaleTimeString(),
      summary: JSON.stringify(payload),
    }
    this.eventLog = [entry, ...this.eventLog].slice(0, 4)
  }

  trackById(_index: number, row: { id: string }): string {
    return row.id
  }

  private updateAllProps(): void {
    this.modalProps = {
      open: this.isModalOpen,
      handleClose: this.handleClose,
      handleSubmit: this.handleSubmit,
      config: {
        title: 'Pilih Anggota Tim (dari Angular 12)',
        selectedData: this.selectedItems,
        multiple: true,
      },
    }

    this.rowList = this.selectedItems.map((item) => ({
      id: item.id,
      props: {
        id: item.id,
        name: item.name,
        title: item.title,
        handleDelete: this.handleDelete,
      },
    }))

    this.vueProps = {
      hostName: 'host-angular-12 (:4202)',
      selectedCount: this.selectedItems.length,
      onPing: this.handleRemoteEvent,
    }

    this.angularProps = {
      hostName: 'host-angular-12 (:4202)',
      selectedCount: this.selectedItems.length,
      onAction: this.handleRemoteEvent,
    }
  }
}
