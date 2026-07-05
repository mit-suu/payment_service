import express from 'express';

import { handleSepayWebhook } from '../controllers/webhookController.js';

const router = express.Router();

router.post('/sepay', express.raw({ type: '*/*' }), handleSepayWebhook);

export default router;
