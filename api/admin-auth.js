const crypto = require("crypto");
const EMAIL = process.env.ADMIN_EMAIL || "";
const PASSWORD_HASH = process.env.ADMIN_PASSWORD_HASH || "";
const PASSWORD_SALT = "GB-BUSINESS-ADMIN-v1";
const SESSION_SECRET = process.env.ADMIN_SESSION_SECRET || "";
function safeEqual(a,b){const x=Buffer.from(String(a));const y=Buffer.from(String(b));return x.length===y.length&&crypto.timingSafeEqual(x,y)}
function sign(payload){const body=Buffer.from(JSON.stringify(payload)).toString("base64url");const sig=crypto.createHmac("sha256",SESSION_SECRET).update(body).digest("base64url");return body+"."+sig}
function verify(token){try{const [body,sig]=String(token||"").split(".");if(!body||!sig)return false;const expected=crypto.createHmac("sha256",SESSION_SECRET).update(body).digest("base64url");if(!safeEqual(sig,expected))return false;const data=JSON.parse(Buffer.from(body,"base64url").toString());return data.exp>Date.now()&&data.email===EMAIL.toLowerCase()}catch(_){return false}}
module.exports = (req,res)=>{
 res.setHeader("Cache-Control","no-store");
 res.setHeader("X-Content-Type-Options","nosniff");
 if(req.method!=="POST")return res.status(405).json({error:"Méthode non autorisée."});
 if(!EMAIL||!PASSWORD_HASH||!SESSION_SECRET)return res.status(500).json({error:"Configuration administrateur manquante dans Vercel."});
 const {action,email,password,token}=req.body||{};
 if(action==="verify")return res.status(200).json({authenticated:verify(token)});
 if(action!=="login")return res.status(400).json({error:"Requête invalide."});
 const suppliedHash=crypto.scryptSync(String(password||""),PASSWORD_SALT,64).toString("hex");
 if(!safeEqual(String(email||"").trim().toLowerCase(),EMAIL.toLowerCase())||!safeEqual(suppliedHash,PASSWORD_HASH))return res.status(401).json({error:"Adresse Gmail ou mot de passe incorrect."});
 const now=Date.now();const session=sign({email:EMAIL.toLowerCase(),iat:now,exp:now+8*60*60*1000});
 return res.status(200).json({token:session,expiresIn:28800});
};
