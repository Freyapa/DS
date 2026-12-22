import { signalRequest } from '../lib/store.js';
export default async function handler(req,res) {
 res.setHeader('Cache-Control','no-store');
 try {
  const [status,body] = await signalRequest(req.method,req.method === 'GET' ? req.query : (req.body || {}));
  res.status(status).json(body);
 } catch { res.status(503).json({error:'Signaling service unavailable'}); }
}
