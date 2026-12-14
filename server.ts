import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
import dotenv from 'dotenv';
import express from 'express';

dotenv.config();

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);
const PORT = Number(process.env.PORT || 3000);
const isProduction = process.env.NODE_ENV === 'production';
const PRIMARY_ADMIN_EMAIL = 'aaravojha93@gmail.com';

// Read Firebase projectId from firebase-applet-config.json (used solely for public JWT aud/iss verification)
function loadFirebaseProjectId(): string {
  try {
    const cfgPath = path.resolve(__dirname, 'firebase-applet-config.json');
    const raw = JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as { projectId?: string };
    return String(raw.projectId || '').trim();
  } catch {
    return '';
  }
}

const FIREBASE_PROJECT_ID = loadFirebaseProjectId();

// ------------------------------------------------------------------
// Native Firebase ID Token Verifier (No IAM / Admin SDK required)
// Verifies RS256 signature against Google's official public X.509 certs
// ------------------------------------------------------------------
interface VerifiedAuthClaims {
  uid: string;
  email: string;
  emailVerified: boolean;
}

let cachedCerts: Record<string, string> = {};
let certsExpiresAt = 0;

async function getFirebasePublicCerts(): Promise<Record<string, string>> {
  const now = Date.now();
  if (now < certsExpiresAt && Object.keys(cachedCerts).length > 0) {
    return cachedCerts;
  }
  const resp = await fetch(
    'https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com'
  );
  if (!resp.ok) {
    throw new Error('Could not fetch Firebase token verification certificates.');
  }
  const cacheControl = resp.headers.get('cache-control') || '';
  const maxAgeMatch = cacheControl.match(/max-age=(\d+)/i);
  const maxAgeSec = maxAgeMatch ? Number(maxAgeMatch[1]) : 3600;
  cachedCerts = (await resp.json()) as Record<string, string>;
  certsExpiresAt = now + Math.max(60, maxAgeSec) * 1000;
  return cachedCerts;
}

function base64UrlDecode(input: string): Buffer {
  const normalized = input.replace(/-/g, '+').replace(/_/g, '/');
  const pad = normalized.length % 4 === 0 ? '' : '='.repeat(4 - (normalized.length % 4));
  return Buffer.from(normalized + pad, 'base64');
}

async function verifyFirebaseIdToken(authHeader?: string): Promise<VerifiedAuthClaims | null> {
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const parts = token.split('.');
  if (parts.length !== 3) return null;

  try {
    const header = JSON.parse(base64UrlDecode(parts[0]).toString('utf8')) as {
      alg?: string;
      kid?: string;
    };
    const payload = JSON.parse(base64UrlDecode(parts[1]).toString('utf8')) as {
      aud?: string;
      iss?: string;
      sub?: string;
      exp?: number;
      iat?: number;
      email?: string;
      email_verified?: boolean;
    };

    if (header.alg !== 'RS256' || !header.kid) return null;
    if (!FIREBASE_PROJECT_ID || payload.aud !== FIREBASE_PROJECT_ID) return null;
    if (payload.iss !== `https://securetoken.google.com/${FIREBASE_PROJECT_ID}`) return null;

    const nowSec = Math.floor(Date.now() / 1000);
    if (!payload.exp || payload.exp <= nowSec) return null;
    if (!payload.iat || payload.iat > nowSec + 300) return null;
    if (!payload.sub || typeof payload.sub !== 'string' || payload.sub.length > 128) return null;

    const certs = await getFirebasePublicCerts();
    const cert = certs[header.kid];
    if (!cert) return null;

    const verifier = crypto.createVerify('RSA-SHA256');
    verifier.update(`${parts[0]}.${parts[1]}`);
    verifier.end();
    const sigBuf = base64UrlDecode(parts[2]);
    if (!verifier.verify(cert, sigBuf)) return null;

    return {
      uid: payload.sub,
      email: String(payload.email || ''),
      emailVerified: Boolean(payload.email_verified),
    };
  } catch {
    return null;
  }
}

function isVerifiedAdminClaims(claims: VerifiedAuthClaims | null): boolean {
  if (!claims) return false;
  return claims.emailVerified && claims.email.toLowerCase() === PRIMARY_ADMIN_EMAIL;
}

// ------------------------------------------------------------------
// AES-256-GCM Encrypted Digital Delivery Vault & HMAC Grant Signer
// ------------------------------------------------------------------
const EPHEMERAL_FALLBACK_SECRET = crypto.randomBytes(32);

function getVaultMasterKey(): Buffer {
  const configured = (process.env.GAMING_VAULT_SECRET || '').trim();
  if (configured.length >= 16) {
    return crypto.createHash('sha256').update(configured, 'utf8').digest();
  }
  return EPHEMERAL_FALLBACK_SECRET;
}

function encryptDeliveryPayload(plaintextObj: Record<string, unknown>) {
  const key = getVaultMasterKey();
  const iv = crypto.randomBytes(12);
  const cipher = crypto.createCipheriv('aes-256-gcm', key, iv);
  const serialized = JSON.stringify(plaintextObj);
  const encrypted = Buffer.concat([cipher.update(serialized, 'utf8'), cipher.final()]);
  const authTag = cipher.getAuthTag();
  return {
    ciphertext: encrypted.toString('base64'),
    iv: iv.toString('base64'),
    authTag: authTag.toString('base64'),
    algorithm: 'aes-256-gcm' as const,
    keyVersion: 1,
  };
}

function decryptDeliveryPayload(envelope: {
  ciphertext: string;
  iv: string;
  authTag: string;
}): Record<string, unknown> {
  const key = getVaultMasterKey();
  const iv = Buffer.from(envelope.iv, 'base64');
  const authTag = Buffer.from(envelope.authTag, 'base64');
  const ciphertext = Buffer.from(envelope.ciphertext, 'base64');
  const decipher = crypto.createDecipheriv('aes-256-gcm', key, iv);
  decipher.setAuthTag(authTag);
  const decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()]).toString('utf8');
  return JSON.parse(decrypted) as Record<string, unknown>;
}

function signDeliveryGrant(params: {
  listingId: string;
  orderId: string;
  buyerUid: string;
  paymentId: string;
}): string {
  const payload = Buffer.from(
    JSON.stringify({
      l: params.listingId,
      o: params.orderId,
      u: params.buyerUid,
      p: params.paymentId,
      t: Date.now(),
    }),
    'utf8'
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', getVaultMasterKey()).update(payload).digest('hex');
  return `${payload}.${sig}`;
}

function verifyDeliveryGrant(
  token: string,
  expected: { listingId: string; orderId: string; buyerUid: string }
): boolean {
  if (!token || !token.includes('.')) return false;
  const [payloadB64, sigHex] = token.split('.');
  if (!payloadB64 || !sigHex) return false;
  try {
    const expectedSig = crypto
      .createHmac('sha256', getVaultMasterKey())
      .update(payloadB64)
      .digest('hex');
    const a = Buffer.from(sigHex, 'utf8');
    const b = Buffer.from(expectedSig, 'utf8');
    if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return false;

    const decoded = JSON.parse(base64UrlDecode(payloadB64).toString('utf8')) as {
      l?: string;
      o?: string;
      u?: string;
    };
    return (
      decoded.l === expected.listingId &&
      decoded.o === expected.orderId &&
      decoded.u === expected.buyerUid
    );
  } catch {
    return false;
  }
}

function generateReceiptNumber(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  const rand = crypto.randomBytes(3).toString('hex').toUpperCase();
  return `INV-RIVO-GM-${y}${m}${d}-${rand}`;
}

// Server-side duplicate-purchase lock + idempotent verified webhook ledger
interface ListingLock {
  buyerUid: string;
  orderId: string;
  expiresAtMs: number;
  sold: boolean;
}
const gamingListingLocks = new Map<string, ListingLock>();
const verifiedWebhookPayments = new Map<
  string,
  { event: string; status: string; amountPaise: number; receivedAtMs: number }
>();

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);

  // Capture raw body for Razorpay webhook HMAC verification
  app.use(
    express.json({
      limit: '2mb',
      verify: (req, _res, buf) => {
        (req as express.Request & { rawBody?: Buffer }).rawBody = buf;
      },
    })
  );

  // ------------------------------------------------------------------
  // 1. General Storefront Payment Gateway Endpoints
  // ------------------------------------------------------------------
  app.get('/api/payments/config', (_req, res) => {
    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    res.json({
      razorpayConfigured: Boolean(keyId && keySecret),
      razorpayKeyId: keyId ? keyId : '',
    });
  });

  app.post('/api/payments/razorpay/create-order', async (req, res) => {
    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    if (!keyId || !keySecret) {
      res.status(503).json({
        error:
          'Online payment gateway is not configured yet. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET in your server environment variables, or use UPI QR / Bank Transfer checkout.',
      });
      return;
    }

    const amountInr = Number(req.body?.amountInr);
    const receipt = String(req.body?.orderCode || `RIVO-${Date.now()}`).slice(0, 40);

    if (!Number.isFinite(amountInr) || amountInr < 1 || amountInr > 10000000) {
      res.status(400).json({ error: 'Invalid order amount in INR.' });
      return;
    }

    try {
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const response = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${authHeader}`,
        },
        body: JSON.stringify({
          amount: Math.round(amountInr * 100),
          currency: 'INR',
          receipt,
        }),
      });

      const data = (await response.json()) as Record<string, unknown>;
      if (!response.ok) {
        res.status(502).json({
          error: 'Could not initialize payment order with Razorpay.',
        });
        return;
      }

      res.json({
        id: data.id,
        amount: data.amount,
        currency: data.currency,
        receipt: data.receipt,
      });
    } catch {
      res.status(502).json({ error: 'Payment gateway request failed. Please try again.' });
    }
  });

  app.post('/api/payments/razorpay/verify', (req, res) => {
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    if (!keySecret) {
      res.status(503).json({ verified: false, error: 'Payment gateway secret not configured.' });
      return;
    }

    const orderId = String(req.body?.razorpay_order_id || '');
    const paymentId = String(req.body?.razorpay_payment_id || '');
    const signature = String(req.body?.razorpay_signature || '');

    if (!orderId || !paymentId || !signature) {
      res.status(400).json({ verified: false, error: 'Missing payment verification fields.' });
      return;
    }

    const expected = crypto
      .createHmac('sha256', keySecret)
      .update(`${orderId}|${paymentId}`)
      .digest('hex');

    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    const valid = sigBuf.length === expBuf.length && crypto.timingSafeEqual(sigBuf, expBuf);

    if (!valid) {
      res.status(400).json({ verified: false, error: 'Invalid payment signature.' });
      return;
    }

    res.json({ verified: true, paymentId, orderId });
  });

  app.post('/api/payments/razorpay/webhook', (req, res) => {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
    if (!webhookSecret) {
      res.status(503).json({ ok: false, error: 'Webhook secret not configured.' });
      return;
    }

    const signature = String(req.headers['x-razorpay-signature'] || '');
    const rawBody = (req as express.Request & { rawBody?: Buffer }).rawBody;
    if (!signature || !rawBody) {
      res.status(400).json({ ok: false });
      return;
    }

    const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      res.status(401).json({ ok: false });
      return;
    }

    res.json({ ok: true });
  });

  // ------------------------------------------------------------------
  // 2. Dedicated Gaming Marketplace Checkout, Webhook & Encrypted Vault API
  // ------------------------------------------------------------------
  app.get('/api/gaming/payments/config', (_req, res) => {
    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    const vaultSecretConfigured = Boolean((process.env.GAMING_VAULT_SECRET || '').trim().length >= 16);
    res.json({
      razorpayConfigured: Boolean(keyId && keySecret),
      razorpayKeyId: keyId ? keyId : '',
      vaultSecretConfigured,
      supportedMethods: [
        'UPI',
        'Google Pay',
        'PhonePe',
        'Paytm',
        'Debit Card',
        'Credit Card',
        'Netbanking / Other',
      ],
    });
  });

  app.post('/api/gaming/checkout/create-order', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req.headers.authorization);
    if (!claims) {
      res.status(401).json({ error: 'Authentication required to create a Gaming Marketplace order.' });
      return;
    }

    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    if (!keyId || !keySecret) {
      res.status(503).json({
        error:
          'Razorpay keys are not yet configured on the server. Add RAZORPAY_KEY_ID and RAZORPAY_KEY_SECRET to enable instant online checkout.',
      });
      return;
    }

    const listingId = String(req.body?.listingId || '').trim();
    const orderId = String(req.body?.orderId || '').trim();
    const orderCode = String(req.body?.orderCode || '').trim().slice(0, 40);
    const amountInr = Number(req.body?.amountInr);

    if (!listingId || !orderId || !orderCode || !Number.isFinite(amountInr) || amountInr < 1 || amountInr > 5000000) {
      res.status(400).json({ error: 'Invalid gaming checkout parameters.' });
      return;
    }

    // Server-side duplicate-purchase lock check
    const existingLock = gamingListingLocks.get(listingId);
    const now = Date.now();
    if (existingLock) {
      if (existingLock.sold) {
        res.status(409).json({ error: 'This gaming listing has already been sold.' });
        return;
      }
      if (existingLock.buyerUid !== claims.uid && existingLock.expiresAtMs > now) {
        res.status(409).json({
          error:
            'Another buyer is currently completing checkout for this single-quantity listing. Please try again shortly.',
        });
        return;
      }
    }

    // Acquire 10-minute checkout reservation lock
    gamingListingLocks.set(listingId, {
      buyerUid: claims.uid,
      orderId,
      expiresAtMs: now + 10 * 60 * 1000,
      sold: false,
    });

    try {
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const response = await fetch('https://api.razorpay.com/v1/orders', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Basic ${authHeader}`,
        },
        body: JSON.stringify({
          amount: Math.round(amountInr * 100),
          currency: 'INR',
          receipt: orderCode,
          notes: {
            marketplace: 'RIVO_GAMING',
            listingId,
            orderId,
            buyerUid: claims.uid,
          },
        }),
      });

      const data = (await response.json()) as Record<string, unknown>;
      if (!response.ok) {
        gamingListingLocks.delete(listingId);
        res.status(502).json({ error: 'Could not initialize Razorpay order. Please retry.' });
        return;
      }

      res.json({
        razorpayOrderId: String(data.id || ''),
        amount: Number(data.amount || Math.round(amountInr * 100)),
        currency: String(data.currency || 'INR'),
        receipt: String(data.receipt || orderCode),
      });
    } catch {
      gamingListingLocks.delete(listingId);
      res.status(502).json({ error: 'Payment gateway unreachable. Please try again.' });
    }
  });

  app.post('/api/gaming/checkout/release-lock', async (req, res) => {
    const claims = await verifyFirebaseIdToken(req.headers.authorization);
    if (!claims) {
      res.status(401).json({ error: 'Authentication required.' });
      return;
    }
    const listingId = String(req.body?.listingId || '').trim();
    const lock = gamingListingLocks.get(listingId);
    if (lock && !lock.sold && lock.buyerUid === claims.uid) {
      gamingListingLocks.delete(listingId);
    }
    res.json({ released: true });
  });

  app.post('/api/gaming/checkout/verify-payment', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, private');
    const claims = await verifyFirebaseIdToken(req.headers.authorization);
    if (!claims) {
      res.status(401).json({ verified: false, error: 'Authentication required.' });
      return;
    }

    const keyId = process.env.RAZORPAY_KEY_ID || '';
    const keySecret = process.env.RAZORPAY_KEY_SECRET || '';
    if (!keyId || !keySecret) {
      res.status(503).json({ verified: false, error: 'Razorpay gateway is not configured.' });
      return;
    }

    const listingId = String(req.body?.listingId || '').trim();
    const orderId = String(req.body?.orderId || '').trim();
    const expectedAmountInr = Number(req.body?.expectedAmountInr);
    const razorpayOrderId = String(req.body?.razorpay_order_id || '').trim();
    const razorpayPaymentId = String(req.body?.razorpay_payment_id || '').trim();
    const razorpaySignature = String(req.body?.razorpay_signature || '').trim();

    if (
      !listingId ||
      !orderId ||
      !razorpayOrderId ||
      !razorpayPaymentId ||
      !razorpaySignature ||
      !Number.isFinite(expectedAmountInr) ||
      expectedAmountInr < 1
    ) {
      res.status(400).json({ verified: false, error: 'Incomplete payment verification payload.' });
      return;
    }

    // 1. Cryptographic HMAC-SHA256 signature verification
    const expectedSig = crypto
      .createHmac('sha256', keySecret)
      .update(`${razorpayOrderId}|${razorpayPaymentId}`)
      .digest('hex');

    const sigBuf = Buffer.from(razorpaySignature, 'utf8');
    const expBuf = Buffer.from(expectedSig, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      res.status(400).json({ verified: false, error: 'Payment signature verification failed.' });
      return;
    }

    // 2. Server-to-server Razorpay Payments API confirmation (never trust frontend alone)
    let detectedMethod = 'UPI';
    try {
      const authHeader = Buffer.from(`${keyId}:${keySecret}`).toString('base64');
      const payResp = await fetch(
        `https://api.razorpay.com/v1/payments/${encodeURIComponent(razorpayPaymentId)}`,
        {
          headers: { Authorization: `Basic ${authHeader}` },
        }
      );
      if (!payResp.ok) {
        res.status(502).json({
          verified: false,
          error: 'Could not confirm payment status with Razorpay API.',
        });
        return;
      }
      const payData = (await payResp.json()) as {
        status?: string;
        amount?: number;
        order_id?: string;
        method?: string;
      };
      const expectedPaise = Math.round(expectedAmountInr * 100);
      if (
        payData.order_id !== razorpayOrderId ||
        Number(payData.amount) !== expectedPaise ||
        (payData.status !== 'captured' && payData.status !== 'authorized')
      ) {
        res.status(400).json({
          verified: false,
          error: `Payment status (${payData.status || 'unknown'}) or amount mismatch rejected by backend.`,
        });
        return;
      }
      if (payData.method) {
        detectedMethod = String(payData.method).toUpperCase();
      }
    } catch {
      res.status(502).json({ verified: false, error: 'Payment confirmation request failed.' });
      return;
    }

    // 3. Mark listing sold in server lock & issue signed delivery grant + receipt
    gamingListingLocks.set(listingId, {
      buyerUid: claims.uid,
      orderId,
      expiresAtMs: Date.now() + 365 * 24 * 60 * 60 * 1000,
      sold: true,
    });

    const receiptNumber = generateReceiptNumber();
    const deliveryGrantToken = signDeliveryGrant({
      listingId,
      orderId,
      buyerUid: claims.uid,
      paymentId: razorpayPaymentId,
    });

    res.json({
      verified: true,
      razorpayOrderId,
      razorpayPaymentId,
      receiptNumber,
      deliveryGrantToken,
      detectedMethod,
      verifiedAtMs: Date.now(),
    });
  });

  app.post('/api/gaming/webhook/razorpay', (req, res) => {
    const webhookSecret = process.env.RAZORPAY_WEBHOOK_SECRET || '';
    if (!webhookSecret) {
      res.status(503).json({ ok: false, error: 'Webhook secret not configured.' });
      return;
    }

    const signature = String(req.headers['x-razorpay-signature'] || '');
    const rawBody = (req as express.Request & { rawBody?: Buffer }).rawBody;
    if (!signature || !rawBody) {
      res.status(400).json({ ok: false });
      return;
    }

    const expected = crypto.createHmac('sha256', webhookSecret).update(rawBody).digest('hex');
    const sigBuf = Buffer.from(signature, 'utf8');
    const expBuf = Buffer.from(expected, 'utf8');
    if (sigBuf.length !== expBuf.length || !crypto.timingSafeEqual(sigBuf, expBuf)) {
      res.status(401).json({ ok: false });
      return;
    }

    const event = String(req.body?.event || '');
    const entity = req.body?.payload?.payment?.entity as
      | { id?: string; status?: string; amount?: number; notes?: Record<string, string> }
      | undefined;

    if (entity?.id) {
      verifiedWebhookPayments.set(entity.id, {
        event,
        status: String(entity.status || ''),
        amountPaise: Number(entity.amount || 0),
        receivedAtMs: Date.now(),
      });
      if (event === 'payment.captured' && entity.notes?.listingId && entity.notes?.buyerUid) {
        gamingListingLocks.set(entity.notes.listingId, {
          buyerUid: entity.notes.buyerUid,
          orderId: entity.notes.orderId || '',
          expiresAtMs: Date.now() + 365 * 24 * 60 * 60 * 1000,
          sold: true,
        });
      }
      if (event === 'payment.failed' && entity.notes?.listingId) {
        const lock = gamingListingLocks.get(entity.notes.listingId);
        if (lock && !lock.sold) {
          gamingListingLocks.delete(entity.notes.listingId);
        }
      }
    }

    res.json({ ok: true, processed: Boolean(entity?.id) });
  });

  // Admin-only endpoint: issue signed delivery grant after manually verifying a pending payment
  app.post('/api/gaming/admin/issue-delivery-grant', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, private');
    const claims = await verifyFirebaseIdToken(req.headers.authorization);
    if (!isVerifiedAdminClaims(claims)) {
      res.status(403).json({ error: 'Authenticated Super Admin authorization required.' });
      return;
    }

    const listingId = String(req.body?.listingId || '').trim();
    const orderId = String(req.body?.orderId || '').trim();
    const buyerUid = String(req.body?.buyerUid || '').trim();
    const paymentRef = String(req.body?.paymentReference || 'ADMIN-VERIFIED').trim();

    if (!listingId || !orderId || !buyerUid) {
      res.status(400).json({ error: 'Missing listingId, orderId, or buyerUid.' });
      return;
    }

    gamingListingLocks.set(listingId, {
      buyerUid,
      orderId,
      expiresAtMs: Date.now() + 365 * 24 * 60 * 60 * 1000,
      sold: true,
    });

    const receiptNumber = generateReceiptNumber();
    const deliveryGrantToken = signDeliveryGrant({
      listingId,
      orderId,
      buyerUid,
      paymentId: paymentRef,
    });

    res.json({ receiptNumber, deliveryGrantToken, verifiedAtMs: Date.now() });
  });

  // Admin-only endpoint: encrypt sensitive digital delivery credentials with AES-256-GCM
  app.post('/api/gaming/vault/encrypt', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, private');
    const claims = await verifyFirebaseIdToken(req.headers.authorization);
    if (!isVerifiedAdminClaims(claims)) {
      res.status(403).json({ error: 'Only authenticated administrators can store encrypted delivery credentials.' });
      return;
    }

    const accountIdentifier = String(req.body?.accountIdentifier || '').trim().slice(0, 200);
    const accessCredential = String(req.body?.accessCredential || '').trim().slice(0, 300);
    const recoveryNotes = String(req.body?.recoveryNotes || '').trim().slice(0, 500);
    const transferSteps = String(req.body?.transferSteps || '').trim().slice(0, 1200);
    const additionalDetails = String(req.body?.additionalDetails || '').trim().slice(0, 800);

    if (!accountIdentifier && !accessCredential && !transferSteps) {
      res.status(400).json({ error: 'Provide delivery credentials or transfer steps to encrypt.' });
      return;
    }

    const encryptedPayload = encryptDeliveryPayload({
      accountIdentifier,
      accessCredential,
      recoveryNotes,
      transferSteps,
      additionalDetails,
    });

    res.json({ encryptedPayload });
  });

  // Authenticated Buyer (with valid server-signed deliveryGrantToken) OR Admin: decrypt AES-256-GCM delivery payload
  app.post('/api/gaming/vault/decrypt', async (req, res) => {
    res.setHeader('Cache-Control', 'no-store, private');
    const claims = await verifyFirebaseIdToken(req.headers.authorization);
    if (!claims) {
      res.status(401).json({ error: 'Sign in to access your verified digital delivery.' });
      return;
    }

    const listingId = String(req.body?.listingId || '').trim();
    const orderId = String(req.body?.orderId || '').trim();
    const deliveryGrantToken = String(req.body?.deliveryGrantToken || '').trim();
    const encryptedPayload = req.body?.encryptedPayload as
      | { ciphertext?: string; iv?: string; authTag?: string }
      | undefined;

    if (!encryptedPayload?.ciphertext || !encryptedPayload?.iv || !encryptedPayload?.authTag) {
      res.status(400).json({ error: 'Missing encrypted delivery envelope.' });
      return;
    }

    const callerIsAdmin = isVerifiedAdminClaims(claims);
    if (!callerIsAdmin) {
      const grantValid = verifyDeliveryGrant(deliveryGrantToken, {
        listingId,
        orderId,
        buyerUid: claims.uid,
      });
      if (!grantValid) {
        res.status(403).json({
          error:
            'Delivery authorization token could not be verified. Only the verified buyer for a paid order can decrypt this delivery.',
        });
        return;
      }
    }

    try {
      const decrypted = decryptDeliveryPayload({
        ciphertext: encryptedPayload.ciphertext,
        iv: encryptedPayload.iv,
        authTag: encryptedPayload.authTag,
      });
      res.json({ delivery: decrypted });
    } catch {
      res.status(422).json({
        error:
          'Unable to decrypt delivery vault. If the server restarted without GAMING_VAULT_SECRET set, ask the admin to re-save the delivery credentials.',
      });
    }
  });

  // ------------------------------------------------------------------
  // 3. Vite Middleware (Dev) or Static Production Bundle (dist/)
  // ------------------------------------------------------------------
  if (!isProduction) {
    const { createServer: createViteServer } = await import('vite');
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, 'dist');
    app.use(express.static(distPath));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distPath, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found. Run npm run build first.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`RIVO server running on http://0.0.0.0:${PORT}`);
  });
}

void startServer();
