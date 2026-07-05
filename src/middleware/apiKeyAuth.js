import ClientApp from '../models/ClientApp.js';

export default async function apiKeyAuth(req, res, next) {
  const apiKey = req.header('x-api-key');
  const clientId = req.header('x-client-id');

  if (!apiKey || !clientId) {
    return res.status(401).json({ message: 'Unauthorized' });
  }

  try {
    const clientApp = await ClientApp.findOne({
      client_id: clientId,
      api_key: apiKey,
    });

    if (!clientApp) {
      return res.status(401).json({ message: 'Unauthorized' });
    }

    req.client = clientApp;
    return next();
  } catch (error) {
    return next(error);
  }
}
