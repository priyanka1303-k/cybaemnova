import React, { useState } from 'react';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import { Button } from '@/components/ui/button';
import { Badge } from '@/components/ui/badge';
import { Switch } from '@/components/ui/switch';
import { Label } from '@/components/ui/label';
import { Separator } from '@/components/ui/separator';
import { Plus, Pencil, Trash2, Layers, Calculator } from 'lucide-react';
import { useSubDeals } from '@/hooks/useSubDeals';
import { formatCurrency } from '@/lib/formatters';
import { supabase } from '@/integrations/supabase/client';
import { useQueryClient } from '@tanstack/react-query';
import { useToast } from '@/hooks/use-toast';
import AddSubDealDialog from './AddSubDealDialog';
import {
  AlertDialog,
  AlertDialogAction,
  AlertDialogCancel,
  AlertDialogContent,
  AlertDialogDescription,
  AlertDialogFooter,
  AlertDialogHeader,
  AlertDialogTitle,
} from '@/components/ui/alert-dialog';

const STATUS_VARIANT: Record<string, 'default' | 'secondary' | 'destructive' | 'outline'> = {
  active: 'default',
  completed: 'secondary',
  paused: 'outline',
  cancelled: 'destructive',
};

interface Props {
  dealId: string;
  dealAmount: number;
  calcMode: string;
  currency?: string;
  hideFinance?: boolean;
}

const SubDealsSection: React.FC<Props> = ({ dealId, dealAmount, calcMode, currency = 'INR', hideFinance }) => {
  const { subDeals, isLoading, totalAmount, addSubDeal, updateSubDeal, deleteSubDeal } = useSubDeals(dealId);
  const [showAdd, setShowAdd] = useState(false);
  const [editingDeal, setEditingDeal] = useState<any>(null);
  const [deleteId, setDeleteId] = useState<string | null>(null);
  const queryClient = useQueryClient();
  const { toast } = useToast();

  const isAuto = calcMode === 'auto';

  const toggleCalcMode = async () => {
    const newMode = isAuto ? 'manual' : 'auto';
    const { error } = await supabase
      .from('closures')
      .update({ amount_calc_mode: newMode } as any)
      .eq('id', dealId);
    if (error) {
      toast({ title: 'Error', description: error.message, variant: 'destructive' });
      return;
    }
    // If switching to auto, re-sync
    if (newMode === 'auto' && subDeals.length > 0) {
      await supabase
        .from('closures')
        .update({ amount: totalAmount } as any)
        .eq('id', dealId);
    }
    queryClient.invalidateQueries({ queryKey: ['closures'] });
    queryClient.invalidateQueries({ queryKey: ['pipeline-deals'] });
    toast({ title: `Switched to ${newMode === 'auto' ? 'Auto' : 'Manual'} calculation` });
  };

  if (hideFinance) return null;

  return (
    <>
      <Card>
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <CardTitle className="text-sm font-medium flex items-center gap-2">
              <Layers className="w-4 h-4" />
              Sub-Deals
              {subDeals.length > 0 && (
                <Badge variant="secondary" className="text-xs">{subDeals.length}</Badge>
              )}
            </CardTitle>
            <Button variant="outline" size="sm" onClick={() => setShowAdd(true)}>
              <Plus className="w-3.5 h-3.5 mr-1" />
              Add
            </Button>
          </div>
          {/* Calc mode toggle */}
          <div className="flex items-center gap-2 pt-2">
            <Switch checked={isAuto} onCheckedChange={toggleCalcMode} id="calc-mode" />
            <Label htmlFor="calc-mode" className="text-xs text-muted-foreground flex items-center gap-1">
              <Calculator className="w-3 h-3" />
              {isAuto ? 'Auto-calculate total from sub-deals' : 'Manual total amount'}
            </Label>
          </div>
        </CardHeader>
        <CardContent className="space-y-2">
          {isLoading ? (
            <p className="text-xs text-muted-foreground py-4 text-center">Loading...</p>
          ) : subDeals.length === 0 ? (
            <p className="text-xs text-muted-foreground py-4 text-center">No sub-deals yet. Click "Add" to create components.</p>
          ) : (
            <>
              {subDeals.map((sd) => (
                <div
                  key={sd.id}
                  className="flex items-center justify-between p-3 rounded-lg border bg-muted/30 hover:bg-muted/50 transition-colors"
                >
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center gap-2">
                      <span className="text-sm font-medium truncate">{sd.name}</span>
                      <Badge variant={STATUS_VARIANT[sd.status] || 'outline'} className="text-[10px] capitalize">
                        {sd.status}
                      </Badge>
                    </div>
                    {sd.description && (
                      <p className="text-xs text-muted-foreground mt-0.5 truncate">{sd.description}</p>
                    )}
                  </div>
                  <div className="flex items-center gap-2 ml-3">
                    <span className="text-sm font-semibold whitespace-nowrap">
                      {formatCurrency(sd.amount, sd.currency)}
                    </span>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7"
                      onClick={() => setEditingDeal(sd)}
                    >
                      <Pencil className="w-3 h-3" />
                    </Button>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-7 w-7 text-destructive hover:text-destructive"
                      onClick={() => setDeleteId(sd.id)}
                    >
                      <Trash2 className="w-3 h-3" />
                    </Button>
                  </div>
                </div>
              ))}

              <Separator className="my-2" />
              <div className="flex items-center justify-between px-3 py-2 rounded-lg bg-primary/5 border border-primary/10">
                <span className="text-sm font-medium">Total Deal Value</span>
                <span className="text-base font-bold text-primary">
                  {formatCurrency(isAuto ? totalAmount : dealAmount, currency)}
                </span>
              </div>
            </>
          )}
        </CardContent>
      </Card>

      {/* Add Dialog */}
      <AddSubDealDialog
        open={showAdd}
        onOpenChange={setShowAdd}
        onSubmit={(data) => {
          addSubDeal.mutate(data, { onSuccess: () => setShowAdd(false) });
        }}
        isPending={addSubDeal.isPending}
      />

      {/* Edit Dialog */}
      <AddSubDealDialog
        open={!!editingDeal}
        onOpenChange={(o) => !o && setEditingDeal(null)}
        mode="edit"
        defaultValues={editingDeal || undefined}
        onSubmit={(data) => {
          updateSubDeal.mutate({ id: editingDeal.id, ...data }, { onSuccess: () => setEditingDeal(null) });
        }}
        isPending={updateSubDeal.isPending}
      />

      {/* Delete Confirm */}
      <AlertDialog open={!!deleteId} onOpenChange={(o) => !o && setDeleteId(null)}>
        <AlertDialogContent>
          <AlertDialogHeader>
            <AlertDialogTitle>Delete Sub-Deal?</AlertDialogTitle>
            <AlertDialogDescription>This will permanently remove this sub-deal component.</AlertDialogDescription>
          </AlertDialogHeader>
          <AlertDialogFooter>
            <AlertDialogCancel>Cancel</AlertDialogCancel>
            <AlertDialogAction
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
              onClick={() => {
                if (deleteId) deleteSubDeal.mutate(deleteId, { onSuccess: () => setDeleteId(null) });
              }}
            >
              Delete
            </AlertDialogAction>
          </AlertDialogFooter>
        </AlertDialogContent>
      </AlertDialog>
    </>
  );
};

export default SubDealsSection;
