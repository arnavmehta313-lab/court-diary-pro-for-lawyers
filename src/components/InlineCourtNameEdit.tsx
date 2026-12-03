import React, { useState, useRef, useEffect } from 'react';
import { Check, X, Loader2, Edit3, MapPin } from 'lucide-react';

interface InlineCourtNameEditProps {
  initialCourtName: string | undefined;
  onSave: (newCourtName: string) => Promise<void> | void;
  className?: string;
}

export default function InlineCourtNameEdit({ initialCourtName, onSave, className = '' }: InlineCourtNameEditProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [courtNameValue, setCourtNameValue] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const displayValue = initialCourtName && initialCourtName.trim() !== '' ? initialCourtName.trim() : 'Enter Courtroom/Venue';

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleStartEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCourtNameValue(initialCourtName && initialCourtName.trim() !== '' ? initialCourtName.trim() : '');
    setIsEditing(true);
  };

  const handleCancel = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    setIsEditing(false);
  };

  const handleSave = async (e?: React.MouseEvent | React.KeyboardEvent) => {
    if (e) e.stopPropagation();
    
    const trimmedValue = courtNameValue.trim();
    setIsSaving(true);
    try {
      await onSave(trimmedValue);
      setIsEditing(false);
    } catch (err) {
      console.error('Failed to save courtroom name', err);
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
          value={courtNameValue}
          onChange={(e) => setCourtNameValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isSaving}
          placeholder="Courtroom / Forum Venue"
          className="text-[10.5px] font-sans px-2 py-0.5 border border-slate-200 rounded bg-surface text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500 w-44 disabled:opacity-50"
          id="inline-court-name-picker"
        />
        <div className="flex gap-1 shrink-0">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="p-0.5 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-250 disabled:opacity-40 cursor-pointer"
            title="Save Courtroom"
            id="inline-court-name-save"
          >
            {isSaving ? <Loader2 size={11} className="animate-spin" /> : <Check size={11} />}
          </button>
          <button
            onClick={handleCancel}
            disabled={isSaving}
            className="p-0.5 rounded bg-slate-50 text-slate-400 hover:bg-slate-100 border border-slate-200 disabled:opacity-40 cursor-pointer"
            title="Cancel"
            id="inline-court-name-cancel"
          >
            <X size={11} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div 
      className={`inline-flex items-center gap-1 cursor-pointer select-none group/court-name text-[11px] ${className}`}
      onClick={handleStartEdit}
      title="Click to update Courtroom / Forum Venue"
    >
      <span className="font-sans text-slate-800 hover:text-amber-700 font-semibold transition-colors flex items-center gap-1 truncate max-w-[200px]">
        <MapPin size={10} className="text-slate-400 group-hover/court-name:text-amber-600 shrink-0" />
        <span className="truncate">{displayValue}</span>
        <Edit3 size={10} className="text-slate-400 group-hover/court-name:text-amber-600 opacity-0 group-hover/court-name:opacity-100 transition-all ml-0.5 shrink-0" />
      </span>
    </div>
  );
}
