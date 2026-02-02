import React, { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipTrigger } from '@/components/ui/tooltip';
import { Paperclip, X, FileText, Image, File, Loader2 } from 'lucide-react';
import { cn } from '@/lib/utils';

interface FileAttachmentProps {
  onFileSelect: (file: File) => void;
  isUploading?: boolean;
  selectedFile?: File | null;
  onClearFile?: () => void;
  compact?: boolean;
  accept?: string;
  maxSize?: number; // in bytes
}

const FileAttachment: React.FC<FileAttachmentProps> = ({
  onFileSelect,
  isUploading = false,
  selectedFile = null,
  onClearFile,
  compact = false,
  accept = 'image/*,.pdf,.doc,.docx,.xls,.xlsx,.txt,.csv',
  maxSize = 10 * 1024 * 1024, // 10MB default
}) => {
  const inputRef = useRef<HTMLInputElement>(null);

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    if (file.size > maxSize) {
      alert(`File size must be less than ${Math.round(maxSize / 1024 / 1024)}MB`);
      return;
    }

    onFileSelect(file);
    // Reset input
    if (inputRef.current) {
      inputRef.current.value = '';
    }
  };

  const getFileIcon = (type: string) => {
    if (type.startsWith('image/')) return Image;
    if (type.includes('pdf') || type.includes('document')) return FileText;
    return File;
  };

  const formatFileSize = (bytes: number) => {
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1024 / 1024).toFixed(1)} MB`;
  };

  return (
    <>
      <input
        ref={inputRef}
        type="file"
        accept={accept}
        onChange={handleFileChange}
        className="hidden"
      />

      {selectedFile ? (
        <div className="flex items-center gap-2 px-2 py-1 bg-muted rounded-md text-sm">
          {isUploading ? (
            <Loader2 className="w-4 h-4 animate-spin" />
          ) : (
            React.createElement(getFileIcon(selectedFile.type), { className: 'w-4 h-4' })
          )}
          <span className="truncate max-w-[100px]">{selectedFile.name}</span>
          <span className="text-xs text-muted-foreground">{formatFileSize(selectedFile.size)}</span>
          {!isUploading && onClearFile && (
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className="h-5 w-5"
              onClick={onClearFile}
            >
              <X className="w-3 h-3" />
            </Button>
          )}
        </div>
      ) : (
        <Tooltip>
          <TooltipTrigger asChild>
            <Button
              type="button"
              size="icon"
              variant="ghost"
              className={cn(compact ? 'h-8 w-8' : '')}
              onClick={() => inputRef.current?.click()}
              disabled={isUploading}
            >
              {isUploading ? (
                <Loader2 className="w-4 h-4 animate-spin" />
              ) : (
                <Paperclip className="w-4 h-4" />
              )}
            </Button>
          </TooltipTrigger>
          <TooltipContent>Attach file (max 10MB)</TooltipContent>
        </Tooltip>
      )}
    </>
  );
};

// Component to display file attachments in messages
export const MessageAttachment: React.FC<{
  fileName: string;
  fileUrl: string;
  fileType?: string | null;
  fileSize?: number | null;
}> = ({ fileName, fileUrl, fileType, fileSize }) => {
  const isImage = fileType?.startsWith('image/');
  const FileIcon = fileType?.includes('pdf') ? FileText : fileType?.startsWith('image/') ? Image : File;

  return (
    <div className="mt-2">
      {isImage ? (
        <a href={fileUrl} target="_blank" rel="noopener noreferrer">
          <img
            src={fileUrl}
            alt={fileName}
            className="max-w-[200px] max-h-[150px] rounded-md object-cover hover:opacity-90 transition-opacity"
          />
        </a>
      ) : (
        <a
          href={fileUrl}
          target="_blank"
          rel="noopener noreferrer"
          className="flex items-center gap-2 px-3 py-2 bg-background/50 rounded-md hover:bg-background/80 transition-colors"
        >
          <FileIcon className="w-4 h-4 flex-shrink-0" />
          <span className="truncate text-sm">{fileName}</span>
          {fileSize && (
            <span className="text-xs text-muted-foreground">
              ({Math.round(fileSize / 1024)}KB)
            </span>
          )}
        </a>
      )}
    </div>
  );
};

export default FileAttachment;
