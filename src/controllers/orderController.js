import { v4 as uuidv4 } from 'uuid';

import Order from '../models/Order.js';
import sepayService from '../services/sepayService.js';
import {
  generateReferenceCode,
  isValidReferenceCode,
  normalizeReferenceCode,
} from '../utils/referenceCode.js';

export async function createOrder(req, res, next) {
  const { amount, description, reference_code, callback_url } = req.body;

  if (!amount || !description || !callback_url) {
    return res.status(400).json({
      message: 'amount, description, and callback_url are required',
    });
  }

  if (typeof amount !== 'number' || amount <= 0) {
    return res.status(400).json({ message: 'amount must be a positive number' });
  }

  const normalizedReferenceCode = normalizeReferenceCode(reference_code);

  if (normalizedReferenceCode && !isValidReferenceCode(normalizedReferenceCode)) {
    return res.status(400).json({
      message: 'reference_code must be 8-10 uppercase alphanumeric characters without spaces',
    });
  }

  try {
    let order;
    let paymentDescription;
    let qrCodeUrl;
    const maxAttempts = normalizedReferenceCode ? 1 : 5;

    for (let attempt = 1; attempt <= maxAttempts; attempt += 1) {
      const nextReferenceCode = normalizedReferenceCode || generateReferenceCode();
      const nextPaymentDescription = `PS${nextReferenceCode}`;
      const nextQrCodeUrl = sepayService.generateQRCodeUrl({
        amount,
        description: nextPaymentDescription,
      });

      try {
        order = await Order.create({
          order_id: uuidv4(),
          client_id: req.client.client_id,
          amount,
          description,
          reference_code: nextReferenceCode,
          callback_url,
          status: 'pending',
        });
        paymentDescription = nextPaymentDescription;
        qrCodeUrl = nextQrCodeUrl;
        break;
      } catch (error) {
        const canRetryGeneratedCode =
          error.code === 11000 && !normalizedReferenceCode && attempt < maxAttempts;

        if (!canRetryGeneratedCode) {
          throw error;
        }
      }
    }

    return res.status(201).json({
      order_id: order.order_id,
      status: order.status,
      reference_code: order.reference_code,
      payment_description: paymentDescription,
      qr_code_url: qrCodeUrl,
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(409).json({ message: 'reference_code or order_id already exists' });
    }

    return next(error);
  }
}

export async function getOrderStatus(req, res, next) {
  const { order_id } = req.params;

  try {
    const order = await Order.findOne({
      order_id,
      client_id: req.client.client_id,
    }).lean();

    if (!order) {
      return res.status(404).json({ message: 'Order not found' });
    }

    return res.json({
      order_id: order.order_id,
      client_id: order.client_id,
      amount: order.amount,
      description: order.description,
      reference_code: order.reference_code,
      callback_url: order.callback_url,
      status: order.status,
      sepay_transaction_id: order.sepay_transaction_id ?? null,
      created_at: order.created_at,
      paid_at: order.paid_at,
    });
  } catch (error) {
    return next(error);
  }
}
