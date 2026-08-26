import { onSchedule } from "firebase-functions/v2/scheduler";
import * as admin from "firebase-admin";
import { Resend } from "resend";

admin.initializeApp();

// Helper to normalize dates to DD-MM-YYYY format
function normalizeDateToDDMMYYYY(dateStr: string | undefined | null): string {
  if (!dateStr) return '';
  const trimmed = dateStr.trim();
  const ddmmyyyyMatch = trimmed.match(/^(\d{1,2})-(\d{1,2})-(\d{4})$/);
  if (ddmmyyyyMatch) {
    const day = ddmmyyyyMatch[1].padStart(2, '0');
    const month = ddmmyyyyMatch[2].padStart(2, '0');
    const year = ddmmyyyyMatch[3];
    return `${day}-${month}-${year}`;
  }
  const yyyymmddMatch = trimmed.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (yyyymmddMatch) {
    const year = yyyymmddMatch[1];
    const month = yyyymmddMatch[2].padStart(2, '0');
    const day = yyyymmddMatch[3].padStart(2, '0');
    return `${day}-${month}-${year}`;
  }
  return '';
}

// Get day difference from today (0 = today, 1 = tomorrow, 7 = next week)
function getDiffInDays(dateStr: string): number {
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
}

// Scheduled Cloud Function that runs daily at 8:00 AM
export const dailyHearingReminderScheduler = onSchedule(
  {
    schedule: "0 8 * * *", // 8 AM Daily
    secrets: ["RESEND_API_KEY"], // Secret defined via GCP Secret Manager
    region: "us-central1"
  },
  async (event) => {
    const resendApiKey = process.env.RESEND_API_KEY;
    if (!resendApiKey) {
      console.error("RESEND_API_KEY is not defined in Secret Manager.");
      return;
    }

    const resend = new Resend(resendApiKey);
    const db = admin.firestore();
    const usersSnapshot = await db.collection("users").get();

    for (const userDoc of usersSnapshot.docs) {
      const userId = userDoc.id;
      
      // Load user settings
      const settingsRef = db.collection("users").doc(userId).collection("settings").doc("notification");
      const settingsSnap = await settingsRef.get();
      
      if (!settingsSnap.exists) continue;
      const settings = settingsSnap.data();
      
      // If toggle is OFF, skip this user
      if (!settings?.emailRemindersEnabled) {
        continue;
      }

      const advocateName = settings.advocateName || "Advocate Workspace";
      
      // Load active cases
      const casesSnapshot = await db
        .collection("users")
        .doc(userId)
        .collection("cases")
        .where("status", "==", "Active")
        .get();

      for (const caseDoc of casesSnapshot.docs) {
        const caseData = caseDoc.data();
        const nextHearingDate = caseData.nextDate;
        if (!nextHearingDate) continue;

        const diffDays = getDiffInDays(nextHearingDate);
        if (diffDays === 7 || diffDays === 1) {
          // Send reminder for this case
          const clients = caseData.clients || [];
          for (const client of clients) {
            const clientEmail = client.email;
            const clientName = client.name || "Client";
            
            if (!clientEmail || !clientEmail.includes("@")) {
              console.warn(`No valid email for client ${clientName} on case ${caseData.caseNumber}`);
              continue;
            }

            const subject = `Court Case Hearing Reminder: ${diffDays} Day(s) Left (${caseData.caseNumber})`;
            const messageBody = `Dear ${clientName},\n\nThis is a notification from ${advocateName} that your case (${caseData.title}, Case No: ${caseData.caseNumber}) is listed before ${caseData.courtName} in exactly ${diffDays} day(s) on ${nextHearingDate}.\n\nPlease coordinate with your advocate's office for briefs and preparation.\n\nBest regards,\n${advocateName}`;

            const logId = `auto-email-${Date.now()}-${Math.floor(Math.random() * 1000)}`;
            const timestampStr = new Date().toISOString().replace('T', ' ').substring(0, 16);

            try {
              // Send transactional email
              await resend.emails.send({
                from: "CourtDiary Reminders <reminders@courtdiary.pro>",
                to: clientEmail,
                subject: subject,
                text: messageBody,
              });

              // Log success to CommLog
              await db
                .collection("users")
                .doc(userId)
                .collection("logs")
                .doc(logId)
                .set({
                  id: logId,
                  timestamp: timestampStr,
                  channel: "Email",
                  recipientName: clientName,
                  recipientContact: clientEmail,
                  message: `[Automatic Hearing Reminder - ${diffDays} Days] ${messageBody}`,
                  status: "Sent"
                });

              console.log(`Successfully dispatched email reminder to client ${clientName} for case ${caseData.caseNumber}`);
            } catch (err: any) {
              console.error(`Failed to send email to client ${clientName}:`, err);
              
              // Log failure to CommLog
              await db
                .collection("users")
                .doc(userId)
                .collection("logs")
                .doc(logId)
                .set({
                  id: logId,
                  timestamp: timestampStr,
                  channel: "Email",
                  recipientName: clientName,
                  recipientContact: clientEmail,
                  message: `[Failed Automatic Hearing Reminder - ${diffDays} Days] ${messageBody}. Error: ${err.message || 'Unknown Resend Error'}`,
                  status: "Failed"
                });
            }
          }
        }
      }
    }
  }
);
