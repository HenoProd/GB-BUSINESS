const PHONE="243857450429";
const seed=Array.isArray(window.GB_PRODUCTS)?window.GB_PRODUCTS:[];
// Conserve temporairement les anciennes modifications locales afin de pouvoir les migrer vers GitHub au prochain enregistrement.
let products=JSON.parse(localStorage.getItem("gb_products")||"null")||seed.map(p=>({...p}));
let cart=JSON.parse(sessionStorage.getItem("gb_cart")||"[]");
let active="Tous";
const $=id=>document.getElementById(id);
const money=(p,c)=>p===null||p===undefined||p===""?"Prix sur demande":new Intl.NumberFormat("fr-FR").format(p)+(c==="USD"?" $":" FC");
function esc(s){return String(s??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]))}
function imageOf(p){return p.imageData||p.image||"assets/logo.jpg"}
function render(){
 const cats=["Tous",...new Set(products.map(p=>p.category))];
 $("filters").innerHTML=cats.map(c=>`<button class="filter ${active===c?"active":""}" data-cat="${esc(c)}">${esc(c)}</button>`).join("");
 $("filters").querySelectorAll("button").forEach(b=>b.onclick=()=>{active=b.dataset.cat;render()});
 const q=$("search").value.toLowerCase();
 const shown=products.filter(p=>(active==="Tous"||p.category===active)&&(p.name+" "+p.description).toLowerCase().includes(q));
 $("resultCount").textContent=shown.length+" article(s)";
 $("products").innerHTML=shown.length?shown.map(p=>`<article class="product"><div class="product-image"><img src="${esc(imageOf(p))}" alt="${esc(p.name)}" onerror="this.src='assets/logo.jpg'"></div><div class="product-content"><span class="category">${esc(p.category)}</span><h3>${esc(p.name)}</h3><p>${esc(p.description)}</p><div class="price">${money(p.price,p.currency)}</div><button class="add" data-add="${p.id}">Ajouter au panier</button></div></article>`).join(""):`<div class="empty">Aucun produit trouvé pour cette recherche.</div>`;
 document.querySelectorAll("[data-add]").forEach(b=>b.onclick=()=>add(+b.dataset.add));
 renderCart();renderAdminList();renderHero();
}
function renderHero(){const picks=products.slice(10,19).concat(products.slice(0,5));const doubled=picks.concat(picks);$("heroTrack").innerHTML=doubled.map(p=>`<div class="showcase-card"><img src="${esc(imageOf(p))}" alt="${esc(p.name)}"><span>${esc(p.name)}</span></div>`).join("")}
let pendingProductId=null;
function add(id){const product=products.find(p=>p.id===id);if(!product)return;pendingProductId=id;$("quantityProductName").textContent=product.name;$("quantityValue").value=1;$("quantityModal").classList.add("show");setTimeout(()=>$("quantityValue").focus(),50)}
function confirmAdd(){const qty=Math.max(1,Math.min(99,parseInt($("quantityValue").value,10)||1));let line=cart.find(x=>x.id===pendingProductId);line?line.qty+=qty:cart.push({id:pendingProductId,qty});saveCart();renderCart();$("quantityModal").classList.remove("show");const toast=$("cartToast");toast.textContent=`✓ ${qty} article(s) ajouté(s) au panier`;toast.classList.add("show");clearTimeout(window.gbToastTimer);window.gbToastTimer=setTimeout(()=>toast.classList.remove("show"),2200)}
$("quantityMinus").onclick=()=>$("quantityValue").value=Math.max(1,(parseInt($("quantityValue").value,10)||1)-1);
$("quantityPlus").onclick=()=>$("quantityValue").value=Math.min(99,(parseInt($("quantityValue").value,10)||1)+1);
$("quantityConfirm").onclick=confirmAdd;$("quantityClose").onclick=()=>$("quantityModal").classList.remove("show");$("quantityModal").addEventListener("click",e=>{if(e.target.id==="quantityModal")$("quantityModal").classList.remove("show")});
function saveCart(){sessionStorage.setItem("gb_cart",JSON.stringify(cart))}
function renderCart(){
 const count=cart.reduce((a,x)=>a+x.qty,0);
 $("cartCount").textContent=count;$("cartHeadCount").textContent=`(${count})`;$("floatingCartCount").textContent=count;
 $("cartItems").innerHTML=cart.length?cart.map(x=>{let p=products.find(y=>y.id===x.id);return p?`<div class="cart-line"><img class="cart-thumb" src="${esc(imageOf(p))}" alt="${esc(p.name)}" onerror="this.src='assets/logo.jpg'"><div class="cart-product-info"><b>${esc(p.name)}</b><small>${money(p.price,p.currency)} l'unité</small><strong class="cart-subtotal">${p.price===null||p.price===undefined||p.price===""?"Prix à confirmer":money(Number(p.price)*x.qty,p.currency)}</strong></div><div class="qty"><button data-dec="${p.id}" aria-label="Diminuer">−</button><b>${x.qty}</b><button data-inc="${p.id}" aria-label="Augmenter">+</button><button data-del="${p.id}" title="Supprimer" aria-label="Supprimer">×</button></div></div>`:""}).join(""):`<div class="empty-cart"><div class="empty-cart-icon">🛒</div><b>Votre panier est encore vide</b><p>Parcourez la boutique et cliquez sur « Ajouter au panier » pour sélectionner vos articles.</p><button type="button" class="btn navy" id="continueShopping">Découvrir les articles</button></div>`;
 const totals={};let quote=false;cart.forEach(x=>{let p=products.find(y=>y.id===x.id);if(p){if(p.price===null||p.price===undefined||p.price==="")quote=true;else totals[p.currency]=(totals[p.currency]||0)+Number(p.price)*x.qty}});
 $("cartTotal").textContent=Object.entries(totals).map(([c,v])=>money(v,c)).join(" + ")+(quote?(Object.keys(totals).length?" + prix à confirmer":"Prix à confirmer"):"")||"0 $";
 document.querySelectorAll("[data-inc]").forEach(b=>b.onclick=()=>change(+b.dataset.inc,1));document.querySelectorAll("[data-dec]").forEach(b=>b.onclick=()=>change(+b.dataset.dec,-1));document.querySelectorAll("[data-del]").forEach(b=>b.onclick=()=>{cart=cart.filter(p=>p.id!==+b.dataset.del);saveCart();renderCart()});
 const go=$("continueShopping");if(go)go.onclick=()=>{closeCart();$("catalogue").scrollIntoView({behavior:"smooth"})};
}
function change(id,n){let x=cart.find(x=>x.id===id);if(x){x.qty+=n;if(x.qty<1)cart=cart.filter(y=>y.id!==id)}saveCart();renderCart()}
function openCart(){$("checkout").hidden=false;$("cartPanel").classList.add("open");$("overlay").classList.add("show")}
function closeCart(){$("cartPanel").classList.remove("open");$("overlay").classList.remove("show")}
$("cartOpen").onclick=openCart;$("floatingCart").onclick=openCart;$("cartClose").onclick=closeCart;$("overlay").onclick=closeCart;$("search").oninput=render;
$("checkout").onsubmit=e=>{e.preventDefault();if(!cart.length)return alert("Votre panier est vide.");const f=new FormData(e.target);let lines=cart.map(x=>{let p=products.find(y=>y.id===x.id);return p?`• ${p.name} × ${x.qty} — ${money(p.price,p.currency)}`:""}).filter(Boolean);let totals={};let quote=false;cart.forEach(x=>{let p=products.find(y=>y.id===x.id);if(p){if(p.price===null||p.price===undefined||p.price==="")quote=true;else totals[p.currency]=(totals[p.currency]||0)+Number(p.price)*x.qty}});let total=Object.entries(totals).map(([c,v])=>money(v,c)).join(" + ")+(quote?" (certains prix à confirmer)":"");let msg=`Bonjour GB BUSINESS, je souhaite passer une commande :\n\n${lines.join("\n")}\n\nTotal estimatif : ${total||"À confirmer"}\n\nNom : ${f.get("name")}\nTéléphone : ${f.get("phone")}\nAdresse de livraison : ${f.get("address")}\nNote : ${f.get("note")||"Aucune"}\n\nMerci de confirmer la disponibilité et les modalités de livraison.`;window.open(`https://wa.me/${PHONE}?text=${encodeURIComponent(msg)}`,"_blank")};
$("year").textContent=new Date().getFullYear();
const modal=$("adminModal");$("adminTrigger").onclick=()=>modal.classList.add("show");$("adminClose").onclick=()=>modal.classList.remove("show");
let currentAdmin=false;
let adminSession=sessionStorage.getItem("gb_admin_session")||"";
async function verifyAdminSession(){if(!adminSession)return false;try{const r=await fetch("/api/admin-auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"verify",token:adminSession})});return r.ok&&(await r.json()).authenticated===true}catch(_){return false}}
$("loginForm").onsubmit=async e=>{e.preventDefault();const button=$("loginForm").querySelector("button[type=submit]");button.disabled=true;button.textContent="Vérification...";try{const response=await fetch("/api/admin-auth",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({action:"login",email:$("adminEmail").value.trim(),password:$("adminPassword").value})});const result=await response.json();if(!response.ok||!result.token)throw new Error(result.error||"Identifiants incorrects.");adminSession=result.token;sessionStorage.setItem("gb_admin_session",adminSession);$("adminPassword").value="";currentAdmin=true;showDashboard()}catch(err){alert(err.message||"Connexion impossible. Vérifiez la configuration Vercel.")}finally{button.disabled=false;button.textContent="Se connecter"}};
function showDashboard(){$("loginView").hidden=true;$("dashboard").hidden=false;renderAdminList()}
$("logout").onclick=()=>{currentAdmin=false;adminSession="";sessionStorage.removeItem("gb_admin_session");$("dashboard").hidden=true;$("loginView").hidden=false;$("adminPassword").value="";resetForm()};
verifyAdminSession().then(ok=>{if(ok){currentAdmin=true;showDashboard()}});
function renderAdminList(){$("adminProducts").innerHTML=products.map(p=>`<div class="admin-row"><span><b>${esc(p.name)}</b><br><small>${money(p.price,p.currency)}</small></span><span><button type="button" data-edit="${p.id}">Modifier</button> <button type="button" data-remove="${p.id}">Supprimer</button></span></div>`).join("")||"Aucun article.";document.querySelectorAll("[data-edit]").forEach(b=>b.onclick=()=>editProduct(+b.dataset.edit));document.querySelectorAll("[data-remove]").forEach(b=>b.onclick=async()=>{if(!currentAdmin){alert("Connectez-vous à l'espace administrateur.");return}if(!confirm("Supprimer cet article du catalogue et son image de GitHub si elle n’est plus utilisée ?"))return;const removed=products.find(p=>p.id===+b.dataset.remove);const next=products.filter(p=>p.id!==+b.dataset.remove);const deletePaths=removed&&removed.image? [removed.image]:[];await syncCatalog(next,[],deletePaths,"Suppression de l’article...")})}
async function syncCatalog(nextProducts,uploads=[],deletePaths=[],label="Synchronisation avec GitHub..."){
 const status=$("syncStatus");const buttons=document.querySelectorAll("#productForm button, #adminProducts button");buttons.forEach(b=>b.disabled=true);if(status)status.textContent=label;
 try{
  const prepared=nextProducts.map(p=>({...p}));const preparedUploads=[...uploads];
  for(const product of prepared){if(product.imageData){const blob=await (await fetch(product.imageData)).blob();const data=await compressImage(blob);const path=`assets/${slug(product.name)}-${product.id}.jpg`;product.image=path;preparedUploads.push({path,data});delete product.imageData}}
  const response=await fetch("/api/github-catalog",{method:"POST",headers:{"Content-Type":"application/json"},body:JSON.stringify({token:adminSession,products:prepared,uploads:preparedUploads,deletePaths})});
  const result=await response.json();if(!response.ok||!result.success)throw new Error(result.error||"La synchronisation GitHub a échoué.");
  products=prepared.map(p=>({...p}));localStorage.removeItem("gb_products");cart=cart.filter(line=>products.some(p=>p.id===line.id));saveCart();render();resetForm();
  if(status)status.textContent=`✓ ${result.message} (${result.productCount} article(s), ${result.uploadedImages} image(s) ajoutée(s), ${result.deletedImages} image(s) supprimée(s)).`;
  alert(result.message+"\nLes changements seront visibles après le redéploiement Vercel.");
 }catch(error){if(status)status.textContent="Échec de synchronisation : "+error.message;alert("GitHub : "+error.message)}finally{buttons.forEach(b=>b.disabled=false)}
}
async function compressImage(file){
 const image=await new Promise((resolve,reject)=>{const url=URL.createObjectURL(file);const img=new Image();img.onload=()=>{URL.revokeObjectURL(url);resolve(img)};img.onerror=()=>{URL.revokeObjectURL(url);reject(new Error("Impossible de lire l’image."))};img.src=url});
 const scale=Math.min(1,1600/Math.max(image.width,image.height));const canvas=document.createElement("canvas");canvas.width=Math.max(1,Math.round(image.width*scale));canvas.height=Math.max(1,Math.round(image.height*scale));const ctx=canvas.getContext("2d");ctx.fillStyle="#ffffff";ctx.fillRect(0,0,canvas.width,canvas.height);ctx.drawImage(image,0,0,canvas.width,canvas.height);
 let blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",0.78));if(!blob)throw new Error("Compression de l’image impossible.");if(blob.size>2800000)blob=await new Promise(resolve=>canvas.toBlob(resolve,"image/jpeg",0.62));if(!blob||blob.size>2800000)throw new Error("Image trop volumineuse après compression. Choisissez une image plus petite.");
 return await new Promise((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(reader.result);reader.onerror=reject;reader.readAsDataURL(blob)});
}
function resetForm(){$("productForm").reset();$("editId").value="";$("cancelEdit").hidden=true;$("saveProduct").textContent="Enregistrer l'article"}
function editProduct(id){let p=products.find(x=>x.id===id);if(!p)return;$("editId").value=id;$("pName").value=p.name;$("pCategory").value=p.category;$("pPrice").value=p.price??"";$("pCurrency").value=p.currency;$("pDescription").value=p.description;$("cancelEdit").hidden=false;$("saveProduct").textContent="Enregistrer les modifications";$("productForm").scrollIntoView({behavior:"smooth"})}
$("cancelEdit").onclick=resetForm;
$("productForm").onsubmit=async e=>{e.preventDefault();if(!currentAdmin){alert("Connectez-vous à l'espace administrateur.");return}const id=$("editId").value;const old=products.find(p=>p.id===+id);const productId=id?+id:Date.now();let image=old?.image||"assets/logo.jpg";const file=$("pImage").files[0];const uploads=[];const deletePaths=[];if(file){if(!file.type.startsWith("image/")){alert("Veuillez choisir un fichier image.");return}try{const data=await compressImage(file);const filename=`${slug($("pName").value)}-${productId}.jpg`;image=`assets/${filename}`;uploads.push({path:image,data});if(old?.image&&old.image!==image)deletePaths.push(old.image)}catch(error){alert(error.message);return}}const price=$("pPrice").value.trim();const item={id:productId,name:$("pName").value.trim(),category:$("pCategory").value,price:price===""?null:+price,currency:$("pCurrency").value,description:$("pDescription").value.trim(),image};const next=old?products.map(p=>p.id===productId?item:p):[item,...products];await syncCatalog(next,uploads,deletePaths,old?"Mise à jour de l’article dans GitHub...":"Ajout de l’article dans GitHub...")};

function slug(s){return String(s).normalize("NFD").replace(/[\u0300-\u036f]/g,"").toLowerCase().replace(/[^a-z0-9]+/g,"-").replace(/^-|-$/g,"")||"article"}
$("menuToggle").onclick=()=>document.querySelector(".topbar nav").classList.toggle("open");document.querySelectorAll(".topbar nav a").forEach(a=>a.onclick=()=>document.querySelector(".topbar nav").classList.remove("open"));
render();renderCart();

// Assistant interactif GB BUSINESS : guide les visiteurs dans le parcours de commande.
(function initGbAssistant(){
 const panel=$("assistantPanel"),launch=$("assistantLaunch"),close=$("assistantClose");
 if(!panel||!launch)return;
 const messages=$("assistantMessages"),form=$("assistantForm"),input=$("assistantInput");
 function say(text,who="bot"){const el=document.createElement("div");el.className="assistant-bubble "+who;el.textContent=text;messages.appendChild(el);messages.scrollTop=messages.scrollHeight}
 function open(){panel.hidden=false;launch.setAttribute("aria-expanded","true")}
 function hide(){panel.hidden=true;launch.setAttribute("aria-expanded","false")}
 launch.addEventListener("click",()=>panel.hidden?open():hide());close.addEventListener("click",hide);
 function answer(q){
  const t=q.toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g,"");
  if(/bonjour|salut|hello|bonsoir/.test(t))return "Bonjour et bienvenue chez GB BUSINESS ! 😊 Je peux vous accompagner pour choisir un article ou finaliser votre commande.";
  if(/commande|commander|acheter|achat|passer/.test(t))return "Pour passer une commande :\n1. Ouvrez la rubrique « Boutique ».\n2. Recherchez un article ou choisissez une catégorie.\n3. Cliquez sur « Ajouter au panier » et choisissez la quantité.\n4. Ouvrez « Mon panier » pour vérifier vos articles.\n5. Remplissez votre nom, téléphone et adresse de livraison.\n6. Cliquez sur « Confirmer et continuer sur WhatsApp ». Vérifiez le message puis envoyez-le à notre équipe.";
  if(/panier|quantite|quantité|supprimer|modifier/.test(t))return "Dans « Mon panier », vous pouvez vérifier les articles, augmenter ou diminuer les quantités avec les boutons + et −, ou retirer un article avec ×. Le total affiché est estimatif si certains prix restent à confirmer.";
  if(/payer|paiement|paie|argent|cash|mobile money|mpesa|airtel|orange/.test(t))return "Après l'envoi de votre commande sur WhatsApp, notre équipe vous confirmera la disponibilité, le prix définitif et les modalités de paiement. Ne faites pas de paiement avant d'avoir reçu les instructions de GB BUSINESS.";
  if(/livraison|adresse|recevoir|expedition|expédition/.test(t))return "Dans le formulaire, indiquez votre numéro de téléphone et une adresse précise : commune, quartier et avenue. Notre équipe vous confirmera les modalités et les frais éventuels de livraison sur WhatsApp.";
  if(/prix|cout|coût|disponible|stock/.test(t))return "Le prix apparaît sous chaque article. Si vous voyez « Prix sur demande », ajoutez l'article au panier : notre équipe confirmera le prix et la disponibilité après réception de votre message WhatsApp.";
  if(/chercher|rechercher|trouver|categorie|catégorie|produit|article/.test(t))return "Utilisez la barre « Rechercher un produit » ou les catégories au-dessus du catalogue pour trouver un article. Vous pouvez aussi me demander comment passer une commande.";
  if(/whatsapp|contact|telephone|téléphone|equipe|équipe/.test(t))return "Vous pouvez joindre GB BUSINESS sur WhatsApp au +243 857 450 429. Après validation du formulaire, votre commande s'ouvrira dans WhatsApp avec le récapitulatif.";
  if(/aide|utiliser|fonctionne|site|comment/.test(t))return "Bienvenue sur la boutique ! Parcourez les catégories, recherchez un produit, puis ajoutez-le au panier. Ouvrez le panier, vérifiez les quantités, remplissez le formulaire et envoyez la commande via WhatsApp. Je peux détailler chacune de ces étapes.";
  return "Je peux vous aider à passer une commande, utiliser le panier, rechercher un article, comprendre les prix ou préparer la livraison. Quelle étape souhaitez-vous connaître ?";
 }
 function submit(q){q=(q||"").trim();if(!q)return;say(q,"user");setTimeout(()=>say(answer(q),"bot"),180)}
 form.addEventListener("submit",e=>{e.preventDefault();submit(input.value);input.value=""});
 document.querySelectorAll("[data-question]").forEach(b=>b.addEventListener("click",()=>submit(b.dataset.question)));
 window.GB_ASSISTANT={open,ask:submit};
})();