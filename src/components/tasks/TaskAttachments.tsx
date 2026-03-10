import React, { useRef } from 'react';
import { Button } from '@/components/ui/button';
import { Paperclip, Upload, Trash2, FileText, Image, File } from 'lucide-react';
import { TaskAttachment } from '@/hooks/useTaskAttachments';
import { format } from 'date-fns';

interface TaskAttachmentsProps {
  attachments: TaskAttachment[];
  onUpload: (file: File) => void;
  onDelete: (id: string) => void;
  isUploading?: boolean;
}

const getFileIcon = (fileType: string | null) => {
  if (fileType?.startsWith('image/')) return <Image className="h-4 w-4 text-blue-500" />;
  if (fileType?.includes('pdf')) return <FileText className="h-4 w-4 text-red-500" />;
  return <File className="h-4 w-4 text-muted-foreground" />;
};

const formatFileSize = (bytes: number | null) => {
  if (!bytes) return '';
  if (bytes < 1024) return `${bytes} B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`;
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`;
};

const TaskAttachments: React.FC<TaskAttachmentsProps> = ({ attachments, onUpload, onDelete, isUploading }) => {
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileSelect = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file) {
      onUpload(file);
      e.target.value = '';
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <div className="flex items-center gap-2">
          <Paperclip className="h-4 w-4 text-muted-foreground" />
          <h3 className="text-sm font-medium">Attachments ({attachments.length})</h3>
        </div>
        <Button variant="outline" size="sm" onClick={() => fileInputRef.current?.click()} disabled={isUploading}>
          <Upload className="h-3.5 w-3.5 mr-1.5" />
          {isUploading ? 'Uploading...' : 'Upload'}
        </Button>
        <input ref={fileInputRef} type="file" className="hidden" onChange={handleFileSelect} />
      </div>

      {attachments.length === 0 ? (
        <p className="text-sm text-muted-foreground text-center py-4">No attachments yet</p>
      ) : (
        <div className="space-y-2">
          {attachments.map(att => (
            <div key={att.id} className="flex items-center gap-3 p-2.5 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors">
              {getFileIcon(att.file_type)}
              <div className="flex-1 min-w-0">
                <a href={att.file_url} target="_blank" rel="noopener noreferrer" className="text-sm font-medium hover:underline truncate block">
                  {att.file_name}
                </a>
                <p className="text-[10px] text-muted-foreground">
                  {formatFileSize(att.file_size)} · {format(new Date(att.created_at), 'MMM d, yyyy')}
                </p>
              </div>
              <Button variant="ghost" size="icon" className="h-7 w-7 shrink-0" onClick={() => onDelete(att.id)}>
                <Trash2 className="h-3.5 w-3.5 text-destructive" />
              </Button>
            </div>
          ))}
        </div>
      )}
    </div>
  );
};

export default TaskAttachments;
