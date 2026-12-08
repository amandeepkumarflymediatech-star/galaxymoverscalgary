'use client';

import { useMemo } from 'react';
import { CKEditor } from '@ckeditor/ckeditor5-react';
import {
  ClassicEditor,
  Essentials,
  Paragraph,
  Bold,
  Italic,
  Underline,
  Strikethrough,
  Heading,
  Link,
  List,
  BlockQuote,
  Table,
  TableToolbar,
  Image,
  ImageToolbar,
  ImageCaption,
  ImageStyle,
  ImageResize,
  ImageUpload,
  Alignment,
  Undo,
  RemoveFormat,
  SourceEditing,
  type EditorConfig,
  type FileLoader,
  type UploadAdapter,
} from 'ckeditor5';
import 'ckeditor5/ckeditor5.css';

interface CKEditorFieldProps {
  value: string;
  onChange: (html: string) => void;
}

class LocalUploadAdapter implements UploadAdapter {
  private loader: FileLoader;

  constructor(loader: FileLoader) {
    this.loader = loader;
  }

  async upload() {
    const file = await this.loader.file;
    if (!file) throw new Error('No file provided');
    const fd = new FormData();
    fd.append('file', file);
    const res = await fetch('/api/admin/upload/', {
      method: 'POST',
      body: fd,
    });
    const data = (await res.json()) as { ok?: boolean; url?: string; error?: string };
    if (!res.ok || !data.url) {
      throw new Error(data.error || 'Upload failed');
    }
    return { default: data.url };
  }

  abort() {
    // no-op
  }
}

function LocalUploadAdapterPlugin(editor: {
  plugins: { get: (name: string) => { createUploadAdapter: (loader: FileLoader) => UploadAdapter } };
}) {
  editor.plugins.get('FileRepository').createUploadAdapter = (loader: FileLoader) =>
    new LocalUploadAdapter(loader);
}

export default function CKEditorField({ value, onChange }: CKEditorFieldProps) {
  const config: EditorConfig = useMemo(
    () => ({
      licenseKey: 'GPL',
      plugins: [
        Essentials,
        Paragraph,
        Heading,
        Bold,
        Italic,
        Underline,
        Strikethrough,
        Alignment,
        Link,
        List,
        BlockQuote,
        Table,
        TableToolbar,
        Image,
        ImageToolbar,
        ImageCaption,
        ImageStyle,
        ImageResize,
        ImageUpload,
        Undo,
        RemoveFormat,
        SourceEditing,
      ],
      extraPlugins: [LocalUploadAdapterPlugin],
      toolbar: [
        'undo',
        'redo',
        '|',
        'heading',
        '|',
        'bold',
        'italic',
        'underline',
        'strikethrough',
        'removeFormat',
        '|',
        'alignment',
        'link',
        'bulletedList',
        'numberedList',
        'blockQuote',
        '|',
        'uploadImage',
        'insertTable',
        '|',
        'sourceEditing',
      ],
      image: {
        toolbar: [
          'imageStyle:inline',
          'imageStyle:block',
          'imageStyle:side',
          '|',
          'toggleImageCaption',
          'imageTextAlternative',
        ],
      },
      table: {
        contentToolbar: ['tableColumn', 'tableRow', 'mergeTableCells'],
      },
    }),
    []
  );

  return (
    <div className="adm-ckeditor-wrap">
      <CKEditor
        editor={ClassicEditor}
        config={config}
        data={value}
        onChange={(_event, editor) => {
          onChange(editor.getData());
        }}
      />
    </div>
  );
}
