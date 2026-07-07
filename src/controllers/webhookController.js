import crypto from 'node:crypto';

import Order from '../models/Order.js';

const REPLAY_WINDOW_SECONDS = 300;

function getRawBody(req) {
  if (Buffer.isBuffer(req.body)) {
    return req.body.toString('utf8');
  }

  return '';
}

function verifySepaySignature({ body, signature, timestamp }) {
  const secret = process.env.SEPAY_WEBHOOK_SECRET;

  if (!secret) {
    throw new Error('SEPAY_WEBHOOK_SECRET is not configured');
  }

  if (!signature || !timestamp) {
    return false;
  }

  const currentTime = Math.floor(Date.now() / 1000);

  if (Math.abs(currentTime - timestamp) > REPLAY_WINDOW_SECONDS) {
    return 'expired';
  }

  const expected =
    'sha256=' +
    crypto.createHmac('sha256', secret).update(`${timestamp}.${body}`).digest('hex');

  const receivedBuffer = Buffer.from(signature);
  const expectedBuffer = Buffer.from(expected);

  if (receivedBuffer.length !== expectedBuffer.length) {
    return false;
  }

  return crypto.timingSafeEqual(receivedBuffer, expectedBuffer);
}

function extractReferenceCode(data) {
  const text = [
    data?.code,
    data?.content,
    data?.description,
  ]
    .filter((value) => value !== undefined && value !== null)
    .map((value) => String(value).toUpperCase())
    .join(' ');

  if (!text) {
    return null;
  }

  const paymentCodeMatch = text.match(/(?:^|[^A-Z0-9])PS([A-Z0-9]{8,10})(?=$|[^A-Z0-9])/);

  if (paymentCodeMatch) {
    return paymentCodeMatch[1];
  }

  const rawCode = data?.code ? String(data.code).trim().toUpperCase() : '';

  if (/^[A-Z0-9]{8,10}$/.test(rawCode)) {
    return rawCode;
  }

  return null;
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
    const body = getRawBody(req);

    if (!body) {
      return res.status(400).json({ success: false, message: 'Empty body' });
    }

    const signature = req.headers['x-sepay-signature'] ?? '';
    const timestamp = Number(req.headers['x-sepay-timestamp'] ?? 0);
    const verification = verifySepaySignature({ body, signature, timestamp });

    if (verification === 'expired') {
      return res.status(401).json({ success: false, message: 'Request expired' });
    }

    if (!verification) {
      return res.status(401).json({ success: false, message: 'Invalid signature' });
    }

    let data;

    try {
      data = JSON.parse(body);
    } catch {
      return res.status(400).json({ success: false, message: 'Invalid JSON payload' });
    }

    if (data?.id === undefined || data?.id === null) {
      return res.status(400).json({ success: false, message: 'Invalid payload' });
    }

    if (data.transferType !== 'in') {
      return res.status(200).json({ success: true });
    }

    const referenceCode = extractReferenceCode(data);

    if (!referenceCode) {
      console.warn(`SePay webhook ${data.id} has no payment code`, {
        code: data.code,
        content: data.content,
        description: data.description,
      });
      return res.status(200).json({ success: true });
    }

    const transferAmount = Number(data.transferAmount);

    if (!Number.isFinite(transferAmount) || transferAmount <= 0) {
      console.warn(`SePay webhook ${data.id} has invalid transferAmount`, {
        referenceCode,
        transferAmount: data.transferAmount,
      });
      return res.status(200).json({ success: true });
    }

    console.log(`SePay webhook ${data.id} extracted payment code ${referenceCode}`, {
      transferAmount,
      content: data.content,
    });

    const order = await Order.findOneAndUpdate(
      {
        reference_code: referenceCode,
        status: 'pending',
        amount: { $lte: transferAmount },
        sepay_transaction_id: { $exists: false },
      },
      {
        status: 'paid',
        paid_at: new Date(),
        sepay_transaction_id: data.id,
      },
      { new: true },
    );

    if (!order) {
      const existingOrder = await Order.findOne({
        $or: [{ reference_code: referenceCode }, { sepay_transaction_id: data.id }],
      }).lean();

      if (
        existingOrder?.sepay_transaction_id !== undefined &&
        existingOrder?.sepay_transaction_id !== null
      ) {
        return res.status(200).json({ success: true });
      }

      console.warn(`No payable pending order matched SePay webhook ${data.id}`, {
        referenceCode,
        transferAmount,
        existingOrder: existingOrder
          ? {
              order_id: existingOrder.order_id,
              amount: existingOrder.amount,
              status: existingOrder.status,
              sepay_transaction_id: existingOrder.sepay_transaction_id,
            }
          : null,
      });
      return res.status(200).json({ success: true });
    }

    console.log(`SePay webhook ${data.id} marked order ${order.order_id} as paid`, {
      referenceCode,
      transferAmount,
    });

    await notifyClient(order);

    return res.status(200).json({ success: true });
  } catch (error) {
    return next(error);
  }
}
