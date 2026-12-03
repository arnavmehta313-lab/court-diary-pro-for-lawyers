import React, { useState, useRef, useEffect } from 'react';
import { Check, X, Loader2, Edit3, Plus } from 'lucide-react';

interface InlineJudgeEditProps {
  initialJudgeName: string | undefined;
  onSave: (newJudgeName: string) => Promise<void> | void;
  className?: string;
}

export default function InlineJudgeEdit({ initialJudgeName, onSave, className = '' }: InlineJudgeEditProps) {
  const [isEditing, setIsEditing] = useState(false);
  const [judgeValue, setJudgeValue] = useState('');
  const [isSaving, setIsSaving] = useState(false);
  const inputRef = useRef<HTMLInputElement>(null);

  const displayValue = initialJudgeName && initialJudgeName.trim() !== 'Not Assigned' ? initialJudgeName.trim() : '';

  useEffect(() => {
    if (isEditing && inputRef.current) {
      inputRef.current.focus();
      inputRef.current.select();
    }
  }, [isEditing]);

  const handleStartEdit = (e: React.MouseEvent) => {
    e.stopPropagation();
    setJudgeValue(displayValue);
    setIsEditing(true);
  };

  const handleCancel = (e: React.MouseEvent | React.KeyboardEvent) => {
    e.stopPropagation();
    setIsEditing(false);
  };

  const handleSave = async (e?: React.MouseEvent | React.KeyboardEvent) => {
    if (e) e.stopPropagation();
    
    const trimmedValue = judgeValue.trim();
    setIsSaving(true);
    try {
      await onSave(trimmedValue);
      setIsEditing(false);
    } catch (err) {
      console.error('Failed to save judge name', err);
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
          value={judgeValue}
          onChange={(e) => setJudgeValue(e.target.value)}
          onKeyDown={handleKeyDown}
          disabled={isSaving}
          placeholder="Judge's name"
          className="text-[10.5px] font-sans px-2 py-0.5 border border-slate-200 rounded bg-surface text-slate-800 focus:outline-none focus:ring-1 focus:ring-amber-500 w-36 disabled:opacity-50"
          id="inline-judge-picker"
        />
        <div className="flex gap-1 shrink-0">
          <button
            onClick={handleSave}
            disabled={isSaving}
            className="p-0.5 rounded bg-emerald-50 text-emerald-700 hover:bg-emerald-100 border border-emerald-250 disabled:opacity-40"
            title="Save Judge"
            id="inline-judge-save"
          >
            {isSaving ? <Loader2 size={11} className="animate-spin" /> : <Check size={11} />}
          </button>
          <button
            onClick={handleCancel}
            disabled={isSaving}
            className="p-0.5 rounded bg-slate-50 text-slate-400 hover:bg-slate-100 border border-slate-200 disabled:opacity-40"
            title="Cancel"
            id="inline-judge-cancel"
          >
            <X size={11} />
          </button>
        </div>
      </div>
    );
  }

  return (
    <div 
      className={`inline-flex items-center gap-1 cursor-pointer select-none group/judge mt-1 text-[10.5px] ${className}`}
      onClick={handleStartEdit}
      title="Click to update Judge name"
    >
      {displayValue ? (
        <span className="inline-flex items-center gap-1 font-sans text-slate-500 hover:text-amber-700 transition-colors font-medium">
          <span className="italic">Judge: {displayValue}</span>
          <Edit3 size={10} className="text-slate-400 group-hover/judge:text-amber-600 opacity-0 group-hover/judge:opacity-100 transition-all ml-0.5" />
        </span>
      ) : (
        <span className="inline-flex items-center gap-1 font-sans text-slate-400 hover:text-amber-700 group-hover/judge:text-amber-600 transition-colors font-medium.5">
          <Plus size={10} className="text-slate-400 group-hover/judge:text-amber-600 shrink-0" />
          <span>Add Judge Name</span>
        </span>
      )}
    </div>
  );
}
