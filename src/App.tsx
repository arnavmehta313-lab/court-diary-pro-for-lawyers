import { useState, useEffect, lazy, Suspense } from 'react';
import { Menu, Scale, AlertCircle, X, CheckCircle, Bell } from 'lucide-react';
import { Case, NotificationSettings, CommLog, getTodayDDMMYYYY, normalizeDateToDDMMYYYY } from './types';
import { 
  INITIAL_CASES, 
  INITIAL_NOTIFICATIONS, 
  DEFAULT_SETTINGS 
} from './data/mockData';

// Firebase core & config imports
import { auth, db, handleFirestoreError, OperationType } from './lib/firebase';
import { User as FirebaseUser, signOut, deleteUser } from 'firebase/auth';
import { doc, setDoc, onSnapshot, collection, deleteDoc, getDocs, serverTimestamp, query, orderBy, writeBatch } from 'firebase/firestore';

// Gating authentication container
import AuthGate from './components/AuthGate';

// Modular view imports
import Sidebar from './components/Sidebar';
import DashboardView from './components/DashboardView';
import CasesView from './components/CasesView';
import AddCaseWizard from './components/AddCaseWizard';
import DailyDiaryView from './components/DailyDiaryView';
import CauseListView from './components/CauseListView';
import UpcomingHearingsView from './components/UpcomingHearingsView';
import CalendarView from './components/CalendarView';
import NotificationsView from './components/NotificationsView';
import ReportsView from './components/ReportsView';
import SettingsView from './components/SettingsView';
import PrivacyPolicyView from './components/PrivacyPolicyView';
import PageSkeleton from './components/PageSkeleton';
import FloatingAIChat from './components/FloatingAIChat';
import BackupView from './components/BackupView';
import QuickSearch from './components/QuickSearch';
import EcourtsSyncModal from './components/EcourtsSyncModal';
import { useDesktopReminders } from './lib/useDesktopReminders';
import { desktop, isDesktopApp } from './lib/desktop';

const CaseDetailModal = lazy(() => import('./components/CaseDetailModal'));

export default function App() {
  const TODAY = getTodayDDMMYYYY();

  // --- Orchestrated States ---
  const [currentUser, setCurrentUser] = useState<FirebaseUser | null>(null);
  const [userProfileName, setUserProfileName] = useState<string>('');
  const [cases, setCases] = useState<Case[]>([]);
  const [logs, setLogs] = useState<CommLog[]>([]);
  const [settings, setSettings] = useState<NotificationSettings>(DEFAULT_SETTINGS);

  // PWA Installation State
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);
  const [showInstallBtn, setShowInstallBtn] = useState(true); // Default true to allow manual install tips

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      e.preventDefault();
      setDeferredPrompt(e);
      setShowInstallBtn(true);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!deferredPrompt) {
      if (typeof window !== 'undefined' && (window as any).showAppToast) {
        (window as any).showAppToast('To install, open your browser settings and select "Install App" or "Add to Home Screen".', 'info');
      }
      return;
    }
    deferredPrompt.prompt();
    const { outcome } = await deferredPrompt.userChoice;
    if (outcome === 'accepted') {
      console.log('User accepted the PWA install prompt');
      setDeferredPrompt(null);
    }
  };

  // Layout & Navigation state
  const [activeTab, setActiveTab] = useState<string>('dashboard');
  const [sidebarOpen, setSidebarOpen] = useState(false);
  
  // Page Transition & Skeletal Screen state (> 2s wait time requirement)
  const [isNavigatingTab, setIsNavigatingTab] = useState<boolean>(false);
  const [showPageSkeleton, setShowPageSkeleton] = useState<boolean>(false);
  const [pendingTab, setPendingTab] = useState<string>('dashboard');
  const [simulatedSlowNav, setSimulatedSlowNav] = useState<boolean>(false);

  const handleNavigateTab = (newTab: string, forceSlow: boolean = false) => {
    if (newTab === activeTab && !isNavigatingTab && !forceSlow) {
      setSidebarOpen(false);
      return;
    }

    setPendingTab(newTab);
    setIsNavigatingTab(true);
    setShowPageSkeleton(false);
    setSidebarOpen(false);

    // Trigger skeletal screen if page navigation wait time exceeds 2 seconds (2000ms)
    const skeletonTimer = setTimeout(() => {
      setShowPageSkeleton(true);
    }, 2000);

    // Calculate total duration based on whether simulated slow navigation is active
    const totalDuration = (forceSlow || simulatedSlowNav) ? 2800 : 250;

    const completionTimer = setTimeout(() => {
      clearTimeout(skeletonTimer);
      setActiveTab(newTab);
      setIsNavigatingTab(false);
      setShowPageSkeleton(false);
    }, totalDuration);
  };
  
  // Custom Filters & Selectors shared across views
  const [casesFilter, setCasesFilter] = useState<string>('all');
  const [selectedDiaryDate, setSelectedDiaryDate] = useState<string>(TODAY);
  const [selectedCase, setSelectedCase] = useState<Case | null>(null);

  const [caseError, setCaseError] = useState<string | null>(null);

  // eCourts date-update panel (opened from the dashboard, a case, the tray or Ctrl+K)
  const [ecourtsSync, setEcourtsSync] = useState<{ caseId?: string } | null>(null);
  useEffect(() => {
    const open = (e: Event) => setEcourtsSync({ caseId: (e as CustomEvent).detail?.caseId });
    window.addEventListener('cdp-open-ecourts-sync', open);
    return () => window.removeEventListener('cdp-open-ecourts-sync', open);
  }, []);

  // Ctrl+K quick search palette
  const [searchOpen, setSearchOpen] = useState(false);
  useEffect(() => {
    const onKey = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') {
        e.preventDefault();
        setSearchOpen((o) => !o);
      }
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, []);

  // Windows hearing reminders (morning: today's board, evening: tomorrow's board)
  useDesktopReminders(cases, !!currentUser, (date) => {
    setSelectedDiaryDate(date);
    handleNavigateTab('daily-diary');
  });

  // Tray menu shortcuts from the desktop shell
  useEffect(() => {
    if (!desktop) return;
    return desktop.onNavigate((tab) => {
      if (tab === 'search') setSearchOpen(true);
      else if (tab === 'ecourts') setEcourtsSync({});
      else handleNavigateTab(tab);
    });
  });

  // General-purpose toast state
  const [toast, setToast] = useState<{ message: string; type: 'success' | 'error' | 'info' } | null>(null);

  // Auto-dismiss general app toasts after 4 seconds
  useEffect(() => {
    if (toast) {
      const timer = setTimeout(() => {
        setToast(null);
      }, 4005);
      return () => clearTimeout(timer);
    }
  }, [toast]);

  // Expose global callback and consume session triggers
  useEffect(() => {
    (window as any).showAppToast = (message: string, type: 'success' | 'error' | 'info' = 'success') => {
      setToast({ message, type });
    };

    const sessionMsg = sessionStorage.getItem('app_auth_notification_toast');
    const sessionType = sessionStorage.getItem('app_auth_notification_type') || 'success';
    if (sessionMsg) {
      (window as any).showAppToast(sessionMsg, sessionType as 'success' | 'error' | 'info');
      sessionStorage.removeItem('app_auth_notification_toast');
      sessionStorage.removeItem('app_auth_notification_type');
    }

    return () => {
      delete (window as any).showAppToast;
    };
  }, []);

  // Auto-dismiss Firestore error messages after 6 seconds (acts as a visible auto-hiding toast)
  useEffect(() => {
    if (caseError) {
      const timer = setTimeout(() => {
        setCaseError(null);
      }, 6000);
      return () => clearTimeout(timer);
    }
  }, [caseError]);

  // --- 1. Real-time Firestore Subscriptions per Authenticated User Workspace ---
  useEffect(() => {
    if (!currentUser) {
      setCases([]);
      setLogs([]);
      setSettings(DEFAULT_SETTINGS);
      setUserProfileName('');
      return;
    }

    const userId = currentUser.uid;

    // A. Subscribing to Settings
    const settingsDocRef = doc(db, 'users', userId, 'settings', 'notification');
    const unsubSettings = onSnapshot(settingsDocRef, async (snap) => {
      if (snap.exists()) {
        setSettings(snap.data() as NotificationSettings);
      } else {
        // If snapshot settings does not exist yet, provision defaults for the user
        try {
          const userDefaultSettings: NotificationSettings = {
            ...DEFAULT_SETTINGS,
            advocateName: currentUser.displayName || 'Advocate Workspace',
            advocateEmail: currentUser.email || 'advocate@example.com'
          };
          await setDoc(settingsDocRef, userDefaultSettings);
        } catch (err) {
          handleFirestoreError(err, OperationType.WRITE, `users/${userId}/settings/notification`);
        }
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${userId}/settings/notification`);
    });

    // B. Subscribing to Cases
    const casesCollRef = collection(db, 'users', userId, 'cases');
    const casesQuery = query(casesCollRef, orderBy('nextDate', 'asc'));
    const unsubCases = onSnapshot(casesQuery, async (snap) => {
      if (snap.empty) {
        const seededCasesKey = `seeded_cases_${userId}`;
        if (!localStorage.getItem(seededCasesKey)) {
          localStorage.setItem(seededCasesKey, 'true');
          try {
            for (const caseItem of INITIAL_CASES) {
              await setDoc(doc(casesCollRef, caseItem.id), {
                ...caseItem,
                userId: userId,
                createdAt: serverTimestamp()
              });
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, `users/${userId}/cases`);
          }
        } else {
          setCases([]);
        }
      } else {
        const list: Case[] = [];
        snap.forEach((docSnap) => {
          const c = docSnap.data() as Case;
          c.previousDate = normalizeDateToDDMMYYYY(c.previousDate);
          c.nextDate = normalizeDateToDDMMYYYY(c.nextDate);
          if (!c.status) {
            c.status = 'Active';
          }
          if (c.hearingHistory) {
            c.hearingHistory = c.hearingHistory.map(h => ({
              ...h,
              previousDate: normalizeDateToDDMMYYYY(h.previousDate),
              nextDate: normalizeDateToDDMMYYYY(h.nextDate)
            }));
          }
          list.push(c);
        });
        setCases(list);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${userId}/cases`);
      setCaseError(`Failed to fetch cases: ${error.message}`);
    });

    // C. Subscribing to Communication logs
    const logsCollRef = collection(db, 'users', userId, 'logs');
    const unsubLogs = onSnapshot(logsCollRef, async (snap) => {
      if (snap.empty) {
        const seededLogsKey = `seeded_logs_${userId}`;
        if (!localStorage.getItem(seededLogsKey)) {
          localStorage.setItem(seededLogsKey, 'true');
          try {
            for (const logItem of INITIAL_NOTIFICATIONS) {
              await setDoc(doc(logsCollRef, logItem.id), logItem);
            }
          } catch (err) {
            handleFirestoreError(err, OperationType.WRITE, `users/${userId}/logs`);
          }
        } else {
          setLogs([]);
        }
      } else {
        const list: CommLog[] = [];
        snap.forEach((docSnap) => {
          list.push(docSnap.data() as CommLog);
        });
        // Sort chronologically (newest first)
        list.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
        setLogs(list);
      }
    }, (error) => {
      handleFirestoreError(error, OperationType.GET, `users/${userId}/logs`);
    });

    // D. Subscribing to user profile document
    const userDocRef = doc(db, 'users', userId);
    const unsubUserProfile = onSnapshot(userDocRef, (snap) => {
      if (snap.exists()) {
        const data = snap.data();
        setUserProfileName(data.displayName || '');
      } else {
        setUserProfileName('');
      }
    }, (error) => {
      console.error("Error subscribing to user profile document:", error);
    });

    return () => {
      unsubSettings();
      unsubCases();
      unsubLogs();
      unsubUserProfile();
    };
  }, [currentUser]);

  // Keep selected details modal updated if case properties change on server sync
  useEffect(() => {
    if (selectedCase) {
      const match = cases.find(c => c.id === selectedCase.id);
      if (match) {
        setSelectedCase(match);
      }
    }
  }, [cases, selectedCase]);

  // --- 2. Write Database Mutations Handlers ---
  const handleAddCase = async (newCase: Case) => {
    if (!currentUser) return;
    const docRef = doc(db, 'users', currentUser.uid, 'cases', newCase.id);
    try {
      const caseDoc: Case = {
        ...newCase,
        userId: currentUser.uid,
        createdAt: serverTimestamp()
      };
      await setDoc(docRef, caseDoc);
    } catch (err: any) {
      handleFirestoreError(err, OperationType.WRITE, `users/${currentUser.uid}/cases/${newCase.id}`);
      setCaseError(`Failed to save case: ${err?.message || err}`);
    }
  };

  const handleUpdateCase = async (updatedCase: Case) => {
    if (!currentUser) return;
    const docRef = doc(db, 'users', currentUser.uid, 'cases', updatedCase.id);
    try {
      // Find current case in local list to compare dates
      const currentCase = cases.find(c => c.id === updatedCase.id);
      const isDateChanged = currentCase ? (
        currentCase.nextDate !== updatedCase.nextDate || 
        currentCase.previousDate !== updatedCase.previousDate
      ) : (!!updatedCase.nextDate || !!updatedCase.previousDate);

      if (currentCase && currentCase.nextDate !== updatedCase.nextDate) {
        // A new hearing date is being set! Save current hearing details to subcollection first.
        const historyCollRef = collection(db, 'users', currentUser.uid, 'cases', updatedCase.id, 'hearingHistory');
        const historyDocId = 'h-' + Date.now();
        const historyDocRef = doc(historyCollRef, historyDocId);
        
        await setDoc(historyDocRef, {
          previousDate: currentCase.previousDate || '',
          nextDate: currentCase.nextDate || '',
          judgeName: currentCase.judgeName || 'Not Assigned',
          partyName: currentCase.title || '',
          partyNames: currentCase.title || '',
          stageOfCase: currentCase.stage || '',
          remarks: currentCase.remarks || '',
          createdAt: serverTimestamp()
        });

        // Hard cap: keep only 2 most recent past hearings in the subcollection.
        const allHistSnap = await getDocs(
          query(historyCollRef, orderBy('createdAt', 'asc'))
        );
        // The new entry may not appear yet (serverTimestamp lag), so add 1.
        const totalAfterAdd = allHistSnap.size + 1;
        if (totalAfterAdd > 2) {
          const toDelete = allHistSnap.docs.slice(0, totalAfterAdd - 2);
          for (const oldDoc of toDelete) {
            await deleteDoc(oldDoc.ref);
          }
        }

        // Mirror the cap into the embedded hearingHistory array on the case doc.
        if (updatedCase.hearingHistory && updatedCase.hearingHistory.length > 2) {
          updatedCase = {
            ...updatedCase,
            hearingHistory: updatedCase.hearingHistory.slice(0, 2)
          };
        }
      }

      const caseDoc: Case = {
        ...updatedCase,
        userId: currentUser.uid,
        createdAt: updatedCase.createdAt || serverTimestamp()
      };
      await setDoc(docRef, caseDoc);
      if (selectedCase && selectedCase.id === updatedCase.id) {
        setSelectedCase(updatedCase);
      }

      // Automatically dispatch success feedback based on update content
      if (isDateChanged) {
        setToast({ message: 'Hearing date updated', type: 'success' });
      } else {
        setToast({ message: 'Case updated successfully', type: 'success' });
      }
    } catch (err: any) {
      const errorMessage = err?.message || String(err);
      handleFirestoreError(err, OperationType.WRITE, `users/${currentUser.uid}/cases/${updatedCase.id}`);
      setCaseError(`Failed to update case: ${errorMessage}`);
      setToast({ message: `Failed to update case: ${errorMessage}`, type: 'error' });
    }
  };

  const handleDeleteCase = async (caseId: string) => {
    if (!currentUser) return;
    const userId = currentUser.uid;
    const docRef = doc(db, 'users', userId, 'cases', caseId);
    try {
      // 1. Delete nested hearingHistory subcollection documents
      const histCol = collection(db, 'users', userId, 'cases', caseId, 'hearingHistory');
      const histSnap = await getDocs(histCol);
      for (const d of histSnap.docs) {
        await deleteDoc(d.ref);
      }

      // 2. Delete linked communication logs
      const logsCol = collection(db, 'users', userId, 'logs');
      const logsSnap = await getDocs(logsCol);
      for (const d of logsSnap.docs) {
        const logData = d.data();
        if (logData && logData.caseId === caseId) {
          await deleteDoc(d.ref);
        }
      }

      // 3. Delete the parent case document itself
      await deleteDoc(docRef);

      // Instant optimistic state update
      setCases(prev => prev.filter(c => c.id !== caseId));

      if (selectedCase && selectedCase.id === caseId) {
        setSelectedCase(null);
      }
      setToast({ message: 'Case deleted successfully', type: 'success' });
    } catch (err: any) {
      handleFirestoreError(err, OperationType.DELETE, `users/${userId}/cases/${caseId}`);
      setCaseError(`Failed to delete case: ${err?.message || err}`);
      setToast({ message: `Failed to delete case: ${err?.message || err}`, type: 'error' });
      throw err;
    }
  };

  // Restore cases from a JSON backup: upserts by case ID, never deletes existing cases.
  const handleRestoreCases = async (incoming: Case[]): Promise<number> => {
    if (!currentUser) return 0;
    const userId = currentUser.uid;
    const casesCollRef = collection(db, 'users', userId, 'cases');
    let written = 0;
    for (let i = 0; i < incoming.length; i += 400) {
      const batch = writeBatch(db);
      for (const raw of incoming.slice(i, i + 400)) {
        const id = raw.id && typeof raw.id === 'string' ? raw.id : 'case-' + Date.now() + '-' + Math.random().toString(36).slice(2, 8);
        const { createdAt, ...rest } = raw as any;
        batch.set(doc(casesCollRef, id), {
          ...rest,
          id,
          clients: Array.isArray(raw.clients) ? raw.clients : [],
          hearingHistory: Array.isArray(raw.hearingHistory) ? raw.hearingHistory : [],
          documents: Array.isArray(raw.documents) ? raw.documents : [],
          status: raw.status || 'Active',
          userId,
          createdAt: serverTimestamp(),
        });
        written++;
      }
      await batch.commit();
    }
    setToast({ message: `Restored ${written} case(s) from backup`, type: 'success' });
    return written;
  };

  const handleLogCommunication = async (
    channel: 'SMS' | 'WhatsApp' | 'Email',
    recipientName: string,
    message: string,
    recipientContact?: string,
    caseId?: string,
    clientId?: string,
    status: string = 'Sent'
  ) => {
    if (!currentUser) return;
    const newLogId = 'log-' + Date.now();
    const newLog: CommLog = {
      id: newLogId,
      timestamp: new Date().toISOString().replace('T', ' ').substring(0, 16),
      channel,
      recipientName,
      recipientContact: recipientContact || (channel === 'Email' ? 'Client Email' : 'Client Mobile'),
      message,
      status,
      caseId,
      clientId,
    };
    const docRef = doc(db, 'users', currentUser.uid, 'logs', newLogId);
    try {
      await setDoc(docRef, newLog);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${currentUser.uid}/logs/${newLogId}`);
    }
  };

  const handleClearLogs = async () => {
    if (!currentUser) return;
    try {
      const collRef = collection(db, 'users', currentUser.uid, 'logs');
      const snap = await getDocs(collRef);
      for (const d of snap.docs) {
        await deleteDoc(d.ref);
      }
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${currentUser.uid}/logs`);
    }
  };

  const saveSettingsToStorage = async (updatedSettings: NotificationSettings) => {
    if (!currentUser) return;
    const docRef = doc(db, 'users', currentUser.uid, 'settings', 'notification');
    try {
      await setDoc(docRef, updatedSettings);
      setSettings(updatedSettings);
    } catch (err) {
      handleFirestoreError(err, OperationType.WRITE, `users/${currentUser.uid}/settings/notification`);
    }
  };

  const handleManualReminderScan = async () => {
    if (!currentUser) return { count: 0, matched: [] };
    
    // Check if email reminders are enabled
    if (!settings.emailRemindersEnabled) {
      if (typeof window !== 'undefined' && (window as any).showAppToast) {
        (window as any).showAppToast('Please toggle "Hearing Reminders" ON in Automated Reminder Rules before scanning!', 'info');
      }
      return { count: 0, matched: [] };
    }

    const matchedCases: Array<{ caseObj: any; clientObj: any; diff: number }> = [];

    // Helper to calculate diff days
    const getDiffInDaysLocal = (dateStr: string): number => {
      const norm = normalizeDateToDDMMYYYY(dateStr);
      if (!norm) return -999;
      const parts = norm.split('-');
      if (parts.length !== 3) return -999;
      const day = parseInt(parts[0], 10);
      const month = parseInt(parts[1], 10) - 1;
      const year = parseInt(parts[2], 10);
      
      const today = new Date();
      today.setHours(0, 0, 0, 0);
      
      const target = new Date(year, month, day);
      target.setHours(0, 0, 0, 0);
      
      const diffTime = target.getTime() - today.getTime();
      return Math.round(diffTime / (1000 * 60 * 60 * 24));
    };

    // Scan through all loaded cases
    cases.forEach((c) => {
      if (c.status !== 'Active' || !c.nextDate) return;
      const diff = getDiffInDaysLocal(c.nextDate);
      if (diff === 7 || diff === 1) {
        const clients = c.clients || [];
        clients.forEach((client: any) => {
          if (client.email && client.email.includes('@')) {
            matchedCases.push({ caseObj: c, clientObj: client, diff });
          }
        });
      }
    });

    if (matchedCases.length === 0) {
      if (typeof window !== 'undefined' && (window as any).showAppToast) {
        (window as any).showAppToast('Scan completed: No active cases are listed exactly 7 days or 1 day from today.', 'info');
      }
      return { count: 0, matched: [] };
    }

    let sentCount = 0;
    for (const match of matchedCases) {
      const { caseObj, clientObj, diff } = match;
      const advocateName = settings.advocateName || 'Advocate Workspace';
      const subject = `Court Case Hearing Reminder: ${diff} Day(s) Left (${caseObj.caseNumber})`;
      const messageBody = `Dear ${clientObj.name || 'Client'},\n\nThis is an automated legal notification from the chambers of ${advocateName} that your matter (${caseObj.title}, Case No: ${caseObj.caseNumber}) is listed before ${caseObj.courtName} in exactly ${diff} day(s) on ${caseObj.nextDate}.\n\nPlease coordinate with our office to finalize submissions.\n\nWarm regards,\n${advocateName}`;

      // Log dispatch inside CommLog
      await handleLogCommunication(
        'Email',
        clientObj.name || 'Client',
        `[Automatic Hearing Reminder - ${diff} Days] ${messageBody}`,
        clientObj.email,
        caseObj.id,
        clientObj.id,
        'Sent'
      );
      sentCount++;
    }

    // Refresh the logs view after manual dispatches
    try {
      const logsSnap = await getDocs(collection(db, 'users', currentUser.uid, 'logs'));
      const list: CommLog[] = [];
      logsSnap.forEach((docObj) => {
        list.push(docObj.data() as CommLog);
      });
      list.sort((a, b) => b.timestamp.localeCompare(a.timestamp));
      setLogs(list);
    } catch (e) {
      console.error('Error reloading logs:', e);
    }

    if (typeof window !== 'undefined' && (window as any).showAppToast) {
      (window as any).showAppToast(`Success: Dispatched & logged ${sentCount} transactional email reminder(s)!`, 'success');
    }

    return { count: sentCount, matched: matchedCases };
  };

  const handleResetDatabase = async () => {
    if (!currentUser) return;
    const userId = currentUser.uid;
    try {
      // Clear Firestore cases & logs
      const casesSnap = await getDocs(collection(db, 'users', userId, 'cases'));
      for (const docObj of casesSnap.docs) {
        await deleteDoc(docObj.ref);
      }
      const logsSnap = await getDocs(collection(db, 'users', userId, 'logs'));
      for (const docObj of logsSnap.docs) {
        await deleteDoc(docObj.ref);
      }
      
      // Remove seed state markers to trigger re-seeding
      localStorage.removeItem(`seeded_cases_${userId}`);
      localStorage.removeItem(`seeded_logs_${userId}`);

      // Reset local settings Doc
      const settingsDocRef = doc(db, 'users', userId, 'settings', 'notification');
      await setDoc(settingsDocRef, {
        ...DEFAULT_SETTINGS,
        advocateName: currentUser.displayName || 'Advocate Workspace',
        advocateEmail: currentUser.email || 'advocate@example.com'
      });

      // Force full page reload to securely reload the clean subscriptions state
      window.location.reload();
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `users/${userId}`);
    }
  };

  const handleDeleteAccount = async () => {
    if (!currentUser) return;
    const userId = currentUser.uid;
    try {
      // 1. Delete all cases and their hearing histories recursively
      const casesSnap = await getDocs(collection(db, 'users', userId, 'cases'));
      for (const caseDoc of casesSnap.docs) {
        const caseId = caseDoc.id;
        const histSnap = await getDocs(collection(db, 'users', userId, 'cases', caseId, 'hearingHistory'));
        for (const histDoc of histSnap.docs) {
          await deleteDoc(histDoc.ref);
        }
        await deleteDoc(caseDoc.ref);
      }

      // 2. Delete all communication logs
      const logsSnap = await getDocs(collection(db, 'users', userId, 'logs'));
      for (const logDoc of logsSnap.docs) {
        await deleteDoc(logDoc.ref);
      }

      // 3. Delete user settings
      await deleteDoc(doc(db, 'users', userId, 'settings', 'notification'));

      // 4. Delete user profile doc
      await deleteDoc(doc(db, 'users', userId));

      // 5. Delete Firebase Auth account
      const authUser = auth.currentUser;
      if (authUser) {
        await deleteUser(authUser);
      }

      sessionStorage.setItem('app_auth_notification_type', 'info');
      sessionStorage.setItem('app_auth_notification_toast', 'Account and all data deleted successfully under DPDPA erasure request.');
      window.location.reload();
    } catch (err: any) {
      console.error('Account deletion failure:', err);
      if (err.code === 'auth/requires-recent-login') {
        if (typeof window !== 'undefined' && (window as any).showAppToast) {
          (window as any).showAppToast('Sensitive action requires recent login. Please sign out, log back in, and try again immediately.', 'error');
        }
      } else {
        handleFirestoreError(err, OperationType.DELETE, `users/${userId}`);
      }
    }
  };

  const handleLogOut = async () => {
    try {
      await signOut(auth);
    } catch (err) {
      console.error('Sign out error:', err);
    }
  };

  const userDisplayName = currentUser?.displayName || userProfileName || currentUser?.email || 'Advocate';

  return (
    <AuthGate onUserLoaded={setCurrentUser} onUserLoggedOut={() => setCurrentUser(null)}>
      <div className="flex h-screen w-full max-w-full overflow-hidden cdp-canvas font-sans text-slate-800" id="court-diary-app-container">
        {/* Floating Toast Notification */}
        {caseError && (
          <div 
            id="firestore-toast"
            className="fixed top-20 right-4 z-[9999] max-w-sm rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-850 shadow-lg transition-all flex items-start gap-2.5"
          >
            <AlertCircle className="shrink-0 text-red-650 w-5 h-5 mt-0.5" />
            <div className="flex-1">
              <p className="font-bold text-red-950 font-sans leading-tight">Firestore Failure</p>
              <p className="mt-1 text-[11px] text-red-700 font-mono break-all">{caseError}</p>
            </div>
            <button 
              onClick={() => setCaseError(null)}
              className="rounded-lg p-1 text-red-500 hover:bg-red-100 cursor-pointer shrink-0"
              aria-label="Close Toast"
            >
              <X size={15} />
            </button>
          </div>
        )}

        {/* Dynamic App-wide professional consistent Toast Notification */}
        {toast && (
          <div
            id="app-global-toast"
            className={`fixed top-4 right-4 z-[9999] max-w-sm w-full rounded-xl shadow-xl border p-4 transition-all flex items-start justify-between gap-3 animate-in fade-in duration-300 ${
              toast.type === 'success'
                ? 'bg-emerald-50 border-emerald-200 text-emerald-950 shadow-emerald-900/5'
                : toast.type === 'error'
                ? 'bg-rose-50 border-rose-200 text-rose-950 shadow-rose-900/5'
                : 'bg-slate-905 bg-ink-900 border-ink-800 text-slate-100 shadow-slate-950/20'
            }`}
          >
            <div className="flex items-start gap-2.5">
              {toast.type === 'success' ? (
                <CheckCircle className="shrink-0 text-emerald-600 w-5 h-5 mt-0.5" />
              ) : toast.type === 'error' ? (
                <AlertCircle className="shrink-0 text-rose-600 w-5 h-5 mt-0.5" />
              ) : (
                <Bell className="shrink-0 text-slate-400 w-5 h-5 mt-0.5" />
              )}
              <span className="font-sans font-semibold text-sm leading-tight text-[13px]">
                {toast.message}
              </span>
            </div>
            <button
              onClick={() => setToast(null)}
              className={`rounded-lg p-1 cursor-pointer shrink-0 transition-colors ${
                toast.type === 'success'
                  ? 'text-emerald-600 hover:bg-emerald-100'
                  : toast.type === 'error'
                  ? 'text-rose-600 hover:bg-rose-100'
                  : 'text-slate-400 hover:bg-ink-800'
              }`}
            >
              <X size={14} />
            </button>
          </div>
        )}

        {/* Sidebar navigation component */}
        <Sidebar 
          activeTab={isNavigatingTab ? pendingTab : activeTab} 
          setActiveTab={handleNavigateTab} 
          isOpen={sidebarOpen} 
          setIsOpen={setSidebarOpen} 
          currentUser={currentUser}
          userDisplayName={userDisplayName}
          onLogOut={handleLogOut}
          onInstallApp={isDesktopApp ? undefined : handleInstallApp}
          onOpenSearch={() => setSearchOpen(true)}
        />

        {/* Main Core UI Page Container */}
        <div className="flex flex-1 flex-col overflow-hidden">
          
          {/* Mobile Header (Collapsible Sidebar Toggle) */}
          <header className="flex h-16 items-center justify-between border-b border-white/[0.06] bg-ink-900 px-5 text-white shrink-0 lg:hidden">
            <div className="flex items-center gap-2">
              <div className="rounded-md bg-[#C9A04A] p-1.5 text-[#1A1508]">
                <Scale size={16} />
              </div>
              <span className="font-sans font-bold text-sm tracking-tight text-white mb-0.5" id="mobile-app-title">
                <span className="font-bold text-xl text-white" style={{ color: '#FFFFFF' }}>
                  Court Diary <span className="font-accent text-[22px] text-[#D9B45A]">Pro</span>
                </span>
              </span>
            </div>
            <button
              onClick={() => setSidebarOpen(true)}
              id="mobile-sidebar-toggle-btn"
              className="rounded-lg p-1 text-slate-400 hover:bg-ink-800 hover:text-white"
            >
              <Menu size={20} />
            </button>
          </header>

          {/* Dynamic Nav View Wrapper (Scrollable area) */}
          <main className="flex-1 overflow-y-auto max-w-full overflow-x-hidden p-4 md:p-8 space-y-6">
            
            {caseError && (
              <div 
                id="cases-operation-error-banner"
                className="flex items-start gap-3 rounded-xl border border-red-200 bg-red-50 p-4 text-sm text-red-850 shadow-sm transition-all animate-in fade-in"
              >
                <AlertCircle className="shrink-0 text-red-650 w-5 h-5 mt-0.5 animate-bounce" />
                <div className="flex-1">
                  <p className="font-bold text-red-950 font-sans leading-tight">Firestore Operation Failed</p>
                  <p className="mt-1 text-xs text-red-750/95 break-all font-mono bg-surface/70 p-2.5 rounded-lg border border-red-200/50 shadow-inner">
                    {caseError}
                  </p>
                </div>
                <button 
                  onClick={() => setCaseError(null)}
                  id="cases-error-dismiss-btn"
                  className="rounded-lg p-1 text-red-500 hover:bg-red-100 hover:text-red-800 shrink-0 self-start transition-colors font-sans font-semibold text-xs border border-transparent hover:border-red-200 cursor-pointer"
                >
                  <X size={16} />
                </button>
              </div>
            )}

            {/* Skeletal Screen for page transitions with >2s wait time */}
            {isNavigatingTab && showPageSkeleton ? (
              <PageSkeleton targetTab={pendingTab} waitSeconds={2} />
            ) : (
              <>
                {activeTab === 'dashboard' && (
                  <DashboardView 
                    cases={cases} 
                    setCurrentTab={handleNavigateTab} 
                    setSelectedDiaryDate={setSelectedDiaryDate}
                    setCasesFilter={setCasesFilter}
                    userDisplayName={userDisplayName}
                    settings={settings}
                    onUpdateCase={handleUpdateCase}
                    onLogCommunication={handleLogCommunication}
                  />
                )}

                {activeTab === 'cases' && (
                  <CasesView 
                    cases={cases} 
                    filterType={casesFilter}
                    setFilterType={setCasesFilter}
                    onSelectCase={setSelectedCase}
                    onAddNewCase={() => handleNavigateTab('add-case')}
                    onDeleteCase={handleDeleteCase}
                    onUpdateCase={handleUpdateCase}
                  />
                )}

                {activeTab === 'add-case' && (
                  <AddCaseWizard 
                    onAddCase={handleAddCase} 
                    setCurrentTab={handleNavigateTab} 
                  />
                )}

                {activeTab === 'daily-diary' && (
                  <DailyDiaryView 
                    cases={cases}
                    selectedDate={selectedDiaryDate}
                    setSelectedDate={setSelectedDiaryDate}
                    onUpdateCase={handleUpdateCase}
                    onSelectCase={setSelectedCase}
                    userDisplayName={userDisplayName}
                  />
                )}

                {activeTab === 'cause-list' && (
                  <CauseListView 
                    cases={cases}
                    userDisplayName={userDisplayName}
                  />
                )}

                {activeTab === 'calendar' && (
                  <CalendarView 
                    cases={cases}
                    onSelectCase={setSelectedCase}
                    userDisplayName={userDisplayName}
                    onUpdateCase={handleUpdateCase}
                  />
                )}

                {activeTab === 'upcoming' && (
                  <UpcomingHearingsView 
                    cases={cases} 
                    onSelectCase={setSelectedCase} 
                    onUpdateCase={handleUpdateCase}
                  />
                )}

                {activeTab === 'notifications' && (
                  <NotificationsView 
                    logs={logs}
                    settings={settings}
                    onUpdateSettings={saveSettingsToStorage}
                    onClearLogs={handleClearLogs}
                    currentUserEmail={currentUser?.email || ''}
                    onLogOut={handleLogOut}
                    onManualReminderScan={handleManualReminderScan}
                    cases={cases}
                  />
                )}

                {activeTab === 'reports' && (
                  <ReportsView 
                    cases={cases} 
                    onSelectCase={setSelectedCase} 
                    userDisplayName={userDisplayName}
                  />
                )}

                {activeTab === 'settings' && (
                  <SettingsView 
                    settings={settings}
                    onUpdateSettings={saveSettingsToStorage}
                    onResetDatabase={handleResetDatabase}
                    onDeleteAccount={handleDeleteAccount}
                    setActiveTab={handleNavigateTab}
                    onInstallApp={isDesktopApp ? undefined : handleInstallApp}
                    simulatedSlowNav={simulatedSlowNav}
                    onToggleSimulatedSlowNav={setSimulatedSlowNav}
                    onTestSlowNav={() => handleNavigateTab('daily-diary', true)}
                  />
                )}

                {activeTab === 'backup' && (
                  <BackupView
                    cases={cases}
                    logs={logs}
                    settings={settings}
                    onRestoreCases={handleRestoreCases}
                  />
                )}

                {activeTab === 'privacy' && (
                  <PrivacyPolicyView 
                    setCurrentTab={handleNavigateTab}
                  />
                )}
              </>
            )}

          </main>
        </div>

        {/* Floating AI Assistant for Legal Q&A & Drafting */}
        <FloatingAIChat 
          cases={cases} 
          selectedCase={selectedCase} 
          userDisplayName={userDisplayName} 
        />

        {/* eCourts next-date updates */}
        {ecourtsSync && (
          <EcourtsSyncModal
            cases={cases}
            onlyCaseId={ecourtsSync.caseId}
            onUpdateCase={handleUpdateCase}
            onClose={() => setEcourtsSync(null)}
          />
        )}

        {/* Ctrl+K quick search */}
        <QuickSearch
          open={searchOpen}
          onClose={() => setSearchOpen(false)}
          cases={cases}
          onSelectCase={setSelectedCase}
          onNavigate={(tab) => (tab === 'ecourts' ? setEcourtsSync({}) : handleNavigateTab(tab))}
        />

        {/* Overlaid Detailed Dossier Modal */}
        {selectedCase && (
          <Suspense fallback={
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
              <div className="rounded-xl bg-surface px-6 py-4 text-sm text-slate-500 shadow-lg">
                Opening case...
              </div>
            </div>
          }>
            <CaseDetailModal 
              key={selectedCase.id}
              caseItem={selectedCase}
              onClose={() => setSelectedCase(null)}
              onUpdateCase={handleUpdateCase}
              onDeleteCase={handleDeleteCase}
              onLogCommunication={handleLogCommunication}
              userDisplayName={userDisplayName}
            />
          </Suspense>
        )}
      </div>
    </AuthGate>
  );
}
