export const authConfig = () => ({
  jwtSecret: process.env.JWT_SECRET || 'la_julita_chincha_alta_jwt_secret_key_2026_segura',
  jwtExpiresIn: process.env.JWT_EXPIRES_IN || '8h',
});
