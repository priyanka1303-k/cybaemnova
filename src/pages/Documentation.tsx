import { useState, useRef } from 'react';
import MainLayout from '@/components/layout/MainLayout';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from '@/components/ui/select';
import { Dialog, DialogContent, DialogHeader, DialogTitle } from '@/components/ui/dialog';
import { Label } from '@/components/ui/label';
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table';
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu';
import { useDocumentation, DocumentationItem } from '@/hooks/useDocumentation';
import { useAuth } from '@/contexts/AuthContext';
import { Upload, Download, Trash2, Search, MoreHorizontal, RefreshCw, FileText, ArrowUpDown } from 'lucide-react';
import { format } from 'date-fns';

const CATEGORIES = ['general', 'sales', 'marketing', 'policy', 'training', 'template'];
const DEPARTMENTS = ['shared', 'sales', 'marketing'];

type SortField = 'document_name' | 'updated_at' | 'uploader_name';
type SortDir = 'asc' | 'desc';

const Documentation = () => {
  const [search, setSearch] = useState('');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [departmentFilter, setDepartmentFilter] = useState('all');
  const [sortField, setSortField] = useState<SortField>('updated_at');
  const [sortDir, setSortDir] = useState<SortDir>('desc');
  const [isUploadOpen, setIsUploadOpen] = useState(false);
  const [uploadFile, setUploadFile] = useState<File | null>(null);
  const [uploadName, setUploadName] = useState('');
  const [uploadCategory, setUploadCategory] = useState('general');
  const [uploadDepartment, setUploadDepartment] = useState('shared');
  const [replaceTarget, setReplaceTarget] = useState<DocumentationItem | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const replaceInputRef = useRef<HTMLInputElement>(null);

  const { role, roles: authRoles } = useAuth();
  const allRoles = authRoles.length > 0 ? authRoles : (role ? [role] : []);
  const hasAnyRole = (...checkRoles: string[]) => checkRoles.some(r => allRoles.includes(r as any));
  const isAdmin = hasAnyRole('admin', 'tenant_admin', 'founder', 'super_admin');
  const isManager = hasAnyRole('sales_manager', 'branch_manager', 'marketing_manager');
  const canUpload = isAdmin || isManager;
  const canDelete = isAdmin;

  const { documents, isLoading, uploadDocument, replaceDocument, deleteDocument, downloadDocument } = useDocumentation({
    search,
    category: categoryFilter,
    department: departmentFilter,
  });

  const sorted = [...documents].sort((a, b) => {
    const aVal = sortField === 'uploader_name' ? (a.uploader_name || '') : (a[sortField] || '');
    const bVal = sortField === 'uploader_name' ? (b.uploader_name || '') : (b[sortField] || '');
    return sortDir === 'asc' ? String(aVal).localeCompare(String(bVal)) : String(bVal).localeCompare(String(aVal));
  });

  const toggleSort = (field: SortField) => {
    if (sortField === field) setSortDir(d => d === 'asc' ? 'desc' : 'asc');
    else { setSortField(field); setSortDir('asc'); }
  };

  const handleUpload = () => {
    if (!uploadFile || !uploadName) return;
    uploadDocument.mutate(
      { file: uploadFile, name: uploadName, category: uploadCategory, department: uploadDepartment },
      {
        onSuccess: () => {
          setIsUploadOpen(false);
          setUploadFile(null);
          setUploadName('');
        },
      }
    );
  };

  const handleReplace = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && replaceTarget) {
      replaceDocument.mutate({ documentId: replaceTarget.id, file }, {
        onSuccess: () => setReplaceTarget(null),
      });
    }
  };

  const formatSize = (bytes: number | null) => {
    if (!bytes) return '—';
    if (bytes < 1024) return `${bytes} B`;
    if (bytes < 1048576) return `${(bytes / 1024).toFixed(1)} KB`;
    return `${(bytes / 1048576).toFixed(1)} MB`;
  };

  return (
    <MainLayout>
      <div className="space-y-6">
        <div className="flex items-center justify-between">
          <div>
            <h1 className="text-2xl font-bold text-foreground">Documentation</h1>
            <p className="text-muted-foreground text-sm">Shared document management for Sales & Marketing</p>
          </div>
          {canUpload && (
            <Button onClick={() => setIsUploadOpen(true)} className="gap-2">
              <Upload className="h-4 w-4" /> Upload Document
            </Button>
          )}
        </div>

        {/* Filters */}
        <Card>
          <CardContent className="pt-4">
            <div className="flex flex-wrap gap-3">
              <div className="relative flex-1 min-w-[200px]">
                <Search className="absolute left-3 top-1/2 -translate-y-1/2 h-4 w-4 text-muted-foreground" />
                <Input
                  placeholder="Search documents..."
                  value={search}
                  onChange={e => setSearch(e.target.value)}
                  className="pl-9"
                />
              </div>
              <Select value={categoryFilter} onValueChange={setCategoryFilter}>
                <SelectTrigger className="w-[150px]"><SelectValue placeholder="Category" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Categories</SelectItem>
                  {CATEGORIES.map(c => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}
                </SelectContent>
              </Select>
              <Select value={departmentFilter} onValueChange={setDepartmentFilter}>
                <SelectTrigger className="w-[150px]"><SelectValue placeholder="Department" /></SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All Departments</SelectItem>
                  {DEPARTMENTS.map(d => <SelectItem key={d} value={d} className="capitalize">{d}</SelectItem>)}
                </SelectContent>
              </Select>
            </div>
          </CardContent>
        </Card>

        {/* Table */}
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <FileText className="h-5 w-5" /> Documents ({sorted.length})
            </CardTitle>
          </CardHeader>
          <CardContent>
            {isLoading ? (
              <div className="text-center py-8 text-muted-foreground">Loading documents...</div>
            ) : sorted.length === 0 ? (
              <div className="text-center py-8 text-muted-foreground">No documents found</div>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead className="cursor-pointer" onClick={() => toggleSort('document_name')}>
                      <div className="flex items-center gap-1">Document Name <ArrowUpDown className="h-3 w-3" /></div>
                    </TableHead>
                    <TableHead>Type</TableHead>
                    <TableHead>Size</TableHead>
                    <TableHead>Category</TableHead>
                    <TableHead>Department</TableHead>
                    <TableHead className="cursor-pointer" onClick={() => toggleSort('updated_at')}>
                      <div className="flex items-center gap-1">Last Updated <ArrowUpDown className="h-3 w-3" /></div>
                    </TableHead>
                    <TableHead className="cursor-pointer" onClick={() => toggleSort('uploader_name')}>
                      <div className="flex items-center gap-1">Uploaded By <ArrowUpDown className="h-3 w-3" /></div>
                    </TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {sorted.map(doc => (
                    <TableRow key={doc.id}>
                      <TableCell className="font-medium">{doc.document_name}</TableCell>
                      <TableCell className="text-muted-foreground text-xs">{doc.file_type || '—'}</TableCell>
                      <TableCell className="text-muted-foreground text-xs">{formatSize(doc.file_size)}</TableCell>
                      <TableCell className="capitalize">{doc.category || '—'}</TableCell>
                      <TableCell className="capitalize">{doc.department || '—'}</TableCell>
                      <TableCell>{doc.updated_at ? format(new Date(doc.updated_at), 'MMM dd, yyyy') : '—'}</TableCell>
                      <TableCell>{doc.uploader_name}</TableCell>
                      <TableCell className="text-right">
                        <DropdownMenu>
                          <DropdownMenuTrigger asChild>
                            <Button variant="ghost" size="icon"><MoreHorizontal className="h-4 w-4" /></Button>
                          </DropdownMenuTrigger>
                          <DropdownMenuContent align="end">
                            <DropdownMenuItem onClick={() => downloadDocument(doc)}>
                              <Download className="mr-2 h-4 w-4" /> Download
                            </DropdownMenuItem>
                            {canUpload && (
                              <DropdownMenuItem onClick={() => { setReplaceTarget(doc); replaceInputRef.current?.click(); }}>
                                <RefreshCw className="mr-2 h-4 w-4" /> Replace
                              </DropdownMenuItem>
                            )}
                            {canDelete && (
                              <DropdownMenuItem className="text-destructive" onClick={() => deleteDocument.mutate(doc)}>
                                <Trash2 className="mr-2 h-4 w-4" /> Delete
                              </DropdownMenuItem>
                            )}
                          </DropdownMenuContent>
                        </DropdownMenu>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </CardContent>
        </Card>
      </div>

      {/* Upload Dialog */}
      <Dialog open={isUploadOpen} onOpenChange={setIsUploadOpen}>
        <DialogContent>
          <DialogHeader><DialogTitle>Upload Document</DialogTitle></DialogHeader>
          <div className="space-y-4">
            <div>
              <Label>File</Label>
              <Input
                ref={fileInputRef}
                type="file"
                onChange={e => {
                  const f = e.target.files?.[0];
                  if (f) { setUploadFile(f); if (!uploadName) setUploadName(f.name); }
                }}
              />
            </div>
            <div>
              <Label>Document Name</Label>
              <Input value={uploadName} onChange={e => setUploadName(e.target.value)} placeholder="Enter document name" />
            </div>
            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label>Category</Label>
                <Select value={uploadCategory} onValueChange={setUploadCategory}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {CATEGORIES.map(c => <SelectItem key={c} value={c} className="capitalize">{c}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
              <div>
                <Label>Department</Label>
                <Select value={uploadDepartment} onValueChange={setUploadDepartment}>
                  <SelectTrigger><SelectValue /></SelectTrigger>
                  <SelectContent>
                    {DEPARTMENTS.map(d => <SelectItem key={d} value={d} className="capitalize">{d}</SelectItem>)}
                  </SelectContent>
                </Select>
              </div>
            </div>
            <Button
              onClick={handleUpload}
              disabled={!uploadFile || !uploadName || uploadDocument.isPending}
              className="w-full"
            >
              {uploadDocument.isPending ? 'Uploading...' : 'Upload'}
            </Button>
          </div>
        </DialogContent>
      </Dialog>

      {/* Hidden replace input */}
      <input
        ref={replaceInputRef}
        type="file"
        className="hidden"
        onChange={handleReplace}
      />
    </MainLayout>
  );
};

export default Documentation;
