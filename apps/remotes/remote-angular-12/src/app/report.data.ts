export interface ReportItem {
  id: string
  title: string
  status: 'Proses' | 'Selesai'
  note: string
}

export const REPORTS: ReportItem[] = [
  {
    id: '1',
    title: 'Laporan Integrasi Module Federation',
    status: 'Selesai',
    note: 'Remote Angular 12 berhasil di-mount ke Host React via mountAdapter.',
  },
  {
    id: '2',
    title: 'Uji Routing Standalone vs Remote',
    status: 'Proses',
    note: 'Standalone pakai layout sendiri, mode remote ikut layout Host React.',
  },
  {
    id: '3',
    title: 'Review Dokumen Teknis Tim',
    status: 'Proses',
    note: 'Finalisasi step-by-step guide untuk implementasi proyek eksisting.',
  },
]
