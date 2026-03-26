import { useState, useRef } from 'react';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Textarea } from '@/components/ui/textarea';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { Badge } from '@/components/ui/badge';
import { useDocumentVersions, DocumentVersion } from '@/hooks/useDocumentVersions';
import { Download, Upload, RotateCcw, Clock } from 'lucide-react';
import { format } from 'date-fns';

interface Props {
  documentId: string | null;
  documentName: string;
  open: boolean;
  onOpenChange: (open: boolean) => void;
  canUpload: boolean;
}

const VersionHistoryDialog = ({ documentId, documentName, open, onOpenChange, canUpload }: Props) => {
  const { versions, isLoading, createVersion, restoreVersion } = useDocumentVersions(documentId);
  const [showUpload, setShowUpload] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [changeNotes, setChangeNotes] = useState('');
  const fileRef = useRef<HTMLInputElement>(null);

  const handleUpload = () => {
    if (!file || !documentId) return;
    createVersion.mutate({ documentId, file, changeNotes }, {
      onSuccess: () => { setShowUpload(false); setFile(null); setChangeNotes(''); },
    });
  };

  const formatSize = (bytes: number | null) => {
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  };

  return (
    <Dialog open={open} onOpenChange={onOpenChange}>
      <DialogContent className="max-w-2xl">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Clock className="h-5 w-5" /> Version History — {documentName}
          </DialogTitle>
        </DialogHeader>

        {canUpload && !showUpload && (
          <Button onClick={() => setShowUpload(true)} className="gap-2 w-fit">
            <Upload className="h-4 w-4" /> Upload New Version
          </Button>
        )}

        {showUpload && (
          <div className="space-y-3 p-4 border rounded-lg bg-muted/30">
            <div>
              <Label>File</Label>
              <Input ref={fileRef} type="file" onChange={e => setFile(e.target.files?.[0] || null)} />
            </div>
            <div>
              <Label>Change Notes</Label>
              <Textarea value={changeNotes} onChange={e => setChangeNotes(e.target.value)} placeholder="What changed in this version?" />
            </div>
            <div className="flex gap-2">
              <Button onClick={handleUpload} disabled={!file || createVersion.isPending} size="sm">
                {createVersion.isPending ? 'Uploading...' : 'Upload Version'}
              </Button>
              <Button variant="outline" size="sm" onClick={() => setShowUpload(false)}>Cancel</Button>
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="text-center py-4 text-muted-foreground">Loading versions...</div>
        ) : versions.length === 0 ? (
          <div className="text-center py-4 text-muted-foreground">No version history yet</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Version</TableHead>
                <TableHead>Size</TableHead>
                <TableHead>Uploaded By</TableHead>
                <TableHead>Date</TableHead>
                <TableHead>Notes</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {versions.map((v, i) => (
                <TableRow key={v.id}>
                  <TableCell>
                    <Badge variant={i === 0 ? 'default' : 'secondary'}>v{v.version_number}</Badge>
                  </TableCell>
                  <TableCell className="text-xs text-muted-foreground">{formatSize(v.file_size)}</TableCell>
                  <TableCell>{v.uploader_name}</TableCell>
                  <TableCell>{format(new Date(v.created_at), 'MMM dd, yyyy HH:mm')}</TableCell>
                  <TableCell className="text-xs max-w-[150px] truncate">{v.change_notes || '—'}</TableCell>
                  <TableCell className="text-right space-x-1">
                    <Button variant="ghost" size="icon" onClick={() => v.file_url && window.open(v.file_url, '_blank')}>
                      <Download className="h-4 w-4" />
                    </Button>
                    {canUpload && i > 0 && (
                      <Button variant="ghost" size="icon" onClick={() => restoreVersion.mutate(v)} title="Restore this version">
                        <RotateCcw className="h-4 w-4" />
                      </Button>
                    )}
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </DialogContent>
    </Dialog>
  );
};

export default VersionHistoryDialog;
