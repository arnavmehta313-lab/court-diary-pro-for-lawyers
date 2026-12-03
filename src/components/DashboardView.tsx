import React, { useState } from 'react';
import { motion } from 'motion/react';
import { 
  Briefcase, 
  Calendar, 
  AlertTriangle, 
  Clock, 
  ChevronRight, 
  Plus, 
  BookOpen, 
  Bell, 
  Scale, 
  ShieldCheck, 
  TrendingUp,
  MapPin,
  AlertCircle,
  CheckCircle,
  ExternalLink,
  RefreshCw
} from 'lucide-react';
import { 
  ResponsiveContainer, 
  PieChart, 
  Pie, 
  Cell, 
  Tooltip, 
  BarChart, 
  Bar, 
  XAxis, 
  YAxis, 
  CartesianGrid, 
  AreaChart, 
  Area, 
  Legend 
} from 'recharts';
import { Case, isDateBeforeToday, getTodayDDMMYYYY, normalizeDateToDDMMYYYY, parseDDMMYYYY, NotificationSettings } from '../types';
import InlineDateEdit from './InlineDateEdit';

interface DashboardViewProps {
  cases: Case[];
  setCurrentTab: (tab: string) => void;
  setSelectedDiaryDate: (date: string) => void;
  setCasesFilter: (filter: string) => void;
  userDisplayName: string;
  settings?: NotificationSettings;
  onUpdateCase: (updatedCase: Case) => void;
  onLogCommunication?: (
    channel: 'SMS' | 'WhatsApp' | 'Email',
    recipient: string,
    text: string,
    contact?: string,
    caseId?: string,
    clientId?: string,
    status?: string
  ) => void;
}

export default function DashboardView({ 
  cases, 
  setCurrentTab, 
  setSelectedDiaryDate,
  setCasesFilter,
  userDisplayName,
  settings,
  onUpdateCase,
  onLogCommunication
}: DashboardViewProps) {
  const TODAY = getTodayDDMMYYYY();
  
  const tomorrowObj = new Date();
  tomorrowObj.setDate(tomorrowObj.getDate() + 1);
  const TOMORROW = `${String(tomorrowObj.getDate()).padStart(2, '0')}-${String(tomorrowObj.getMonth() + 1).padStart(2, '0')}-${tomorrowObj.getFullYear()}`;

  const [reminderToast, setReminderToast] = useState<{ message: string; type: 'success' | 'error' } | null>(null);

  // Days a case's nextDate has lapsed without an updated date being entered.
  const getDaysOverdue = (nextDateStr: string): number => {
    const target = parseDDMMYYYY(normalizeDateToDDMMYYYY(nextDateStr));
    if (!target) return 0;
    const today = new Date();
    today.setHours(0, 0, 0, 0);
    target.setHours(0, 0, 0, 0);
    return Math.max(0, Math.round((today.getTime() - target.getTime()) / (1000 * 60 * 60 * 24)));
  };

  // "Verify on eCourts" - eCourts has no per-case deep-link that works
  // reliably (the portal's search runs through a session token, not a
  // stable URL parameter), so the most honest, always-working version
  // of this is: copy the CNR to the clipboard, then open the official
  // portal's CNR search page so it can be pasted in immediately.
  const handleVerifyOnEcourts = async (cnrNumber: string | undefined) => {
    if (!cnrNumber) {
      setReminderToast({ message: 'This case has no CNR number saved yet - add one to enable quick verification.', type: 'error' });
      setTimeout(() => setReminderToast(null), 4000);
      return;
    }
    try {
      await navigator.clipboard.writeText(cnrNumber);
      setReminderToast({ message: `CNR ${cnrNumber} copied. Paste it into the eCourts search box that just opened.`, type: 'success' });
    } catch {
      setReminderToast({ message: `Could not copy automatically - CNR is ${cnrNumber}`, type: 'error' });
    }
    setTimeout(() => setReminderToast(null), 5000);
    window.open('https://services.ecourts.gov.in/ecourtindia_v6/', '_blank', 'noopener,noreferrer');
  };

  const handleSendAllTomorrowReminders = async () => {
    if (!onLogCommunication || !settings) {
      setReminderToast({ message: "Notifications aren't initialized yet", type: 'error' });
      return;
    }

    const tomorrowCases = cases.filter(c => !(c.status || '').startsWith('Disposed') && normalizeDateToDDMMYYYY(c.nextDate) === TOMORROW);
    if (tomorrowCases.length === 0) {
      setReminderToast({ message: "No cases listed for tomorrow", type: 'error' });
      return;
    }

    let dispatchedCount = 0;
    let failedCount = 0;

    const channels: ('SMS' | 'WhatsApp' | 'Email')[] = [];
    if (settings.enabledChannels?.sms) channels.push('SMS');
    if (settings.enabledChannels?.whatsapp) channels.push('WhatsApp');
    if (settings.enabledChannels?.email) channels.push('Email');

    if (channels.length === 0) {
      setReminderToast({ message: 'No notification channels are enabled in Settings.', type: 'error' });
      return;
    }

    for (const c of tomorrowCases) {
      for (const client of c.clients) {
        for (const channel of channels) {
          const recipientContact = channel === 'Email' ? client.email : client.mobile;
          const hasContact = recipientContact && recipientContact.trim() !== '';

          let message = '';
          const finalClientName = client.name || 'Client';
          const finalTitleStr = c.title ? `matter ${c.title}` : 'legal case';

          if (channel === 'SMS') {
            message = `Dear ${finalClientName}, your case ${c.caseNumber || 'hearing'} is listed before ${c.courtName || 'the court'} tomorrow (${TOMORROW}). Please contact your advocate if required.`;
          } else if (channel === 'WhatsApp') {
            message = `Reminder: Your ${finalTitleStr} is scheduled tomorrow (${TOMORROW}) before ${c.courtName || 'the court'}.`;
          } else if (channel === 'Email') {
            const senderSuffix = userDisplayName.includes('@') ? `Office of ${userDisplayName}` : `Office of Adv. ${userDisplayName}`;
            message = `Dear ${finalClientName},\n\nThis is an automated reminder that your legal case is listed for hearing tomorrow:\n\nCase: ${c.title || 'Legal Matter'}\nCase Number: ${c.caseNumber || 'Unspecified'}\nCourt Room: ${c.courtName || 'Unspecified'}\nDate of Hearing: ${TOMORROW}\nStage of Proceedings: ${c.stage || 'Unspecified'}\n\nPlease reach out to our office to prepare submissions.\n\nWarm regards,\n${senderSuffix}`;
          }

          const status = hasContact ? 'Sent' : 'Failed';

          onLogCommunication(
            channel,
            client.name || 'Client',
            message,
            recipientContact || 'No contact details',
            c.id,
            client.id || '',
            status
          );

          if (status === 'Sent') {
            dispatchedCount++;
          } else {
            failedCount++;
          }
        }
      }
    }

    const msg = `Dispatched ${dispatchedCount} reminders. ${failedCount > 0 ? `Failed ${failedCount} due to missing contacts.` : ''}`;
    setReminderToast({ message: msg, type: 'success' });
    setTimeout(() => setReminderToast(null), 4000);
  };

  // 1. Calculations for metrics
  const totalCases = cases.length;
  
  const listedToday = cases.filter(c => !(c.status || '').startsWith('Disposed') && normalizeDateToDDMMYYYY(c.nextDate) === TODAY).length;
  
  const listedTomorrow = cases.filter(c => !(c.status || '').startsWith('Disposed') && normalizeDateToDDMMYYYY(c.nextDate) === TOMORROW).length;
  
  const overdueCases = cases.filter(c => {
    if ((c.status || '').startsWith('Disposed')) return false;
    return isDateBeforeToday(c.nextDate);
  }).sort((a, b) => {
    // Most overdue (oldest date) first
    const dateA = parseDDMMYYYY(normalizeDateToDDMMYYYY(a.nextDate));
    const dateB = parseDDMMYYYY(normalizeDateToDDMMYYYY(b.nextDate));
    if (!dateA || !dateB) return 0;
    return dateA.getTime() - dateB.getTime();
  });
  const overdueCount = overdueCases.length;

  const upcomingThisWeek = cases.filter(c => {
    if ((c.status || '').startsWith('Disposed')) return false;
    const target = parseDDMMYYYY(normalizeDateToDDMMYYYY(c.nextDate));
    if (!target) return false;
    
    const now = new Date();
    const todayStart = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const sevenDaysLater = new Date(todayStart);
    sevenDaysLater.setDate(todayStart.getDate() + 7);
    
    return target.getTime() >= todayStart.getTime() && target.getTime() <= sevenDaysLater.getTime();
  }).length;

  // 2. Data for Charts
  // Court Type aggregation
  const courtCounts = cases.reduce((acc, curr) => {
    acc[curr.courtType] = (acc[curr.courtType] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const courtChartData = Object.entries(courtCounts).map(([name, value]) => ({
    name,
    value
  }));

  // Category aggregation
  const categoryCounts = cases.reduce((acc, curr) => {
    acc[curr.category] = (acc[curr.category] || 0) + 1;
    return acc;
  }, {} as Record<string, number>);

  const categoryChartData = Object.entries(categoryCounts).map(([name, value]) => ({
    name,
    value
  }));

  // Hearing statistics over time (for mock visualization)
  // Let's parse all history elements and future hearings to plot count per Month in 2026
  const monthCounts: Record<string, number> = {
    'Jan 26': 0, 'Feb 26': 0, 'Mar 26': 1, 'Apr 26': 3, 'May 26': 4, 'Jun 26': 4, 'Jul 26': 1, 'Aug 26': 0
  };

  // Add counts of actual cases listed in these month
  cases.forEach(c => {
    if (c.nextDate) {
      const normalized = normalizeDateToDDMMYYYY(c.nextDate);
      const parts = normalized.split('-');
      if (parts.length === 3 && parts[2] === '2026') {
        const monthNum = parseInt(parts[1], 10);
        const monthNames = ['Jan 26', 'Feb 26', 'Mar 26', 'Apr 26', 'May 26', 'Jun 26', 'Jul 26', 'Aug 26', 'Sep 26', 'Oct 26', 'Nov 26', 'Dec 26'];
        if (monthNum >= 1 && monthNum <= 12) {
          const name = monthNames[monthNum - 1];
          if (name in monthCounts) {
            monthCounts[name]++;
          } else {
            monthCounts[name] = 1;
          }
        }
      }
    }
    c.hearingHistory.forEach(h => {
      if (h.nextDate) {
        const normalized = normalizeDateToDDMMYYYY(h.nextDate);
        const parts = normalized.split('-');
        if (parts.length === 3 && parts[2] === '2026') {
          const monthNum = parseInt(parts[1], 10);
          const monthNames = ['Jan 26', 'Feb 26', 'Mar 26', 'Apr 26', 'May 26', 'Jun 26', 'Jul 26', 'Aug 26', 'Sep 26', 'Oct 26', 'Nov 26', 'Dec 26'];
          if (monthNum >= 1 && monthNum <= 12) {
            const name = monthNames[monthNum - 1];
            if (name in monthCounts) {
              monthCounts[name]++;
            }
          }
        }
      }
    });
  });

  const hearingHistoryChartData = Object.entries(monthCounts).map(([name, count]) => ({
    month: name,
    Hearings: count
  }));

  // Colors for charts
  const COLORS = ['#C9A04A', '#82B699', '#D08770', '#8FA8C8', '#B48EAD', '#C8616F', '#7FB5B0', '#A39D91', '#E5C07B'];

  // Handlers for interactive stat clicks
  const handleStatClick = (type: string) => {
    if (type === 'all') {
      setCasesFilter('all');
      setCurrentTab('cases');
    } else if (type === 'today') {
      setSelectedDiaryDate(TODAY);
      setCurrentTab('daily-diary');
    } else if (type === 'tomorrow') {
      setSelectedDiaryDate(TOMORROW);
      setCurrentTab('daily-diary');
    } else if (type === 'overdue') {
      setCasesFilter('overdue');
      setCurrentTab('cases');
    } else if (type === 'week') {
      setCurrentTab('upcoming');
    }
  };

  return (
    <div className="space-y-4 sm:space-y-6 lg:space-y-8" id="dashboard-view-root">
      {/* Top Welcome Panel — cinematic hero */}
      <div className="relative rounded-2xl border border-slate-200 bg-surface px-5 py-6 sm:px-8 sm:py-7">
        <div className="relative flex flex-col gap-6">
          <div>
            <p className="micro-label flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-emerald-400" />
              Advocate Workspace · {new Date().toLocaleDateString('en-IN', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
            </p>
            <h2 className="mt-3 font-display text-3xl sm:text-[44px] font-bold leading-[1.02] tracking-[-0.04em] text-slate-950">
              {(() => { const h = new Date().getHours(); return h < 12 ? 'Good morning,' : h < 17 ? 'Good afternoon,' : 'Good evening,'; })()}
              <br />
              <span className="font-accent text-[38px] sm:text-[52px] font-normal text-amber-700">
                {userDisplayName.includes('@') || /^adv\.?\s/i.test(userDisplayName) ? userDisplayName : `Adv. ${userDisplayName}`}
              </span>
            </h2>
            <p className="mt-4 text-sm text-slate-500">
              <span className="font-semibold text-slate-950">{listedToday}</span> {listedToday === 1 ? 'matter' : 'matters'} on today's board
              <span className="mx-2 text-slate-350">/</span>
              <span className="font-semibold text-slate-950">{listedTomorrow}</span> tomorrow
              {overdueCount > 0 && (<><span className="mx-2 text-slate-350">/</span><span className="font-semibold text-rose-400">{overdueCount}</span> awaiting a next date</>)}
            </p>
          </div>
          <div className="grid grid-cols-2 sm:flex sm:flex-wrap gap-2 w-full">
            <button
              id="quick-add-case-btn"
              onClick={() => setCurrentTab('add-case')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-slate-950 hover:bg-slate-800 text-slate-50 px-4 py-2.5 text-xs font-bold transition-colors cursor-pointer min-h-[40px]"
            >
              <Plus size={15} />
              <span>Add Case</span>
            </button>
            <button
              id="quick-today-diary-btn"
              onClick={() => {
                setSelectedDiaryDate(TODAY);
                setCurrentTab('daily-diary');
              }}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg bg-blue-600 hover:bg-blue-500 text-white px-4 py-2.5 text-xs font-bold transition-all cursor-pointer min-h-[40px]"
            >
              <BookOpen size={15} />
              <span>Today's Diary</span>
            </button>
            <button
              id="quick-ecourts-btn"
              onClick={() => window.dispatchEvent(new CustomEvent('cdp-open-ecourts-sync'))}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-transparent hover:bg-slate-100 text-slate-800 px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer min-h-[40px]"
              title="Fetch the latest next dates from the official eCourts website"
            >
              <RefreshCw size={15} className="text-amber-500" />
              <span>Update from eCourts</span>
            </button>
            <button
              id="quick-upcoming-btn"
              onClick={() => setCurrentTab('upcoming')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-transparent hover:bg-slate-100 text-slate-800 px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer min-h-[40px]"
            >
              <Calendar size={15} className="text-blue-500" />
              <span className="truncate">Upcoming</span>
            </button>
            <button
              id="quick-notify-btn"
              onClick={() => setCurrentTab('notifications')}
              className="inline-flex items-center justify-center gap-1.5 rounded-lg border border-slate-300 bg-transparent hover:bg-slate-100 text-slate-800 px-4 py-2.5 text-xs font-semibold transition-colors cursor-pointer min-h-[40px]"
            >
              <Bell size={15} className="text-amber-500" />
              <span>Reminders</span>
            </button>
          </div>
        </div>
      </div>

      {/* Stats Grid - Section 4 */}
      <div className="grid gap-2.5 sm:gap-4 grid-cols-2 sm:grid-cols-3 lg:grid-cols-5">
        {[
          {
            id: 'stat-total',
            title: 'Total Cases',
            value: totalCases,
            color: 'bg-slate-50/80 text-slate-900 border-slate-200 hover:border-slate-300',
            icon: Briefcase,
            iconColor: 'bg-slate-100 text-slate-700',
            tag: 'Active & Archived',
            actionKey: 'all',
          },
          {
            id: 'stat-today',
            title: 'Listed Today',
            value: listedToday,
            color: 'bg-amber-50/40 text-amber-950 border-amber-200/60 hover:bg-amber-50',
            icon: Scale,
            iconColor: 'bg-amber-100 text-amber-700',
            tag: 'Hearing today',
            actionKey: 'today',
          },
          {
            id: 'stat-tomorrow',
            title: 'Tomorrow',
            value: listedTomorrow,
            color: 'bg-blue-50/40 text-blue-950 border-blue-200/60 hover:bg-blue-50',
            icon: Calendar,
            iconColor: 'bg-blue-100 text-blue-700',
            tag: 'Prep files today',
            actionKey: 'tomorrow',
          },
          {
            id: 'stat-overdue',
            title: 'Overdue',
            value: overdueCount,
            color: overdueCount > 0 
              ? 'bg-rose-50 text-rose-950 border-rose-200 hover:bg-rose-100'
              : 'bg-slate-50/30 text-slate-600 border-slate-200',
            icon: AlertTriangle,
            iconColor: overdueCount > 0 ? 'bg-rose-100 text-rose-600' : 'bg-slate-100 text-slate-400',
            tag: 'Missed date updates',
            actionKey: 'overdue',
          },
          {
            id: 'stat-week',
            title: 'This Week',
            value: upcomingThisWeek,
            color: 'col-span-2 sm:col-span-1 bg-emerald-50/40 text-emerald-950 border-emerald-200/60 hover:bg-emerald-50',
            icon: Clock,
            iconColor: 'bg-emerald-100 text-emerald-700',
            tag: 'Next 7 days schedule',
            actionKey: 'week',
          },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <motion.div
              whileHover={{ y: -2 }}
              transition={{ duration: 0.15 }}
              key={card.id}
              id={card.id}
              onClick={() => handleStatClick(card.actionKey)}
              className={`flex flex-col justify-between p-3.5 sm:p-4 rounded-xl border shadow-xs cursor-pointer transition-all ${card.color}`}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-[11px] font-semibold text-slate-500 uppercase tracking-tight">
                  {card.title}
                </span>
                <span className={`rounded-lg p-1.5 ${card.iconColor}`}>
                  <Icon size={15} />
                </span>
              </div>
              <div className="mt-3">
                <div className="flex items-baseline gap-2">
                  <span className="text-2xl sm:text-3xl font-bold tracking-tight">{card.value}</span>
                  {card.id === 'stat-week' && overdueCount > 0 && (
                    <span className="text-[10px] font-bold text-rose-800 bg-rose-100 border border-rose-200 px-1.5 py-0.5 rounded font-sans">
                      {overdueCount} overdue
                    </span>
                  )}
                </div>
                <div className="flex items-center justify-between text-[11px] text-slate-500 mt-1">
                  <span className="truncate">{card.tag}</span>
                  <ChevronRight size={13} className="opacity-60 shrink-0" />
                </div>
              </div>
            </motion.div>
          );
        })}
      </div>

      {/* Charts Grid - Section 4.1 */}
      <div className="grid gap-4 sm:gap-6 md:grid-cols-12">
        {/* Cases by Court (Bar Chart) */}
        <div className="md:col-span-6 bg-surface p-4 sm:p-6 rounded-xl border border-slate-100 shadow-xs flex flex-col min-h-[380px]">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-sans font-bold text-slate-900 text-sm sm:text-base">Cases by Court Type</h3>
              <p className="text-xs text-slate-500">Jurisdiction volume breakdown</p>
            </div>
            <span className="inline-flex items-center gap-1 text-xs font-semibold px-2.5 py-1 rounded-md bg-amber-50 text-amber-800 border border-amber-200/60">
              <TrendingUp size={14} className="text-amber-600" />
              <span>{cases.length} total cases</span>
            </span>
          </div>

          <div className="flex-1 min-h-[240px]">
            {courtChartData.length === 0 ? (
              <div className="h-full flex items-center justify-center text-slate-400 text-xs">No case data available</div>
            ) : (
              <div style={{ width: '100%', height: 240 }} id="cases-by-court-chart-container">
                <ResponsiveContainer width="100%" height={240}>
                  <BarChart data={courtChartData} margin={{ top: 15, right: 15, left: -20, bottom: 50 }}>
                    <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e2e8f0" />
                    <XAxis 
                      dataKey="name" 
                      tick={{ fontSize: 11, fill: '#1e293b', fontWeight: 600 }} 
                      axisLine={{ stroke: '#2D2D37' }} 
                      tickLine={{ stroke: '#45423C' }} 
                      interval={0} 
                      angle={-25}
                      textAnchor="end"
                      height={55}
                    />
                    <YAxis 
                      tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }} 
                      axisLine={false} 
                      tickLine={false} 
                      allowDecimals={false} 
                    />
                    <Tooltip 
                      contentStyle={{ borderRadius: 10, border: '1px solid #cbd5e1', backgroundColor: '#ffffff', boxShadow: '0 4px 12px rgba(0,0,0,0.08)', fontFamily: 'inherit' }} 
                      itemStyle={{ fontSize: 12, fontWeight: 'bold', color: '#0f172a' }}
                      formatter={(val: any) => [`${val} Case(s)`, 'Volume']}
                    />
                    <Bar dataKey="value" name="Cases" fill="#C9A04A" radius={[6, 6, 0, 0]} maxBarSize={45}>
                      {courtChartData.map((entry, index) => (
                        <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>
            )}
          </div>

          {/* Bottom Court Breakdown Legend & Badges for 100% clarity */}
          {courtChartData.length > 0 && (
            <div className="pt-3 mt-2 border-t border-slate-100 flex flex-wrap items-center gap-2">
              {courtChartData.map((item, idx) => (
                <button
                  key={item.name}
                  onClick={() => {
                    setCasesFilter('all');
                    setCurrentTab('cases');
                  }}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-50 hover:bg-amber-50/70 border border-slate-200/80 transition-colors text-left cursor-pointer"
                  title={`View ${item.name} cases`}
                >
                  <span 
                    className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs" 
                    style={{ backgroundColor: COLORS[idx % COLORS.length] }} 
                  />
                  <span className="text-xs font-semibold text-slate-800">{item.name}</span>
                  <span className="text-[11px] font-mono font-bold px-1.5 py-0.2 rounded-md bg-surface border border-slate-200 text-slate-900 shadow-2xs">
                    {item.value}
                  </span>
                </button>
              ))}
            </div>
          )}
        </div>

        {/* Cases by Category (Pie Chart) */}
        <div className="md:col-span-6 bg-surface p-4 sm:p-6 rounded-xl border border-slate-100 shadow-xs flex flex-col min-h-[380px]">
          <div className="flex items-center justify-between mb-3">
            <div>
              <h3 className="font-sans font-bold text-slate-900 text-sm sm:text-base">Cases by Category</h3>
              <p className="text-xs text-slate-500">Practice area distribution</p>
            </div>
            <ShieldCheck size={16} className="text-blue-500" />
          </div>
          <div className="flex-1 flex flex-col sm:flex-row items-center gap-3 sm:gap-4 min-h-[240px]">
            <div className="w-full sm:w-1/2 h-[200px] sm:h-full">
              {categoryChartData.length === 0 ? (
                <div className="h-full flex items-center justify-center text-slate-400 text-xs">No data</div>
              ) : (
                <div style={{ width: '100%', height: '100%' }} id="cases-by-category-chart-container">
                  <ResponsiveContainer width="100%" height={200}>
                    <PieChart>
                      <Pie
                        data={categoryChartData}
                        cx="50%"
                        cy="50%"
                        innerRadius={48}
                        outerRadius={75}
                        paddingAngle={3}
                        dataKey="value"
                      >
                        {categoryChartData.map((entry, index) => (
                          <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                        ))}
                      </Pie>
                      <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #cbd5e1', fontFamily: 'inherit' }} />
                    </PieChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
            {/* Scrollable Legends */}
            <div className="w-full sm:w-1/2 overflow-y-auto max-h-[160px] sm:max-h-[220px] pr-1 space-y-2 scrollbar-thin">
              {categoryChartData.map((entry, index) => (
                <div key={entry.name} className="flex items-center justify-between text-xs py-1 px-2 rounded-lg bg-slate-50 border border-slate-100">
                  <div className="flex items-center gap-2 truncate">
                    <span className="w-2.5 h-2.5 rounded-full shrink-0 shadow-xs" style={{ backgroundColor: COLORS[index % COLORS.length] }} />
                    <span className="truncate text-slate-800 font-semibold text-xs">{entry.name}</span>
                  </div>
                  <span className="font-mono font-bold text-slate-900 pl-2 text-xs">{entry.value}</span>
                </div>
              ))}
            </div>
          </div>
        </div>

        {/* Monthly Hearings Statistics (Area Chart) */}
        <div className="md:col-span-12 bg-surface p-4 sm:p-6 rounded-xl border border-slate-100 shadow-xs flex flex-col min-h-[300px]">
          <div className="flex items-center justify-between mb-3 sm:mb-4">
            <div>
              <h3 className="font-sans font-bold text-slate-900 text-sm sm:text-base">Monthly Hearings Pattern (2026)</h3>
              <p className="text-xs text-slate-500">Previous & projected hearing schedules</p>
            </div>
            <span className="text-xs font-mono font-semibold px-2.5 py-1 rounded-md bg-slate-100 text-slate-800 border border-slate-200">
              Peak Season: May – Jun
            </span>
          </div>
          <div className="flex-1 min-h-[210px]">
            <div style={{ width: '100%', height: 210 }} id="hearings-pattern-chart-container">
              <ResponsiveContainer width="100%" height={210}>
                <AreaChart data={hearingHistoryChartData} margin={{ top: 15, right: 20, left: -15, bottom: 25 }}>
                  <defs>
                    <linearGradient id="colorHearings" x1="0" y1="0" x2="0" y2="1">
                      <stop offset="5%" stopColor="#82B699" stopOpacity={0.25}/>
                      <stop offset="95%" stopColor="#82B699" stopOpacity={0}/>
                    </linearGradient>
                  </defs>
                  <CartesianGrid strokeDasharray="3 3" stroke="#e2e8f0" vertical={false} />
                  <XAxis dataKey="month" tick={{ fontSize: 11, fill: '#1e293b', fontWeight: 600 }} axisLine={{ stroke: '#2D2D37' }} tickLine={{ stroke: '#45423C' }} interval={0} />
                  <YAxis tick={{ fontSize: 11, fill: '#334155', fontWeight: 600 }} axisLine={false} tickLine={false} allowDecimals={false} />
                  <Tooltip contentStyle={{ borderRadius: 10, border: '1px solid #cbd5e1', fontFamily: 'inherit' }} />
                  <Area type="monotone" dataKey="Hearings" stroke="#2563eb" strokeWidth={2.5} fillOpacity={1} fill="url(#colorHearings)" />
                </AreaChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>
      </div>

      {/* Local Notification Dispatch Feedback Toast */}
      {reminderToast && (
        <div 
          className={`fixed bottom-4 right-4 z-50 max-w-sm rounded-xl border p-4 shadow-lg flex items-start gap-2.5 transition-all ${
            reminderToast.type === 'success' 
              ? 'bg-emerald-50 border-emerald-250 border-emerald-200 text-emerald-950' 
              : 'bg-rose-50 border-rose-250 border-rose-200 text-rose-950'
          }`}
        >
          {reminderToast.type === 'success' ? (
            <CheckCircle className="shrink-0 text-emerald-600 w-5 h-5 mt-0.5" />
          ) : (
            <AlertCircle className="shrink-0 text-rose-600 w-5 h-5 mt-0.5" />
          )}
          <div className="flex-1">
            <h5 className="font-bold font-sans text-xs uppercase tracking-wider text-slate-500">Reminder Dispatch Engine</h5>
            <p className="mt-1 text-xs leading-normal font-sans text-slate-800">{reminderToast.message}</p>
          </div>
          <button 
            onClick={() => setReminderToast(null)} 
            className="text-slate-400 hover:text-slate-700 font-sans text-xs"
          >
            ✕
          </button>
        </div>
      )}

      {/* Critical Alerts / Focus Today Section */}
      <div className="grid gap-6 lg:grid-cols-3 md:grid-cols-2 grid-cols-1">
        
        {/* Column 1: Urgent Matters Listed Today */}
        <div className="bg-surface p-6 rounded-xl border border-slate-100 shadow-sm flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <h3 className="font-sans font-bold text-slate-900 text-sm flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-amber-500" />
              Listed for Today ({listedToday})
            </h3>
            <button 
              onClick={() => { setSelectedDiaryDate(TODAY); setCurrentTab('daily-diary'); }}
              className="text-xs font-semibold text-amber-600 hover:text-amber-700 hover:underline"
            >
              Open Diary
            </button>
          </div>
          <div className="flex-1 space-y-3">
            {cases.filter(c => !(c.status || '').startsWith('Disposed') && normalizeDateToDDMMYYYY(c.nextDate) === TODAY).length === 0 ? (
              <p className="text-slate-400 text-xs py-4 text-center">No cases listed for today. Relax or prepare for tomorrow!</p>
            ) : (
              cases.filter(c => !(c.status || '').startsWith('Disposed') && normalizeDateToDDMMYYYY(c.nextDate) === TODAY).map(c => (
                <div key={c.id} className="p-3.5 rounded-lg bg-amber-50/30 border border-amber-100/60 hover:bg-slate-50 transition-all flex justify-between items-start gap-4">
                  <div className="space-y-1 overflow-hidden flex-1">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="inline-block px-2 py-0.5 rounded text-[10px] uppercase font-bold bg-amber-100 text-amber-800">
                        {c.stage}
                      </span>
                      {isDateBeforeToday(c.nextDate) && (
                        <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[9px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                          <AlertCircle size={9} />
                          <span>Overdue</span>
                        </span>
                      )}
                    </div>
                    <h4 className="font-sans font-bold text-slate-800 text-xs truncate">{c.title}</h4>
                    <p className="font-mono text-[10px] text-slate-500">{c.caseNumber} • {c.courtName}</p>
                    
                    <div className="flex items-center gap-1.5 mt-1 bg-amber-500/5 px-2 py-0.5 rounded border border-amber-550/10 w-fit" onClick={(e) => e.stopPropagation()}>
                      <span className="text-[9px] font-mono font-bold uppercase text-amber-600/80">Next Date:</span>
                      <InlineDateEdit 
                        initialDate={c.nextDate} 
                        isOverdue={isDateBeforeToday(c.nextDate)} 
                        onSave={async (newDateStr) => {
                          onUpdateCase({
                            ...c,
                            previousDate: c.nextDate || '',
                            nextDate: newDateStr
                          });
                        }}
                      />
                    </div>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono text-[10px] font-semibold text-slate-500 block">Client:</span>
                    <span className="font-sans text-xs font-semibold text-slate-700 block max-w-[125px] truncate">
                      {c.clients[0]?.name || 'N/A'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 2: Tomorrow's Hearings Widget */}
        <div className="bg-surface p-6 rounded-xl border border-slate-100 shadow-sm flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <h3 className="font-sans font-bold text-slate-900 text-sm flex items-center gap-2">
              <span className="w-2.5 h-2.5 rounded-full bg-blue-500" />
              Listed for Tomorrow ({listedTomorrow})
            </h3>
            {listedTomorrow > 0 && (
              <button 
                onClick={handleSendAllTomorrowReminders}
                className="text-xs font-bold text-blue-600 hover:text-blue-700 inline-flex items-center gap-1 bg-blue-50 hover:bg-blue-100 px-2 py-1 rounded-lg transition-colors cursor-pointer"
                title="Send reminders to tomorrow's clients"
              >
                <Bell size={12} className="stroke-[2.5]" />
                <span>Notify All</span>
              </button>
            )}
          </div>
          <div className="flex-1 space-y-3">
            {cases.filter(c => !(c.status || '').startsWith('Disposed') && normalizeDateToDDMMYYYY(c.nextDate) === TOMORROW).length === 0 ? (
              <p className="text-slate-400 text-xs py-4 text-center">No cases scheduled for tomorrow.</p>
            ) : (
              cases.filter(c => !(c.status || '').startsWith('Disposed') && normalizeDateToDDMMYYYY(c.nextDate) === TOMORROW).map(c => (
                <div key={c.id} className="p-3.5 rounded-lg bg-blue-50/20 border border-blue-100/40 hover:bg-slate-50 transition-all flex justify-between items-start gap-4">
                  <div className="space-y-1 overflow-hidden">
                    <div className="flex flex-wrap items-center gap-1">
                      <span className="inline-block px-1.5 py-0.5 rounded text-[10px] uppercase font-bold bg-blue-100 text-blue-800">
                        {c.stage}
                      </span>
                    </div>
                    <h4 className="font-sans font-bold text-slate-800 text-xs truncate">{c.title}</h4>
                    <p className="font-mono text-[10px] text-slate-500">{c.caseNumber} • {c.courtName}</p>
                  </div>
                  <div className="text-right shrink-0">
                    <span className="font-mono text-[10px] font-semibold text-slate-500 block">Client:</span>
                    <span className="font-sans text-xs font-semibold text-slate-700 block max-w-[125px] truncate">
                      {c.clients[0]?.name || 'N/A'}
                    </span>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

        {/* Column 3: Action Needed: Overdue Hearings */}
        <div className="bg-surface p-6 rounded-xl border border-slate-100 shadow-sm flex flex-col">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3 mb-4">
            <h3 className="font-sans font-bold text-slate-900 text-sm flex items-center gap-2">
              <span className={`w-2.5 h-2.5 rounded-full ${overdueCount > 0 ? 'bg-rose-500' : 'bg-slate-300'}`} />
              Pending Updates ({overdueCount})
            </h3>
            {overdueCount > 0 && (
              <button 
                onClick={() => { setCasesFilter('overdue'); setCurrentTab('cases'); }}
                className="text-xs font-semibold text-rose-600 hover:text-rose-700 hover:underline"
              >
                Resolve
              </button>
            )}
          </div>
          <div className="flex-1 space-y-3">
            {overdueCount === 0 ? (
              <div className="text-center py-6">
                <p className="text-slate-400 text-xs">All past trials are fully documented.</p>
                <p className="text-[10px] text-emerald-600 font-semibold mt-1">Excellent administrative status!</p>
              </div>
            ) : (
              overdueCases.slice(0, 5).map(c => (
                <div key={c.id} className="p-3.5 rounded-lg bg-rose-50/20 border border-rose-100/50 hover:bg-slate-50 transition-all space-y-2.5">
                  <div className="flex justify-between items-start gap-4">
                    <div className="space-y-1 overflow-hidden">
                      <span className="inline-flex items-center gap-0.5 px-1.5 py-0.5 rounded text-[10px] font-bold bg-rose-100 text-rose-800 border border-rose-200">
                        <AlertCircle size={10} />
                        <span>{getDaysOverdue(c.nextDate)} day{getDaysOverdue(c.nextDate) === 1 ? '' : 's'} overdue</span>
                      </span>
                      <h4 className="font-sans font-bold text-slate-800 text-xs truncate">{c.title}</h4>
                      <p className="font-mono text-[10px] text-slate-500">{c.caseNumber} • Stage: {c.stage}</p>
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-2 pt-2 border-t border-rose-100/60">
                    <InlineDateEdit
                      initialDate={c.nextDate}
                      isOverdue
                      onSave={async (newDateStr) => {
                        onUpdateCase({
                          ...c,
                          previousDate: c.nextDate || '',
                          nextDate: newDateStr
                        });
                      }}
                    />
                    <button
                      onClick={() => handleVerifyOnEcourts(c.cnrNumber)}
                      className="shrink-0 inline-flex items-center gap-1 rounded-lg bg-ink-900 hover:bg-ink-800 text-white px-2.5 py-1 text-[10px] font-bold shadow-sm cursor-pointer transition-colors"
                      title={c.cnrNumber ? `Verify CNR ${c.cnrNumber} on eCourts` : 'No CNR saved for this case'}
                    >
                      <ExternalLink size={11} />
                      <span>Verify on eCourts</span>
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>
        </div>

      </div>
    </div>
  );
}
