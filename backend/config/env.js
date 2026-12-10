/**
 * Environment configuration helpers and production startup validation.
 */
function getJwtSecret() {
  if (process.env.JWT_SECRET) {
    return process.env.JWT_SECRET;
  }
  if (process.env.NODE_ENV === 'production') {
    throw new Error('JWT_SECRET environment variable must be set in production.');
  }
  return 'taskflow_dev_secret_key';
}

function getJwtExpire() {
  return process.env.JWT_EXPIRE || process.env.JWT_EXPIRES_IN || '7d';
}

function validateProductionEnv() {
  if (process.env.NODE_ENV !== 'production') {
    return;
  }

  const missing = [];
  if (!process.env.MONGO_URI || !process.env.MONGO_URI.trim()) {
    missing.push('MONGO_URI');
  }
  if (!process.env.JWT_SECRET || !process.env.JWT_SECRET.trim()) {
    missing.push('JWT_SECRET');
  }
  if (!process.env.CLIENT_URL || !process.env.CLIENT_URL.trim()) {
    missing.push('CLIENT_URL');
  }

  if (missing.length > 0) {
    throw new Error(
      `Missing required production environment variables: ${missing.join(', ')}`
    );
  }

  const secret = process.env.JWT_SECRET.trim();
  const insecurePlaceholders = [
    'your_secure_jwt_secret',
    'your_super_secret_jwt_key_change_in_production',
    'taskflow_dev_secret_key',
  ];
  if (secret.length < 16 || insecurePlaceholders.includes(secret)) {
    throw new Error(
      'JWT_SECRET in production must be a strong secret of at least 16 characters.'
    );
  }
}

module.exports = { getJwtSecret, getJwtExpire, validateProductionEnv };
