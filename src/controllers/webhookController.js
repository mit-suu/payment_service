import crypto from 'node:crypto';

import Order from '../models/Order.js';

const REPLAY_WINDOW_SECONDS = 300;
const LOG_BODY_MAX_LENGTH = 4000;

function getRawBody(req) {
  if (Buffer.isBuffer(req.body)) {
    return req.body.toString('utf8');
  }

  return '';
}

function truncateForLog(value, maxLength = LOG_BODY_MAX_LENGTH) {
  const text = String(value ?? '');

  if (text.length <= maxLength) {
    return text;
  }

  return `${text.slice(0, maxLength)}...<truncated:${text.length - maxLength}>`;
}

function maskSignature(signature) {
  const text = String(signature ?? '');

  if (text.length <= 18) {
    return text ? '<present>' : '<missing>';
  }

  return `${text.slice(0, 14)}...${text.slice(-6)}`;
}

function computeSepaySignature({ body, timestamp }) {
  const secret = process.env.SEPAY_WEBHOOK_SECRET;

  if (!secret) {
    throw new Error('SEPAY_WEBHOOK_SECRET is not configured');
  }

  return (
    'sha256=' +
    crypto.createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex')
  );
}

function verifySepaySignature({ body, signature, timestamp }) {
  const expected = timestamp ? computeSepaySignature({ body, timestamp }) : null;

  if (!signature || !timestamp) {
    return { ok: false, expected, reason: 'missing_signature_or_timestamp' };
  }

  const currentTime = Math.floor(Date.now() / 1000);

  if (Math.abs(currentTime - timestamp) > REPLAY_WINDOW_SECONDS) {
    return { ok: false, expected: null, reason: 'expired' };
  }

  const receivedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  if (receivedBuffer.length !== expectedBuffer.length) {
    return { ok: false, expected, reason: 'length_mismatch' };
  }

  return {
    ok: crypto.timingSafeEqual(receivedBuffer, expectedBuffer),
    expected,
    reason: 'signature_mismatch',
  };
}

function addPaymentCodeCandidate(candidates, value) {
  const token = String(value ?? '').trim().toUpperCase();

  if (!/^[A-Z0-9]{8,20}$/.test(token)) {
    return;
  }

  if (token.length >= 8 && token.length <= 10) {
    candidates.add(token);
  }

  if (token.startsWith('PS')) {
    const withoutPrefix = token.slice(2);

    if (withoutPrefix.length >= 8 && withoutPrefix.length <= 10) {
      candidates.add(withoutPrefix);
    }
  }
}

function extractReferenceCodeCandidates(data) {
  const candidates = new Set();
  const searchableText = [
    data?.code,
    data?.content,
    data?.description,
    data?.reference_code,
    data?.referenceCode,
  ]
    .filter((value) => value !== undefined && value !== null)
    .map((value) => String(value).toUpperCase())
    .join(' ');

  for (const value of [
    data?.code,
    data?.content,
    data?.description,
    data?.reference_code,
    data?.referenceCode,
  ]) {
    addPaymentCodeCandidate(candidates, value);
  }

  for (const match of searchableText.matchAll(/[A-Z0-9]{8,20}/g)) {
    addPaymentCodeCandidate(candidates, match[0]);
  }

  return [...candidates];
}

function logSignatureVerification({ body, signature, timestamp, verification }) {
  console.log('SePay webhook HMAC verification', {
    signature_header: maskSignature(signature),
    timestamp,
    raw_body: truncateForLog(body),
    computed_signature: verification.expected ? maskSignature(verification.expected) : null,
    result: verification.ok ? 'ok' : verification.reason,
  });
}

function getWebhookAmount(data) {
  const amount = Number(data?.transferAmount);

  return Number.isFinite(amount) ? amount : NaN;
}

async function notifyClient(order) {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(order.callback_url, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
      },
      body: JSON.stringify({
        order_id: order.order_id,
        status: 'paid',
        client_id: order.client_id,
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      console.error(`Client callback failed with status ${response.status}`);
    }
  } catch (error) {
    console.error('Client callback error:', error.message);
  } finally {
    clearTimeout(timeout);
  }
}

export async function handleSepayWebhook(req, res, next) {
  try {
    console.log('SePay webhook request received', {
      method: req.method,
      path: req.originalUrl,
      content_type: req.headers['content-type'] ?? null,
      content_length: req.headers['content-length'] ?? null,
    });

    const body = getRawBody(req);

    if (!body) {
      console.warn('SePay webhook rejected: empty raw body');
      return res.status(400).json({ success: false, message: 'Empty body' });
    }

    const signature = req.headers['x-sepay-signature'] ?? '';
    const timestamp = Number(req.headers['x-sepay-timestamp'] ?? 0);
    const verification = verifySepaySignature({ body, signature, timestamp });

    logSignatureVerification({ body, signature, timestamp, verification });

    if (verification.reason === 'expired') {
      return res.status(401).json({ success: false, message: 'Request expired' });
    }

    if (!verification.ok) {
      const message =
        verification.reason === 'missing_signature_or_timestamp'
          ? 'Missing SePay signature or timestamp'
          : 'Invalid signature';

      console.warn('SePay webhook rejected by HMAC verification', {
        reason: verification.reason,
        signature_header: maskSignature(signature),
        timestamp,
      });

      return res.status(401).json({ success: false, message });
    }

    let data;

    try {
      data = JSON.parse(body);
    } catch {
      console.warn('SePay webhook rejected: invalid JSON payload', {
        raw_body: truncateForLog(body),
      });
      return res.status(400).json({ success: false, message: 'Invalid JSON payload' });
    }

    if (data?.id === undefined || data?.id === null) {
      return res.status(400).json({ success: false, message: 'Invalid payload' });
    }

    if (data.transferType !== 'in') {
      return res.status(200).json({ success: true });
    }

    const referenceCodeCandidates = extractReferenceCodeCandidates(data);

    if (referenceCodeCandidates.length === 0) {
      console.warn(`SePay webhook ${data.id} has no usable payment code`, {
        code: data.code,
        content: data.content,
        description: data.description,
        referenceCode: data.referenceCode,
      });
      return res.status(200).json({ success: true });
    }

    const transferAmount = getWebhookAmount(data);

    if (!Number.isFinite(transferAmount) || transferAmount <= 0) {
      console.warn(`SePay webhook ${data.id} has invalid transferAmount`, {
        referenceCodeCandidates,
        transferAmount: data.transferAmount,
      });
      return res.status(200).json({ success: true });
    }

    console.log(`SePay webhook ${data.id} extracted payment code candidates`, {
      referenceCodeCandidates,
      transferAmount,
      code: data.code,
      content: data.content,
    });

    const order = await Order.findOneAndUpdate(
      {
        reference_code: { $in: referenceCodeCandidates },
        status: 'pending',
        amount: { $lte: transferAmount },
        sepay_transaction_id: { $exists: false },
      },
      {
        status: 'paid',
        paid_at: new Date(),
        sepay_transaction_id: data.id,
        webhook_payload: data,
      },
      { new: true },
    );

    if (!order) {
      const existingOrder = await Order.findOne({
        $or: [{ reference_code: { $in: referenceCodeCandidates } }, { sepay_transaction_id: data.id }],
      }).lean();

      if (
        existingOrder?.sepay_transaction_id !== undefined &&
        existingOrder?.sepay_transaction_id !== null
      ) {
        return res.status(200).json({ success: true });
      }

      console.warn(`No payable pending order matched SePay webhook ${data.id}`, {
        referenceCodeCandidates,
        transferAmount,
        code: data.code,
        content: data.content,
        description: data.description,
        existingOrder: existingOrder
          ? {
              order_id: existingOrder.order_id,
              reference_code: existingOrder.reference_code,
              amount: existingOrder.amount,
              status: existingOrder.status,
              sepay_transaction_id: existingOrder.sepay_transaction_id,
            }
          : null,
      });
      return res.status(200).json({ success: true });
    }

    console.log(`SePay webhook ${data.id} marked order ${order.order_id} as paid`, {
      referenceCode: order.reference_code,
      transferAmount,
    });

    await notifyClient(order);

    return res.status(200).json({ success: true });
  } catch (error) {
    return next(error);
  }
}
