import React, { useState, useRef, useEffect } from 'react';
import { Check, X, Loader2, Edit3, ScanLine } from 'lucide-react';

interface InlineCnrEditProps {
  initialCnrNumber: string | undefined;
  onSave: (newCnrNumber: string) => Promise<void> | void;
  className?: string;
}

/**
 * Quick inline editor for a case's CNR (Case Number Record) - lets the
 * advocate backfill this onto cases created before the CNR/eCourts
 * lookup feature existed, without opening the full Case Detail Modal.
 */
export default function InlineCnrEdit({ initialCnrNumber, onSave, className = '' }: InlineCnrEditProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [cnrValue, setCnrValue] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const hasCnr = !!(initialCnrNumber && initialCnrNumber.trim() !== '');
  const displayValue = hasCnr ? initialCnrNumber!.trim() : '+ Add CNR';

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleStartEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCnrValue(hasCnr ? initialCnrNumber!.trim() : '');
    setIsEditing(true);
  };

  const handleCancel = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    setIsEditing(false);
  };

  const handleSave = async (e?: React.MouseEvent | React.KeyboardEvent) => {
    if (e) e.stopPropagation();

    const trimmedValue = cnrValue.trim();
    setIsSaving(true);
    try {
      await onSave(trimmedValue);
      setIsEditing(false);
    } catch (err) {
      console.error('Failed to save CNR number', err);
    } finally {
      setIsSaving(false);
    }
  };

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    e.stopPropagation();
    if (e.key === 'Enter') {
      handleSave(e);
    } else if (e.key === 'Escape') {
      handleCancel(e);
    }
  };

  if (isEditing) {
    return (
      <div
        className={`inline-flex items-center gap-1.5 p-1 bg-amber-50 rounded-lg border border-amber-200/60 shadow-sm ${className}`}
        onClick={(e) => e.stopPropagation()}
      >
        <input
          ref={inputRef}
          type="text"
          value={cnrValue}
          onChange={(e) => setCnrValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isSaving}
          placeholder="eCourts CNR (not Case Number), e.g. MHAU01-001234-2024"
          className="text-[10.5px] font-mono px-2 py-0.5 border border-slate-200 rounded bg-surface text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500 w-40 disabled:opacity-50"
          id="inline-cnr-picker"
        />
        <div className="flex gap-1 shrink-0">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="p-0.5 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-250 disabled:opacity-40 cursor-pointer"
            title="Save CNR"
            id="inline-cnr-save"
          >
            {isSaving ? <Loader2 size={11} className="animate-spin" /> : <Check size={11} />}
          </button>
          <button
            onClick={handleCancel}
            disabled={isSaving}
            className="p-0.5 rounded bg-slate-50 text-slate-400 hover:bg-slate-100 border border-slate-200 disabled:opacity-40 cursor-pointer"
            title="Cancel"
            id="inline-cnr-cancel"
          >
            <X size={11} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div
      className={`inline-flex items-center gap-1 cursor-pointer select-none group/cnr text-[11px] ${className}`}
      onClick={handleStartEdit}
      title={hasCnr ? 'Click to update CNR Number (the 16-character eCourts ID, not your Case Number)' : 'Click to add eCourts CNR Number - a separate ID from your Case Number, used for eCourts lookups'}
    >
      <span className={`font-mono ${hasCnr ? 'text-slate-600' : 'text-amber-700'} hover:text-amber-700 font-semibold transition-colors flex items-center gap-1 truncate max-w-[180px]`}>
        <ScanLine size={10} className="text-slate-400 group-hover/cnr:text-amber-600 shrink-0" />
        <span className="truncate">{displayValue}</span>
        {hasCnr && (
          <Edit3 size={10} className="text-slate-400 group-hover/cnr:text-amber-600 opacity-0 group-hover/cnr:opacity-100 transition-all ml-0.5 shrink-0" />
        )}
      </span>
    </div>
  );
}
