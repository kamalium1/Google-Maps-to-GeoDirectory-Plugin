"use client";

import * as React from "react";
import { Check, Edit3, Eraser, Loader2 } from "lucide-react";

import type { Place } from "@/lib/types";
import { useStore } from "@/lib/store";
import { useToast } from "@/hooks/use-toast";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";

type EditableField = "city" | "region" | "country" | "categories" | "tags" | "aiCategory";

const FIELD_LABELS: Record<EditableField, string> = {
  city: "City",
  region: "Region",
  country: "Country",
  categories: "Categories",
  tags: "Tags",
  aiCategory: "AI category",
};

const ARRAY_FIELDS: EditableField[] = ["categories", "tags"];

export interface BulkEditDialogProps {
  open: boolean;
  onClose: () => void;
  selectedPlaces: Place[];
}

export function BulkEditDialog({ open, onClose, selectedPlaces }: BulkEditDialogProps) {
  const { toast } = useToast();
  const updatePlace = useStore((s) => s.updatePlace);

  const [field, setField] = React.useState<EditableField>("city");
  const [value, setValue] = React.useState("");
  const [applying, setApplying] = React.useState(false);

  const isArray = ARRAY_FIELDS.includes(field);

  // Reset value when dialog opens
  React.useEffect(() => {
    if (open) {
      setField("city");
      setValue("");
      setApplying(false);
    }
  }, [open]);

  const handleApply = async (clear = false) => {
    if (selectedPlaces.length === 0) return;
    setApplying(true);
    try {
      let parsed: string | string[] | undefined;
      if (clear) {
        parsed = undefined;
      } else if (isArray) {
        parsed = value
          .split(",")
          .map((s) => s.trim())
          .filter(Boolean);
        if ((parsed as string[]).length === 0) parsed = undefined;
      } else {
        parsed = value.trim() || undefined;
      }

      for (const p of selectedPlaces) {
        updatePlace(p.id, { [field]: parsed } as Partial<Place>);
      }
      toast({
        title: clear ? "Field cleared" : "Bulk edit applied",
        description: `${selectedPlaces.length} place${selectedPlaces.length === 1 ? "" : "s"} updated (${FIELD_LABELS[field]}).`,
      });
      onClose();
    } finally {
      setApplying(false);
    }
  };

  return (
    <Dialog open={open} onOpenChange={(o) => !o && onClose()}>
      <DialogContent className="sm:max-w-md">
        <DialogHeader>
          <DialogTitle className="flex items-center gap-2">
            <Edit3 className="size-4 text-primary" aria-hidden />
            Bulk edit {selectedPlaces.length} place{selectedPlaces.length === 1 ? "" : "s"}
          </DialogTitle>
          <DialogDescription>
            Apply a single value to every selected place at once. For categories and tags, use
            comma-separated values.
          </DialogDescription>
        </DialogHeader>

        <div className="grid gap-4 py-2">
          <div className="grid gap-1.5">
            <Label htmlFor="bulk-field">Field to edit</Label>
            <Select value={field} onValueChange={(v) => setField(v as EditableField)}>
              <SelectTrigger id="bulk-field" className="w-full">
                <SelectValue />
              </SelectTrigger>
              <SelectContent>
                {(Object.keys(FIELD_LABELS) as EditableField[]).map((f) => (
                  <SelectItem key={f} value={f}>
                    {FIELD_LABELS[f]}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          </div>

          <div className="grid gap-1.5">
            <Label htmlFor="bulk-value">
              New value {isArray && <span className="text-xs text-muted-foreground">(comma-separated)</span>}
            </Label>
            {isArray ? (
              <Textarea
                id="bulk-value"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={field === "categories" ? "mosque, islamic centre" : "halal, family-friendly"}
                rows={3}
              />
            ) : (
              <Input
                id="bulk-value"
                value={value}
                onChange={(e) => setValue(e.target.value)}
                placeholder={`New ${FIELD_LABELS[field].toLowerCase()}`}
              />
            )}
          </div>

          <div className="rounded-md border border-dashed bg-muted/30 p-3 text-xs text-muted-foreground">
            Affected places:{" "}
            <span className="font-medium text-foreground">{selectedPlaces.length}</span>
            <ul className="mt-1 line-clamp-3 list-disc pl-4">
              {selectedPlaces.slice(0, 5).map((p) => (
                <li key={p.id}>{p.title}</li>
              ))}
              {selectedPlaces.length > 5 && <li>… and {selectedPlaces.length - 5} more</li>}
            </ul>
          </div>
        </div>

        <DialogFooter className="gap-2 sm:justify-between">
          <Button
            variant="outline"
            onClick={() => handleApply(true)}
            disabled={applying || selectedPlaces.length === 0}
          >
            {applying ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Eraser className="size-4" aria-hidden />}
            Clear field
          </Button>
          <div className="flex gap-2">
            <Button variant="ghost" onClick={onClose} disabled={applying}>
              Cancel
            </Button>
            <Button
              onClick={() => handleApply(false)}
              disabled={applying || (!value.trim() && !isArray) || selectedPlaces.length === 0}
            >
              {applying ? <Loader2 className="size-4 animate-spin" aria-hidden /> : <Check className="size-4" aria-hidden />}
              Apply to {selectedPlaces.length} place{selectedPlaces.length === 1 ? "" : "s"}
            </Button>
          </div>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}

export default BulkEditDialog;
