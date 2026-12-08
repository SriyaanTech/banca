/* Customer accounts: registration, login, profile, address book, own orders. */
const express=require('express');
const bcrypt=require('bcryptjs');
const crypto=require('crypto');
const Mail=require('../mailer');
const rateLimit=require('express-rate-limit');
const {query,one}=require('../db');
const {HttpError,ah,clean,isEmail}=require('../utils');
const {setCookie,clearCookie,requireCustomer}=require('../middleware/customer');
const router=express.Router();
const limit=rateLimit({windowMs:15*60*1000,limit:12,standardHeaders:'draft-7',legacyHeaders:false,message:{error:'Too many attempts. Please try again later.'}});
const pub=c=>({id:c.id,name:c.name,email:c.email,phone:c.phone||''});
const emailOf=r=>clean(r?.email,190).toLowerCase();
const securePassword=p=>typeof p==='string' && p.length>=10 && p.length<=72;
router.post('/register',limit,ah(async(req,res)=>{
  const email=emailOf(req.body),name=clean(req.body?.name,120),pass=req.body?.password;
  const phone=clean(req.body?.phone,20);
  if(!name||!isEmail(email)||!securePassword(pass)) throw new HttpError(400,'Enter your name, valid email and a password of 10–72 characters.');
  if(phone && !/^(\+?91)?[6-9]\d{9}$/.test(phone)) throw new HttpError(400,'Mobile number must have 10 valid digits.');
  if(await one('SELECT id FROM customers WHERE email=?',[email])) throw new HttpError(409,'An account with this email already exists.');
  const hash=await bcrypt.hash(pass,11);
  let result;
  try {result=await query('INSERT INTO customers (name,email,phone,password_hash) VALUES (?,?,?,?)',[name,email,phone||null,hash]);}
  catch(e){if(e.code==='ER_DUP_ENTRY') throw new HttpError(409,'An account with this email already exists.');throw e}
  const customer={id:result.insertId,name,email,phone};setCookie(res,customer);res.status(201).json({customer:pub(customer)});
}));
router.post('/login',limit,ah(async(req,res)=>{
  const email=emailOf(req.body),pass=String(req.body?.password||'');
  const c=await one('SELECT * FROM customers WHERE email=? AND active=1',[email]);
  if(!c||!(await bcrypt.compare(pass,c.password_hash))) throw new HttpError(401,'Incorrect email or password.');
  setCookie(res,c);res.json({customer:pub(c)});
}));
router.post('/password/forgot',limit,ah(async(req,res)=>{
  const email=emailOf(req.body);
  if(!isEmail(email)) throw new HttpError(400,'Enter a valid email address.');
  if(!process.env.SMTP_HOST || !(process.env.MAIL_FROM||process.env.SMTP_USER)) throw new HttpError(503,'Password recovery email is not configured. Contact support.');
  const c=await one('SELECT id FROM customers WHERE email=? AND active=1',[email]);
  if(c){
    const raw=crypto.randomBytes(32).toString('hex'), hash=crypto.createHash('sha256').update(raw).digest('hex');
    await query('DELETE FROM customer_password_resets WHERE customer_id=? OR expires_at < NOW()',[c.id]);
    await query('INSERT INTO customer_password_resets(customer_id,token_hash,expires_at) VALUES(?,?,DATE_ADD(NOW(),INTERVAL 30 MINUTE))',[c.id,hash]);
    const base=(process.env.PUBLIC_URL||'').replace(/\/$/,'');
    if(!base) throw new HttpError(503,'Set PUBLIC_URL in backend/.env before enabling password recovery.');
    await Mail.passwordReset(email,base+'/account.html?reset='+encodeURIComponent(raw));
  }
  res.json({ok:true,message:'If an account exists, a recovery link has been emailed.'});
}));
router.post('/password/reset',limit,ah(async(req,res)=>{
  const token=String(req.body?.token||''),pass=req.body?.password;
  if(!/^[a-f0-9]{64}$/.test(token)||!securePassword(pass)) throw new HttpError(400,'Invalid reset request or password.');
  const hash=crypto.createHash('sha256').update(token).digest('hex');
  const found=await one('SELECT id,customer_id FROM customer_password_resets WHERE token_hash=? AND expires_at > NOW()',[hash]);
  if(!found) throw new HttpError(400,'The recovery link has expired or has already been used.');
  await query('UPDATE customers SET password_hash=? WHERE id=?',[await bcrypt.hash(pass,11),found.customer_id]);
  await query('DELETE FROM customer_password_resets WHERE customer_id=?',[found.customer_id]);
  res.json({ok:true,message:'Password reset. You can sign in now.'});
}));
router.post('/logout',(req,res)=>{clearCookie(res);res.json({ok:true});});
router.get('/me',requireCustomer,(req,res)=>res.json({customer:pub(req.customer)}));
router.put('/me',requireCustomer,ah(async(req,res)=>{
  const name=clean(req.body?.name,120),phone=clean(req.body?.phone,20);
  if(!name) throw new HttpError(400,'Please enter your name.');
  if(phone&&!/^(\+?91)?[6-9]\d{9}$/.test(phone)) throw new HttpError(400,'Enter a valid 10-digit phone number.');
  await query('UPDATE customers SET name=?,phone=? WHERE id=?',[name,phone||null,req.customer.id]);
  res.json({customer:{...pub(req.customer),name,phone}});
}));
router.put('/password',requireCustomer,ah(async(req,res)=>{
  const c=await one('SELECT password_hash FROM customers WHERE id=?',[req.customer.id]);
  if(!(await bcrypt.compare(String(req.body?.current||''),c.password_hash))) throw new HttpError(400,'Your current password is incorrect.');
  if(!securePassword(req.body?.next)) throw new HttpError(400,'New password must have 10–72 characters.');
  await query('UPDATE customers SET password_hash=? WHERE id=?',[await bcrypt.hash(req.body.next,11),req.customer.id]);
  res.json({ok:true});
}));
router.get('/addresses',requireCustomer,ah(async(req,res)=>{
  const rows=await query('SELECT id,label,recipient_name,phone,address,city,state,pin,landmark,is_default FROM customer_addresses WHERE customer_id=? ORDER BY is_default DESC,id DESC',[req.customer.id]);
  res.json({addresses:rows});
}));
router.post('/addresses',requireCustomer,ah(async(req,res)=>{
  const b=req.body||{},v={label:clean(b.label,35)||'Home',recipient_name:clean(b.recipient_name,120),phone:clean(b.phone,20),address:clean(b.address,255),city:clean(b.city,100),state:clean(b.state,100),pin:clean(b.pin,10),landmark:clean(b.landmark,190)};
  if(!v.recipient_name||!v.address||!v.city||!v.state||!/^[1-9]\d{5}$/.test(v.pin)||!/^(\+?91)?[6-9]\d{9}$/.test(v.phone)) throw new HttpError(400,'Please provide a complete Indian shipping address.');
  const count=await one('SELECT COUNT(*) n FROM customer_addresses WHERE customer_id=?',[req.customer.id]);
  if(count.n>=10) throw new HttpError(400,'Maximum 10 saved addresses.');
  const r=await query('INSERT INTO customer_addresses (customer_id,label,recipient_name,phone,address,city,state,pin,landmark,is_default) VALUES (?,?,?,?,?,?,?,?,?,?)',[req.customer.id,...Object.values(v),count.n===0?1:0]);
  res.status(201).json({id:r.insertId});
}));
router.delete('/addresses/:id',requireCustomer,ah(async(req,res)=>{
  const id=Number(req.params.id);if(!Number.isInteger(id)||id<1) throw new HttpError(400,'Invalid address.');
  await query('DELETE FROM customer_addresses WHERE id=? AND customer_id=?',[id,req.customer.id]);res.json({ok:true});
}));
router.get('/orders',requireCustomer,ah(async(req,res)=>{
  const rows=await query('SELECT order_no,status,payment_status,payment_method,total,created_at,needs_shipping FROM orders WHERE customer_id=? ORDER BY id DESC LIMIT 100',[req.customer.id]);
  res.json({orders:rows.map(r=>({id:r.order_no,status:r.status,paymentStatus:r.payment_status,paymentMethod:r.payment_method,total:r.total,createdAt:r.created_at,needsShipping:!!r.needs_shipping}))});
}));
module.exports=router;
