const crypto = require("node:crypto");
const { promisify } = require("node:util");
const scrypt = promisify(crypto.scrypt);
const REPO = process.env.GITHUB_REPO || "JRonald49/jrw";
const BRANCH = process.env.GITHUB_BRANCH || "main";
const COOKIE = "jrw_owner_session";
const TTL = 8 * 60 * 60;
const ALLOWED_JSON = new Set(["content/products.json", "content/carousel.json", "content/site.json"]);
const ALLOWED_IMAGE_PREFIXES = ["images/products/", "images/carousel/", "images/branding/"];

function b64url(v) { return Buffer.from(v).toString("base64url"); }
function safeEqual(a, b) {
  const aa = Buffer.from(String(a)); const bb = Buffer.from(String(b));
  return aa.length === bb.length && crypto.timingSafeEqual(aa, bb);
}
function sign(value) { return crypto.createHmac("sha256", process.env.OWNER_SESSION_SECRET).update(value).digest("base64url"); }
function cookieOptions() { return "Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=" + TTL; }
function clearCookie() { return COOKIE + "=; Path=/; HttpOnly; Secure; SameSite=Strict; Max-Age=0"; }
function parseCookies(req) {
  return Object.fromEntries((req.headers.cookie || "").split(";").map(x => x.trim()).filter(Boolean).map(x => {
    const i=x.indexOf("="); return [x.slice(0,i), decodeURIComponent(x.slice(i+1))];
  }));
}
function sessionValid(req) {
  const token = parseCookies(req)[COOKIE]; if (!token || !process.env.OWNER_SESSION_SECRET) return false;
  const parts = token.split("."); if (parts.length !== 2) return false;
  const [payload, mac] = parts; if (!safeEqual(sign(payload), mac)) return false;
  try { const data=JSON.parse(Buffer.from(payload,"base64url").toString()); return data.u === process.env.OWNER_USERNAME && data.exp > Date.now(); } catch { return false; }
}
function json(res, status, data, extra={}) {
  res.statusCode=status; res.setHeader("Content-Type","application/json; charset=utf-8");
  for (const [k,v] of Object.entries(extra)) res.setHeader(k,v);
  res.end(JSON.stringify(data));
}
function validOrigin(req) {
  const origin=req.headers.origin; if (!origin) return true;
  try { return new URL(origin).host === req.headers.host; } catch { return false; }
}
async function github(path, options={}) {
  const url = "https://api.github.com/repos/" + REPO + "/contents/" + path.split("/").map(encodeURIComponent).join("/");
  const r=await fetch(url,{...options,headers:{Accept:"application/vnd.github+json",Authorization:"Bearer "+process.env.GITHUB_TOKEN,"X-GitHub-Api-Version":"2022-11-28",...(options.headers||{})}});
  const data=await r.json().catch(()=>({}));
  if (!r.ok) { const e=new Error(data.message || "GitHub request failed"); e.status=r.status; throw e; }
  return data;
}
async function getFile(path) {
  try { const d=await github(path+"?ref="+encodeURIComponent(BRANCH)); return {sha:d.sha, content:Buffer.from(d.content.replace(/\n/g,""),"base64").toString("utf8")}; }
  catch(e) { if(e.status===404) return null; throw e; }
}
async function putFile(path, content, sha, message) {
  const body={message,content:Buffer.from(content).toString("base64"),branch:BRANCH};
  if(sha) body.sha=sha;
  return github(path,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
}
async function deleteFile(path, sha) {
  return github(path,{method:"DELETE",headers:{"Content-Type":"application/json"},body:JSON.stringify({message:"Remove image via JRW owner dashboard",sha,branch:BRANCH})});
}
function safePath(path) {
  return typeof path==="string" && ALLOWED_IMAGE_PREFIXES.some(p=>path.startsWith(p)) &&
    !path.includes("..") && /^[A-Za-z0-9 _().-]+$/.test(path) && /\.(png|jpe?g|webp)$/i.test(path);
}
module.exports = async (req,res) => {
  try {
    if (!process.env.OWNER_USERNAME || !process.env.OWNER_PASSWORD_HASH || !process.env.OWNER_SESSION_SECRET || !process.env.GITHUB_TOKEN) {
      return json(res,503,{error:"Owner dashboard setup is incomplete. Add the required Vercel environment variables."});
    }
    const action = (req.query && req.query.action) || "";
    if (req.method==="POST" && !validOrigin(req)) return json(res,403,{error:"Request origin rejected."});
    if (req.method==="POST" && action==="login") {
      const {username,password}=req.body || {};
      const [salt,expected] = process.env.OWNER_PASSWORD_HASH.split(":");
      if (!salt || !expected || typeof password!=="string" || typeof username!=="string") return json(res,401,{error:"Invalid username or password."});
      const actual=await scrypt(password,Buffer.from(salt,"hex"),32);
      if (!safeEqual(username,process.env.OWNER_USERNAME) || !safeEqual(actual.toString("hex"),expected)) return json(res,401,{error:"Invalid username or password."});
      const payload=b64url(JSON.stringify({u:process.env.OWNER_USERNAME,exp:Date.now()+TTL,nonce:crypto.randomBytes(12).toString("hex")}));
      return json(res,200,{ok:true},{ "Set-Cookie":COOKIE+"="+encodeURIComponent(payload+"."+sign(payload))+"; "+cookieOptions() });
    }
    if (req.method==="POST" && action==="logout") return json(res,200,{ok:true},{"Set-Cookie":clearCookie()});
    if (!sessionValid(req)) return json(res,401,{error:"Please sign in again."});
    if (req.method==="GET" && action==="session") return json(res,200,{ok:true,username:process.env.OWNER_USERNAME});
    if (req.method==="GET" && action==="data") {
      const paths=[...ALLOWED_JSON]; const values=await Promise.all(paths.map(getFile));
      const data={}; paths.forEach((p,i)=>{data[p]=values[i] ? JSON.parse(values[i].content) : null;});
      return json(res,200,data);
    }
    if (req.method==="POST" && action==="save") {
      const {path,content}=req.body || {};
      if(!ALLOWED_JSON.has(path) || !content || typeof content!=="object") return json(res,400,{error:"Unsupported content file."});
      const current=await getFile(path);
      const saved=await putFile(path,JSON.stringify(content,null,2)+"\n",current&&current.sha,"Update "+path+" from JRW owner dashboard");
      return json(res,200,{ok:true,commit:saved.commit&&saved.commit.sha});
    }
    if (req.method==="POST" && action==="upload") {
      const {path,name,mime,base64}=req.body || {};
      const cleanName=String(name||"").replace(/[^A-Za-z0-9 _().-]/g,"_");
      const target=path+cleanName;
      if(!ALLOWED_IMAGE_PREFIXES.some(p=>path===p) || !safePath(target) || !/^image\/(png|jpeg|webp)$/.test(mime||"") || typeof base64!=="string" || base64.length>8_000_000) return json(res,400,{error:"Unsupported image or file too large."});
      const old=await getFile(target);
      const body={message:"Upload "+target+" via JRW owner dashboard",content:base64,branch:BRANCH};
      if(old) body.sha=old.sha;
      const saved=await github(target,{method:"PUT",headers:{"Content-Type":"application/json"},body:JSON.stringify(body)});
      return json(res,200,{ok:true,path:target,commit:saved.commit&&saved.commit.sha});
    }
    if (req.method==="POST" && action==="delete-image") {
      const {path,sha}=req.body || {};
      if(!safePath(path) || typeof sha!=="string") return json(res,400,{error:"Unsupported image path."});
      const current=await getFile(path);
      if(!current || current.sha!==sha) return json(res,409,{error:"Image changed on GitHub. Refresh and try again."});
      const deleted=await deleteFile(path,sha);
      return json(res,200,{ok:true,commit:deleted.commit&&deleted.commit.sha});
    }
    if (req.method==="GET" && action==="images") {
      const folders=["images/products","images/carousel","images/branding"];
      const lists=await Promise.all(folders.map(async folder=>{
        const url="https://api.github.com/repos/"+REPO+"/contents/"+folder+"?ref="+encodeURIComponent(BRANCH);
        const r=await fetch(url,{headers:{Accept:"application/vnd.github+json",Authorization:"Bearer "+process.env.GITHUB_TOKEN,"X-GitHub-Api-Version":"2022-11-28"}});
        if(!r.ok) return [];
        return (await r.json()).filter(x=>x.type==="file" && /\.(png|jpe?g|webp)$/i.test(x.name)).map(x=>({name:x.name,path:x.path,sha:x.sha,url:x.download_url,folder:folder+"/"}));
      }));
      return json(res,200,{images:lists.flat()});
    }
    return json(res,404,{error:"Unknown dashboard action."});
  } catch(e) { return json(res,e.status||500,{error:e.message||"Unexpected server error."}); }
};