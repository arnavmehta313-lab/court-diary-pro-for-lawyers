import React, { useState } from 'react';
import { Calendar, Check, X, Loader2 } from 'lucide-react';

interface InlineDateEditProps {
  initialDate: string | undefined;
  onSave: (newDate: string) => Promise<void> | void;
  className?: string;
  isOverdue?: boolean;
}

export default function InlineDateEdit({ initialDate, onSave, className = '', isOverdue = false }: InlineDateEditProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [dateValue, setDateValue] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  // Helper: Convert DD-MM-YYYY to YYYY-MM-DD for <input type="date">
  const toYYYYMMDD = (dStr: string | undefined): string => {
    if (!dStr) return '';
    const parts = dStr.split('-');
    if (parts.length !== 3) return '';
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  };

  // Helper: Convert YYYY-MM-DD to DD-MM-YYYY
  const toDDMMYYYY = (dStr: string): string => {
    if (!dStr) return '';
    const parts = dStr.split('-');
    if (parts.length !== 3) return '';
    return `${parts[2]}-${parts[1]}-${parts[0]}`;
  };

  const handleStartEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setDateValue(toYYYYMMDD(initialDate));
    setIsEditing(true);
  };

  const handleCancel = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(false);
  };

  const handleSave = async (e: React.MouseEvent) => {
    e.stopPropagation();
    if (!dateValue) return;

    const formattedDate = toDDMMYYYY(dateValue);
    if (!formattedDate) return;

    setIsSaving(true);
    try {
      await onSave(formattedDate);
      setIsEditing(false);
    } catch (err) {
      console.error('Failed to save next hearing date', err);
    } finally {
      setIsSaving(false);
    }
  };

  if (isEditing) {
    return (
      <div 
        className={`inline-flex items-center gap-1.5 p-1 bg-amber-50 rounded-lg border border-amber-200/60 shadow-sm ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        <input
          type="date"
          value={dateValue}
          onChange={(e) => setDateValue(e.target.value)}
          disabled={isSaving}
          className="text-[11px] font-mono px-1.5 py-0.5 border border-slate-200 rounded bg-surface text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500 w-28 disabled:opacity-50"
          id="inline-date-picker"
        />
        <div className="flex gap-1 shrink-0">
          <button
            onClick={handleSave}
            disabled={!dateValue || isSaving}
            className="p-0.5 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-250 disabled:opacity-40"
            title="Save Date"
            id="inline-date-save"
          >
            {isSaving ? <Loader2 size={11} className="animate-spin" /> : <Check size={11} />}
          </button>
          <button
            onClick={handleCancel}
            disabled={isSaving}
            className="p-0.5 rounded bg-slate-50 text-slate-400 hover:bg-slate-100 border border-slate-200 disabled:opacity-40"
            title="Cancel"
            id="inline-date-cancel"
          >
            <X size={11} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div 
      className={`inline-flex items-center gap-1.5 group/inline cursor-pointer select-none ${className}`}
      onClick={handleStartEdit}
      title="Click next date to quick update"
    >
      <span className={`font-mono font-bold text-[11px] px-2 py-0.5 rounded border flex items-center gap-1.5 transition-colors ${
        isOverdue 
          ? 'bg-rose-100/90 text-rose-800 border-rose-350' 
          : 'text-slate-800 bg-slate-100/80 border-slate-200/60 group-hover/inline:bg-amber-50 group-hover/inline:border-amber-205 group-hover/inline:text-amber-800'
      }`}>
        <Calendar size={10} className={isOverdue ? 'text-rose-600' : 'text-amber-500'} />
        <span>{initialDate || 'Not Scheduled'}</span>
      </span>
    </div>
  );
}
