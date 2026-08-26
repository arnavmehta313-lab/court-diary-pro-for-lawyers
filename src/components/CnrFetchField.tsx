import React, { useState } from 'react';
import { Search, Loader2, AlertTriangle } from 'lucide-react';
import { httpsCallable } from 'firebase/functions';
import { functionsClient } from '../lib/firebase';

interface ExtractedCaseDetails {
  title: string;
  courtName: string;
  judgeName: string;
  nextDate: string; // DD-MM-YYYY
  stage: string;
}

interface CnrFetchFieldProps {
  cnrNumber: string;
  onCnrChange: (value: string) => void;
  // Called only after a successful fetch - the parent decides what to
  // do with the extracted fields (pre-fill its own form state). This
  // component never writes directly to Firestore or auto-saves anything.
  onFetched: (details: ExtractedCaseDetails) => void;
}

/**
 * Self-contained CNR (Case Number Record) lookup field.
 *
 * IMPORTANT CONTEXT FOR WHOEVER MAINTAINS THIS:
 * eCourts has no personal user login - this looks up a single case by
 * its public CNR number through a paid third-party data provider, then
 * uses Gemini to extract structured fields from whatever that provider
 * returns (since the provider's response format isn't a stable,
 * guaranteed shape). See functions/src/index.ts (fetchCnrDetails) for
 * the backend implementation and required setup steps.
 */
export default function CnrFetchField({ cnrNumber, onCnrChange, onFetched }: CnrFetchFieldProps) {
  const [isFetching, setIsFetching] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const handleFetch = async () => {
    const trimmed = cnrNumber.trim();
    if (!trimmed) {
      setErrorMessage('Enter a CNR number first.');
      return;
    }

    setIsFetching(true);
    setErrorMessage('');

    try {
      const callFetchCnrDetails = httpsCallable(functionsClient, 'fetchCnrDetails');
      const result = await callFetchCnrDetails({ cnrNumber: trimmed });
      const data = result.data as ExtractedCaseDetails;
      onFetched(data);
    } catch (err: any) {
      // The Cloud Function already returns a clear, user-safe message
      // for known failure cases (provider down, unparseable response).
      // Fall back to a generic version for anything unexpected.
      const message =
        err?.message && typeof err.message === 'string'
          ? err.message
          : 'Could not auto-fetch case details. The eCourts data source may have changed or be temporarily unavailable. Please enter details manually.';
      setErrorMessage(message);
    } finally {
      setIsFetching(false);
    }
  };

  return (
    <div className="space-y-2">
      <label className="block text-xs font-bold font-sans text-slate-700">
        CNR Number <span className="text-slate-400 font-normal">(optional - different from Case Number)</span>
      </label>
      <p className="text-[10px] text-slate-400 leading-snug -mt-1">
        CNR is a separate 16-character ID issued by eCourts (e.g. MHAU01-001234-2024) -
        it is not the same as your Case Number / Reference above. If you don't have
        it noted, leave this blank; you don't need it to use the app.
      </p>
      <div className="flex items-center gap-2">
        <input
          type="text"
          value={cnrNumber}
          onChange={(e) => {
            onCnrChange(e.target.value);
            if (errorMessage) setErrorMessage('');
          }}
          placeholder="eCourts CNR, e.g. MHAU01-001234-2024 (not your Case Number)"
          className="flex-1 px-3 py-2 border border-slate-200 rounded-lg text-sm font-mono focus:outline-none focus:ring-2 focus:ring-amber-500 focus:border-amber-500"
          disabled={isFetching}
        />
        <button
          type="button"
          onClick={handleFetch}
          disabled={isFetching || !cnrNumber.trim()}
          className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold shrink-0 transition-colors"
        >
          {isFetching ? (
            <>
              <Loader2 size={14} className="animate-spin" />
              <span>Fetching...</span>
            </>
          ) : (
            <>
              <Search size={14} />
              <span>Fetch from eCourts</span>
            </>
          )}
        </button>
      </div>

      {errorMessage && (
        <div className="flex items-start gap-1.5 text-[11px] text-amber-800 bg-amber-50 border border-amber-200 rounded-lg px-2.5 py-2">
          <AlertTriangle size={13} className="shrink-0 mt-0.5" />
          <span>{errorMessage}</span>
        </div>
      )}


      <p className="text-[10px] text-slate-400 leading-snug">
        Fetched details will pre-fill the fields below for you to review.
        Nothing is saved automatically.
      </p>
    </div>
  );
}
