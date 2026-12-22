import type { TDocumentDefinitions, TVirtualFileSystem } from 'pdfmake/interfaces';

declare module 'pdfmake/build/pdfmake' {
  export interface PdfMakeCreatedDocument {
    getBlob(): Promise<Blob>;
    download(defaultFileName?: string): Promise<void>;
  }

  export interface PdfMakeBrowserInstance {
    addVirtualFileSystem(vfs: TVirtualFileSystem): void;
    createPdf(docDefinition: TDocumentDefinitions): PdfMakeCreatedDocument;
    vfs?: TVirtualFileSystem;
  }

  const pdfMake: PdfMakeBrowserInstance;
  export default pdfMake;
}

declare module 'pdfmake/build/vfs_fonts' {
  const vfs: Record<string, string>;
  export default vfs;
}
