import express from 'express';

import { createOrder, getOrderStatus } from '../controllers/orderController.js';
import apiKeyAuth from '../middleware/apiKeyAuth.js';

const router = express.Router();

/**
 * @swagger
 * /api/orders:
 *   post:
 *     summary: Create a new payment order
 *     security:
 *       - ApiKeyAuth: []
 *       - ClientIdAuth: []
 *     requestBody:
 *       required: true
 *       content:
 *         application/json:
 *           schema:
 *             type: object
 *             required:
 *               - amount
 *               - description
 *               - callback_url
 *             properties:
 *               amount:
 *                 type: number
 *                 example: 50000
 *               description:
 *                 type: string
 *                 example: Test order
 *               reference_code:
 *                 type: string
 *                 example: ABC12345
 *               callback_url:
 *                 type: string
 *                 example: https://example.com/payment-callback
 *     responses:
 *       201:
 *         description: Order created with VietQR URL
 *       400:
 *         description: Invalid request body
 *       401:
 *         description: Unauthorized
 */
router.post('/', apiKeyAuth, createOrder);

/**
 * @swagger
 * /api/orders/{order_id}:
 *   get:
 *     summary: Get payment order status
 *     security:
 *       - ApiKeyAuth: []
 *       - ClientIdAuth: []
 *     parameters:
 *       - in: path
 *         name: order_id
 *         required: true
 *         schema:
 *           type: string
 *         example: 550e8400-e29b-41d4-a716-446655440000
 *     responses:
 *       200:
 *         description: Order detail
 *       401:
 *         description: Unauthorized
 *       404:
 *         description: Order not found
 */
router.get('/:order_id', apiKeyAuth, getOrderStatus);

export default router;
