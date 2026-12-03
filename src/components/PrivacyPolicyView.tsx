import React, { useState } from 'react';
import { Shield, FileText, ArrowLeft, CheckCircle, Scale, Trash2, Edit, Check } from 'lucide-react';

interface PrivacyPolicyViewProps {
  setCurrentTab: (tab: string) => void;
}

export default function PrivacyPolicyView({ setCurrentTab }: PrivacyPolicyViewProps) {
  const [subTab, setSubTab] = useState<'policy' | 'terms'>('policy');

  return (
    <div className="space-y-6 max-w-4xl mx-auto" id="privacy-policy-view-root">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4 bg-surface p-6 rounded-xl border border-slate-100 shadow-sm">
        <div className="space-y-1">
          <div className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-semibold bg-blue-50 text-blue-700 border border-blue-100">
            <Shield size={13} />
            <span>DPDPA 2023 Compliant Draft</span>
          </div>
          <h2 className="font-sans text-2xl font-bold text-slate-950 tracking-tight mt-1">
            Compliance & Legal Center
          </h2>
          <p className="text-xs text-slate-500">
            Acknowledge data principles, terms of use, and rights under India's Digital Personal Data Protection Act, 2023
          </p>
        </div>
        <button
          onClick={() => setCurrentTab('dashboard')}
          className="inline-flex items-center gap-1.5 px-3.5 py-1.5 rounded-lg border border-slate-200 bg-surface hover:bg-slate-50 text-slate-700 text-xs font-semibold transition-colors cursor-pointer self-start sm:self-center"
        >
          <ArrowLeft size={14} />
          <span>Back to Dashboard</span>
        </button>
      </div>

      {/* Tabs */}
      <div className="flex border-b border-slate-200 bg-surface px-6 pt-3 rounded-t-xl border-x border-t border-slate-100" id="compliance-tabs">
        <button
          onClick={() => setSubTab('policy')}
          className={`pb-3 text-xs font-bold uppercase tracking-wider transition-colors border-b-2 mr-6 ${
            subTab === 'policy'
              ? 'border-amber-500 text-slate-900'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Privacy Policy
        </button>
        <button
          onClick={() => setSubTab('terms')}
          className={`pb-3 text-xs font-bold uppercase tracking-wider transition-colors border-b-2 ${
            subTab === 'terms'
              ? 'border-amber-500 text-slate-900'
              : 'border-transparent text-slate-400 hover:text-slate-600'
          }`}
        >
          Terms of Use
        </button>
      </div>

      {/* Main Content Area */}
      <div className="bg-surface p-6 sm:p-8 rounded-b-xl border-x border-b border-slate-100 shadow-sm space-y-6">
        {subTab === 'policy' ? (
          <div className="space-y-6 text-sm text-slate-600 leading-relaxed font-sans">
            <div className="border-l-4 border-amber-500 bg-amber-50/50 p-4 rounded-r-lg">
              <p className="text-xs text-amber-800 font-semibold uppercase tracking-wider font-mono">India DPDPA, 2023 Compliance Notice</p>
              <p className="text-xs text-slate-600 mt-1">
                This is a compliant policy draft prepared under the <strong>Digital Personal Data Protection Act, 2023 (DPDPA)</strong>. 
                As a legal practitioner ("Data Fiduciary"), you enter personal information of clients ("Data Principals"). 
                Please review this draft carefully before utilizing actual client data.
              </p>
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900 font-sans border-b pb-1.5 border-slate-100 mb-2.5">
                1. What Personal Data We Process
              </h3>
              <p>
                In order to provide legal practice management, scheduling, and reminder capabilities, the system collects and processes:
              </p>
              <ul className="list-disc list-inside mt-2 space-y-1.5 pl-2 text-xs">
                <li><strong className="text-slate-800">Counselor Profile Data:</strong> Full Name, Email Address, Chamber Mobile Number, and login credentials.</li>
                <li><strong className="text-slate-800">Client Personal Information:</strong> Client Name, Mobile Contact Number, and email addresses.</li>
                <li><strong className="text-slate-800">Case/Litigation Details:</strong> Case title, docket numbers, trial history, court remarks, next trial dates, and stage progression.</li>
              </ul>
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900 font-sans border-b pb-1.5 border-slate-100 mb-2.5">
                2. Purpose of Processing
              </h3>
              <p>
                We process your and your clients' digital personal data solely for the following specified, lawful purposes:
              </p>
              <ul className="list-disc list-inside mt-2 space-y-1.5 pl-2 text-xs">
                <li>To maintain a secure calendar and digital daily diary for trial management.</li>
                <li>To generate formatted cause-lists and printable case histories.</li>
                <li>To send scheduled hearing reminders to clients via integrated email channels.</li>
              </ul>
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900 font-sans border-b pb-1.5 border-slate-100 mb-2.5">
                3. Data Storage & Security
              </h3>
              <p>
                All information entered into the system is stored securely on <strong>Firebase Firestore</strong>, backed by Google Cloud's enterprise-grade infrastructure. 
                Data is isolated dynamically at the database query and security rule levels, ensuring that no logged-in user can ever view, modify, or access another user's sandboxed client or case documents (strict anti-IDOR enforcement).
              </p>
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900 font-sans border-b pb-1.5 border-slate-100 mb-2.5">
                4. Disclosure & Sharing Limits
              </h3>
              <p>
                We strictly adhere to a <strong>no-sharing policy</strong>. Personal data entered into this workspace is never sold, traded, or shared with third-party advertising or analytics networks. 
                Client emails and contacts are utilized exclusively to dispatch automated hearing alerts as configured by your chamber settings.
              </p>
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900 font-sans border-b pb-1.5 border-slate-100 mb-2.5">
                5. Rights of the Data Principal
              </h3>
              <p>
                Under the Digital Personal Data Protection Act, 2023, you and your clients are granted complete rights over your personal data:
              </p>
              <div className="grid gap-3 sm:grid-cols-3 mt-3">
                <div className="border border-slate-150 p-3 rounded-lg bg-slate-50 space-y-1">
                  <div className="flex items-center gap-1.5 text-blue-600 font-bold text-xs font-sans">
                    <CheckCircle size={14} />
                    <span>Right to Consent</span>
                  </div>
                  <p className="text-[10.5px] text-slate-500 leading-normal">Processing only proceeds upon clear, unambiguous, affirmative consent provided on first login.</p>
                </div>
                <div className="border border-slate-150 p-3 rounded-lg bg-slate-50 space-y-1">
                  <div className="flex items-center gap-1.5 text-blue-600 font-bold text-xs font-sans">
                    <Edit size={14} />
                    <span>Right to Correction</span>
                  </div>
                  <p className="text-[10.5px] text-slate-500 leading-normal">You can instantly correct, modify, or update advocate profile data or client case fields inline in real-time.</p>
                </div>
                <div className="border border-slate-150 p-3 rounded-lg bg-slate-50 space-y-1">
                  <div className="flex items-center gap-1.5 text-blue-600 font-bold text-xs font-sans">
                    <Trash2 size={14} />
                    <span>Right to Erasure</span>
                  </div>
                  <p className="text-[10.5px] text-slate-500 leading-normal">You have the absolute right to purge all files, cases, settings, and delete your profile permanently under settings.</p>
                </div>
              </div>
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900 font-sans border-b pb-1.5 border-slate-100 mb-2.5">
                6. Contact for Grievances
              </h3>
              <p className="text-xs">
                For questions regarding data processing, privacy queries, or to exercise rights under DPDPA, contact our acting Data Protection Officer (DPO) at{' '}
                <a href="mailto:privacy@courtdiarypro.legal" className="text-blue-600 hover:underline font-mono">privacy@courtdiarypro.legal</a>.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6 text-sm text-slate-600 leading-relaxed font-sans">
            <div>
              <h3 className="text-base font-bold text-slate-900 font-sans border-b pb-1.5 border-slate-100 mb-2.5">
                1. Nature of Service
              </h3>
              <p>
                <strong>Court Diary Pro</strong> is a software-as-a-service practice management utility designed to assist legal practitioners in organizing court listings, daily diary sheets, and client communications. 
                The application, calendar schedules, notifications, and associated services <strong>do not constitute legal advice</strong> and should not be relied upon as a substitute for professional legal counsel.
              </p>
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900 font-sans border-b pb-1.5 border-slate-100 mb-2.5">
                2. User Responsibility
              </h3>
              <p>
                As an advocate, counselor, or legal professional utilizing this platform, you are solely responsible for:
              </p>
              <ul className="list-disc list-inside mt-2 space-y-1.5 pl-2 text-xs">
                <li>Verifying the accuracy, timeliness, and validity of all scheduled hearings and dates against official court cause-lists.</li>
                <li>Obtaining required prior consent from client contacts ("Data Principals") before registering their numbers or emails for alert transmissions.</li>
                <li>Ensuring proper compliance with security standards on local browser devices used to access this workspace.</li>
              </ul>
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900 font-sans border-b pb-1.5 border-slate-100 mb-2.5">
                3. Limitation of Liability
              </h3>
              <p>
                The platform is provided on an "as-is" and "as-available" basis without warranties of any kind. 
                We shall not be liable for any administrative or litigation errors, missed court dates, trial defaults, or communication alerts delayed due to external SMTP network constraints.
              </p>
            </div>

            <div>
              <h3 className="text-base font-bold text-slate-900 font-sans border-b pb-1.5 border-slate-100 mb-2.5">
                4. Progressive Web Application (PWA) Nature
              </h3>
              <p>
                This application is delivered as an installable <strong>Progressive Web App (PWA)</strong> directly from your browser, rather than compiled and downloaded from native app stores. 
                By installing this PWA, you acknowledge it utilizes standard browser technologies for offline capabilities and cached responsiveness.
              </p>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
