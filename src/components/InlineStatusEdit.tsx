import React, { useState } from 'react';
import { Check, X, Edit2 } from 'lucide-react';
import { CaseStatus } from '../types';

interface InlineStatusEditProps {
  initialStatus: CaseStatus;
  onSave: (newStatus: CaseStatus) => Promise<void> | void;
  className?: string;
}

const STATUS_OPTIONS: CaseStatus[] = ['Active', 'Stayed', 'Settled', 'Withdrawn'];

const statusColors: Record<string, string> = {
  'Active': 'bg-emerald-50 text-emerald-700 border-emerald-150 hover:bg-emerald-100/70',
  'Disposed': 'bg-rose-50 text-rose-700 border-rose-150',
  'Stayed': 'bg-amber-50 text-amber-700 border-amber-150 hover:bg-amber-100/70',
  'Settled': 'bg-blue-50 text-blue-700 border-blue-150 hover:bg-blue-100/70',
  'Withdrawn': 'bg-slate-50 text-slate-600 border-slate-150 hover:bg-slate-100/70'
};

export default function InlineStatusEdit({ initialStatus, onSave, className = '' }: InlineStatusEditProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [statusValue, setStatusValue] = useState(initialStatus);
  const [isSaving, setIsSaving] = useState(false);

  const displayValue = initialStatus || 'Active';
  const isDisposedStatus = displayValue.startsWith('Disposed');

  const handleStartEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (isDisposedStatus) return; // Prevent editing already disposed cases inline
    setStatusValue(displayValue);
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
      console.error('Failed to save case status', err);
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
          value={statusValue}
          onChange={(e) => {
            setStatusValue(e.target.value);
            handleSave(e.target.value);
          }}
          disabled={isSaving}
          className="text-[10px] font-bold font-sans px-2 py-0.5 border border-slate-200 rounded bg-surface text-slate-850 focus:outline-none focus:ring-1 focus:ring-amber-500 w-28 disabled:opacity-50"
          id="inline-status-select"
        >
          {STATUS_OPTIONS.map((st) => (
            <option key={st} value={st}>
              {st}
            </option>
          ))}
        </select>
        <button
          onClick={(e) => handleCancel(e)}
          disabled={isSaving}
          className="p-0.5 rounded bg-slate-50 text-slate-400 hover:bg-slate-100 border border-slate-200 disabled:opacity-40 shrink-0"
          title="Cancel"
          id="inline-status-cancel"
        >
          <X size={11} />
        </button>
      </div>
    );
  }

  // Determine color matching starting with 'Disposed' or exact mapping
  let baseStatusKey = displayValue;
  if (isDisposedStatus) {
    baseStatusKey = 'Disposed';
  }
  const colorClass = statusColors[baseStatusKey] || 'bg-slate-50 text-slate-705 border-slate-200';

  return (
    <div 
      className={`inline-flex items-center gap-1 select-none ${isDisposedStatus ? 'cursor-default' : 'cursor-pointer group/status'} ${className}`}
      onClick={handleStartEdit}
      title={isDisposedStatus ? undefined : "Click status to quick update"}
    >
      <span className={`inline-block font-sans text-[10px] font-bold px-2 py-0.5 rounded-full border transition-all ${colorClass}`}>
        <span className="flex items-center gap-1">
          {displayValue}
          {!isDisposedStatus && (
            <Edit2 size={8} className="opacity-0 group-hover/status:opacity-100 transition-opacity text-slate-400" />
          )}
        </span>
      </span>
    </div>
  );
}
