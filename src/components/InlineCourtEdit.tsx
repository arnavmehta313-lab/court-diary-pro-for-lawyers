import React, { useState } from 'react';
import { Building2, Check, X, Loader2, Edit3 } from 'lucide-react';
import { COURT_TYPES } from '../data/mockData';

interface InlineCourtEditProps {
  initialCourt: string | undefined;
  onSave: (newCourt: string) => Promise<void> | void;
  className?: string;
}

export default function InlineCourtEdit({ initialCourt, onSave, className = '' }: InlineCourtEditProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [courtValue, setCourtValue] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  const displayValue = initialCourt && initialCourt.trim() !== '' ? initialCourt.trim() : 'Select Court';

  const handleStartEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setCourtValue(displayValue);
    setIsEditing(true);
  };

  const handleCancel = (e: React.MouseEvent) => {
    e.stopPropagation();
    setIsEditing(false);
  };

  const handleSave = async (newValue: string, e?: React.MouseEvent) => {
    if (e) e.stopPropagation();
    if (!newValue) return;

    setIsSaving(true);
    try {
      await onSave(newValue);
      setIsEditing(false);
    } catch (err) {
      console.error('Failed to save court type', err);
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
        <select
          value={courtValue}
          onChange={(e) => {
            setCourtValue(e.target.value);
            handleSave(e.target.value);
          }}
          disabled={isSaving}
          className="text-[10.5px] font-sans px-2 py-0.5 border border-slate-200 rounded bg-surface text-slate-850 focus:outline-none focus:ring-1 focus:ring-amber-500 w-36 disabled:opacity-50"
          id="inline-court-select"
        >
          {COURT_TYPES.map((ct) => (
            <option key={ct} value={ct}>
              {ct}
            </option>
          ))}
          {!COURT_TYPES.includes(courtValue) && courtValue !== 'Select Court' && (
            <option value={courtValue}>{courtValue}</option>
          )}
        </select>
        <button
          onClick={(e) => handleCancel(e)}
          disabled={isSaving}
          className="p-0.5 rounded bg-slate-50 text-slate-400 hover:bg-slate-100 border border-slate-200 disabled:opacity-40 shrink-0"
          title="Cancel"
          id="inline-court-cancel"
        >
          <X size={11} />
        </button>
      </div>
    );
  }

  return (
    <div 
      className={`inline-flex items-center gap-1 cursor-pointer select-none group/court text-[10.5px] ${className}`}
      onClick={handleStartEdit}
      title="Click to update Court/Jurisdiction"
    >
      <span className="font-mono text-slate-500 hover:text-amber-700 transition-colors flex items-center gap-1 font-medium">
        <Building2 size={10} className="text-slate-400 group-hover/court:text-amber-600 shrink-0" />
        <span>{displayValue}</span>
        <Edit3 size={10} className="text-slate-400 group-hover/court:text-amber-600 opacity-0 group-hover/court:opacity-100 transition-all ml-0.5 shrink-0" />
      </span>
    </div>
  );
}
