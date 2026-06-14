'use client';

import { useState, useCallback } from 'react';
import { Pencil, Check, X } from 'lucide-react';
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog';
import { Button } from '@/components/ui/button';
import { Label } from '@/components/ui/label';
import { Input } from '@/components/ui/input';
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from '@/components/ui/select';
import { FadeIn } from '@/components/MotionWrapper';

// ── Types ─────────────────────────────────────────────────────────────

interface BulkEditDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  selectedCount: number;
  onApply: (field: string, value: string) => void;
}

interface FieldOption {
  value: string;
  label: string;
}

// ── Constants ─────────────────────────────────────────────────────────

const FIELD_OPTIONS: FieldOption[] = [
  { value: 'city', label: 'City' },
  { value: 'address', label: 'Address' },
  { value: 'state', label: 'Region/State' },
  { value: 'postalCode', label: 'Postal Code' },
  { value: 'phones', label: 'Phone (replaces first phone)' },
  { value: 'website', label: 'Website' },
  { value: 'categoryName', label: 'Category' },
];

// ── Component ─────────────────────────────────────────────────────────

export function BulkEditDialog({
  open,
  onOpenChange,
  selectedCount,
  onApply,
}: BulkEditDialogProps) {
  const [selectedField, setSelectedField] = useState<string>('');
  const [newValue, setNewValue] = useState<string>('');

  const isApplyDisabled = !selectedField || newValue.trim().length === 0;

  const handleApply = useCallback(() => {
    if (isApplyDisabled) return;
    onApply(selectedField, newValue.trim());
    // Reset state after applying
    setSelectedField('');
    setNewValue('');
    onOpenChange(false);
  }, [selectedField, newValue, isApplyDisabled, onApply, onOpenChange]);

  const handleCancel = useCallback(() => {
    setSelectedField('');
    setNewValue('');
    onOpenChange(false);
  }, [onOpenChange]);

  const handleOpenChange = useCallback(
    (nextOpen: boolean) => {
      if (!nextOpen) {
        // Reset state when dialog closes
        setSelectedField('');
        setNewValue('');
      }
      onOpenChange(nextOpen);
    },
    [onOpenChange]
  );

  return (
    <Dialog open={open} onOpenChange={handleOpenChange}>
      <DialogContent className="sm:max-w-md border-emerald-200 dark:border-emerald-800">
        <FadeIn>
          {/* Header */}
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-foreground">
              <div className="p-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 rounded-md">
                <Pencil className="h-4 w-4 text-white" />
              </div>
              <span>Bulk Edit</span>
              <span className="inline-flex items-center justify-center px-2 py-0.5 text-xs font-semibold rounded-full bg-emerald-100 text-emerald-700 dark:bg-emerald-900/40 dark:text-emerald-400">
                {selectedCount}
              </span>
            </DialogTitle>
            <DialogDescription className="text-muted-foreground">
              Apply changes to{' '}
              <span className="font-medium text-emerald-700 dark:text-emerald-400">
                {selectedCount}
              </span>{' '}
              selected mosque{selectedCount !== 1 ? 's' : ''}
            </DialogDescription>
          </DialogHeader>

          {/* Body */}
          <div className="space-y-5 py-2">
            {/* Field Selector */}
            <div className="space-y-2">
              <Label htmlFor="bulk-edit-field" className="text-sm font-medium">
                Field to edit
              </Label>
              <Select value={selectedField} onValueChange={setSelectedField}>
                <SelectTrigger
                  id="bulk-edit-field"
                  className="w-full border-emerald-200 dark:border-emerald-800 focus-visible:border-emerald-400"
                >
                  <SelectValue placeholder="Select a field…" />
                </SelectTrigger>
                <SelectContent>
                  {FIELD_OPTIONS.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>

            {/* New Value Input */}
            <div className="space-y-2">
              <Label htmlFor="bulk-edit-value" className="text-sm font-medium">
                New value
              </Label>
              <Input
                id="bulk-edit-value"
                value={newValue}
                onChange={(e) => setNewValue(e.target.value)}
                placeholder={
                  selectedField
                    ? `Enter new ${
                        FIELD_OPTIONS.find((o) => o.value === selectedField)
                          ?.label.toLowerCase() ?? 'value'
                      }`
                    : 'Select a field first'
                }
                disabled={!selectedField}
                className="border-emerald-200 dark:border-emerald-800 focus-visible:border-emerald-400 focus-visible:ring-emerald-400/30"
              />
            </div>

            {/* Warning Note */}
            <div className="flex items-start gap-2 rounded-lg border border-amber-200 bg-amber-50 dark:border-amber-800 dark:bg-amber-950/30 px-3 py-2.5">
              <span className="text-sm leading-snug text-amber-800 dark:text-amber-300">
                ⚠️ This will overwrite the existing value for all selected entries
              </span>
            </div>
          </div>

          {/* Footer */}
          <DialogFooter className="gap-2 sm:gap-0">
            <Button
              variant="outline"
              onClick={handleCancel}
              className="gap-1.5 border-emerald-200 text-emerald-700 hover:bg-emerald-50 dark:border-emerald-800 dark:text-emerald-400 dark:hover:bg-emerald-950/30"
            >
              <X className="h-4 w-4" />
              Cancel
            </Button>
            <Button
              onClick={handleApply}
              disabled={isApplyDisabled}
              className="gap-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 text-white shadow-md hover:from-emerald-700 hover:to-teal-700 disabled:opacity-50 disabled:cursor-not-allowed"
            >
              <Check className="h-4 w-4" />
              Apply
            </Button>
          </DialogFooter>
        </FadeIn>
      </DialogContent>
    </Dialog>
  );
}
