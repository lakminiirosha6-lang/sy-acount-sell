import 'dotenv/config';
import express from 'express';
import path from 'path';
import fs from 'fs';
import { createServer as createViteServer } from 'vite';

const firebaseConfigPath = path.join(process.cwd(), 'firebase-applet-config.json');
let FIREBASE_WEB_API_KEY = '';
try {
  if (fs.existsSync(firebaseConfigPath)) {
    const fbCfg = JSON.parse(fs.readFileSync(firebaseConfigPath, 'utf-8'));
    FIREBASE_WEB_API_KEY = fbCfg.apiKey || '';
  }
} catch (e) {
  console.warn('Could not read firebase-applet-config.json on server:', e);
}
const ADMIN_EMAIL = 'yntopupstore@gmail.com';
const OWNER_NOTIFY_EMAIL = (process.env.ADMIN_NOTIFY_EMAIL || 'lakminiirosha6@gmail.com').trim();

const app = express();
const PORT = 3000;
const DATA_FILE = path.join(process.cwd(), 'ezcash-refs-data.json');

// Enable parsing for standard payloads
app.use(express.json({ limit: '10mb' }));
app.use(express.urlencoded({ extended: true, limit: '10mb' }));

interface EzCashRefRecord {
  id: string;
  refCode: string;
  amount: number;
  isClaimed: boolean;
  claimedBy?: string;
  claimedDate?: string;
  associatedAccountId?: string;
  createdAt: string;
}

interface SMSLog {
  id: string;
  receivedAt: string;
  sender: string;
  message: string;
  refCodeExtracted?: string;
  amountExtracted?: number;
  status: 'matched' | 'unmatched' | 'ignored';
  ignoreReason?: string;
}

interface TelegramConfig {
  botToken?: string;
  isWebhookSet?: boolean;
}

interface TelegramLog {
  id: string;
  receivedAt: string;
  sender: string;
  message: string;
  refCodeExtracted?: string;
  amountExtracted?: number;
  status: 'matched' | 'unmatched' | 'ignored';
  ignoreReason?: string;
}

interface EmailLog {
  id: string;
  sentAt: string;
  toEmail: string;
  accountId: string;
  accountTitle: string;
  status: 'sent' | 'failed';
  resendId?: string;
  error?: string;
}

interface WalletDeposit {
  id: string;
  userUid: string;
  userEmail: string;
  userName: string;
  userWhatsApp: string;
  amount: number;
  paymentMethod: 'ref_code' | 'screenshot';
  ezCashRefCode?: string;
  receiptImage?: string;
  status: 'pending' | 'approved' | 'rejected';
  autoApproved?: boolean;
  createdAt: string;
  processedAt?: string;
}

interface Database {
  ezCashRefRecords: EzCashRefRecord[];
  receivedSMSLogs: SMSLog[];
  telegramConfig?: TelegramConfig;
  telegramLogs?: TelegramLog[];
  emailLogs?: EmailLog[];
  walletBalances?: Record<string, number>;
  walletDeposits?: WalletDeposit[];
}

const DEFAULT_POOL: EzCashRefRecord[] = [
  { id: 'REF-1', refCode: '235182937105', amount: 1500, isClaimed: false, createdAt: new Date().toISOString() },
  { id: 'REF-2', refCode: '882710395821', amount: 2500, isClaimed: false, createdAt: new Date().toISOString() },
  { id: 'REF-3', refCode: '901247192305', amount: 4500, isClaimed: false, createdAt: new Date().toISOString() },
];

function readDatabase(): Database {
  try {
    if (fs.existsSync(DATA_FILE)) {
      const raw = fs.readFileSync(DATA_FILE, 'utf-8');
      const parsed = JSON.parse(raw);
      return {
        ezCashRefRecords: parsed.ezCashRefRecords || DEFAULT_POOL,
        receivedSMSLogs: parsed.receivedSMSLogs || [],
        telegramConfig: parsed.telegramConfig || { botToken: '', isWebhookSet: false },
        telegramLogs: parsed.telegramLogs || [],
        emailLogs: parsed.emailLogs || [],
        walletBalances: parsed.walletBalances || {},
        walletDeposits: parsed.walletDeposits || []
      };
    }
  } catch (e) {
    console.error('Error reading JSON database, falling back to default:', e);
  }
  return {
    ezCashRefRecords: DEFAULT_POOL,
    receivedSMSLogs: [],
    telegramConfig: { botToken: '', isWebhookSet: false },
    telegramLogs: [],
    emailLogs: [],
    walletBalances: {},
    walletDeposits: []
  };
}

function writeDatabase(db: Database) {
  try {
    fs.writeFileSync(DATA_FILE, JSON.stringify(db, null, 2), 'utf-8');
  } catch (e) {
    console.error('Error writing to JSON database file:', e);
  }
}

function extractRefAndAmount(messageText: string): { refCode: string; amount: number } {
  let extractedRef = '';
  // match 10 to 14 numbers first
  const refMatch = messageText.match(/\b\d{10,14}\b/);
  if (refMatch) {
    extractedRef = refMatch[0];
  } else {
    const altRegex = /(?:ref|id|transaction|no)[:\s]+(\d+)/i;
    const altMatch = messageText.match(altRegex);
    if (altMatch) {
      extractedRef = altMatch[1];
    }
  }

  let extractedAmount = 0;
  // Prioritize "labunu mudala" or "received amount" or "labunu"
  const labunuRegex = /(?:labunu\s*mudala|received\s*amount|labunu)[:\s]*(?:Rs\.?|LKR)?\s*([\d,]+(?:\.\d{2})?)/i;
  const labunuMatch = messageText.match(labunuRegex);

  if (labunuMatch) {
    const cleanAmt = labunuMatch[1].replace(/,/g, '');
    extractedAmount = parseFloat(cleanAmt);
  } else {
    // Standard extraction
    const moneyRegex = /(?:Rs\.?|LKR)\s*([\d,]+(?:\.\d{2})?)/i;
    const altMoneyRegex = /([\d,]+(?:\.\d{2})?)\s*(?:Rs|LKR)/i;
    const amtMatch = messageText.match(moneyRegex) || messageText.match(altMoneyRegex);
    if (amtMatch) {
      const cleanAmt = amtMatch[1].replace(/,/g, '');
      extractedAmount = parseFloat(cleanAmt);
    }
  }

  // Check if there is a raw format: e.g. "235182937105 1500" - if no amount was extracted,
  // let's split text by whitespace and see if we have 2 words, one being 10-14 digits, and other being a number!
  if (!extractedRef || extractedAmount <= 0) {
    const words = messageText.trim().split(/\s+/);
    if (words.length === 2) {
      const firstNum = words[0].replace(/\D/g, '');
      const secondNum = parseFloat(words[1]);
      if (firstNum.length >= 10 && firstNum.length <= 14 && !isNaN(secondNum) && secondNum > 0) {
        extractedRef = firstNum;
        extractedAmount = secondNum;
      } else {
        const firstAsAmount = parseFloat(words[0]);
        const secondAsRef = words[1].replace(/\D/g, '');
        if (secondAsRef.length >= 10 && secondAsRef.length <= 14 && !isNaN(firstAsAmount) && firstAsAmount > 0) {
          extractedRef = secondAsRef;
          extractedAmount = firstAsAmount;
        }
      }
    }
  }

  return { refCode: extractedRef, amount: extractedAmount };
}

async function sendTelegramMessage(botToken: string, chatId: number, text: string) {
  try {
    const response = await fetch(`https://api.telegram.org/bot${botToken}/sendMessage`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        chat_id: chatId,
        text: text,
        parse_mode: 'Markdown'
      })
    });
    return await response.json();
  } catch (err) {
    console.error('Error sending message to Telegram:', err);
    return null;
  }
}

function escapeHtml(unsafe: string): string {
  return unsafe
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#039;');
}

async function verifyFirebaseIdToken(authHeader: string | undefined): Promise<{ uid: string; email: string; emailVerified: boolean } | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ') || !FIREBASE_WEB_API_KEY) {
    return null;
  }
  const idToken = authHeader.slice(7).trim();
  if (!idToken) return null;

  try {
    const resp = await fetch(
      `https://identitytoolkit.googleapis.com/v1/accounts:lookup?key=${encodeURIComponent(FIREBASE_WEB_API_KEY)}`,
      {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ idToken })
      }
    );
    if (!resp.ok) return null;
    const data: any = await resp.json();
    const user = data?.users?.[0];
    if (!user || !user.email) return null;
    return {
      uid: user.localId,
      email: String(user.email),
      emailVerified: Boolean(user.emailVerified)
    };
  } catch (err) {
    console.error('Error verifying Firebase ID token:', err);
    return null;
  }
}

// ---------------- SERVER API ROUTES ----------------

// GET all reference codes
app.get('/api/ezcash-refs', (req, res) => {
  const db = readDatabase();
  res.json(db.ezCashRefRecords);
});

// GET received SMS webhook logs
app.get('/api/ezcash-sms-logs', (req, res) => {
  const db = readDatabase();
  res.json(db.receivedSMSLogs);
});

// POST to insert a new reference code manually from Admin panel
app.post('/api/ezcash-refs', (req, res) => {
  const { refCode, amount } = req.body;
  if (!refCode || isNaN(amount) || Number(amount) <= 0) {
    return res.status(400).json({ error: 'Invalid reference code or amount value' });
  }

  const db = readDatabase();
  const duplicate = db.ezCashRefRecords.some(r => r.refCode.trim().toUpperCase() === refCode.trim().toUpperCase());
  if (duplicate) {
    return res.status(400).json({ error: 'This Reference Code already exists in registry!' });
  }

  const newRecord: EzCashRefRecord = {
    id: `REF-${Math.floor(1000 + Math.random() * 9000)}`,
    refCode: refCode.trim(),
    amount: Number(amount),
    isClaimed: false,
    createdAt: new Date().toISOString()
  };

  db.ezCashRefRecords.unshift(newRecord);
  writeDatabase(db);
  res.json({ success: true, record: newRecord });
});

// POST to claim (redeem) a reference code on checkout
app.post('/api/ezcash-refs/claim', (req, res) => {
  const { refCode, claimedBy, associatedAccountId } = req.body;
  if (!refCode) {
    return res.status(400).json({ error: 'refCode is required' });
  }

  const db = readDatabase();
  const matchIndex = db.ezCashRefRecords.findIndex(
    r => !r.isClaimed && r.refCode.trim().toUpperCase() === refCode.trim().toUpperCase()
  );

  if (matchIndex === -1) {
    return res.status(404).json({ error: 'Valid unclaimed reference code not found' });
  }

  db.ezCashRefRecords[matchIndex] = {
    ...db.ezCashRefRecords[matchIndex],
    isClaimed: true,
    claimedBy: claimedBy || 'Unknown Buyer',
    claimedDate: new Date().toISOString(),
    associatedAccountId: associatedAccountId || ''
  };

  writeDatabase(db);
  res.json({ success: true, record: db.ezCashRefRecords[matchIndex] });
});

// DELETE a reference code
app.delete('/api/ezcash-refs/:id', (req, res) => {
  const { id } = req.params;
  const db = readDatabase();
  const initialLen = db.ezCashRefRecords.length;
  db.ezCashRefRecords = db.ezCashRefRecords.filter(r => r.id !== id);

  if (db.ezCashRefRecords.length === initialLen) {
    return res.status(404).json({ error: 'Code not found' });
  }

  writeDatabase(db);
  res.json({ success: true, message: 'Deleted successfully' });
});

// POST and GET Webhook for SMS Forwarding Mobile App Integration
// Supports multiple payload schemas and transfer methods (GET/POST) from standard Android SMS Relayer apps
app.all('/api/webhook/sms', (req, res) => {
  const queryToken = req.query.token || req.headers['x-webhook-token'] || req.body.token;
  const expectedToken = 'sy_secure_sms_token_2026';

  if (queryToken !== expectedToken) {
    console.warn(`Unauthorized SMS Forwarder Webhook Attempt. Provided Token: "${queryToken}"`);
    return res.status(401).json({ error: 'Unauthorized webhook request. Check token.' });
  }

  // Support typical parameters from SMS Relayer Android Apps both in URL query string (GET) or JSON body (POST)
  const messageText = (req.body.message || req.body.text || req.body.content || req.body.body || req.body.SMS || req.body.key || req.body.msg ||
                       req.query.message || req.query.text || req.query.content || req.query.body || req.query.SMS || req.query.key || req.query.msg || '').toString();

  const senderName = (req.body.sender || req.body.from || req.body.phone || req.body.num ||
                      req.query.sender || req.query.from || req.query.phone || req.query.num || 'Unknown Mobile App').toString();

  if (!messageText.trim()) {
    return res.status(400).json({ error: 'No SMS message text found in payload body.' });
  }

  console.log(`Received SMS webhook from ${senderName}: "${messageText}"`);

  // --- Regex Pattern Extractor ---
  const { refCode: extractedRef, amount: extractedAmount } = extractRefAndAmount(messageText);

  const db = readDatabase();
  let status: 'matched' | 'unmatched' | 'ignored' = 'unmatched';
  let ignoreReason = '';

  // Determine if it is a Recharge/Deposit or an Outgoing Bill Payment / Transfer.
  // Permitted types: Ginuma recharge kirima, Obe eZ Cash ginumata ... recharge.
  // Permitted keyword triggers: "recharge", "deposited", "credited", "received", "recharged", "recharge kara etha".
  // Rejected keyword triggers: "Bill Geweem", "Gewanna", "dialog mobile", "utility bill", "paid", "sent", "geweema", "gewaa".
  const containsOutgoingKeywords = /bill|gewe|geweema|gewanna|gewa|gewa\s*etha|sent|paid|transfer|dialog\s*mobile/i.test(messageText);
  const containsIncomingKeywords = /recharge|credit|received|deposit|depo|labunu/i.test(messageText);

  if (extractedRef && extractedAmount > 0) {
    if (containsOutgoingKeywords) {
      status = 'ignored';
      ignoreReason = 'Outgoing Bill Payment (Filtered)';
      console.log(`[SMS Filter] Filtered out outgoing bill/payment SMS: "${messageText}"`);
    } else if (!containsIncomingKeywords) {
      status = 'ignored';
      ignoreReason = 'Non-recharge Notification (Filtered)';
      console.log(`[SMS Filter] Filtered out non-recharge notification SMS: "${messageText}"`);
    } else {
      // Check duplication
      const duplicate = db.ezCashRefRecords.some(
        r => r.refCode.toUpperCase().trim() === extractedRef.toUpperCase().trim()
      );

      if (!duplicate) {
        const newRecord: EzCashRefRecord = {
          id: `REF-${Math.floor(1000 + Math.random() * 9000)}`,
          refCode: extractedRef.trim(),
          amount: extractedAmount,
          isClaimed: false,
          createdAt: new Date().toISOString()
        };

        db.ezCashRefRecords.unshift(newRecord);
        status = 'matched';
        console.log(`Auto-added Extracted eZ Cash Reference Code Pool: Ref ${extractedRef} for LKR ${extractedAmount}`);
      } else {
        status = 'ignored';
        ignoreReason = 'Duplicate reference code';
        console.log(`Ref Code ${extractedRef} already exists, skipping duplicate addition.`);
      }
    }
  } else {
    status = 'unmatched';
    ignoreReason = 'No transaction code / amount extracted';
  }

  // Create audit log for admin
  const newSMSLog: SMSLog = {
    id: `LOG-${Math.floor(100000 + Math.random() * 900000)}`,
    receivedAt: new Date().toISOString(),
    sender: senderName,
    message: messageText,
    refCodeExtracted: extractedRef || undefined,
    amountExtracted: extractedAmount > 0 ? extractedAmount : undefined,
    status,
    ignoreReason: ignoreReason || undefined
  };

  db.receivedSMSLogs.unshift(newSMSLog);
  
  // Throttle logs limit (keep last 100 entries max)
  if (db.receivedSMSLogs.length > 100) {
    db.receivedSMSLogs = db.receivedSMSLogs.slice(0, 100);
  }

  writeDatabase(db);

  res.json({
    success: true,
    message: 'SMS message processed successfully',
    logId: newSMSLog.id,
    extracted: {
      refCode: extractedRef || null,
      amount: extractedAmount || null,
      matched: status === 'matched',
      status,
      reason: ignoreReason || undefined
    }
  });
});

// Clear SMS logs endpoint
app.post('/api/ezcash-sms-logs/clear', (req, res) => {
  const db = readDatabase();
  db.receivedSMSLogs = [];
  writeDatabase(db);
  res.json({ success: true, message: 'All webhook SMS logs cleared' });
});

// GET Telegram Config & Logs
app.get('/api/telegram-config', (req, res) => {
  const db = readDatabase();

  // Determine frontend access host dynamically
  let protocol = req.headers['x-forwarded-proto'] || req.protocol;
  let host = req.headers['x-forwarded-host'] || req.get('host') || '';

  if (Array.isArray(host)) {
    host = host[0];
  }
  if (Array.isArray(protocol)) {
    protocol = protocol[0];
  }

  // Force https if not localhost (since Telegram / Webhook targets require HTTPS/secure setups)
  if (host && !host.toLowerCase().includes('localhost') && !host.includes('127.0.0.1')) {
    protocol = 'https';
  }
  
  const serverOrigin = `${protocol}://${host}`;

  res.json({
    config: db.telegramConfig || { botToken: '', isWebhookSet: false },
    logs: db.telegramLogs || [],
    serverOrigin
  });
});

// POST Save Telegram Bot Token
app.post('/api/telegram-config', (req, res) => {
  const { botToken } = req.body;
  
  const db = readDatabase();
  const currentToken = db.telegramConfig?.botToken || '';
  
  if (botToken !== undefined) {
    const cleanToken = botToken.trim();
    const isWebhookChanged = cleanToken !== currentToken;
    
    db.telegramConfig = {
      botToken: cleanToken,
      isWebhookSet: isWebhookChanged ? false : (db.telegramConfig?.isWebhookSet || false)
    };
    
    writeDatabase(db);
  }
  
  res.json({ success: true, config: db.telegramConfig });
});

// POST Setup Telegram Webhook dynamically
app.post('/api/telegram-webhook/setup', async (req, res) => {
  const db = readDatabase();
  const botToken = db.telegramConfig?.botToken;
  if (!botToken) {
    return res.status(400).json({ error: 'Please save a Telegram Bot Token first.' });
  }

  // Determine host dynamically
  let protocol = req.headers['x-forwarded-proto'] || req.protocol;
  let host = req.headers['x-forwarded-host'] || req.get('host') || '';

  if (Array.isArray(host)) {
    host = host[0];
  }
  if (Array.isArray(protocol)) {
    protocol = protocol[0];
  }

  // Force https if not localhost (since Telegram requires HTTPS)
  if (host && !host.toLowerCase().includes('localhost') && !host.includes('127.0.0.1')) {
    protocol = 'https';
  }

  const webhookUrl = `${protocol}://${host}/api/webhook/telegram`;

  console.log(`Setting up Telegram Webhook to URL: ${webhookUrl}`);

  try {
    const telegramRes = await fetch(`https://api.telegram.org/bot${botToken}/setWebhook?url=${encodeURIComponent(webhookUrl)}`);
    const telegramData: any = await telegramRes.json();

    if (telegramData.ok) {
      if (!db.telegramConfig) db.telegramConfig = {};
      db.telegramConfig.isWebhookSet = true;
      writeDatabase(db);
      res.json({ success: true, message: 'Telegram Webhook registered successfully!', webhookUrl });
    } else {
      res.status(400).json({ error: telegramData.description || 'Failed to set Telegram webhook' });
    }
  } catch (err: any) {
    console.error('Error registering Telegram Webhook:', err);
    res.status(500).json({ error: `Connection failed: ${err.message}` });
  }
});

// POST Clear Telegram webhook logs
app.post('/api/telegram-webhook/clear-logs', (req, res) => {
  const db = readDatabase();
  db.telegramLogs = [];
  writeDatabase(db);
  res.json({ success: true, message: 'All Telegram Bot logs cleared' });
});

// POST Telegram Webhook updates receiver handler
app.post('/api/webhook/telegram', async (req, res) => {
  // Always respond 200 OK immediately to Telegram to prevent queue buildup/retries
  res.status(200).json({ ok: true });

  const db = readDatabase();
  const botToken = db.telegramConfig?.botToken;
  if (!botToken) {
    console.warn('[Telegram Webhook] Received webhook, but no botToken is configured!');
    return;
  }

  const update = req.body;
  if (!update || !update.message) return;

  const msg = update.message;
  const chatId = msg.chat?.id;
  const messageText = (msg.text || '').toString().trim();
  const senderName = msg.from ? (msg.from.username || `${msg.from.first_name || ''} ${msg.from.last_name || ''}`.trim()) : 'Telegram User';

  if (!chatId || !messageText) return;

  // Handle command /start or /help
  if (messageText.startsWith('/start') || messageText.startsWith('/help')) {
    const startMsg = `👋 *සාදරයෙන් පිළිගන්නවා! (eZ Cash Telegram Bot)*\n\n` +
      `ඔබට මෙම Bot හරහා සෘජුවම වෙබ් අඩවියට eZ Cash Reference Codes ඇතුලත් කල හැක. \n\n` +
      `*භාවිතා කල හැකි ක්‍රම (How to use):*\n\n` +
      `1️⃣ *eZ Cash SMS එක කොපි කර බෝට්ට එවන්න (Paste SMS):*\n` +
      `  SMS එක එවූ සැණින් එහි ඇති Ref Code එක සහ මුදල ස්වයංක්‍රීයව හඳුනාගෙන වෙබ් එකට ඇතුලත් කරනු ලැබේ.\n\n` +
      `2️⃣ *සරලව අගයන් ටයිප් කර එවන්න (Raw Format):*\n` +
      `  Format: \`<Reference_Code> <Amount>\`\n` +
      `  උදා: \`235182937105 1500\`\n\n` +
      `_Reseller Master Hub Telegram Integration_`;
    
    await sendTelegramMessage(botToken, chatId, startMsg);
    return;
  }

  // Run the Extraction Algorithm
  const { refCode, amount } = extractRefAndAmount(messageText);

  let status: 'matched' | 'unmatched' | 'ignored' = 'unmatched';
  let ignoreReason = '';
  let replyText = '';

  const containsOutgoingKeywords = /bill|gewe|geweema|gewanna|gewa|gewa\s*etha|sent|paid|transfer|dialog\s*mobile/i.test(messageText);
  const containsIncomingKeywords = /recharge|credit|received|deposit|depo|labunu/i.test(messageText);

  if (refCode && amount > 0) {
    // Check if it is standard raw space format (e.g. "235182937105 1500")
    const isRawFormat = /^\d{10,14}\s+\d+$/.test(messageText);

    if (!isRawFormat && containsOutgoingKeywords) {
      status = 'ignored';
      ignoreReason = 'Outgoing Bill Payment (Filtered)';
      replyText = `⚠️ *ප්‍රතික්ෂේප විය (Filtered Out):*\nමෙය Bill Payment එකක් (Outgoing Transfer) බැවින් ක්‍රියාත්මක කල නොහැක.`;
    } else if (!isRawFormat && !containsIncomingKeywords && messageText.length > 30) {
      status = 'ignored';
      ignoreReason = 'Non-recharge Notification (Filtered)';
      replyText = `⚠️ *ප්‍රතික්ෂේප විය (Filtered Out):*\nrecharge / deposit / labunu වැනි සලකුණු නොමැති බැවින් ඇතුලත් නොකරන ලදි.`;
    } else {
      // Check duplication
      const duplicate = db.ezCashRefRecords.some(
        r => r.refCode.toUpperCase().trim() === refCode.toUpperCase().trim()
      );

      if (!duplicate) {
        const newRecord: EzCashRefRecord = {
          id: `REF-${Math.floor(1000 + Math.random() * 9000)}`,
          refCode: refCode.trim(),
          amount: amount,
          isClaimed: false,
          createdAt: new Date().toISOString()
        };

        db.ezCashRefRecords.unshift(newRecord);
        status = 'matched';
        replyText = `✅ *සාර්ථකව ඇතුලත් කරන ලදි! (Uploaded)*\n\n` +
          `💰 *Amount:* Rs. ${amount.toLocaleString()}\n` +
          `🔢 *Ref Code:* \`${refCode}\`\n\n` +
          `දත්ත දැනට වෙබ් අඩවියේ පාරිභෝගිකයින් සදහා සූදානම් කර ඇත.`;
        console.log(`Telegram Bot auto-added Extracted eZ Cash Reference Code to database: Ref ${refCode} for LKR ${amount}`);
      } else {
        status = 'ignored';
        ignoreReason = 'Duplicate reference code';
        replyText = `❌ *දැනටමත් පවතී (Duplicate):*\nමෙම Reference Code එක (\`${refCode}\`) දැනටමත් වෙබ් අඩවියේ දත්ත පද්ධතියේ පවතින බැවින් නැවත ඇතුලත් කල නොහැක.`;
      }
    }
  } else {
    status = 'unmatched';
    ignoreReason = 'No transaction code / amount extracted';
    replyText = `❓ *හඳුනා ගැනීමට නොහැකි විය (Failed to Extract):*\n\n` +
      `කරුණාකර නිවැරදි eZ Cash Reference Code එක සහ මුදල ඇතුලත් කරන්න.\n` +
      `• *Format:* \`<Reference_Code> <Amount>\` (උදා: \`235182937105 1500\`)\n` +
      `• නැතහොත් ලැබුණු සම්පූර්ණ eZ Cash SMS එක බෝටට කොපි කර එවන්න.`;
  }

  // Create audit log for Telegram logging
  const newTelegramLog: TelegramLog = {
    id: `TG-${Math.floor(100000 + Math.random() * 900000)}`,
    receivedAt: new Date().toISOString(),
    sender: senderName,
    message: messageText,
    refCodeExtracted: refCode || undefined,
    amountExtracted: amount > 0 ? amount : undefined,
    status,
    ignoreReason: ignoreReason || undefined
  };

  if (!db.telegramLogs) db.telegramLogs = [];
  db.telegramLogs.unshift(newTelegramLog);
  if (db.telegramLogs.length > 200) {
    db.telegramLogs = db.telegramLogs.slice(0, 200);
  }

  writeDatabase(db);

  // Send feedback message to Telegram chat
  await sendTelegramMessage(botToken, chatId, replyText);
});

// GET Email delivery status & logs (Admin only)
app.get('/api/email-logs', async (req, res) => {
  const verifiedUser = await verifyFirebaseIdToken(req.headers.authorization);
  if (!verifiedUser || !verifiedUser.emailVerified || verifiedUser.email.toLowerCase() !== ADMIN_EMAIL) {
    return res.status(401).json({ error: 'Admin authorization required' });
  }

  const db = readDatabase();
  res.json({
    configured: Boolean(process.env.RESEND_API_KEY),
    notifyEmail: OWNER_NOTIFY_EMAIL,
    logs: db.emailLogs || []
  });
});

// POST Clear Email delivery logs (Admin only)
app.post('/api/email-logs/clear', async (req, res) => {
  const verifiedUser = await verifyFirebaseIdToken(req.headers.authorization);
  if (!verifiedUser || !verifiedUser.emailVerified || verifiedUser.email.toLowerCase() !== ADMIN_EMAIL) {
    return res.status(401).json({ error: 'Admin authorization required' });
  }

  const db = readDatabase();
  db.emailLogs = [];
  writeDatabase(db);
  res.json({ success: true, message: 'Email delivery logs cleared' });
});

// POST Send Test Email (Admin only)
app.post('/api/send-test-email', async (req, res) => {
  const verifiedUser = await verifyFirebaseIdToken(req.headers.authorization);
  if (!verifiedUser || !verifiedUser.emailVerified || verifiedUser.email.toLowerCase() !== ADMIN_EMAIL) {
    return res.status(401).json({ error: 'Admin authorization required' });
  }

  const toEmail = typeof req.body?.toEmail === 'string' ? req.body.toEmail.trim() : '';

  if (!toEmail || toEmail.length > 254 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(toEmail)) {
    return res.status(400).json({ error: 'Please enter a valid recipient Gmail address (e.g. your Resend account Gmail).' });
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey) {
    return res.status(500).json({ error: 'RESEND_API_KEY is not configured in server environment secrets.' });
  }

  const storeName = typeof req.body?.storeName === 'string' && req.body.storeName.trim()
    ? escapeHtml(req.body.storeName.trim().slice(0, 80))
    : 'SY ACCOUNT SELL';

  const htmlContent = `
    <div style="font-family:Arial,sans-serif;background:#0f0f0f;color:#ffffff;padding:24px;border-radius:12px;border:1px solid #222222;max-width:560px;margin:0 auto;">
      <h2 style="color:#00ff88;margin:0 0 8px 0;letter-spacing:1px;">${storeName}</h2>
      <h3 style="color:#ffffff;margin:0 0 16px 0;">✅ Email System Test Successful!</h3>
      <p style="color:#d4d4d8;font-size:14px;line-height:1.6;">Your backend Resend Gmail delivery system is connected and working properly.</p>
      <div style="background:#18181b;border:1px solid #27272a;border-radius:10px;padding:16px;margin:16px 0;">
        <p style="margin:6px 0;font-size:14px;"><b>Order / Account ID:</b> TEST-1001</p>
        <p style="margin:6px 0;font-size:14px;"><b>Status:</b> <span style="color:#00ff88;font-weight:bold;">SUCCESS</span></p>
        <hr style="border:none;border-top:1px solid #27272a;margin:12px 0;" />
        <p style="margin:6px 0;font-size:14px;"><b>Account Gmail:</b> <span style="color:#00ff88;font-family:monospace;">sample-account@gmail.com</span></p>
        <p style="margin:6px 0;font-size:14px;"><b>Account Password:</b> <span style="color:#00ff88;font-family:monospace;">SamplePass#2026</span></p>
      </div>
      <p style="color:#ffffff;font-size:13px;margin-top:16px;">Thank you for choosing <b>${storeName}</b>!</p>
    </div>
  `.trim();

  const db = readDatabase();
  if (!db.emailLogs) db.emailLogs = [];

  try {
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL?.trim() || 'onboarding@resend.dev',
        to: toEmail,
        subject: `✅ Test Email - Resend System Active | ${storeName}`,
        html: htmlContent
      })
    });

    const resendData: any = await resendRes.json();
    if (!resendRes.ok) {
      const errMsg = resendData?.message || resendData?.error || 'Failed to send test email via Resend';
      db.emailLogs.unshift({
        id: `MAIL-${Math.floor(100000 + Math.random() * 900000)}`,
        sentAt: new Date().toISOString(),
        toEmail,
        accountId: 'TEST-EMAIL',
        accountTitle: 'Resend Test Email',
        status: 'failed',
        error: errMsg
      });
      if (db.emailLogs.length > 100) db.emailLogs = db.emailLogs.slice(0, 100);
      writeDatabase(db);
      return res.status(resendRes.status).json({ error: errMsg });
    }

    db.emailLogs.unshift({
      id: `MAIL-${Math.floor(100000 + Math.random() * 900000)}`,
      sentAt: new Date().toISOString(),
      toEmail,
      accountId: 'TEST-EMAIL',
      accountTitle: 'Resend Test Email',
      status: 'sent',
      resendId: resendData?.id
    });
    if (db.emailLogs.length > 100) db.emailLogs = db.emailLogs.slice(0, 100);
    writeDatabase(db);

    res.json({ success: true, id: resendData?.id, toEmail });
  } catch (err: any) {
    res.status(500).json({ error: err.message || 'Failed to send test email' });
  }
});

// POST Send Account Credentials (Gmail & Password) to Buyer via Resend API
app.post('/api/send-account-email', async (req, res) => {
  const verifiedUser = await verifyFirebaseIdToken(req.headers.authorization);
  if (!verifiedUser || !verifiedUser.emailVerified) {
    return res.status(401).json({ error: 'Authentication required to send account email.' });
  }

  const {
    toEmail,
    buyerName,
    accountId,
    accountTitle,
    price,
    gameEmail,
    gamePassword,
    storeName
  } = req.body || {};

  const cleanToEmail = typeof toEmail === 'string' ? toEmail.trim() : '';
  const emailRegex = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
  if (!cleanToEmail || cleanToEmail.length > 254 || !emailRegex.test(cleanToEmail)) {
    return res.status(400).json({ error: 'Valid buyer Gmail address is required.' });
  }

  const isAdminCaller = verifiedUser.email.toLowerCase() === ADMIN_EMAIL;
  if (!isAdminCaller && cleanToEmail.toLowerCase() !== verifiedUser.email.toLowerCase()) {
    return res.status(403).json({ error: 'Forbidden: Buyers can only receive emails at their own verified Gmail.' });
  }

  const cleanAccountId = typeof accountId === 'string' ? accountId.trim().slice(0, 64) : '';
  const cleanTitle = typeof accountTitle === 'string' ? accountTitle.trim().slice(0, 150) : 'Free Fire Account';
  const cleanBuyerName = typeof buyerName === 'string' && buyerName.trim() ? buyerName.trim().slice(0, 120) : cleanToEmail.split('@')[0];
  const cleanGameEmail = typeof gameEmail === 'string' ? gameEmail.trim().slice(0, 254) : '';
  const cleanGamePassword = typeof gamePassword === 'string' ? gamePassword.trim().slice(0, 254) : '';
  const cleanStoreName = typeof storeName === 'string' && storeName.trim() ? storeName.trim().slice(0, 80) : 'SY ACCOUNT SELL';
  const numericPrice = Number(price) >= 0 ? Number(price) : 0;

  if (!cleanAccountId || !cleanGameEmail || !cleanGamePassword) {
    return res.status(400).json({ error: 'Account ID, Game Gmail, and Game Password are required.' });
  }

  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey) {
    return res.status(500).json({ error: 'RESEND_API_KEY is not configured in server environment secrets.' });
  }

  const safeStore = escapeHtml(cleanStoreName);
  const safeBuyer = escapeHtml(cleanBuyerName);
  const safeId = escapeHtml(cleanAccountId);
  const safeTitle = escapeHtml(cleanTitle);
  const safeGameEmail = escapeHtml(cleanGameEmail);
  const safeGamePassword = escapeHtml(cleanGamePassword);
  const safePrice = escapeHtml(`Rs. ${numericPrice.toLocaleString()}`);

  const htmlContent = `
    <div style="font-family:Arial,sans-serif;background:#0f0f0f;color:#ffffff;padding:24px;border-radius:12px;border:1px solid #222222;max-width:560px;margin:0 auto;">
      <h2 style="color:#00ff88;margin:0 0 8px 0;letter-spacing:1px;">${safeStore}</h2>
      <h3 style="color:#ffffff;margin:0 0 16px 0;">✅ Account Purchase Successful!</h3>
      <p style="color:#d4d4d8;font-size:14px;line-height:1.6;">Hi ${safeBuyer}, your payment is verified and your Free Fire account login credentials are ready below:</p>
      <div style="background:#18181b;border:1px solid #27272a;border-radius:10px;padding:16px;margin:16px 0;">
        <p style="margin:6px 0;font-size:14px;"><b>Order / Account ID:</b> ${safeId}</p>
        <p style="margin:6px 0;font-size:14px;"><b>Account:</b> ${safeTitle}</p>
        <p style="margin:6px 0;font-size:14px;"><b>Price:</b> ${safePrice}</p>
        <p style="margin:6px 0;font-size:14px;"><b>Status:</b> <span style="color:#00ff88;font-weight:bold;">SUCCESS</span></p>
        <hr style="border:none;border-top:1px solid #27272a;margin:12px 0;" />
        <p style="margin:6px 0;font-size:14px;"><b>Account Gmail:</b> <span style="color:#00ff88;font-family:monospace;">${safeGameEmail}</span></p>
        <p style="margin:6px 0;font-size:14px;"><b>Account Password:</b> <span style="color:#00ff88;font-family:monospace;">${safeGamePassword}</span></p>
      </div>
      <p style="color:#a1a1aa;font-size:12px;line-height:1.5;">Please secure your account immediately by changing the recovery details and password after logging in.</p>
      <p style="color:#ffffff;font-size:13px;margin-top:16px;">Thank you for choosing <b>${safeStore}</b>!</p>
    </div>
  `.trim();

  const db = readDatabase();
  if (!db.emailLogs) db.emailLogs = [];

  try {
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL?.trim() || 'onboarding@resend.dev',
        to: cleanToEmail,
        subject: `✅ Account Purchase Successful - ${cleanAccountId} | ${cleanStoreName}`,
        html: htmlContent
      })
    });

    const resendData: any = await resendRes.json();

    if (!resendRes.ok) {
      const errMsg = resendData?.message || resendData?.error || 'Failed to send email via Resend';
      db.emailLogs.unshift({
        id: `MAIL-${Math.floor(100000 + Math.random() * 900000)}`,
        sentAt: new Date().toISOString(),
        toEmail: cleanToEmail,
        accountId: cleanAccountId,
        accountTitle: cleanTitle,
        status: 'failed',
        error: errMsg
      });
      if (db.emailLogs.length > 100) db.emailLogs = db.emailLogs.slice(0, 100);
      writeDatabase(db);
      return res.status(resendRes.status).json({ error: errMsg });
    }

    db.emailLogs.unshift({
      id: `MAIL-${Math.floor(100000 + Math.random() * 900000)}`,
      sentAt: new Date().toISOString(),
      toEmail: cleanToEmail,
      accountId: cleanAccountId,
      accountTitle: cleanTitle,
      status: 'sent',
      resendId: resendData?.id
    });
    if (db.emailLogs.length > 100) db.emailLogs = db.emailLogs.slice(0, 100);
    writeDatabase(db);

    res.json({ success: true, id: resendData?.id, toEmail: cleanToEmail });
  } catch (err: any) {
    console.error('Resend API request failed:', err);
    db.emailLogs.unshift({
      id: `MAIL-${Math.floor(100000 + Math.random() * 900000)}`,
      sentAt: new Date().toISOString(),
      toEmail: cleanToEmail,
      accountId: cleanAccountId,
      accountTitle: cleanTitle,
      status: 'failed',
      error: err.message || 'Network error'
    });
    if (db.emailLogs.length > 100) db.emailLogs = db.emailLogs.slice(0, 100);
    writeDatabase(db);
    res.status(500).json({ error: err.message || 'Failed to communicate with Resend API' });
  }
});

// Helper to send instant Wallet / Payment Deposit alert email to Store Owner
async function sendOwnerDepositEmail(params: {
  db: Database;
  depositId: string;
  depositType: string;
  depositorName: string;
  depositorEmail: string;
  depositorWhatsApp: string;
  amount: number;
  paymentMethod: string;
  refCode?: string;
  statusLabel: string;
  storeName?: string;
}): Promise<{ sent: boolean; resendId?: string; error?: string }> {
  const resendApiKey = process.env.RESEND_API_KEY;
  if (!resendApiKey) {
    return { sent: false, error: 'RESEND_API_KEY is not configured in server environment secrets.' };
  }

  const safeStore = escapeHtml((params.storeName || 'SY ACCOUNT SELL').slice(0, 80));
  const safeId = escapeHtml(params.depositId.slice(0, 64));
  const safeType = escapeHtml(params.depositType.slice(0, 80));
  const safeName = escapeHtml(params.depositorName.slice(0, 120));
  const safeEmail = escapeHtml(params.depositorEmail.slice(0, 254));
  const safeWhatsApp = escapeHtml(params.depositorWhatsApp.slice(0, 30));
  const safeMethod = escapeHtml(params.paymentMethod.slice(0, 60));
  const safeRef = escapeHtml((params.refCode || 'Slip Uploaded').slice(0, 80));
  const safeStatus = escapeHtml(params.statusLabel.slice(0, 60));
  const safeAmount = escapeHtml(`Rs. ${Number(params.amount || 0).toLocaleString()}`);

  const htmlContent = `
    <div style="font-family:Arial,sans-serif;background:#0f0f0f;color:#ffffff;padding:24px;border-radius:12px;border:1px solid #222222;max-width:560px;margin:0 auto;">
      <h2 style="color:#00ff88;margin:0 0 8px 0;letter-spacing:1px;">${safeStore}</h2>
      <h3 style="color:#ffffff;margin:0 0 16px 0;">💰 New Deposit Alert!</h3>
      <p style="color:#d4d4d8;font-size:14px;line-height:1.6;">A player just submitted a deposit on your store:</p>
      <div style="background:#18181b;border:1px solid #27272a;border-radius:10px;padding:16px;margin:16px 0;">
        <p style="margin:6px 0;font-size:14px;"><b>Deposit ID:</b> ${safeId}</p>
        <p style="margin:6px 0;font-size:14px;"><b>Type:</b> ${safeType}</p>
        <p style="margin:6px 0;font-size:14px;"><b>Amount:</b> <span style="color:#00ff88;font-weight:bold;font-size:16px;">${safeAmount}</span></p>
        <p style="margin:6px 0;font-size:14px;"><b>Status:</b> <span style="color:#00ff88;font-weight:bold;">${safeStatus}</span></p>
        <hr style="border:none;border-top:1px solid #27272a;margin:12px 0;" />
        <p style="margin:6px 0;font-size:14px;"><b>Player Name:</b> ${safeName}</p>
        <p style="margin:6px 0;font-size:14px;"><b>Player Gmail:</b> ${safeEmail}</p>
        <p style="margin:6px 0;font-size:14px;"><b>WhatsApp:</b> ${safeWhatsApp}</p>
        <p style="margin:6px 0;font-size:14px;"><b>Method:</b> ${safeMethod}</p>
        <p style="margin:6px 0;font-size:14px;"><b>Ref Code / Proof:</b> <span style="color:#00ff88;font-family:monospace;">${safeRef}</span></p>
      </div>
      <p style="color:#a1a1aa;font-size:12px;line-height:1.5;">Open your Admin Panel to review or manage this deposit.</p>
    </div>
  `.trim();

  if (!params.db.emailLogs) params.db.emailLogs = [];

  try {
    const resendRes = await fetch('https://api.resend.com/emails', {
      method: 'POST',
      headers: {
        'Authorization': `Bearer ${resendApiKey}`,
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        from: process.env.RESEND_FROM_EMAIL?.trim() || 'onboarding@resend.dev',
        to: OWNER_NOTIFY_EMAIL,
        subject: `💰 New Deposit Rs. ${Number(params.amount || 0).toLocaleString()} - ${params.depositorName} | ${params.storeName || 'SY ACCOUNT SELL'}`,
        html: htmlContent
      })
    });

    const resendData: any = await resendRes.json();
    if (!resendRes.ok) {
      const errMsg = resendData?.message || resendData?.error || 'Failed to send deposit alert via Resend';
      params.db.emailLogs.unshift({
        id: `MAIL-${Math.floor(100000 + Math.random() * 900000)}`,
        sentAt: new Date().toISOString(),
        toEmail: OWNER_NOTIFY_EMAIL,
        accountId: params.depositId,
        accountTitle: `${params.depositType} (Rs. ${Number(params.amount || 0).toLocaleString()})`,
        status: 'failed',
        error: errMsg
      });
      if (params.db.emailLogs.length > 100) params.db.emailLogs = params.db.emailLogs.slice(0, 100);
      writeDatabase(params.db);
      return { sent: false, error: errMsg };
    }

    params.db.emailLogs.unshift({
      id: `MAIL-${Math.floor(100000 + Math.random() * 900000)}`,
      sentAt: new Date().toISOString(),
      toEmail: OWNER_NOTIFY_EMAIL,
      accountId: params.depositId,
      accountTitle: `${params.depositType} (Rs. ${Number(params.amount || 0).toLocaleString()})`,
      status: 'sent',
      resendId: resendData?.id
    });
    if (params.db.emailLogs.length > 100) params.db.emailLogs = params.db.emailLogs.slice(0, 100);
    writeDatabase(params.db);

    return { sent: true, resendId: resendData?.id };
  } catch (err: any) {
    params.db.emailLogs.unshift({
      id: `MAIL-${Math.floor(100000 + Math.random() * 900000)}`,
      sentAt: new Date().toISOString(),
      toEmail: OWNER_NOTIFY_EMAIL,
      accountId: params.depositId,
      accountTitle: `${params.depositType} (Rs. ${Number(params.amount || 0).toLocaleString()})`,
      status: 'failed',
      error: err.message || 'Network error'
    });
    if (params.db.emailLogs.length > 100) params.db.emailLogs = params.db.emailLogs.slice(0, 100);
    writeDatabase(params.db);
    return { sent: false, error: err.message || 'Network error' };
  }
}

// GET current user's wallet balance & deposit history
app.get('/api/wallet/me', async (req, res) => {
  const verifiedUser = await verifyFirebaseIdToken(req.headers.authorization);
  if (!verifiedUser || !verifiedUser.emailVerified) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const db = readDatabase();
  const balance = Number(db.walletBalances?.[verifiedUser.uid] || 0);
  const deposits = (db.walletDeposits || []).filter(d => d.userUid === verifiedUser.uid);
  res.json({ balance, deposits });
});

// POST submit a new Wallet Deposit & notify owner immediately via Resend
app.post('/api/wallet-deposits', async (req, res) => {
  const verifiedUser = await verifyFirebaseIdToken(req.headers.authorization);
  if (!verifiedUser || !verifiedUser.emailVerified) {
    return res.status(401).json({ error: 'Authentication required to submit wallet deposit' });
  }

  const {
    amount,
    userName,
    userWhatsApp,
    paymentMethod,
    ezCashRefCode,
    receiptImage,
    storeName
  } = req.body || {};

  const parsedAmount = Number(amount);
  const cleanName = typeof userName === 'string' && userName.trim() ? userName.trim().slice(0, 120) : verifiedUser.email.split('@')[0];
  const cleanWhatsApp = typeof userWhatsApp === 'string' ? userWhatsApp.trim().slice(0, 30) : '';
  const cleanMethod: 'ref_code' | 'screenshot' = paymentMethod === 'screenshot' ? 'screenshot' : 'ref_code';
  const cleanRef = typeof ezCashRefCode === 'string' ? ezCashRefCode.trim().slice(0, 64) : '';
  const cleanReceipt = typeof receiptImage === 'string' && receiptImage.startsWith('data:image/') ? receiptImage : '';

  if (!cleanWhatsApp) {
    return res.status(400).json({ error: 'WhatsApp number is required.' });
  }
  if (cleanMethod === 'ref_code' && !cleanRef) {
    return res.status(400).json({ error: 'eZ Cash Reference Code is required.' });
  }
  if (cleanMethod === 'screenshot' && !cleanReceipt) {
    return res.status(400).json({ error: 'Payment receipt image is required.' });
  }
  if (isNaN(parsedAmount) || parsedAmount <= 0) {
    return res.status(400).json({ error: 'Valid deposit amount (LKR) is required.' });
  }

  const db = readDatabase();
  if (!db.walletBalances) db.walletBalances = {};
  if (!db.walletDeposits) db.walletDeposits = [];

  let status: 'pending' | 'approved' = 'pending';
  let autoApproved = false;
  let finalAmount = parsedAmount;

  if (cleanMethod === 'ref_code' && cleanRef) {
    const matchIndex = db.ezCashRefRecords.findIndex(
      r => !r.isClaimed && r.refCode.trim().toUpperCase() === cleanRef.toUpperCase()
    );
    if (matchIndex !== -1) {
      const matched = db.ezCashRefRecords[matchIndex];
      finalAmount = matched.amount;
      status = 'approved';
      autoApproved = true;
      db.ezCashRefRecords[matchIndex] = {
        ...matched,
        isClaimed: true,
        claimedBy: cleanName,
        claimedDate: new Date().toISOString(),
        associatedAccountId: 'WALLET-DEPOSIT'
      };
      db.walletBalances[verifiedUser.uid] = Number(db.walletBalances[verifiedUser.uid] || 0) + finalAmount;
    }
  }

  const depositId = `DEP-${Math.floor(100000 + Math.random() * 900000)}`;
  const newDeposit: WalletDeposit = {
    id: depositId,
    userUid: verifiedUser.uid,
    userEmail: verifiedUser.email,
    userName: cleanName,
    userWhatsApp: cleanWhatsApp,
    amount: finalAmount,
    paymentMethod: cleanMethod,
    ezCashRefCode: cleanRef || undefined,
    receiptImage: cleanReceipt || undefined,
    status,
    autoApproved,
    createdAt: new Date().toISOString(),
    processedAt: autoApproved ? new Date().toISOString() : undefined
  };

  db.walletDeposits.unshift(newDeposit);
  if (db.walletDeposits.length > 200) db.walletDeposits = db.walletDeposits.slice(0, 200);
  writeDatabase(db);

  const mailResult = await sendOwnerDepositEmail({
    db,
    depositId,
    depositType: 'Wallet Deposit',
    depositorName: cleanName,
    depositorEmail: verifiedUser.email,
    depositorWhatsApp: cleanWhatsApp,
    amount: finalAmount,
    paymentMethod: cleanMethod === 'ref_code' ? 'eZ Cash Reference Code' : 'Payment Slip Upload',
    refCode: cleanRef || 'Payment Slip Image Attached',
    statusLabel: autoApproved ? 'AUTO-APPROVED (CREDITED)' : 'PENDING ADMIN APPROVAL',
    storeName: typeof storeName === 'string' ? storeName : undefined
  });

  res.json({
    success: true,
    deposit: newDeposit,
    balance: Number(db.walletBalances[verifiedUser.uid] || 0),
    emailSent: mailResult.sent,
    emailError: mailResult.error
  });
});

// GET all Wallet Deposits (Admin only)
app.get('/api/wallet-deposits', async (req, res) => {
  const verifiedUser = await verifyFirebaseIdToken(req.headers.authorization);
  if (!verifiedUser || !verifiedUser.emailVerified || verifiedUser.email.toLowerCase() !== ADMIN_EMAIL) {
    return res.status(401).json({ error: 'Admin authorization required' });
  }

  const db = readDatabase();
  res.json({
    deposits: db.walletDeposits || [],
    balances: db.walletBalances || {}
  });
});

// POST Approve a pending Wallet Deposit (Admin only)
app.post('/api/wallet-deposits/:id/approve', async (req, res) => {
  const verifiedUser = await verifyFirebaseIdToken(req.headers.authorization);
  if (!verifiedUser || !verifiedUser.emailVerified || verifiedUser.email.toLowerCase() !== ADMIN_EMAIL) {
    return res.status(401).json({ error: 'Admin authorization required' });
  }

  const { id } = req.params;
  const db = readDatabase();
  if (!db.walletDeposits) db.walletDeposits = [];
  if (!db.walletBalances) db.walletBalances = {};

  const idx = db.walletDeposits.findIndex(d => d.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Wallet deposit not found' });
  }
  const target = db.walletDeposits[idx];
  if (target.status !== 'pending') {
    return res.status(400).json({ error: `Deposit already ${target.status}` });
  }

  db.walletDeposits[idx] = {
    ...target,
    status: 'approved',
    processedAt: new Date().toISOString()
  };
  db.walletBalances[target.userUid] = Number(db.walletBalances[target.userUid] || 0) + Number(target.amount || 0);
  writeDatabase(db);

  res.json({
    success: true,
    deposit: db.walletDeposits[idx],
    newBalance: db.walletBalances[target.userUid]
  });
});

// POST Reject a pending Wallet Deposit (Admin only)
app.post('/api/wallet-deposits/:id/reject', async (req, res) => {
  const verifiedUser = await verifyFirebaseIdToken(req.headers.authorization);
  if (!verifiedUser || !verifiedUser.emailVerified || verifiedUser.email.toLowerCase() !== ADMIN_EMAIL) {
    return res.status(401).json({ error: 'Admin authorization required' });
  }

  const { id } = req.params;
  const db = readDatabase();
  if (!db.walletDeposits) db.walletDeposits = [];

  const idx = db.walletDeposits.findIndex(d => d.id === id);
  if (idx === -1) {
    return res.status(404).json({ error: 'Wallet deposit not found' });
  }
  const target = db.walletDeposits[idx];
  if (target.status !== 'pending') {
    return res.status(400).json({ error: `Deposit already ${target.status}` });
  }

  db.walletDeposits[idx] = {
    ...target,
    status: 'rejected',
    processedAt: new Date().toISOString()
  };
  writeDatabase(db);

  res.json({ success: true, deposit: db.walletDeposits[idx] });
});

// POST Spend from authenticated user's Wallet Balance to purchase an account
app.post('/api/wallet/spend', async (req, res) => {
  const verifiedUser = await verifyFirebaseIdToken(req.headers.authorization);
  if (!verifiedUser || !verifiedUser.emailVerified) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const amount = Number(req.body?.amount);
  if (isNaN(amount) || amount <= 0) {
    return res.status(400).json({ error: 'Invalid spend amount' });
  }

  const db = readDatabase();
  if (!db.walletBalances) db.walletBalances = {};
  const currentBalance = Number(db.walletBalances[verifiedUser.uid] || 0);
  if (currentBalance < amount) {
    return res.status(400).json({ error: `Insufficient wallet balance (Available: Rs. ${currentBalance.toLocaleString()})` });
  }

  db.walletBalances[verifiedUser.uid] = currentBalance - amount;
  writeDatabase(db);

  res.json({ success: true, balance: db.walletBalances[verifiedUser.uid] });
});

// POST Notify Store Owner whenever a buyer submits a payment deposit in BuyModal
app.post('/api/notify-deposit', async (req, res) => {
  const verifiedUser = await verifyFirebaseIdToken(req.headers.authorization);
  if (!verifiedUser || !verifiedUser.emailVerified) {
    return res.status(401).json({ error: 'Authentication required' });
  }

  const {
    accountId,
    accountTitle,
    amount,
    buyerName,
    buyerWhatsApp,
    paymentMethod,
    ezCashRefCode,
    statusLabel,
    storeName
  } = req.body || {};

  const db = readDatabase();
  const mailResult = await sendOwnerDepositEmail({
    db,
    depositId: typeof accountId === 'string' && accountId.trim() ? accountId.trim() : `PAY-${Date.now()}`,
    depositType: `Account Payment (${typeof accountTitle === 'string' ? accountTitle.slice(0, 60) : 'Account'})`,
    depositorName: typeof buyerName === 'string' && buyerName.trim() ? buyerName.trim() : verifiedUser.email.split('@')[0],
    depositorEmail: verifiedUser.email,
    depositorWhatsApp: typeof buyerWhatsApp === 'string' ? buyerWhatsApp.trim() : '',
    amount: Number(amount || 0),
    paymentMethod: typeof paymentMethod === 'string' ? paymentMethod : 'eZ Cash Deposit',
    refCode: typeof ezCashRefCode === 'string' ? ezCashRefCode : undefined,
    statusLabel: typeof statusLabel === 'string' ? statusLabel : 'SUBMITTED',
    storeName: typeof storeName === 'string' ? storeName : undefined
  });

  res.json({ success: mailResult.sent, error: mailResult.error });
});

// ---------------- VITE MIDDLEWARE SETUP ----------------

async function startServer() {
  // Setup Vite Dev Server / Static Asset Handler
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), 'dist');
    app.use(express.static(distPath));
    app.get('*', (req, res) => {
      res.sendFile(path.join(distPath, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server is booted! Listening on http://0.0.0.0:${PORT}`);
  });
}

startServer();
