import React, { useCallback } from 'react';
import { useDropzone } from 'react-dropzone';
import { UploadCloud, FileType } from 'lucide-react';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';

interface UploadDropzoneProps {
  onFilesDrop: (files: { name: string; content: string }[]) => void;
}

function cn(...inputs: (string | undefined | null | false)[]) {
  return twMerge(clsx(inputs));
}

export const UploadDropzone: React.FC<UploadDropzoneProps> = ({ onFilesDrop }) => {
  const onDrop = useCallback(async (acceptedFiles: File[]) => {
    if (acceptedFiles.length === 0) return;
    
    const readPromises = acceptedFiles.map(file => {
      return new Promise<{name: string, content: string}>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve({ name: file.name, content: reader.result as string });
        reader.onerror = reject;
        reader.readAsText(file);
      });
    });

    try {
      const results = await Promise.all(readPromises);
      onFilesDrop(results);
    } catch (err) {
      console.error("Failed to read files", err);
    }
  }, [onFilesDrop]);

  // @ts-ignore
  const { getRootProps, getInputProps, isDragActive, isDragReject } = useDropzone({
    onDrop,
    accept: {
      'text/xml': ['.xsd', '.xml'],
      'application/xml': ['.xsd', '.xml']
    },
    multiple: true
  });

  return (
    <div
      {...getRootProps()}
      className={cn(
        "flex flex-col items-center justify-center w-full max-w-2xl h-64 border-2 border-dashed rounded-xl p-6 transition-colors duration-200 ease-in-out cursor-pointer",
        isDragActive ? "border-blue-500 bg-blue-50/50 dark:bg-blue-900/20" : "border-slate-300 dark:border-slate-700 hover:border-slate-400 dark:hover:border-slate-600 hover:bg-slate-50 dark:hover:bg-slate-800/50",
        isDragReject && "border-red-500 bg-red-50 dark:bg-red-900/20"
      )}
    >
      <input {...getInputProps()} />
      <div className="flex flex-col items-center gap-4 text-slate-500 dark:text-slate-400 text-center">
        <div className="p-4 bg-white dark:bg-slate-800 rounded-full shadow-sm ring-1 ring-slate-900/5 dark:ring-slate-100/5">
          {isDragActive ? (
            <UploadCloud className="w-8 h-8 text-blue-500 dark:text-blue-400" />
          ) : (
            <FileType className="w-8 h-8 text-slate-400" />
          )}
        </div>
        <div>
          <p className="text-lg font-medium text-slate-900 dark:text-slate-100">
            {isDragActive ? "Drop your XSD file(s) or folder here" : "Upload XSD file(s)"}
          </p>
          <p className="text-sm mt-1">
            Drag and drop multiple files or a folder to resolve cross-references automatically
          </p>
        </div>
        <p className="text-xs font-mono text-slate-400 dark:text-slate-500 mt-2">
          Supports .xsd and .xml formats
        </p>
      </div>
    </div>
  );
};
