import { verifyAccessToken } from '../authTokens.js';

export function createRequireAuth(accessSecret) {
  return (req, res, next) => {
    const h = req.headers.authorization;
    if (!h || !h.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Token em falta' });
    }
    const token = h.slice(7);
    try {
      const decoded = verifyAccessToken(token, accessSecret);
      if (decoded.typ === 'refresh') {
        return res.status(401).json({ error: 'Token inválido' });
      }
      req.user = { id: decoded.sub, email: decoded.email };
      next();
    } catch {
      return res.status(401).json({ error: 'Token expirado ou inválido' });
    }
  };
}
