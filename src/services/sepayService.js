const DEFAULT_QR_BASE_URL = 'https://vietqr.app/img';

function requireEnv(name) {
  const value = process.env[name];

  if (!value) {
    throw new Error(`${name} is not configured`);
  }

  return value;
}

export function generateQRCodeUrl({ amount, description }) {
  const bankAccount = requireEnv('SEPAY_BANK_ACCOUNT');
  const bankCode = requireEnv('SEPAY_BANK_CODE');
  const accountName = process.env.SEPAY_ACCOUNT_NAME;
  const baseUrl = process.env.SEPAY_QR_BASE_URL || DEFAULT_QR_BASE_URL;

  const url = new URL(baseUrl);
  url.searchParams.set('acc', bankAccount);
  url.searchParams.set('bank', bankCode);
  url.searchParams.set('amount', String(amount));
  url.searchParams.set('des', description);

  if (accountName) {
    url.searchParams.set('holder', accountName);
    url.searchParams.set('showinfo', 'true');
  }

  return url.toString();
}

export default {
  generateQRCodeUrl,
};
