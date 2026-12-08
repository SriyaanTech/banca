/* Customer account session: signed httpOnly cookie, separate JWT audience from admin. */
const jwt = require('jsonwebtoken');
const { one } = require('../db');
const { HttpError } = require('../utils');
const COOKIE = 'banca_customer';
function secret() {
  const v = process.env.JWT_SECRET;
  if (!v || v.length < 32 || v.startsWith('REPLACE_')) throw new Error('Configure a strong JWT_SECRET in backend/.env');
  return v;
}
function token(req) {
  const cookies = String(req.headers.cookie || '').split(';').map(s=>s.trim());
  const raw = cookies.find(s=>s.startsWith(COOKIE+'='));
  return raw ? decodeURIComponent(raw.slice(COOKIE.length + 1)) : null;
}
function getCustomerId(req) {
  try {
    const t = token(req);
    if (!t) return null;
    const v = jwt.verify(t, secret(), { audience:'banca-customer', issuer:'banca-services' });
    return Number(v.sub) || null;
  } catch (_) { return null; }
}
function setCookie(res, customer) {
  const t=jwt.sign({sub:String(customer.id)},secret(),{expiresIn:'7d',audience:'banca-customer',issuer:'banca-services'});
  res.cookie(COOKIE,t,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/',maxAge:7*24*3600*1000});
}
function clearCookie(res) {res.clearCookie(COOKIE,{httpOnly:true,sameSite:'lax',secure:process.env.NODE_ENV==='production',path:'/'});}
async function requireCustomer(req,res,next) {
  try {
    const id=getCustomerId(req);
    if (!id) throw new HttpError(401,'Please sign in to your account.');
    const c=await one('SELECT id,name,email,phone,created_at FROM customers WHERE id=? AND active=1',[id]);
    if (!c) throw new HttpError(401,'Your session has expired.');
    req.customer=c;next();
  } catch(e){next(e)}
}
module.exports={getCustomerId,setCookie,clearCookie,requireCustomer};
