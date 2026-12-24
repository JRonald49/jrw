const {createApp,ref,computed,watch,onMounted,onUnmounted}=Vue;
createApp({setup(){
const slides=ref([]),products=ref([]),siteInfo=ref({}),contentError=ref('');
const slideIndex=ref(0),hovered=ref(false);let carouselTimer;
function moveSlide(n){if(slides.value.length)slideIndex.value=(slideIndex.value+n+slides.value.length)%slides.value.length;}
onMounted(async()=>{try{
const [productResponse,carouselResponse,siteResponse]=await Promise.all([fetch('content/products.json'),fetch('content/carousel.json'),fetch('content/site.json').catch(()=>null)]);
if(!productResponse.ok||!carouselResponse.ok)throw Error('Content unavailable');
const [productData,carouselData]=await Promise.all([productResponse.json(),carouselResponse.json()]);
if(siteResponse&&siteResponse.ok)siteInfo.value=await siteResponse.json();
products.value=productData.products;slides.value=carouselData.slides;
try{const saved=JSON.parse(localStorage.getItem('jrw-cart')||'[]');if(Array.isArray(saved))cart.value=saved.filter(x=>products.value.some(p=>p.id===x.id)&&Number.isInteger(x.qty)&&x.qty>0).map(x=>({...products.value.find(p=>p.id===x.id),qty:Math.min(x.qty,99)}));}catch{}
carouselTimer=setInterval(()=>{if(!hovered.value&&!document.hidden)moveSlide(1)},carouselData.intervalMs||6000);
}catch{contentError.value='The collection could not be loaded. Please refresh to try again.';}});
onUnmounted(()=>clearInterval(carouselTimer));
const category=ref('All pieces'),categories=['All pieces','Furniture','Instruments'];const filtered=computed(()=>products.value.filter(p=>category.value==='All pieces'||(p.category===category.value)));
const cart=ref([]);
watch(cart,v=>{try{localStorage.setItem('jrw-cart',JSON.stringify(v));}catch{}},{deep:true});
const cartOpen=ref(false),selected=ref(null),customOpen=ref(false),toast=ref(''),checkout=ref(false),customer=ref(''),email=ref(''),orderDone=ref(false),brief=ref({name:'',idea:'',timing:''});let timer;
const count=computed(()=>cart.value.reduce((n,p)=>n+p.qty,0)),total=computed(()=>cart.value.reduce((n,p)=>n+(Number(p.price)||0)*p.qty,0));const money=n=>n===null||n===undefined||n===''?'Price upon request':new Intl.NumberFormat('en-US',{style:'currency',currency:'USD',maximumFractionDigits:0}).format(n);
function add(p){let item=cart.value.find(x=>x.id===p.id);if(item)item.qty=Math.min(item.qty+1,99);else cart.value.push({...p,qty:1});orderDone.value=false;toast.value=p.name+' added to bag';clearTimeout(timer);timer=setTimeout(()=>toast.value='',2600)}
function change(p,n){p.qty+=n;if(p.qty<=0)cart.value=cart.value.filter(x=>x.id!==p.id);if(p.qty>99)p.qty=99;}
function finish(){cart.value=[];checkout.value=false;orderDone.value=true;customer.value='';email.value='';}
function downloadBrief(){const data=`JRW Woodshop — Custom Project Brief\n\nName: ${brief.value.name}\n\nProject: ${brief.value.idea}\n\nBudget / timing: ${brief.value.timing}\n\nPlanning draft only — not submitted to the shop.`;const a=document.createElement('a');a.href=URL.createObjectURL(new Blob([data],{type:'text/plain'}));a.download='JRW-project-brief.txt';a.click();setTimeout(()=>URL.revokeObjectURL(a.href),1000);toast.value='Project brief downloaded';clearTimeout(timer);timer=setTimeout(()=>toast.value='',2600)}
function escape(e){if(e.key==='Escape'){cartOpen.value=false;selected.value=null;customOpen.value=false;}}onMounted(()=>document.addEventListener('keydown',escape));onUnmounted(()=>document.removeEventListener('keydown',escape));watch([cartOpen,selected,customOpen],()=>document.body.style.overflow=cartOpen.value||selected.value||customOpen.value?'hidden':'');
return{slides,slideIndex,hovered,moveSlide,siteInfo,contentError,category,categories,filtered,cart,cartOpen,selected,customOpen,toast,checkout,customer,email,orderDone,brief,count,total,money,add,change,finish,downloadBrief};}}).mount('#app');
