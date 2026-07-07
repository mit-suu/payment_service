import crypto from 'node:crypto';
import 'dotenv/config';

const webhookUrl = process.env.SEPAY_TEST_WEBHOOK_URL || 'http://localhost:5000/api/webhook/sepay';
const secret = process.env.SEPAY_WEBHOOK_SECRET;
const referenceCode = process.env.SEPAY_TEST_REFERENCE_CODE;
const amount = Number(process.env.SEPAY_TEST_AMOUNT || 100000);

if (!secret) {
  console.error('SEPAY_WEBHOOK_SECRET is required to sign the test webhook');
  process.exit(1);
}

if (!referenceCode) {
  console.error('SEPAY_TEST_REFERENCE_CODE is required, for example PS00ABC123');
  process.exit(1);
}

if (!Number.isFinite(amount) || amount <= 0) {
  console.error('SEPAY_TEST_AMOUNT must be a positive number');
  process.exit(1);
}

const payload = {
  id: Number(process.env.SEPAY_TEST_TRANSACTION_ID || Date.now()),
  gateway: 'MBBank',
  transactionDate: new Date().toISOString().slice(0, 19).replace('T', ' '),
  accountNumber: process.env.SEPAY_BANK_ACCOUNT || '0123456789',
  subAccount: '',
  code: referenceCode,
  content: `${referenceCode} test transfer from local script`,
  transferType: 'in',
  description: `LOCAL TEST ${referenceCode}`,
  transferAmount: amount,
  accumulated: 0,
  referenceCode: `FT${Date.now()}`,
};

const body = JSON.stringify(payload);
const timestamp = Math.floor(Date.now() / 1000);
const signature =
  'sha256=' + crypto.createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');

const response = await fetch(webhookUrl, {
  method: 'POST',
  headers: {
    'Content-Type': 'application/json',
    'X-SePay-Timestamp': String(timestamp),
    'X-SePay-Signature': signature,
  },
  body,
});

const responseBody = await response.text();

console.log(JSON.stringify(
  {
    webhookUrl,
    status: response.status,
    responseBody,
    payload,
  },
  null,
  2,
));
