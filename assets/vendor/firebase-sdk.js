var Ut=()=>{};var Vt=function(e){let t=[],n=0;for(let s=0;s<e.length;s++){let i=e.charCodeAt(s);i<128?t[n++]=i:i<2048?(t[n++]=i>>6|192,t[n++]=i&63|128):(i&64512)===55296&&s+1<e.length&&(e.charCodeAt(s+1)&64512)===56320?(i=65536+((i&1023)<<10)+(e.charCodeAt(++s)&1023),t[n++]=i>>18|240,t[n++]=i>>12&63|128,t[n++]=i>>6&63|128,t[n++]=i&63|128):(t[n++]=i>>12|224,t[n++]=i>>6&63|128,t[n++]=i&63|128)}return t},Os=function(e){let t=[],n=0,s=0;for(;n<e.length;){let i=e[n++];if(i<128)t[s++]=String.fromCharCode(i);else if(i>191&&i<224){let r=e[n++];t[s++]=String.fromCharCode((i&31)<<6|r&63)}else if(i>239&&i<365){let r=e[n++],o=e[n++],a=e[n++],c=((i&7)<<18|(r&63)<<12|(o&63)<<6|a&63)-65536;t[s++]=String.fromCharCode(55296+(c>>10)),t[s++]=String.fromCharCode(56320+(c&1023))}else{let r=e[n++],o=e[n++];t[s++]=String.fromCharCode((i&15)<<12|(r&63)<<6|o&63)}}return t.join("")},ue={byteToCharMap_:null,charToByteMap_:null,byteToCharMapWebSafe_:null,charToByteMapWebSafe_:null,ENCODED_VALS_BASE:"ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789",get ENCODED_VALS(){return this.ENCODED_VALS_BASE+"+/="},get ENCODED_VALS_WEBSAFE(){return this.ENCODED_VALS_BASE+"-_."},HAS_NATIVE_SUPPORT:typeof atob=="function",encodeByteArray(e,t){if(!Array.isArray(e))throw Error("encodeByteArray takes an array as a parameter");this.init_();let n=t?this.byteToCharMapWebSafe_:this.byteToCharMap_,s=[];for(let i=0;i<e.length;i+=3){let r=e[i],o=i+1<e.length,a=o?e[i+1]:0,c=i+2<e.length,l=c?e[i+2]:0,f=r>>2,p=(r&3)<<4|a>>4,h=(a&15)<<2|l>>6,L=l&63;c||(L=64,o||(h=64)),s.push(n[f],n[p],n[h],n[L])}return s.join("")},encodeString(e,t){return this.HAS_NATIVE_SUPPORT&&!t?btoa(e):this.encodeByteArray(Vt(e),t)},decodeString(e,t){return this.HAS_NATIVE_SUPPORT&&!t?atob(e):Os(this.decodeStringToByteArray(e,t))},decodeStringToByteArray(e,t){this.init_();let n=t?this.charToByteMapWebSafe_:this.charToByteMap_,s=[];for(let i=0;i<e.length;){let r=n[e.charAt(i++)],a=i<e.length?n[e.charAt(i)]:0;++i;let l=i<e.length?n[e.charAt(i)]:64;++i;let p=i<e.length?n[e.charAt(i)]:64;if(++i,r==null||a==null||l==null||p==null)throw new Ne;let h=r<<2|a>>4;if(s.push(h),l!==64){let L=a<<4&240|l>>2;if(s.push(L),p!==64){let Rs=l<<6&192|p;s.push(Rs)}}}return s},init_(){if(!this.byteToCharMap_){this.byteToCharMap_={},this.charToByteMap_={},this.byteToCharMapWebSafe_={},this.charToByteMapWebSafe_={};for(let e=0;e<this.ENCODED_VALS.length;e++)this.byteToCharMap_[e]=this.ENCODED_VALS.charAt(e),this.charToByteMap_[this.byteToCharMap_[e]]=e,this.byteToCharMapWebSafe_[e]=this.ENCODED_VALS_WEBSAFE.charAt(e),this.charToByteMapWebSafe_[this.byteToCharMapWebSafe_[e]]=e,e>=this.ENCODED_VALS_BASE.length&&(this.charToByteMap_[this.ENCODED_VALS_WEBSAFE.charAt(e)]=e,this.charToByteMapWebSafe_[this.ENCODED_VALS.charAt(e)]=e)}}},Ne=class extends Error{constructor(){super(...arguments),this.name="DecodeBase64StringError"}},vs=function(e){let t=Vt(e);return ue.encodeByteArray(t,!0)},Pe=function(e){return vs(e).replace(/\./g,"")},le=function(e){try{return ue.decodeString(e,!0)}catch(t){console.error("base64Decode failed: ",t)}return null};function U(e){return jt(void 0,e)}function jt(e,t){if(!(t instanceof Object))return t;switch(t.constructor){case Date:let n=t;return new Date(n.getTime());case Object:e===void 0&&(e={});break;case Array:e=[];break;default:return t}for(let n in t)!t.hasOwnProperty(n)||!ks(n)||(e[n]=jt(e[n],t[n]));return e}function ks(e){return e!=="__proto__"}function te(){if(typeof self<"u")return self;if(typeof window<"u")return window;if(typeof global<"u")return global;throw new Error("Unable to locate global object.")}var Ds=()=>te().__FIREBASE_DEFAULTS__,Ns=()=>{if(typeof process>"u"||typeof process.env>"u")return;let e=process.env.__FIREBASE_DEFAULTS__;if(e)return JSON.parse(e)},Ps=/^(?:(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)*localhost|127\.0\.0\.1|\[::1\]|::1)$/i,Ls=/^(?:(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)*localhost|127\.0\.0\.1|\[::1\]):(\d{1,5})$/i,Bt=new Set;function De(e){Bt.has(e)||(Bt.add(e),console.warn(`[@firebase/util] ${e}`))}function Ms(e){if(typeof e!="string")return!1;let t=Ls.exec(e);if(!t)return!1;let n=Number(t[1]);return n>=1&&n<=65535}function xs(e){if(!e||typeof e!="object"||Array.isArray(e))return;let t=e;if("forceEnvironment"in t&&(De("Ignoring `forceEnvironment` in the __FIREBASE_DEFAULTS__ cookie."),delete t.forceEnvironment),"emulatorHosts"in t){let n=typeof location<"u"&&location?location.hostname:document.location?.hostname;if(!n||!Ps.test(n))De(`Ignoring \`emulatorHosts\` in the __FIREBASE_DEFAULTS__ cookie because '${n||"unknown"}' is not a loopback address, so the SDK will connect to production services. Call connect*Emulator() to use the emulators here.`),delete t.emulatorHosts;else if(!t.emulatorHosts||typeof t.emulatorHosts!="object"||Array.isArray(t.emulatorHosts))delete t.emulatorHosts;else{for(let s of Object.keys(t.emulatorHosts)){let i=t.emulatorHosts[s];Ms(i)||(De(`Ignoring \`emulatorHosts.${s}\` in the __FIREBASE_DEFAULTS__ cookie because '${String(i)}' is not a loopback host, so '${s}' will connect to production. Call connect*Emulator() to use an emulator on another host.`),delete t.emulatorHosts[s])}Object.keys(t.emulatorHosts).length===0&&delete t.emulatorHosts}}return Object.keys(t).length>0?t:void 0}var Fs=()=>{if(typeof document>"u")return;let e;try{e=document.cookie.match(/__FIREBASE_DEFAULTS__=([^;]+)/)}catch{return}let t=e&&le(e[1]);return t?xs(JSON.parse(t)):void 0},$s=()=>{try{return Ut()||Ds()||Ns()||Fs()}catch(e){console.info(`Unable to get __FIREBASE_DEFAULTS__ due to: ${e}`);return}};var Le=()=>$s()?.config;var $=class{constructor(){this.reject=()=>{},this.resolve=()=>{},this.promise=new Promise((t,n)=>{this.resolve=t,this.reject=n})}wrapCallback(t){return(n,s)=>{n?this.reject(n):this.resolve(s),typeof t=="function"&&(this.promise.catch(()=>{}),t.length===1?t(n):t(n,s))}}};function ne(){let e=typeof chrome=="object"?chrome.runtime:typeof browser=="object"?browser.runtime:void 0;return typeof e=="object"&&e.id!==void 0}function B(){try{return typeof indexedDB=="object"}catch{return!1}}function se(){return new Promise((e,t)=>{try{let n=!0,s="validate-browser-context-for-indexeddb-analytics-module",i=self.indexedDB.open(s);i.onsuccess=()=>{i.result.close(),n||self.indexedDB.deleteDatabase(s),e(!0)},i.onupgradeneeded=()=>{n=!1},i.onerror=()=>{t(i.error?.message||"")}}catch(n){t(n)}})}function Me(){return!(typeof navigator>"u"||!navigator.cookieEnabled)}var Us="FirebaseError",_=class e extends Error{constructor(t,n,s){super(n),this.code=t,this.customData=s,this.name=Us,Object.setPrototypeOf(this,e.prototype),Error.captureStackTrace&&Error.captureStackTrace(this,R.prototype.create)}},R=class{constructor(t,n,s){this.service=t,this.serviceName=n,this.errors=s}create(t,...n){let s=n[0]||{},i=`${this.service}/${t}`,r=this.errors[t],o=r?Bs(r,s):"Error",a=`${this.serviceName}: ${o} (${i}).`;return new _(i,a,s)}};function Bs(e,t){try{let n=0,s="";for(;n<e.length;){let i=e.indexOf("{$",n);if(i===-1){s+=e.substring(n);break}let r=e.indexOf("}",i+2);if(r===-1){s+=e.substring(n);break}let o=e.substring(i+2,r),a=t[o];s+=e.substring(n,i)+(a!=null?String(a):`<${o}?>`),n=r+1}return s}catch{return e}}function Ht(e){return JSON.parse(e)}var Hs=function(e){let t={},n={},s={},i="";try{let r=e.split(".");t=Ht(le(r[0])||""),n=Ht(le(r[1])||""),i=r[2],s=n.d||{},delete n.d}catch{}return{header:t,claims:n,data:s,signature:i}};var Wt=function(e){let t=Hs(e).claims;return typeof t=="object"&&t.hasOwnProperty("iat")?t.iat:null};function X(e,t){if(e===t)return!0;let n=Object.keys(e),s=Object.keys(t);for(let i of n){if(!s.includes(i))return!1;let r=e[i],o=t[i];if(Gt(r)&&Gt(o)){if(!X(r,o))return!1}else if(r!==o)return!1}for(let i of s)if(!n.includes(i))return!1;return!0}function Gt(e){return e!==null&&typeof e=="object"}var Gs=1e3,Vs=2,js=14400*1e3,Ws=.5;function de(e,t=Gs,n=Vs){let s=t*Math.pow(n,e),i=Math.round(Ws*s*(Math.random()-.5)*2);return Math.min(js,s+i)}function H(e){return e&&e._delegate?e._delegate:e}var g=class{constructor(t,n,s){this.name=t,this.instanceFactory=n,this.type=s,this.multipleInstances=!1,this.serviceProps={},this.instantiationMode="LAZY",this.onInstanceCreated=null}setInstantiationMode(t){return this.instantiationMode=t,this}setMultipleInstances(t){return this.multipleInstances=t,this}setServiceProps(t){return this.serviceProps=t,this}setInstanceCreatedCallback(t){return this.onInstanceCreated=t,this}};var j="[DEFAULT]";var xe=class{constructor(t,n){this.name=t,this.container=n,this.component=null,this.instances=new Map,this.instancesDeferred=new Map,this.instancesOptions=new Map,this.onInitCallbacks=new Map}get(t){let n=this.normalizeInstanceIdentifier(t);if(!this.instancesDeferred.has(n)){let s=new $;if(this.instancesDeferred.set(n,s),this.isInitialized(n)||this.shouldAutoInitialize())try{let i=this.getOrInitializeService({instanceIdentifier:n});i&&s.resolve(i)}catch{}}return this.instancesDeferred.get(n).promise}getImmediate(t){let n=this.normalizeInstanceIdentifier(t?.identifier),s=t?.optional??!1;if(this.isInitialized(n)||this.shouldAutoInitialize())try{return this.getOrInitializeService({instanceIdentifier:n})}catch(i){if(s)return null;throw i}else{if(s)return null;throw Error(`Service ${this.name} is not available`)}}getComponent(){return this.component}setComponent(t){if(t.name!==this.name)throw Error(`Mismatching Component ${t.name} for Provider ${this.name}.`);if(this.component)throw Error(`Component for ${this.name} has already been provided`);if(this.component=t,!!this.shouldAutoInitialize()){if(zs(t))try{this.getOrInitializeService({instanceIdentifier:j})}catch{}for(let[n,s]of this.instancesDeferred.entries()){let i=this.normalizeInstanceIdentifier(n);try{let r=this.getOrInitializeService({instanceIdentifier:i});s.resolve(r)}catch{}}}}clearInstance(t=j){this.instancesDeferred.delete(t),this.instancesOptions.delete(t),this.instances.delete(t)}async delete(){let t=Array.from(this.instances.values());await Promise.all([...t.filter(n=>"INTERNAL"in n).map(n=>n.INTERNAL.delete()),...t.filter(n=>"_delete"in n).map(n=>n._delete())])}isComponentSet(){return this.component!=null}isInitialized(t=j){return this.instances.has(t)}getOptions(t=j){return this.instancesOptions.get(t)||{}}initialize(t={}){let{options:n={}}=t,s=this.normalizeInstanceIdentifier(t.instanceIdentifier);if(this.isInitialized(s))throw Error(`${this.name}(${s}) has already been initialized`);if(!this.isComponentSet())throw Error(`Component ${this.name} has not been registered yet`);let i=this.getOrInitializeService({instanceIdentifier:s,options:n});for(let[r,o]of this.instancesDeferred.entries()){let a=this.normalizeInstanceIdentifier(r);s===a&&o.resolve(i)}return i}onInit(t,n){let s=this.normalizeInstanceIdentifier(n),i=this.onInitCallbacks.get(s)??new Set;i.add(t),this.onInitCallbacks.set(s,i);let r=this.instances.get(s);return r&&t(r,s),()=>{i.delete(t)}}invokeOnInitCallbacks(t,n){let s=this.onInitCallbacks.get(n);if(s)for(let i of s)try{i(t,n)}catch{}}getOrInitializeService({instanceIdentifier:t,options:n={}}){let s=this.instances.get(t);if(!s&&this.component&&(s=this.component.instanceFactory(this.container,{instanceIdentifier:qs(t),options:n}),this.instances.set(t,s),this.instancesOptions.set(t,n),this.invokeOnInitCallbacks(s,t),this.component.onInstanceCreated))try{this.component.onInstanceCreated(this.container,t,s)}catch{}return s||null}normalizeInstanceIdentifier(t=j){return this.component?this.component.multipleInstances?t:j:t}shouldAutoInitialize(){return!!this.component&&this.component.instantiationMode!=="EXPLICIT"}};function qs(e){return e===j?void 0:e}function zs(e){return e.instantiationMode==="EAGER"}var fe=class{constructor(t){this.name=t,this.providers=new Map}addComponent(t){let n=this.getProvider(t.name);if(n.isComponentSet())throw new Error(`Component ${t.name} has already been registered with ${this.name}`);n.setComponent(t)}addOrOverwriteComponent(t){this.getProvider(t.name).isComponentSet()&&this.providers.delete(t.name),this.addComponent(t)}getProvider(t){if(this.providers.has(t))return this.providers.get(t);let n=new xe(t,this);return this.providers.set(t,n),n}getProviders(){return Array.from(this.providers.values())}};var qt;(function(e){e.LAZY="LAZY",e.EAGER="EAGER",e.EXPLICIT="EXPLICIT"})(qt||(qt={}));var zt;(function(e){e.PUBLIC="PUBLIC",e.PRIVATE="PRIVATE",e.VERSION="VERSION"})(zt||(zt={}));var Ks=[],m;(function(e){e[e.DEBUG=0]="DEBUG",e[e.VERBOSE=1]="VERBOSE",e[e.INFO=2]="INFO",e[e.WARN=3]="WARN",e[e.ERROR=4]="ERROR",e[e.SILENT=5]="SILENT"})(m||(m={}));var Ys={debug:m.DEBUG,verbose:m.VERBOSE,info:m.INFO,warn:m.WARN,error:m.ERROR,silent:m.SILENT},Js=m.INFO,Xs={[m.DEBUG]:"log",[m.VERBOSE]:"log",[m.INFO]:"info",[m.WARN]:"warn",[m.ERROR]:"error"},Qs=(e,t,...n)=>{if(t<e.logLevel)return;let s=new Date().toISOString(),i=Xs[t];if(i)console[i](`[${s}]  ${e.name}:`,...n);else throw new Error(`Attempted to log a message with an invalid logType (value: ${t})`)},O=class{constructor(t){this.name=t,this._logLevel=Js,this._logHandler=Qs,this._userLogHandler=null,Ks.push(this)}get logLevel(){return this._logLevel}set logLevel(t){if(!(t in m))throw new TypeError(`Invalid value "${t}" assigned to \`logLevel\``);this._logLevel=t}setLogLevel(t){this._logLevel=typeof t=="string"?Ys[t]:t}get logHandler(){return this._logHandler}set logHandler(t){if(typeof t!="function")throw new TypeError("Value assigned to `logHandler` must be a function");this._logHandler=t}get userLogHandler(){return this._userLogHandler}set userLogHandler(t){this._userLogHandler=t}debug(...t){this._userLogHandler&&this._userLogHandler(this,m.DEBUG,...t),this._logHandler(this,m.DEBUG,...t)}log(...t){this._userLogHandler&&this._userLogHandler(this,m.VERBOSE,...t),this._logHandler(this,m.VERBOSE,...t)}info(...t){this._userLogHandler&&this._userLogHandler(this,m.INFO,...t),this._logHandler(this,m.INFO,...t)}warn(...t){this._userLogHandler&&this._userLogHandler(this,m.WARN,...t),this._logHandler(this,m.WARN,...t)}error(...t){this._userLogHandler&&this._userLogHandler(this,m.ERROR,...t),this._logHandler(this,m.ERROR,...t)}};var Zs=(e,t)=>t.some(n=>e instanceof n),Kt,Yt;function ei(){return Kt||(Kt=[IDBDatabase,IDBObjectStore,IDBIndex,IDBCursor,IDBTransaction])}function ti(){return Yt||(Yt=[IDBCursor.prototype.advance,IDBCursor.prototype.continue,IDBCursor.prototype.continuePrimaryKey])}var Jt=new WeakMap,$e=new WeakMap,Xt=new WeakMap,Fe=new WeakMap,Be=new WeakMap;function ni(e){let t=new Promise((n,s)=>{let i=()=>{e.removeEventListener("success",r),e.removeEventListener("error",o)},r=()=>{n(v(e.result)),i()},o=()=>{s(e.error),i()};e.addEventListener("success",r),e.addEventListener("error",o)});return t.then(n=>{n instanceof IDBCursor&&Jt.set(n,e)}).catch(()=>{}),Be.set(t,e),t}function si(e){if($e.has(e))return;let t=new Promise((n,s)=>{let i=()=>{e.removeEventListener("complete",r),e.removeEventListener("error",o),e.removeEventListener("abort",o)},r=()=>{n(),i()},o=()=>{s(e.error||new DOMException("AbortError","AbortError")),i()};e.addEventListener("complete",r),e.addEventListener("error",o),e.addEventListener("abort",o)});$e.set(e,t)}var Ue={get(e,t,n){if(e instanceof IDBTransaction){if(t==="done")return $e.get(e);if(t==="objectStoreNames")return e.objectStoreNames||Xt.get(e);if(t==="store")return n.objectStoreNames[1]?void 0:n.objectStore(n.objectStoreNames[0])}return v(e[t])},set(e,t,n){return e[t]=n,!0},has(e,t){return e instanceof IDBTransaction&&(t==="done"||t==="store")?!0:t in e}};function Qt(e){Ue=e(Ue)}function ii(e){return e===IDBDatabase.prototype.transaction&&!("objectStoreNames"in IDBTransaction.prototype)?function(t,...n){let s=e.call(he(this),t,...n);return Xt.set(s,t.sort?t.sort():[t]),v(s)}:ti().includes(e)?function(...t){return e.apply(he(this),t),v(Jt.get(this))}:function(...t){return v(e.apply(he(this),t))}}function ri(e){return typeof e=="function"?ii(e):(e instanceof IDBTransaction&&si(e),Zs(e,ei())?new Proxy(e,Ue):e)}function v(e){if(e instanceof IDBRequest)return ni(e);if(Fe.has(e))return Fe.get(e);let t=ri(e);return t!==e&&(Fe.set(e,t),Be.set(t,e)),t}var he=e=>Be.get(e);function pe(e,t,{blocked:n,upgrade:s,blocking:i,terminated:r}={}){let o=indexedDB.open(e,t),a=v(o);return s&&o.addEventListener("upgradeneeded",c=>{s(v(o.result),c.oldVersion,c.newVersion,v(o.transaction),c)}),n&&o.addEventListener("blocked",c=>n(c.oldVersion,c.newVersion,c)),a.then(c=>{r&&c.addEventListener("close",()=>r()),i&&c.addEventListener("versionchange",l=>i(l.oldVersion,l.newVersion,l))}).catch(()=>{}),a}var oi=["get","getKey","getAll","getAllKeys","count"],ai=["put","add","delete","clear"],He=new Map;function Zt(e,t){if(!(e instanceof IDBDatabase&&!(t in e)&&typeof t=="string"))return;if(He.get(t))return He.get(t);let n=t.replace(/FromIndex$/,""),s=t!==n,i=ai.includes(n);if(!(n in(s?IDBIndex:IDBObjectStore).prototype)||!(i||oi.includes(n)))return;let r=async function(o,...a){let c=this.transaction(o,i?"readwrite":"readonly"),l=c.store;return s&&(l=l.index(a.shift())),(await Promise.all([l[n](...a),i&&c.done]))[0]};return He.set(t,r),r}Qt(e=>({...e,get:(t,n,s)=>Zt(t,n)||e.get(t,n,s),has:(t,n)=>!!Zt(t,n)||e.has(t,n)}));var Ve=class{constructor(t){this.container=t}getPlatformInfoString(){return this.container.getProviders().map(n=>{if(ci(n)){let s=n.getImmediate();return`${s.library}/${s.version}`}else return null}).filter(n=>n).join(" ")}};function ci(e){return e.getComponent()?.type==="VERSION"}var je="@firebase/app",en="0.16.8";var k=new O("@firebase/app"),li="@firebase/app-compat",ui="@firebase/analytics-compat",di="@firebase/analytics",fi="@firebase/app-check-compat",hi="@firebase/app-check",pi="@firebase/auth",mi="@firebase/auth-compat",gi="@firebase/crashlytics",Ei="@firebase/database",wi="@firebase/data-connect",bi="@firebase/database-compat",yi="@firebase/functions",_i="@firebase/functions-compat",Ai="@firebase/installations",Ii="@firebase/installations-compat",Ti="@firebase/messaging",Si="@firebase/messaging-compat",Ci="@firebase/performance",Ri="@firebase/performance-compat",Oi="@firebase/remote-config",vi="@firebase/remote-config-compat",ki="@firebase/storage",Di="@firebase/storage-compat",Ni="@firebase/firestore",Pi="@firebase/ai",Li="@firebase/firestore-compat",Mi="firebase";var We="[DEFAULT]",xi={[je]:"fire-core",[li]:"fire-core-compat",[di]:"fire-analytics",[ui]:"fire-analytics-compat",[hi]:"fire-app-check",[fi]:"fire-app-check-compat",[pi]:"fire-auth",[mi]:"fire-auth-compat",[gi]:"fire-cls",[Ei]:"fire-rtdb",[wi]:"fire-data-connect",[bi]:"fire-rtdb-compat",[yi]:"fire-fn",[_i]:"fire-fn-compat",[Ai]:"fire-iid",[Ii]:"fire-iid-compat",[Ti]:"fire-fcm",[Si]:"fire-fcm-compat",[Ci]:"fire-perf",[Ri]:"fire-perf-compat",[Oi]:"fire-rc",[vi]:"fire-rc-compat",[ki]:"fire-gcs",[Di]:"fire-gcs-compat",[Ni]:"fire-fst",[Li]:"fire-fst-compat",[Pi]:"fire-vertex","fire-js":"fire-js",[Mi]:"fire-js-all"};var ie=new Map,Fi=new Map,qe=new Map;function tn(e,t){try{e.container.addComponent(t)}catch(n){k.debug(`Component ${t.name} failed to register with FirebaseApp ${e.name}`,n)}}function A(e){let t=e.name;if(qe.has(t))return k.debug(`There were multiple attempts to register component ${t}.`),!1;qe.set(t,e);for(let n of ie.values())tn(n,e);for(let n of Fi.values())tn(n,e);return!0}function D(e,t){let n=e.container.getProvider("heartbeat").getImmediate({optional:!0});return n&&n.triggerHeartbeat(),e.container.getProvider(t)}function on(e){return e==null?!1:e.settings!==void 0}var $i={"no-app":"No Firebase App '{$appName}' has been created - call initializeApp() first","bad-app-name":"Illegal App name: '{$appName}'","duplicate-app":"Firebase App named '{$appName}' already exists with different {$mismatchedParam}. Existing: '{$oldValue}'. New: '{$newValue}'.","app-deleted":"Firebase App named '{$appName}' already deleted","server-app-deleted":"Firebase Server App has been deleted","no-options":"Need to provide options, when not being deployed to hosting via source.","invalid-app-argument":"firebase.{$appName}() takes either no argument or a Firebase App instance.","invalid-log-argument":"First argument to `onLog` must be null or a function.","idb-open":"Error thrown when opening IndexedDB. Original error: {$originalErrorMessage}.","idb-get":"Error thrown when reading from IndexedDB. Original error: {$originalErrorMessage}.","idb-set":"Error thrown when writing to IndexedDB. Original error: {$originalErrorMessage}.","idb-delete":"Error thrown when deleting from IndexedDB. Original error: {$originalErrorMessage}.","finalization-registry-not-supported":"FirebaseServerApp deleteOnDeref field defined but the JS runtime does not support FinalizationRegistry.","invalid-server-app-environment":"FirebaseServerApp is not for use in browser environments."},M=new R("app","Firebase",$i);var ze=class{constructor(t,n,s){this._isDeleted=!1,this._options={...t},this._config={...n},this._name=n.name,this._automaticDataCollectionEnabled=n.automaticDataCollectionEnabled,this._container=s,this.container.addComponent(new g("app",()=>this,"PUBLIC"))}get automaticDataCollectionEnabled(){return this.checkDestroyed(),this._automaticDataCollectionEnabled}set automaticDataCollectionEnabled(t){this.checkDestroyed(),this._automaticDataCollectionEnabled=t}get name(){return this.checkDestroyed(),this._name}get options(){return this.checkDestroyed(),this._options}get config(){return this.checkDestroyed(),this._config}get container(){return this._container}get isDeleted(){return this._isDeleted}set isDeleted(t){this._isDeleted=t}checkDestroyed(){if(this.isDeleted)throw M.create("app-deleted",{appName:this._name})}};function an(e,t={}){let n=e;typeof t!="object"&&(t={name:t});let s={name:We,automaticDataCollectionEnabled:!0,...t},i=s.name;if(typeof i!="string"||!i)throw M.create("bad-app-name",{appName:String(i)});if(n||(n=Le()),!n)throw M.create("no-options");let r=ie.get(i);if(r)if(X(n,r.options)){if(X(s,r.config))return r;throw M.create("duplicate-app",{appName:i,mismatchedParam:"config",oldValue:JSON.stringify(r.config),newValue:JSON.stringify(s)})}else throw M.create("duplicate-app",{appName:i,mismatchedParam:"options",oldValue:JSON.stringify(r.options),newValue:JSON.stringify(n)});let o=new fe(i);for(let c of qe.values())o.addComponent(c);let a=new ze(n,s,o);return ie.set(i,a),a}function G(e=We){let t=ie.get(e);if(!t&&e===We&&Le())return an();if(!t)throw M.create("no-app",{appName:e});return t}function Ui(){return Array.from(ie.values())}function b(e,t,n){let s=xi[e]??e;n&&(s+=`-${n}`);let i=s.match(/\s|\//),r=t.match(/\s|\//);if(i||r){let o=[`Unable to register library "${s}" with version "${t}":`];i&&o.push(`library name "${s}" contains illegal characters (whitespace or "/")`),i&&r&&o.push("and"),r&&o.push(`version name "${t}" contains illegal characters (whitespace or "/")`),k.warn(o.join(" "));return}A(new g(`${s}-version`,()=>({library:s,version:t}),"VERSION"))}var Bi="firebase-heartbeat-database",Hi=1,re="firebase-heartbeat-store",Ge=null;function cn(){return Ge||(Ge=pe(Bi,Hi,{upgrade:(e,t)=>{switch(t){case 0:try{e.createObjectStore(re)}catch(n){console.warn(n)}}}}).catch(e=>{throw M.create("idb-open",{originalErrorMessage:e.message})})),Ge}async function Gi(e){try{let n=(await cn()).transaction(re),s=await n.objectStore(re).get(ln(e));return await n.done,s}catch(t){if(t instanceof _)k.warn(t.message);else{let n=M.create("idb-get",{originalErrorMessage:t?.message});k.warn(n.message)}}}async function nn(e,t){try{let s=(await cn()).transaction(re,"readwrite");await s.objectStore(re).put(t,ln(e)),await s.done}catch(n){if(n instanceof _)k.warn(n.message);else{let s=M.create("idb-set",{originalErrorMessage:n?.message});k.warn(s.message)}}}function ln(e){return`${e.name}!${e.options.appId}`}var Vi=1024,ji=30,Ke=class{constructor(t){this.container=t,this._heartbeatsCache=null;let n=this.container.getProvider("app").getImmediate();this._storage=new Ye(n),this._heartbeatsCachePromise=this._storage.read().then(s=>(this._heartbeatsCache=s,s))}async triggerHeartbeat(){try{let n=this.container.getProvider("platform-logger").getImmediate().getPlatformInfoString(),s=sn();if(this._heartbeatsCache?.heartbeats==null&&(this._heartbeatsCache=await this._heartbeatsCachePromise,this._heartbeatsCache?.heartbeats==null)||this._heartbeatsCache.lastSentHeartbeatDate===s||this._heartbeatsCache.heartbeats.some(i=>i.date===s))return;if(this._heartbeatsCache.heartbeats.push({date:s,agent:n}),this._heartbeatsCache.heartbeats.length>ji){let i=qi(this._heartbeatsCache.heartbeats);this._heartbeatsCache.heartbeats.splice(i,1)}return this._storage.overwrite(this._heartbeatsCache)}catch(t){k.warn(t)}}async getHeartbeatsHeader(){try{if(this._heartbeatsCache===null&&await this._heartbeatsCachePromise,this._heartbeatsCache?.heartbeats==null||this._heartbeatsCache.heartbeats.length===0)return"";let t=sn(),{heartbeatsToSend:n,unsentEntries:s}=Wi(this._heartbeatsCache.heartbeats),i=Pe(JSON.stringify({version:2,heartbeats:n}));return this._heartbeatsCache.lastSentHeartbeatDate=t,s.length>0?(this._heartbeatsCache.heartbeats=s,await this._storage.overwrite(this._heartbeatsCache)):(this._heartbeatsCache.heartbeats=[],this._storage.overwrite(this._heartbeatsCache)),i}catch(t){return k.warn(t),""}}};function sn(){return new Date().toISOString().substring(0,10)}function Wi(e,t=Vi){let n=[],s=e.slice();for(let i of e){let r=n.find(o=>o.agent===i.agent);if(r){if(r.dates.push(i.date),rn(n)>t){r.dates.pop();break}}else if(n.push({agent:i.agent,dates:[i.date]}),rn(n)>t){n.pop();break}s=s.slice(1)}return{heartbeatsToSend:n,unsentEntries:s}}var Ye=class{constructor(t){this.app=t,this._canUseIndexedDBPromise=this.runIndexedDBEnvironmentCheck()}async runIndexedDBEnvironmentCheck(){return B()?se().then(()=>!0).catch(()=>!1):!1}async read(){if(await this._canUseIndexedDBPromise){let n=await Gi(this.app);return n?.heartbeats?n:{heartbeats:[]}}else return{heartbeats:[]}}async overwrite(t){if(await this._canUseIndexedDBPromise){let s=await this.read();return nn(this.app,{lastSentHeartbeatDate:t.lastSentHeartbeatDate??s.lastSentHeartbeatDate,heartbeats:t.heartbeats})}else return}async add(t){if(await this._canUseIndexedDBPromise){let s=await this.read();return nn(this.app,{lastSentHeartbeatDate:t.lastSentHeartbeatDate??s.lastSentHeartbeatDate,heartbeats:[...s.heartbeats,...t.heartbeats]})}else return}};function rn(e){return Pe(JSON.stringify({version:2,heartbeats:e})).length}function qi(e){if(e.length===0)return-1;let t=0,n=e[0].date;for(let s=1;s<e.length;s++)e[s].date<n&&(n=e[s].date,t=s);return t}function zi(e){A(new g("platform-logger",t=>new Ve(t),"PRIVATE")),A(new g("heartbeat",t=>new Ke(t),"PRIVATE")),b(je,en,e),b(je,en,"esm2020"),b("fire-js","")}var Je="firebase-js-sdk-policy",Ki=["https://www.googletagmanager.com/gtag/js","https://apis.google.com/js/api.js","https://www.google.com/recaptcha/api.js","https://www.google.com/recaptcha/enterprise.js"],me,un=!1;function dn(e){if(!Ki.some(n=>e.startsWith(n)&&(e.length===n.length||e.charAt(n.length)==="?")))throw new TypeError(`Firebase: Refusing to load untrusted script URL: ${e}`);return e}function Yi(){if(me===void 0){me=null;let e=typeof window<"u"?window.trustedTypes:void 0;if(e?.createPolicy)try{me=e.createPolicy(Je,{createScriptURL:dn})}catch{un=!0}}return me}function Xe(e,t){dn(t);let n=Yi();if(n){e.src=n.createScriptURL(t);return}try{e.src=t}catch(s){throw un&&k.error(`Unable to load ${t} because this page requires Trusted Types for scripts but does not allow the "${Je}" Trusted Types policy. To fix this, add "${Je}" to the trusted-types directive of the page's Content-Security-Policy.`),s}}zi("");var Ji="firebase",Xi="13.5.1";b(Ji,Xi,"app");var fn="@firebase/ai",nt="3.2.0";var Q="AI",Qi="global",Zi="firebasevertexai.googleapis.com",Ee="v1beta",hn=nt,er="gl-js",tr="hybrid",nr=180*1e3,sr="gemini-3.5-flash-lite";var d=class e extends _{constructor(t,n,s){let i=Q,r=`${i}/${t}`,o=`${i}: ${n} (${r})`;super(t,o),this.code=t,this.customErrorData=s,Error.captureStackTrace&&Error.captureStackTrace(this,e),Object.setPrototypeOf(this,e.prototype),this.toString=()=>o}};var pn=["user","model","function","system"];var yn={HARM_SEVERITY_NEGLIGIBLE:"HARM_SEVERITY_NEGLIGIBLE",HARM_SEVERITY_LOW:"HARM_SEVERITY_LOW",HARM_SEVERITY_MEDIUM:"HARM_SEVERITY_MEDIUM",HARM_SEVERITY_HIGH:"HARM_SEVERITY_HIGH",HARM_SEVERITY_UNSUPPORTED:"HARM_SEVERITY_UNSUPPORTED"};var y={STOP:"STOP",MAX_TOKENS:"MAX_TOKENS",SAFETY:"SAFETY",RECITATION:"RECITATION",OTHER:"OTHER",BLOCKLIST:"BLOCKLIST",PROHIBITED_CONTENT:"PROHIBITED_CONTENT",SPII:"SPII",MALFORMED_FUNCTION_CALL:"MALFORMED_FUNCTION_CALL",IMAGE_SAFETY:"IMAGE_SAFETY",IMAGE_PROHIBITED_CONTENT:"IMAGE_PROHIBITED_CONTENT",IMAGE_OTHER:"IMAGE_OTHER",NO_IMAGE:"NO_IMAGE",IMAGE_RECITATION:"IMAGE_RECITATION",LANGUAGE:"LANGUAGE",UNEXPECTED_TOOL_CALL:"UNEXPECTED_TOOL_CALL",TOO_MANY_TOOL_CALLS:"TOO_MANY_TOOL_CALLS",MISSING_THOUGHT_SIGNATURE:"MISSING_THOUGHT_SIGNATURE",MALFORMED_RESPONSE:"MALFORMED_RESPONSE"};var N={PREFER_ON_DEVICE:"prefer_on_device",ONLY_ON_DEVICE:"only_on_device",ONLY_IN_CLOUD:"only_in_cloud",PREFER_IN_CLOUD:"prefer_in_cloud"},st={ON_DEVICE:"on_device",IN_CLOUD:"in_cloud"};var u={ERROR:"error",REQUEST_ERROR:"request-error",RESPONSE_ERROR:"response-error",FETCH_ERROR:"fetch-error",SESSION_CLOSED:"session-closed",INVALID_CONTENT:"invalid-content",API_NOT_ENABLED:"api-not-enabled",ALREADY_INITIALIZED:"already-initialized",INVALID_SCHEMA:"invalid-schema",NO_API_KEY:"no-api-key",NO_APP_ID:"no-app-id",NO_MODEL:"no-model",NO_PROJECT_ID:"no-project-id",PARSE_FAILED:"parse-failed",UNSUPPORTED:"unsupported",DEVICE_MODEL_NOT_INITIALIZED:"device-model-not-initialized"};var x={AGENT_PLATFORM:"AGENT_PLATFORM",GOOGLE_AI:"GOOGLE_AI"};var we=class{constructor(t){this.backendType=t}},Z=class extends we{constructor(){super(x.GOOGLE_AI)}_getModelPath(t,n){return`/${Ee}/projects/${t}/${n}`}_getTemplatePath(t,n){return`/${Ee}/projects/${t}/templates/${n}`}},be=class extends we{constructor(t){super(x.AGENT_PLATFORM),this.location=Qi,t&&(this.location=t)}_getModelPath(t,n){return`/${Ee}/projects/${t}/locations/${this.location}/${n}`}_getTemplatePath(t,n){return`/${Ee}/projects/${t}/locations/${this.location}/templates/${n}`}};function ir(e){if(e instanceof Z)return`${Q}/googleai`;if(e instanceof be)return`${Q}/agentplatform/${e.location}`;throw new d(u.ERROR,`Invalid backend: ${JSON.stringify(e.backendType)}`)}function rr(e){let t=e.split("/");if(t[0]!==Q)throw new d(u.ERROR,`Invalid instance identifier, unknown prefix '${t[0]}'`);switch(t[1]){case"agentplatform":let s=t[2];if(!s)throw new d(u.ERROR,`Invalid instance identifier, unknown location '${e}'`);return new be(s);case"googleai":return new Z;default:throw new d(u.ERROR,`Invalid instance identifier string: '${e}'`)}}var E=new O("@firebase/ai"),V;(function(e){e.UNAVAILABLE="unavailable",e.DOWNLOADABLE="downloadable",e.DOWNLOADING="downloading",e.AVAILABLE="available"})(V||(V={}));var _n={type:"text",languages:["en"]},Qe=[_n,{type:"image"}],Ze=[_n],ye=class e{constructor(t,n,s){this.languageModelProvider=t,this.mode=n,this.downloadPromise=null,this.downloadRequested=!1,this.onDeviceParams={createOptions:{expectedInputs:Qe,expectedOutputs:Ze}},s&&(this.onDeviceParams=s,this.onDeviceParams.createOptions?(this.onDeviceParams.createOptions.expectedInputs||(this.onDeviceParams.createOptions.expectedInputs=Qe),this.onDeviceParams.createOptions.expectedOutputs||(this.onDeviceParams.createOptions.expectedOutputs=Ze)):this.onDeviceParams.createOptions={expectedInputs:Qe,expectedOutputs:Ze})}async isAvailable(t){return await this.getOnDeviceStatus(t)==="available"}async getOnDeviceStatus(t,n={}){let s=await this.languageModelProvider?.availability(this.onDeviceParams.createOptions);if(s===V.DOWNLOADABLE||s===V.DOWNLOADING){if(!this.downloadRequested)return E.debug("On-device model needs to be downloaded, but initializeDeviceModel() has not been called."),"not-initialized";if(this.downloadPromise){if(!n.waitForDownload)return"download-in-progress";E.debug("Waiting for download of LanguageModel to complete.");try{await this.downloadPromise}catch(i){throw new d(u.ERROR,i.message)}}}else if(s!==V.AVAILABLE)return E.debug(`On-device inference unavailable because availability is "${s}".`),"unavailable";return e.isOnDeviceRequest(t)?"available":(E.debug("On-device inference unavailable because request is incompatible."),"request-not-supported")}async generateContent(t){let n=await this.createSession(),s=await Promise.all(t.contents.map(e.toLanguageModelMessage)),i=await n.prompt(s,this.onDeviceParams.promptOptions);return e.toResponse(i)}async generateContentStream(t){let n=await this.createSession(),s=await Promise.all(t.contents.map(e.toLanguageModelMessage)),i=n.promptStreaming(s,this.onDeviceParams.promptOptions);return e.toStreamResponse(i)}async countTokens(t){throw new d(u.REQUEST_ERROR,"Count Tokens is not yet available for on-device model.")}static isOnDeviceRequest(t){if(t.contents.length===0)return E.debug("Empty prompt rejected for on-device inference."),!1;for(let n of t.contents){if(n.parts.some(s=>"functionResponse"in s))return E.debug("Content with a function response part rejected for on-device inference."),!1;for(let s of n.parts)if("inlineData"in s&&s.inlineData&&e.SUPPORTED_MIME_TYPES.indexOf(s.inlineData.mimeType)===-1)return E.debug(`Unsupported mime type "${s.inlineData.mimeType}" rejected for on-device inference.`),!1}return!0}async downloadIfAvailable(t){let n=await this.languageModelProvider?.availability(this.onDeviceParams.createOptions);return(n===V.DOWNLOADABLE||n===V.DOWNLOADING)&&this.download(t),n}download(t){if(this.downloadPromise)return;let n={...this.onDeviceParams.createOptions};n&&!n.monitor&&t&&(n.monitor=i=>{i.addEventListener("downloadprogress",r=>{t(r.loaded)})}),this.downloadRequested=!0;let s=this.languageModelProvider?.create(n);s?.catch(()=>{this.downloadRequested=!1}),this.downloadPromise=s?.finally(()=>{this.downloadPromise=null})??null}static async toLanguageModelMessage(t){let n=await Promise.all(t.parts.map(e.toLanguageModelMessageContent));return{role:e.toLanguageModelMessageRole(t.role),content:n}}static async toLanguageModelMessageContent(t){if("text"in t&&typeof t.text=="string")return{type:"text",value:t.text};if("inlineData"in t&&t.inlineData){let s=await(await fetch(`data:${t.inlineData.mimeType};base64,${t.inlineData.data}`)).blob();return{type:"image",value:await createImageBitmap(s)}}throw new d(u.REQUEST_ERROR,"Processing of this Part type is not currently supported.")}static toLanguageModelMessageRole(t){return t==="model"?"assistant":"user"}async createSession(){if(!this.languageModelProvider)throw new d(u.UNSUPPORTED,"Chrome AI requested for unsupported browser version.");let t=await this.languageModelProvider.create(this.onDeviceParams.createOptions);return this.oldSession&&this.oldSession.destroy(),this.oldSession=t,t}static toResponse(t){return{json:async()=>({candidates:[{content:{parts:[{text:t}]}}]})}}static toStreamResponse(t){let n=new TextEncoder;return{body:t.pipeThrough(new TransformStream({transform(s,i){let r=JSON.stringify({candidates:[{content:{role:"model",parts:[{text:s}]}}]});i.enqueue(n.encode(`data: ${r}

`))}}))}}};ye.SUPPORTED_MIME_TYPES=["image/jpeg","image/png"];function or(e,t,n){let i=(t||te()).LanguageModel;if(i&&e)return new ye(i,e,n)}var it=class{constructor(t,n,s,i,r){this.app=t,this.backend=n,this._authProvider=s,this._appCheckProvider=i,this.chromeAdapterFactory=r,this._auth=null,this._appCheck=null}get auth(){return!this._auth&&this._authProvider&&(this._auth=this._authProvider.getImmediate({optional:!0})),this._auth}get appCheck(){return!this._appCheck&&this._appCheckProvider&&(this._appCheck=this._appCheckProvider.getImmediate({optional:!0})),this._appCheck}_delete(){return Promise.resolve()}set options(t){this._options=t}get options(){return this._options}};function ar(e,{instanceIdentifier:t}){if(!t)throw new d(u.ERROR,"AIService instance identifier is undefined.");let n=rr(t),s=e.getProvider("app").getImmediate(),i=e.getProvider("auth-internal"),r=e.getProvider("app-check-internal");return new it(s,n,i,r,or)}function cr(e){if(e.app?.options?.apiKey)if(e.app?.options?.projectId){if(!e.app?.options?.appId)throw new d(u.NO_APP_ID,'The "appId" field is empty in the local Firebase config. Firebase AI requires this field to contain a valid app ID.')}else throw new d(u.NO_PROJECT_ID,'The "projectId" field is empty in the local Firebase config. Firebase AI requires this field to contain a valid project ID.');else throw new d(u.NO_API_KEY,'The "apiKey" field is empty in the local Firebase config. Firebase AI requires this field to contain a valid API key.');let t={apiKey:e.app.options.apiKey,project:e.app.options.projectId,appId:e.app.options.appId,automaticDataCollectionEnabled:e.app.automaticDataCollectionEnabled,backend:e.backend};if(on(e.app)&&e.app.settings.appCheckToken){let n=e.app.settings.appCheckToken;t.getAppCheckToken=()=>Promise.resolve({token:n})}else t.getAppCheckToken=async()=>{let n=e.appCheck;if(n)return e.options?.useLimitedUseAppCheckTokens?n.getLimitedUseToken():n.getToken()};return t.getAuthToken=async()=>{let n=e.auth;return n?n.getToken():null},t}var rt=class e{constructor(t,n){this._apiSettings=cr(t),this.model=e.normalizeModelName(n,this._apiSettings.backend.backendType)}static normalizeModelName(t,n){return n===x.GOOGLE_AI?e.normalizeGoogleAIModelName(t):e.normalizeVertexAIModelName(t)}static normalizeGoogleAIModelName(t){return`models/${t}`}static normalizeVertexAIModelName(t){let n;return t.includes("/")?t.startsWith("models/")?n=`publishers/google/${t}`:n=t:n=`publishers/google/models/${t}`,n}};var lr="Timeout has expired.",et="AbortError",ot=class{constructor(t){this.params=t}toString(){let t=new URL(this.baseUrl);return t.pathname=this.pathname,t.search=this.queryParams.toString(),t.toString()}get pathname(){return this.params.templateId?`${this.params.apiSettings.backend._getTemplatePath(this.params.apiSettings.project,this.params.templateId)}:${this.params.task}`:`${this.params.apiSettings.backend._getModelPath(this.params.apiSettings.project,this.params.model)}:${this.params.task}`}get baseUrl(){return this.params.singleRequestOptions?.baseUrl??`https://${Zi}`}get queryParams(){let t=new URLSearchParams;return this.params.stream&&t.set("alt","sse"),t}};function ur(e){let t=[];return t.push(`${er}/${hn}`),t.push(`fire/${hn}`),(e.params.apiSettings.inferenceMode===N.PREFER_ON_DEVICE||e.params.apiSettings.inferenceMode===N.PREFER_IN_CLOUD)&&t.push(tr),t.join(" ")}async function dr(e){let t=new Headers;if(t.append("Content-Type","application/json"),t.append("x-goog-api-client",ur(e)),t.append("x-goog-api-key",e.params.apiSettings.apiKey),e.params.apiSettings.automaticDataCollectionEnabled&&t.append("X-Firebase-Appid",e.params.apiSettings.appId),e.params.apiSettings.getAppCheckToken){let n=await e.params.apiSettings.getAppCheckToken();n&&(t.append("X-Firebase-AppCheck",n.token),n.error&&E.warn(`Unable to obtain a valid App Check token: ${n.error.message}`))}if(e.params.apiSettings.getAuthToken){let n=await e.params.apiSettings.getAuthToken();n&&t.append("Authorization",`Firebase ${n.accessToken}`)}return t}async function dt(e,t){let n=new ot(e),s,i=e.singleRequestOptions?.signal,r=e.singleRequestOptions?.timeout!=null&&e.singleRequestOptions.timeout>=0?e.singleRequestOptions.timeout:nr,o=new AbortController,a=setTimeout(()=>{o.abort(new DOMException(lr,et)),E.debug(`Aborting request to ${n} due to timeout (${r}ms)`)},r),c=AbortSignal.any(i?[i,o.signal]:[o.signal]);if(i&&i.aborted)throw clearTimeout(a),new DOMException(i.reason??"Aborted externally before fetch",et);try{let l={method:"POST",headers:await dr(n),signal:c,body:t};if(s=await fetch(n.toString(),l),!s.ok){let f="",p;try{let h=await s.json();f=h.error.message,h.error.details&&(f+=` ${JSON.stringify(h.error.details)}`,p=h.error.details)}catch{}throw s.status===403&&p&&p.some(h=>h.reason==="SERVICE_DISABLED")&&p.some(h=>h.links?.[0]?.description.includes("Google developers console API activation"))?new d(u.API_NOT_ENABLED,`The Firebase AI SDK requires the Firebase AI API ('firebasevertexai.googleapis.com') to be enabled in your Firebase project. Enable this API by visiting the Firebase Console at https://console.firebase.google.com/project/${n.params.apiSettings.project}/ailogic/ and clicking "Get started". If you enabled this API recently, wait a few minutes for the action to propagate to our systems and then retry.`,{status:s.status,statusText:s.statusText,errorDetails:p}):new d(u.FETCH_ERROR,`Error fetching from ${n}: [${s.status} ${s.statusText}] ${f}`,{status:s.status,statusText:s.statusText,errorDetails:p})}}catch(l){let f=l;throw l.code!==u.FETCH_ERROR&&l.code!==u.API_NOT_ENABLED&&l instanceof Error&&l.name!==et&&(f=new d(u.ERROR,`Error fetching from ${n.toString()}: ${l.message}`),f.stack=l.stack),f}finally{clearTimeout(a)}return s}function ge(e){if(e.candidates&&e.candidates.length>0){if(e.candidates.length>1&&E.warn(`This response had ${e.candidates.length} candidates. Returning text from the first candidate only. Access response.candidates directly to use the other candidates.`),In(e.candidates[0]))throw new d(u.RESPONSE_ERROR,`Response error: ${W(e)}. Response body stored in error.response`,{response:e});return!0}else return!1}function P(e){return"type"in e&&e.type?e:e.text!==void 0?{...e,type:"text"}:e.inlineData!==void 0?{...e,type:"inlineData"}:e.functionCall!==void 0?{...e,type:"functionCall"}:e.functionResponse!==void 0?{...e,type:"functionResponse"}:e.fileData!==void 0?{...e,type:"fileData"}:e.executableCode!==void 0?{...e,type:"executableCode"}:e.codeExecutionResult!==void 0?{...e,type:"codeExecutionResult"}:e}function _e(e,t=st.IN_CLOUD){if(e.candidates?.[0]&&!e.candidates[0].hasOwnProperty("index")&&(e.candidates[0].index=0),e.candidates)for(let s of e.candidates)s.content?.parts&&(s.content.parts=s.content.parts.map(P));let n=fr(e);return n.inferenceSource=t,n}function fr(e){return e.text=()=>{if(ge(e))return mn(e,t=>!("thought"in t&&t.thought));if(e.promptFeedback)throw new d(u.RESPONSE_ERROR,`Text not available. ${W(e)}`,{response:e});return""},e.thoughtSummary=()=>{if(ge(e)){let t=mn(e,n=>!!("thought"in n&&n.thought));return t===""?void 0:t}else if(e.promptFeedback)throw new d(u.RESPONSE_ERROR,`Thought summary not available. ${W(e)}`,{response:e})},e.inlineDataParts=()=>{if(ge(e))return hr(e);if(e.promptFeedback)throw new d(u.RESPONSE_ERROR,`Data not available. ${W(e)}`,{response:e})},e.functionCalls=()=>{if(ge(e))return An(e);if(e.promptFeedback)throw new d(u.RESPONSE_ERROR,`Function call not available. ${W(e)}`,{response:e})},e}function mn(e,t){let n=[];if(e.candidates?.[0].content?.parts)for(let s of e.candidates?.[0].content?.parts){let i=P(s);i.type==="text"&&t(i)&&n.push(i.text)}return n.length>0?n.join(""):""}function An(e){if(!e)return;let t=[];if(e.candidates?.[0].content?.parts)for(let n of e.candidates?.[0].content?.parts){let s=P(n);s.type==="functionCall"&&t.push(s.functionCall)}if(t.length>0)return t}function hr(e){let t=[];if(e.candidates?.[0].content?.parts)for(let n of e.candidates?.[0].content?.parts){let s=P(n);s.type==="inlineData"&&t.push(s)}if(t.length>0)return t}var pr=[y.RECITATION,y.SAFETY,y.BLOCKLIST,y.PROHIBITED_CONTENT,y.SPII,y.MALFORMED_FUNCTION_CALL,y.IMAGE_SAFETY,y.IMAGE_PROHIBITED_CONTENT,y.IMAGE_OTHER,y.NO_IMAGE,y.IMAGE_RECITATION,y.LANGUAGE,y.UNEXPECTED_TOOL_CALL,y.TOO_MANY_TOOL_CALLS,y.MISSING_THOUGHT_SIGNATURE,y.MALFORMED_RESPONSE];function In(e){return!!e.finishReason&&pr.some(t=>t===e.finishReason)}function W(e){let t="";if((!e.candidates||e.candidates.length===0)&&e.promptFeedback)t+="Response was blocked",e.promptFeedback?.blockReason&&(t+=` due to ${e.promptFeedback.blockReason}`),e.promptFeedback?.blockReasonMessage&&(t+=`: ${e.promptFeedback.blockReasonMessage}`);else if(e.candidates?.[0]){let n=e.candidates[0];In(n)&&(t+=`Candidate was blocked due to ${n.finishReason}`,n.finishMessage&&(t+=`: ${n.finishMessage}`))}return t}function ft(e){if(e!=null){if(typeof e=="string")return{role:"system",parts:[{type:"text",text:e}]};if(e.type==="text"||"text"in e&&typeof e.text=="string")return{role:"system",parts:[U(P(e))]};if(e.parts){let t=e.parts.map(n=>U(P(n)));return e.role?{...e,parts:t}:{role:"system",parts:t}}}}function oe(e){let t=[];if(typeof e=="string")t=[{type:"text",text:e}];else for(let n of e)typeof n=="string"?t.push({type:"text",text:n}):t.push(U(P(n)));return mr(t)}function mr(e){let t={role:"user",parts:[]},n=!1,s=!1;for(let i of e)i.type==="functionResponse"||"functionResponse"in i?s=!0:n=!0,t.parts.push(i);if(n&&s)throw new d(u.INVALID_CONTENT,"Within a single message, FunctionResponse cannot be mixed with other type of Part in the request for sending chat message.");if(!n&&!s)throw new d(u.INVALID_CONTENT,"No Content is provided for sending chat message.");return t}function tt(e){let t;if(e.contents){let n=e;t={...n,contents:n.contents.map(s=>({...s,parts:s.parts?s.parts.map(P):[]}))}}else t={contents:[oe(e)]};return e.systemInstruction&&(t.systemInstruction=ft(e.systemInstruction)),t}function gr(e){return e.parts&&Array.isArray(e.parts)?{...e,parts:e.parts.map(ht)}:e}function ht(e){let t;if("type"in e){let{type:n,...s}=e;t=s}else t=e;return t.functionResponse&&(t={...t,functionResponse:gr(t.functionResponse)}),t}function pt(e){return e.parts?{...e,parts:e.parts.map(ht)}:e}function Tn(e){return e==null||typeof e=="string"?e:"parts"in e&&Array.isArray(e.parts)?pt(e):ht(e)}function Sn(e){let t={...e};return t.contents&&(t.contents=t.contents.map(pt)),t.systemInstruction&&(t.systemInstruction=Tn(t.systemInstruction)),t}function Er(e){let t={...e};return t.contents&&(t.contents=t.contents.map(pt)),t.systemInstruction&&(t.systemInstruction=Tn(t.systemInstruction)),t}function Cn(e){if(e.safetySettings?.forEach(t=>{if(t.method)throw new d(u.UNSUPPORTED,"SafetySetting.method is not supported in the the Gemini Developer API. Please remove this property.")}),e.generationConfig?.topK){let t=Math.round(e.generationConfig.topK);t!==e.generationConfig.topK&&(E.warn("topK in GenerationConfig has been rounded to the nearest integer to match the format for requests to the Gemini Developer API."),e.generationConfig.topK=t)}return e}function mt(e){return{candidates:e.candidates?br(e.candidates):void 0,promptFeedback:e.promptFeedback?yr(e.promptFeedback):void 0,usageMetadata:e.usageMetadata}}function wr(e,t){return{generateContentRequest:{model:t,...e}}}function br(e){let t=[],n;return t&&e.forEach(s=>{let i;if(s.citationMetadata&&(i={citations:s.citationMetadata.citationSources}),s.safetyRatings&&(n=s.safetyRatings.map(o=>({...o,severity:o.severity??yn.HARM_SEVERITY_UNSUPPORTED,probabilityScore:o.probabilityScore??0,severityScore:o.severityScore??0}))),s.content?.parts?.some(o=>"videoMetadata"in o&&o.videoMetadata))throw new d(u.UNSUPPORTED,"Part.videoMetadata is not supported in the Gemini Developer API. Please remove this property.");let r={index:s.index,content:s.content,finishReason:s.finishReason,finishMessage:s.finishMessage,safetyRatings:n,citationMetadata:i,groundingMetadata:s.groundingMetadata,urlContextMetadata:s.urlContextMetadata};t.push(r)}),t}function yr(e){let t=[];return(e.safetyRatings??[]).forEach(s=>{t.push({category:s.category,probability:s.probability,severity:s.severity??yn.HARM_SEVERITY_UNSUPPORTED,probabilityScore:s.probabilityScore??0,severityScore:s.severityScore??0,blocked:s.blocked})}),{blockReason:e.blockReason,safetyRatings:t,blockReasonMessage:e.blockReasonMessage}}var gn=/^data\: (.*)(?:\n\n|\r\r|\r\n\r\n)/;async function _r(e,t,n){let s=e.body.pipeThrough(new TextDecoderStream("utf8",{fatal:!0})),i=Sr(s),[r,o]=i.tee(),{response:a,firstValue:c}=await Ar(o,t,n);return{stream:Tr(r,t,n),response:a,firstValue:c}}async function Ar(e,t,n){let[s,i]=e.tee(),r=s.getReader(),{value:o}=await r.read();return{firstValue:o,response:Ir(i,t,n)}}async function Ir(e,t,n){let s=[],i=e.getReader();for(;;){let{done:r,value:o}=await i.read();if(r){let a=Cr(s);return t.backend.backendType===x.GOOGLE_AI&&(a=mt(a)),_e(a,n)}s.push(o)}}async function*Tr(e,t,n){let s=e.getReader();for(;;){let{value:i,done:r}=await s.read();if(r)break;let o;t.backend.backendType===x.GOOGLE_AI?o=_e(mt(i),n):o=_e(i,n);let a=o.candidates?.[0];!a?.content?.parts&&!a?.finishReason&&!a?.citationMetadata&&!a?.urlContextMetadata||(yield o)}}function Sr(e){let t=e.getReader();return new ReadableStream({start(s){let i="";return r();function r(){return t.read().then(({value:o,done:a})=>{if(a){if(i.trim()){s.error(new d(u.PARSE_FAILED,"Failed to parse stream"));return}s.close();return}i+=o;let c=i.match(gn),l;for(;c;){try{l=JSON.parse(c[1])}catch{s.error(new d(u.PARSE_FAILED,`Error parsing JSON response: "${c[1]}`));return}s.enqueue(l),i=i.substring(c[0].length),c=i.match(gn)}return r()})}}})}function Cr(e){let n={promptFeedback:e[e.length-1]?.promptFeedback};for(let s of e)if(s.usageMetadata&&(n.usageMetadata={...n.usageMetadata,...s.usageMetadata}),s.candidates)for(let i of s.candidates){let r=i.index||0;n.candidates||(n.candidates=[]),n.candidates[r]||(n.candidates[r]={index:i.index}),n.candidates[r].citationMetadata=i.citationMetadata,n.candidates[r].finishReason=i.finishReason,n.candidates[r].finishMessage=i.finishMessage,n.candidates[r].safetyRatings=i.safetyRatings,n.candidates[r].groundingMetadata=i.groundingMetadata;let o=i.urlContextMetadata;if(typeof o=="object"&&o!==null&&Object.keys(o).length>0&&(n.candidates[r].urlContextMetadata=o),i.content){if(!i.content.parts)continue;n.candidates[r].content||(n.candidates[r].content={role:i.content.role||"user",parts:[]});for(let a of i.content.parts){if("text"in a&&a.text==="")continue;if(Object.keys(a).length===0)throw new d(u.INVALID_CONTENT,"Part should have at least one property, but there are none. This is likely caused by a malformed response from the backend.");let c=P({...a});Object.keys(c).length>0&&n.candidates[r].content.parts.push(c)}}}return n}var Rr=[u.FETCH_ERROR,u.ERROR,u.API_NOT_ENABLED];function at(){return new d(u.API_NOT_ENABLED,"Local LanguageModel API not available in this environment.")}async function Rn(e,t,n,s,i){let r=async()=>({response:await s(),inferenceSource:st.ON_DEVICE}),o=async()=>({response:await i(),inferenceSource:st.IN_CLOUD}),a=async()=>n?n.isAvailable(e):!1;switch(t){case void 0:case N.ONLY_IN_CLOUD:return o();case N.ONLY_ON_DEVICE:{let c=n?await n.getOnDeviceStatus(e,{waitForDownload:!0}):"unavailable";switch(c){case"available":case"request-not-supported":return r();case"not-initialized":throw new d(u.DEVICE_MODEL_NOT_INITIALIZED,"The on-device model has not been downloaded. Call initializeDeviceModel() after a user interaction to start the download before making on-device requests.");case"unavailable":throw at();case"download-in-progress":throw new d(u.ERROR,"On-device model download is still in progress.");default:{let l=c;throw new d(u.ERROR,`Unexpected on-device status: ${l}`)}}}case N.PREFER_ON_DEVICE:return await a()?r():o();case N.PREFER_IN_CLOUD:try{return await o()}catch(c){if(c instanceof d&&Rr.includes(c.code)&&await a())return r();throw c}default:throw new d(u.ERROR,`Unexpected inference mode: ${t}`)}}async function Or(e,t,n,s){return n=Sn(n),e.backend.backendType===x.GOOGLE_AI&&(n=Cn(n)),dt({task:"streamGenerateContent",model:t,apiSettings:e,stream:!0,singleRequestOptions:s},JSON.stringify(n))}async function On(e,t,n,s,i){let r=await Rn(n,e.inferenceMode,s,()=>s.generateContentStream(n),()=>Or(e,t,n,i));return _r(r.response,e,r.inferenceSource)}async function vr(e,t,n,s){return n=Sn(n),e.backend.backendType===x.GOOGLE_AI&&(n=Cn(n)),dt({model:t,task:"generateContent",apiSettings:e,stream:!1,singleRequestOptions:s},JSON.stringify(n))}async function vn(e,t,n,s,i){let r=await Rn(n,e.inferenceMode,s,()=>s.generateContent(n),()=>vr(e,t,n,i)),o=await kr(r.response,e);return{response:_e(o,r.inferenceSource)}}async function kr(e,t){let n=await e.json();return t.backend.backendType===x.GOOGLE_AI?mt(n):n}var En="SILENT_ERROR",wn=10,ct=class{constructor(t,n,s){this.params=n,this.requestOptions=s,this._history=[],this._sendPromise=Promise.resolve(),this._apiSettings=t}async getHistory(){return await this._sendPromise,U(this._history).map(t=>({...t,parts:t.parts?t.parts.map(P):[]}))}async _sendMessage(t,n){let s={};await this._sendPromise;let i=[];return this._sendPromise=this._sendPromise.then(async()=>{let r,o=0,a=this.requestOptions?.maxSequentialFunctionCalls??wn;do{let c;if(r){o++;let p=await this._callFunctionsAsNeeded(r);c=oe(p)}else c=oe(t);let l=this._formatRequest(c,[...i]);i.push(c);let f=await this._callGenerateContent(l,n);if(f)if(s=f,r=this._getCallableFunctionCalls(f.response),f.response.candidates&&f.response.candidates.length>0){let p={parts:f.response.candidates?.[0].content.parts||[],role:f.response.candidates?.[0].content.role||"model"};i.push(U(p))}else{let p=W(f.response);p&&E.warn(`sendMessage() was unsuccessful. ${p}. Inspect response object for details.`)}else r=void 0}while(r&&o<a);r&&o>=a&&E.warn(`Automatic function calling exceeded the limit of ${a} function calls. Returning last model response.`)}),await this._sendPromise,this._history=this._history.concat(i),s}async _sendMessageStream(t,n){await this._sendPromise;let s=[],r=(async()=>{let o,a=0,c=this.requestOptions?.maxSequentialFunctionCalls??wn,l;do{let f;if(o){a++;let h=await this._callFunctionsAsNeeded(o);f=oe(h)}else f=oe(t);let p=this._formatRequest(f,[...s]);if(s.push(f),l=await this._callGenerateContentStream(p,n),o=this._getCallableFunctionCalls(l.firstValue),o&&l.firstValue&&l.firstValue.candidates&&l.firstValue.candidates.length>0){let h={...l.firstValue.candidates[0].content};h.role||(h.role="model"),s.push(h)}}while(o&&a<c);return o&&a>=c&&E.warn(`Automatic function calling exceeded the limit of ${c} function calls. Returning last model response.`),{stream:l.stream,response:l.response}})();return this._sendPromise=this._sendPromise.then(async()=>r).catch(o=>{throw new Error(En)}).then(o=>o.response).then(o=>{if(o.candidates&&o.candidates.length>0){this._history=this._history.concat(s);let a={...o.candidates[0].content};a.role||(a.role="model"),this._history.push(U(a))}else{let a=W(o);a&&E.warn(`sendMessageStream() was unsuccessful. ${a}. Inspect response object for details.`)}}).catch(o=>{o.message!==En&&o.name!=="AbortError"&&E.error(o)}),r}_getCallableFunctionCalls(t){let n=this.params?.tools?.find(i=>i.functionDeclarations);if(!n?.functionDeclarations)return;let s=An(t);if(s){for(let i of s)if(!n.functionDeclarations?.some(o=>o.name===i.name&&typeof o.functionReference=="function"))return;return s}}async _callFunctionsAsNeeded(t){let n=[],s=[],i=this.params?.tools?.find(r=>r.functionDeclarations);if(i&&i.functionDeclarations){for(let o of t){let a=i.functionDeclarations.find(c=>c.name===o.name);if(a?.functionReference){let c=Promise.resolve(a.functionReference(o.args)).catch(l=>{let f=new d(u.ERROR,`Error in user-defined function "${a.name}": ${l.message}`);throw f.stack=l.stack,f});n.push({name:o.name,id:o.id,results:c}),s.push(c)}}await Promise.all(s);let r=[];for(let{name:o,id:a,results:c}of n){let l={name:o,response:await c};a&&(l.id=a),r.push({type:"functionResponse",functionResponse:l})}return r}else throw new d(u.REQUEST_ERROR,'No function declarations were provided in "tools".')}};var Dr=["text","inlineData","functionCall","functionResponse","thought","thoughtSignature"],Nr={user:["text","inlineData","functionResponse"],function:["functionResponse"],model:["text","functionCall","thought","thoughtSignature"],system:["text"]},bn={user:["model"],function:["model"],model:["user","function"],system:[]};function Pr(e){let t=null;for(let n of e){let{role:s,parts:i}=n;if(!t&&s!=="user")throw new d(u.INVALID_CONTENT,`First Content should be with role 'user', got ${s}`);if(!pn.includes(s))throw new d(u.INVALID_CONTENT,`Each item should include role field. Got ${s} but valid roles are: ${JSON.stringify(pn)}`);if(!Array.isArray(i))throw new d(u.INVALID_CONTENT,"Content should have 'parts' property with an array of Parts");if(i.length===0)throw new d(u.INVALID_CONTENT,"Each Content should have at least one part");let r={text:0,inlineData:0,functionCall:0,functionResponse:0,thought:0,thoughtSignature:0,fileData:0,executableCode:0,codeExecutionResult:0};for(let a of i){if(a.type)r[a.type]+=1;else for(let c of["text","inlineData","functionCall","functionResponse","fileData","executableCode","codeExecutionResult"])c in a&&(r[c]+=1);"thought"in a&&a.thought&&(r.thought+=1),"thoughtSignature"in a&&a.thoughtSignature&&(r.thoughtSignature+=1)}let o=Nr[s];for(let a of Dr)if(!o.includes(a)&&r[a]>0)throw new d(u.INVALID_CONTENT,`Content with role '${s}' can't contain '${a}' part`);if(t&&!bn[s].includes(t.role))throw new d(u.INVALID_CONTENT,`Content with role '${s}' can't follow '${t.role}'. Valid previous roles: ${JSON.stringify(bn)}`);t=n}}var lt=class extends ct{constructor(t,n,s,i,r){super(t,i,r),this.model=n,this.chromeAdapter=s,this.params=i,this.requestOptions=r,i?.history&&(Pr(i.history),this._history=U(i.history)),this.params?.systemInstruction!=null&&(this.params={...this.params,systemInstruction:ft(this.params.systemInstruction)})}_formatRequest(t,n){return{safetySettings:this.params?.safetySettings,generationConfig:this.params?.generationConfig,tools:this.params?.tools,toolConfig:this.params?.toolConfig,systemInstruction:this.params?.systemInstruction,contents:[...this._history,...n,t]}}_callGenerateContent(t,n){return vn(this._apiSettings,this.model,t,this.chromeAdapter,{...this.requestOptions,...n})}_callGenerateContentStream(t,n){return On(this._apiSettings,this.model,t,this.chromeAdapter,{...this.requestOptions,...n})}async sendMessage(t,n){return this._sendMessage(t,n)}async sendMessageStream(t,n){return this._sendMessageStream(t,n)}};async function Lr(e,t,n,s){n=Er(n);let i="";if(e.backend.backendType===x.GOOGLE_AI){let o=wr(n,t);i=JSON.stringify(o)}else i=JSON.stringify(n);return(await dt({model:t,task:"countTokens",apiSettings:e,stream:!1,singleRequestOptions:s},i)).json()}async function Mr(e,t,n,s){if(e.inferenceMode===N.ONLY_ON_DEVICE)throw new d(u.UNSUPPORTED,"countTokens() is not supported for on-device models.");return Lr(e,t,n,s)}var ut=class extends rt{constructor(t,n,s,i){super(t,n.model),this.chromeAdapter=i,this.generationConfig=n.generationConfig||{},xr(this.generationConfig),this.safetySettings=n.safetySettings||[],this.tools=n.tools,this.toolConfig=n.toolConfig,this.systemInstruction=ft(n.systemInstruction),this.requestOptions=s||{},i&&(this._apiSettings.inferenceMode=i.mode)}async initializeDeviceModel(t){let n=this._apiSettings.inferenceMode;if(!n||n===N.ONLY_IN_CLOUD)return;if(!this.chromeAdapter){if(n===N.ONLY_ON_DEVICE)throw at();return}if(await this.chromeAdapter.downloadIfAvailable(t)===V.UNAVAILABLE){let i=at();if(n===N.ONLY_ON_DEVICE)throw i;E.debug(i.message)}await this.chromeAdapter.downloadPromise}async generateContent(t,n){let s=tt(t);return vn(this._apiSettings,this.model,{generationConfig:this.generationConfig,safetySettings:this.safetySettings,tools:this.tools,toolConfig:this.toolConfig,systemInstruction:this.systemInstruction,...s},this.chromeAdapter,{...this.requestOptions,...n})}async generateContentStream(t,n){let s=tt(t),{stream:i,response:r}=await On(this._apiSettings,this.model,{generationConfig:this.generationConfig,safetySettings:this.safetySettings,tools:this.tools,toolConfig:this.toolConfig,systemInstruction:this.systemInstruction,...s},this.chromeAdapter,{...this.requestOptions,...n});return{stream:i,response:r}}startChat(t){return new lt(this._apiSettings,this.model,this.chromeAdapter,{tools:this.tools,toolConfig:this.toolConfig,systemInstruction:this.systemInstruction,generationConfig:this.generationConfig,safetySettings:this.safetySettings,...t},this.requestOptions)}async countTokens(t,n){let s=tt(t);return Mr(this._apiSettings,this.model,s,{...this.requestOptions,...n})}};function xr(e){if(e.thinkingConfig?.thinkingBudget!=null&&e.thinkingConfig?.thinkingLevel)throw new d(u.UNSUPPORTED,"Cannot set both thinkingBudget and thinkingLevel in a config.");if(e.responseSchema!=null&&e.responseJsonSchema!=null)throw new d(u.UNSUPPORTED,"Cannot set both responseSchema and responseJsonSchema in a config.");if((e.responseSchema!=null||e.responseJsonSchema!=null)&&e.responseMimeType!=="application/json"&&e.responseMimeType!=="text/x.enum")throw new d(u.UNSUPPORTED,'responseMimeType must be set to "application/json" or "text/x.enum" if responseSchema or responseJsonSchema are set.')}var Fr="audio-processor",pc=`
  class AudioProcessor extends AudioWorkletProcessor {
    constructor(options) {
      super();
      this.targetSampleRate = options.processorOptions.targetSampleRate;
      // 'sampleRate' is a global variable available inside the AudioWorkletGlobalScope,
      // representing the native sample rate of the AudioContext.
      this.inputSampleRate = sampleRate;
    }

    /**
     * This method is called by the browser's audio engine for each block of audio data.
     * Input is a single input, with a single channel (input[0][0]).
     */
    process(inputs) {
      const input = inputs[0];
      if (input && input.length > 0 && input[0].length > 0) {
        const pcmData = input[0]; // Float32Array of raw audio samples.
        
        // Simple linear interpolation for resampling.
        const resampled = new Float32Array(Math.round(pcmData.length * this.targetSampleRate / this.inputSampleRate));
        const ratio = pcmData.length / resampled.length;
        for (let i = 0; i < resampled.length; i++) {
          resampled[i] = pcmData[Math.floor(i * ratio)];
        }

        // Convert Float32 (-1, 1) samples to Int16 (-32768, 32767)
        const resampledInt16 = new Int16Array(resampled.length);
        for (let i = 0; i < resampled.length; i++) {
          const sample = Math.max(-1, Math.min(1, resampled[i]));
          if (sample < 0) {
            resampledInt16[i] = sample * 32768;
          } else {
            resampledInt16[i] = sample * 32767;
          }
        }
        
        this.port.postMessage(resampledInt16);
      }
      // Return true to keep the processor alive and processing the next audio block.
      return true;
    }
  }

  // Register the processor with a name that can be used to instantiate it from the main thread.
  registerProcessor('${Fr}', AudioProcessor);
`;function $r(e=G(),t){e=H(e);let n=D(e,Q),s=t?.backend??new Z,i=ir(s),r=n.getImmediate({identifier:i}),o=r.options;if(o){let a=t?.useLimitedUseAppCheckTokens,c=!!o.useLimitedUseAppCheckTokens;if(a!=null&&!!a!==c)throw new d(u.ALREADY_INITIALIZED,`getAI() has already been called for app "${e.name}" and this backend with useLimitedUseAppCheckTokens: ${c}. This option cannot be changed after the AI instance has been initialized. Pass the desired options to the first getAI() call for this app and backend, or omit useLimitedUseAppCheckTokens to reuse the existing instance.`);return r}return r.options={useLimitedUseAppCheckTokens:t?.useLimitedUseAppCheckTokens??!1},r}var Ur=["mode","onDeviceParams","inCloudParams"];function Br(e,t,n){let s=t,i;if(s.mode){for(let a of Object.keys(t))Ur.includes(a)||E.warn(`When a hybrid inference mode is specified (mode is currently set to ${s.mode}), "${a}" cannot be configured at the top level. Configuration for in-cloud and on-device must be done separately in inCloudParams and onDeviceParams. Configuration values set outside of inCloudParams and onDeviceParams will be ignored.`);i=s.inCloudParams||{model:sr}}else i=t;if(!i.model)throw new d(u.NO_MODEL,"Must provide a model name. Example: getGenerativeModel({ model: 'my-model-name' })");let r=e.chromeAdapterFactory?.(s.mode,typeof window>"u"?void 0:window,s.onDeviceParams),o=new ut(e,i,n,r);return o._apiSettings.inferenceMode=s.mode,o}function Hr(){A(new g(Q,ar,"PUBLIC").setMultipleInstances(!0)),b(fn,nt),b(fn,nt,"esm2020")}Hr();var Et=new Map,Ln={activated:!1,tokenObservers:[]},Gr={initialized:!1,enabled:!1};function w(e){return Et.get(e)||{...Ln}}function Vr(e,t){return Et.set(e,t),Et.get(e)}function Te(){return Gr}var jr="https://content-firebaseappcheck.googleapis.com/v1";var Wr="exchangeDebugToken",kn={RETRIAL_MIN_WAIT:30*1e3,RETRIAL_MAX_WAIT:960*1e3},Mn=60*1e3,Ac=1440*60*1e3;var wt=class{constructor(t,n,s,i,r){if(this.operation=t,this.retryPolicy=n,this.getWaitDuration=s,this.lowerBound=i,this.upperBound=r,this.generation=0,this.running=!1,this.timeoutId=null,this.dueAt=null,this.nextErrorWaitInterval=i,i>r)throw new Error("Proactive refresh lower bound greater than upper bound!")}start(){this.stop(),this.nextErrorWaitInterval=this.lowerBound,this.running=!0,this.schedule(!0,this.generation)}stop(){this.running=!1,this.generation++,this.timeoutId!==null&&(clearTimeout(this.timeoutId),this.timeoutId=null),this.dueAt=null}isRunning(){return this.running}reschedule(){!this.running||this.timeoutId===null||(clearTimeout(this.timeoutId),this.timeoutId=null,this.dueAt=null,this.schedule(!0,this.generation))}syncTimer(t){if(!this.running||this.timeoutId===null||this.dueAt===null)return;t!==void 0&&t>this.dueAt&&(this.dueAt=t),clearTimeout(this.timeoutId);let n=this.dueAt-Date.now();if(n<=0){this.timeoutId=null,this.dueAt=null,this.run(this.generation);return}let s=this.generation;this.timeoutId=setTimeout(()=>{this.timeoutId=null,this.dueAt=null,this.run(s)},n)}isCurrentRun(t){return this.running&&t===this.generation}schedule(t,n){if(!this.isCurrentRun(n))return;let s=this.getNextRun(t);this.isCurrentRun(n)&&(this.dueAt=Date.now()+s,this.timeoutId=setTimeout(()=>{this.timeoutId=null,this.dueAt=null,this.run(n)},s))}async run(t){if(this.isCurrentRun(t))try{await this.operation(()=>this.isCurrentRun(t)),this.schedule(!0,t)}catch(n){if(!this.isCurrentRun(t))return;this.retryPolicy(n)?this.schedule(!1,t):t===this.generation&&this.stop()}}getNextRun(t){if(t)return this.nextErrorWaitInterval=this.lowerBound,this.getWaitDuration();{let n=this.nextErrorWaitInterval;return this.nextErrorWaitInterval*=2,this.nextErrorWaitInterval>this.upperBound&&(this.nextErrorWaitInterval=this.upperBound),Math.max(n,this.getWaitDuration(n))}}};var qr={"already-initialized":"You have already called initializeAppCheck() for FirebaseApp {$appName} with different options. To avoid this error, call initializeAppCheck() with the same options as when it was originally called. This will return the already initialized instance.","use-before-activation":"App Check is being used before initializeAppCheck() is called for FirebaseApp {$appName}. Call initializeAppCheck() before instantiating other Firebase services.","fetch-network-error":"Fetch failed to connect to a network. Check Internet connection. Original error: {$originalErrorMessage}.","fetch-parse-error":"Fetch client could not parse response. Original error: {$originalErrorMessage}.","fetch-status-error":"Fetch server returned an HTTP error status. HTTP status: {$httpStatus}.","storage-open":"Error thrown when opening storage. Original error: {$originalErrorMessage}.","storage-get":"Error thrown when reading from storage. Original error: {$originalErrorMessage}.","storage-set":"Error thrown when writing to storage. Original error: {$originalErrorMessage}.","recaptcha-error":"ReCAPTCHA error.","initial-throttle":"{$httpStatus} error. Attempts allowed again after {$time}",throttled:"Requests throttled due to previous {$httpStatus} error. Attempts allowed again after {$time}","exchange-timeout":"Timed out after {$timeoutMillis} ms waiting for an App Check token.","app-deleted":"This App Check instance was deleted with deleteApp()."},S=new R("appCheck","AppCheck",qr);function xn(e){if(!w(e).activated)throw S.create("use-before-activation",{appName:e.name})}function Fn(){return S.create("exchange-timeout",{timeoutMillis:Mn})}function zr(e){if(e?.aborted)throw Fn()}function Se(){return{document:typeof document<"u"?document:void 0,navigator:typeof navigator<"u"?navigator:void 0,window:typeof window<"u"?window:void 0,self:typeof self<"u"?self:void 0,location:typeof location<"u"?location:void 0,isBrowserExtension:ne()}}function Kr(e){let t=e.location?.protocol;return t==="http:"||t==="https:"||!!e.isBrowserExtension||!!e.navigator&&"connection"in e.navigator}function _t(e=Se()){return e.document?.visibilityState==="hidden"}function ae(e=Se()){return e.navigator?.onLine===!1&&Kr(e)}function Dn(e=Se()){return _t(e)||ae(e)}function Yr(e){if(e.window&&typeof e.window.addEventListener=="function"&&typeof e.window.removeEventListener=="function")return e.window;if(e.self&&typeof e.self.addEventListener=="function"&&typeof e.self.removeEventListener=="function")return e.self}function Jr(e,t=Se()){let n=[];if(t.document&&typeof t.document.addEventListener=="function"&&typeof t.document.removeEventListener=="function"){let i=t.document;i.addEventListener("visibilitychange",e),n.push(()=>{i.removeEventListener("visibilitychange",e)})}let s=Yr(t);return s&&(s.addEventListener("online",e),s.addEventListener("offline",e),n.push(()=>{s.removeEventListener("online",e),s.removeEventListener("offline",e)})),()=>{for(let i of n)i()}}async function $n({url:e,body:t},n,s){let i={"Content-Type":"application/json"},r=n.getImmediate({optional:!0});if(r){let h=await r.getHeartbeatsHeader();h&&(i["X-Firebase-Client"]=h)}let o={method:"POST",body:JSON.stringify(t),headers:i,signal:s};zr(s);let a;try{a=await fetch(e,o)}catch(h){throw S.create("fetch-network-error",{originalErrorMessage:h?.message})}if(a.status!==200)throw S.create("fetch-status-error",{httpStatus:a.status});let c;try{c=await a.json()}catch(h){throw S.create("fetch-parse-error",{originalErrorMessage:h?.message})}let l=c.ttl.match(/^([\d.]+)(s)$/);if(!l||!l[2]||isNaN(Number(l[1])))throw S.create("fetch-parse-error",{originalErrorMessage:`ttl field (timeToLive) is not in standard Protobuf Duration format: ${c.ttl}`});let f=Number(l[1])*1e3,p=Date.now();return{token:c.token,expireTimeMillis:p+f,issuedAtTimeMillis:p}}function Un(e,t){let{projectId:n,appId:s,apiKey:i}=e.options;return{url:`${jr}/projects/${n}/apps/${s}:${Wr}?key=${i}`,body:{debug_token:t}}}var Xr="firebase-app-check-database",Qr=1,ce="firebase-app-check-store",Bn="debug-token",Ae=null;function Hn(){return Ae||(Ae=new Promise((e,t)=>{try{let n=indexedDB.open(Xr,Qr);n.onsuccess=s=>{e(s.target.result)},n.onerror=s=>{t(S.create("storage-open",{originalErrorMessage:s.target.error?.message}))},n.onupgradeneeded=s=>{let i=s.target.result;s.oldVersion===0&&i.createObjectStore(ce,{keyPath:"compositeKey"})}}catch(n){t(S.create("storage-open",{originalErrorMessage:n?.message}))}}),Ae)}function Zr(e){return Vn(jn(e))}function eo(e,t){return Gn(jn(e),t)}function to(e){return Gn(Bn,e)}function no(){return Vn(Bn)}async function Gn(e,t){let s=(await Hn()).transaction(ce,"readwrite"),r=s.objectStore(ce).put({compositeKey:e,value:t});return new Promise((o,a)=>{r.onsuccess=l=>{o()};let c=l=>{a(S.create("storage-set",{originalErrorMessage:l.target.error?.message}))};s.onerror=c,s.onabort=c})}async function Vn(e){let n=(await Hn()).transaction(ce,"readonly"),i=n.objectStore(ce).get(e);return new Promise((r,o)=>{i.onsuccess=c=>{let l=c.target.result;r(l?l.value:void 0)};let a=c=>{o(S.create("storage-get",{originalErrorMessage:c.target.error?.message}))};n.onerror=a,n.onabort=a})}function jn(e){return`${e.options.appId}-${e.name}`}var z=new O("@firebase/app-check");async function At(e){if(B()){let t;try{t=await Zr(e)}catch(n){z.warn(`Failed to read token from IndexedDB. Error: ${n}`)}return t}}function so(e,t){return B()?eo(e,t).catch(n=>{z.warn(`Failed to write token to IndexedDB. Error: ${n}`)}):Promise.resolve()}async function io(e){let t;try{t=await no()}catch{}if(t)return t;{let n=crypto.randomUUID(),s=`To use this token for app debugging, register it with your project.

Firebase App Check debug token: ${n}

`,i=e?.options.appId,r=e?.options.projectId;return r&&i?s+=`You can do so in the Firebase Console:
https://console.firebase.google.com/project/${r}/appcheck/apps?selectedAppId=${i}

Or using the Firebase CLI:
firebase appcheck:debugtokens:create ${n} --project ${r} --app ${i}

`:s+=`You will need to add it to your app's App Check settings in the Firebase Console for it to work.

`,s+=`Note: To keep your project secure, please revoke and delete this token using the
Firebase Console or the CLI (\`firebase appcheck:debugtokens:delete\`) when you finish debugging.

Warning: This debug token is a secret and should not be shared or uploaded to source code.

Debug Token Guide: https://firebase.google.com/docs/app-check/web/debug-provider
Firebase CLI install instructions: https://firebase.google.com/docs/cli
`,console.log(s),to(n).catch(o=>z.warn(`Failed to persist debug token to IndexedDB. Error: ${o}`)),n}}function It(){return Te().enabled}async function Tt(){let e=Te();if(e.enabled&&e.token)return e.token.promise;throw Error(`
            Can't get debug token in production mode.
        `)}function ro(e){let t=te(),n=Te();if(n.initialized=!0,typeof t.FIREBASE_APPCHECK_DEBUG_TOKEN!="string"&&t.FIREBASE_APPCHECK_DEBUG_TOKEN!==!0)return;n.enabled=!0;let s=new $;n.token=s,typeof t.FIREBASE_APPCHECK_DEBUG_TOKEN=="string"?s.resolve(t.FIREBASE_APPCHECK_DEBUG_TOKEN):s.resolve(io(e))}var oo={error:"UNKNOWN_ERROR"};function ao(e){return ue.encodeString(JSON.stringify(e),!1)}function Ce(e,t,{fromExchange:n}){let s=w(e);s.deleted||(s.token=t,s.wasLastFailureWhenHiddenOrOffline=!1,n&&(s.allowRequestsAfter=void 0),Jn(e,{token:t.token}),s.tokenRefresher?.reschedule())}function Wn(e){if(e instanceof _&&(e.code==="appCheck/throttled"||e.code==="appCheck/initial-throttle")){let t=e.customData?.allowRequestsAfter;return{httpStatus:Number(e.customData?.httpStatus),allowRequestsAfter:typeof t=="number"?t:void 0}}}function qn(e){let t=Wn(e);return t!==void 0&&(t.httpStatus===403||t.httpStatus===404)}function co(e,t){let{token:n}=w(e);Jn(e,n&&T(n)?{token:n.token,internalError:t}:q(t))}function F(){return S.create("app-deleted")}function Nn(e,t){let{app:n}=e,s=w(n),i=Dn(),r=new $,o=new AbortController,a=()=>{clearTimeout(c),s.inFlightExchange===f&&(s.inFlightExchange=void 0)},c=setTimeout(()=>{a(),r.reject(Fn()),o.abort()},Mn),l=()=>{a(),r.reject(F()),o.abort()},f={promise:r.promise.catch(p=>{if(a(),!s.deleted){let h=Wn(p);h?.allowRequestsAfter!==void 0&&(s.allowRequestsAfter=h.allowRequestsAfter);let L=qn(p);co(n,p),s.deleted||((f.onlineDuringExchange||i&&!Dn())&&!L&&!ae()&&s.tokenRefresher?.isRunning()?(s.wasLastFailureWhenHiddenOrOffline=!1,s.tokenRefresher.start()):h?.allowRequestsAfter!==void 0&&s.tokenRefresher?.syncTimer(h.allowRequestsAfter+1))}throw p}).finally(a),cancel:l};return s.inFlightExchange=f,(async()=>{try{let p=await t(o.signal);if(o.signal.aborted||s.deleted)return;a();let h=so(n,p);if(Ce(n,p,{fromExchange:!0}),s.deleted){r.reject(F());return}let L=s.pendingWriteCancels??(s.pendingWriteCancels=new Set);L.add(l);try{await h}finally{L.delete(l)}if(o.signal.aborted||s.deleted){r.reject(F());return}r.resolve(p)}catch(p){r.reject(p)}})(),f.promise}async function zn(e,t=!1,n=!1){let s=e.app;xn(s);let i=w(s);if(i.deleted)return q(F());i.tokenRefresher&&Ie(e);let r=i.token,o;if(r&&!T(r)&&(i.token=void 0,r=void 0),!r&&!t){if(i.cachedTokenPromise)await i.cachedTokenPromise,r=i.token&&T(i.token)?i.token:void 0;else if(!i.inFlightExchange){let c=await At(s);if(i.deleted)return q(F());i.token&&T(i.token)?r=i.token:c&&T(c)&&(Ce(s,c,{fromExchange:!1}),r=c)}}if(i.deleted)return q(F());if(!t&&r&&T(r))return{token:r.token};try{let c=i.inFlightExchange?.promise;if(!c)if(It()){let l=await Tt();if(i.deleted)return q(F());c=i.inFlightExchange?.promise??Nn(e,f=>$n(Un(s,l),e.heartbeatServiceProvider,f))}else c=Nn(e,l=>i.provider.getToken(!1,l));r=await c}catch(c){c.code==="appCheck/throttled"||c.code==="appCheck/initial-throttle"?z.warn(c.message):n&&!i.deleted&&z.error(c),o=c}if(i.deleted)return q(F());if(!o&&r)return{token:r.token};let a=i.token&&T(i.token)?i.token:r;return a&&T(a)?{token:a.token,internalError:o}:q(o)}async function lo(e){let t=e.app;xn(t);let{provider:n,deleted:s}=w(t);if(s)throw F();if(It()){let i=await Tt(),r=Un(t,i);r.body.limited_use=!0;let{token:o}=await $n(r,e.heartbeatServiceProvider);return{token:o}}else{let{token:i}=await n.getToken(!0);return{token:i}}}function Kn(e,t,n,s){let{app:i}=e,r=w(i);if(r.deleted)return;let o={next:n,error:s,type:t};if(r.tokenObservers=[...r.tokenObservers,o],r.token&&T(r.token)){let a=r.token;Promise.resolve().then(()=>{r.deleted||!r.tokenObservers.includes(o)||(n({token:a.token}),Ie(e))}).catch(()=>{})}Promise.resolve(r.cachedTokenPromise).then(()=>Ie(e))}function Yn(e,t){let n=w(e),s=n.tokenObservers.filter(i=>i.next!==t);s.length===0&&n.tokenRefresher?.isRunning()&&n.tokenRefresher.stop(),n.tokenObservers=s}function uo(e){let t=w(e.app);t.deleted||t.eventListenersCleanup||(t.eventListenersCleanup=Jr(n=>{let s=w(e.app),i=n?.type==="online"?"online":n?.type==="visibilitychange"&&!_t()?"visible":void 0;i==="online"&&s.inFlightExchange&&(s.inFlightExchange.onlineDuringExchange=!0),s.tokenRefresher&&Ie(e,{trigger:i})}))}function Ie(e,{trigger:t}={}){let{app:n}=e,s=w(n);if(s.deleted)return;if(!(!!s.isTokenAutoRefreshEnabled&&s.tokenObservers.length>0)){s.tokenRefresher?.isRunning()&&s.tokenRefresher.stop();return}if(s.tokenRefresher||(s.tokenRefresher=ho(e)),ae()){s.tokenRefresher.isRunning()&&s.tokenRefresher.stop();return}s.tokenRefresher.isRunning()?t&&!s.inFlightExchange&&(t==="online"||s.wasLastFailureWhenHiddenOrOffline?(s.wasLastFailureWhenHiddenOrOffline=!1,s.tokenRefresher.start()):s.tokenRefresher.syncTimer()):(s.wasLastFailureWhenHiddenOrOffline=!1,s.tokenRefresher.start())}function fo(e){let t=w(e);if(t.deleted=!0,t.token=void 0,t.cachedTokenPromise=void 0,t.eventListenersCleanup?.(),t.eventListenersCleanup=void 0,t.tokenRefresher?.isRunning()&&t.tokenRefresher.stop(),t.tokenRefresher=void 0,t.inFlightExchange?.cancel(),t.pendingWriteCancels){for(let n of[...t.pendingWriteCancels])n();t.pendingWriteCancels.clear()}}function gt(e){let t=e.issuedAtTimeMillis+(e.expireTimeMillis-e.issuedAtTimeMillis)*.5+3e5,n=e.expireTimeMillis-300*1e3;return Math.min(t,n)}function ho(e){let{app:t}=e;return new wt(async n=>{let s=w(t),i=()=>s.deleted||!n()?!0:ae()?(s.tokenRefresher?.stop(),!0):!!(s.token&&T(s.token)&&gt(s.token)>Date.now());if(i())return;if(!s.inFlightExchange){if(s.cachedTokenPromise){if(await s.cachedTokenPromise,i())return}else{let a=s.token,c=await At(t);if(i())return;if(c&&T(c)){let l=gt(c)>Date.now();if((!s.token||!T(s.token)||l&&s.token===a&&c.expireTimeMillis>s.token.expireTimeMillis)&&(Ce(t,c,{fromExchange:!1}),l||i()))return}}if(s.allowRequestsAfter!==void 0&&Date.now()<=s.allowRequestsAfter)return}let r=await zn(e,!0);if(s.deleted||!n())return;let o=r.error??r.internalError;if(o)throw o},n=>{let s=w(t);return ae()?(s.wasLastFailureWhenHiddenOrOffline=!1,!1):(s.wasLastFailureWhenHiddenOrOffline=qn(n)?!1:_t(),!0)},n=>{let s=w(t),i=s.allowRequestsAfter!==void 0?Math.max(0,s.allowRequestsAfter+1-Date.now()):0;if(n!==void 0)return Math.max(n,i);let r=s.token?Math.max(0,gt(s.token)-Date.now()):0;return Math.max(i,r)},kn.RETRIAL_MIN_WAIT,kn.RETRIAL_MAX_WAIT)}function Jn(e,t){let n=w(e).tokenObservers;for(let s of n)try{if(s.type==="EXTERNAL"&&t.error!=null)s.error(t.error);else{if(s.type==="INTERNAL"&&(t.error!=null||t.internalError!=null))continue;s.next(t)}}catch{}}function T(e){return e.expireTimeMillis-Date.now()>0}function q(e){return{token:ao(oo),error:e}}var bt=class{constructor(t,n){this.app=t,this.heartbeatServiceProvider=n}_delete(){let{tokenObservers:t}=w(this.app);for(let n of t)Yn(this.app,n.next);return fo(this.app),Promise.resolve()}};function po(e,t){return new bt(e,t)}function mo(e){return{getToken:t=>zn(e,t),getLimitedUseToken:()=>lo(e),addTokenListener:t=>Kn(e,"INTERNAL",t),removeTokenListener:t=>Yn(e.app,t)}}var go="@firebase/app-check",Eo="0.14.0";var yt=class e{constructor(t){this._customProviderOptions=t}async getToken(t=!1){let n;t&&this._customProviderOptions.getLimitedUseToken?n=await this._customProviderOptions.getLimitedUseToken():(t&&z.debug("A limited-use token was requested, but this CustomProvider does not implement getLimitedUseToken, so getToken was invoked instead. The returned token may not be suitable for the requester's limited-use scenario. If you encounter errors, supply getLimitedUseToken when constructing CustomProvider to return a token suitable for limited-use consumption."),n=await this._customProviderOptions.getToken());let s=Wt(n.token),i=s!==null&&s<Date.now()&&s>0?s*1e3:Date.now();return{...n,issuedAtTimeMillis:i}}initialize(t){this._app=t}isEqual(t){return t instanceof e?this._customProviderOptions.getToken.toString()===t._customProviderOptions.getToken.toString()&&this._customProviderOptions.getLimitedUseToken?.toString()===t._customProviderOptions.getLimitedUseToken?.toString():!1}};function wo(e=G(),t){e=H(e);let n=D(e,"app-check");if(Te().initialized||ro(e),It()&&Tt().then(i=>{console.log(`Firebase App Check debug token: ${i}`)}),n.isInitialized()){let i=n.getImmediate(),r=n.getOptions();if(r&&!!r.isTokenAutoRefreshEnabled==!!t.isTokenAutoRefreshEnabled&&r.provider?.isEqual(t.provider))return i;throw S.create("already-initialized",{appName:e.name})}bo(e,t.provider,t.isTokenAutoRefreshEnabled);let s=n.initialize({options:t});return uo(s),w(e).isTokenAutoRefreshEnabled&&Kn(s,"INTERNAL",()=>{}),s}function bo(e,t,n=!1){let s=Vr(e,{...Ln});s.activated=!0,s.provider=t;let i=At(e).then(r=>(!s.deleted&&!s.token&&r&&T(r)&&Ce(e,r,{fromExchange:!1}),r)).finally(()=>{s.cachedTokenPromise===i&&(s.cachedTokenPromise=void 0)});s.cachedTokenPromise=i,s.isTokenAutoRefreshEnabled=n&&e.automaticDataCollectionEnabled,!e.automaticDataCollectionEnabled&&n&&z.warn("`isTokenAutoRefreshEnabled` is true but `automaticDataCollectionEnabled` was set to false during `initializeApp()`. This blocks automatic token refresh."),s.provider.initialize(e)}var yo="app-check",Pn="app-check-internal";function _o(){A(new g(yo,e=>{let t=e.getProvider("app").getImmediate(),n=e.getProvider("heartbeat");return po(t,n)},"PUBLIC").setInstantiationMode("EXPLICIT").setInstanceCreatedCallback((e,t,n)=>{e.getProvider(Pn).initialize()})),A(new g(Pn,e=>{let t=e.getProvider("app-check").getImmediate();return mo(t)},"PUBLIC").setInstantiationMode("EXPLICIT")),b(go,Eo)}_o();var Zn="@firebase/installations",Ot="0.6.25";var es=1e4,ts=`w:${Ot}`,ns="FIS_v2",Ao="https://firebaseinstallations.googleapis.com/v1",Io=3600*1e3,To="installations",So="Installations";var Co={"missing-app-config-values":'Missing App configuration value: "{$valueName}"',"not-registered":"Firebase Installation is not registered.","installation-not-found":"Firebase Installation not found.","request-failed":'{$requestName} request failed with error "{$serverCode} {$serverStatus}: {$serverMessage}"',"app-offline":"Could not process request. Application offline.","delete-pending-registration":"Can't delete installation while there is a pending registration request."},Y=new R(To,So,Co);function ss(e){return e instanceof _&&e.code.includes("request-failed")}function is({projectId:e}){return`${Ao}/projects/${e}/installations`}function rs(e){return{token:e.token,requestStatus:2,expiresIn:Oo(e.expiresIn),creationTime:Date.now()}}async function os(e,t){let s=(await t.json()).error;return Y.create("request-failed",{requestName:e,serverCode:s.code,serverMessage:s.message,serverStatus:s.status})}function as({apiKey:e}){return new Headers({"Content-Type":"application/json",Accept:"application/json","x-goog-api-key":e})}function Ro(e,{refreshToken:t}){let n=as(e);return n.append("Authorization",vo(t)),n}async function cs(e){let t=await e();return t.status>=500&&t.status<600?e():t}function Oo(e){return Number(e.replace("s","000"))}function vo(e){return`${ns} ${e}`}async function ko({appConfig:e,heartbeatServiceProvider:t},{fid:n}){let s=is(e),i=as(e),r=t.getImmediate({optional:!0});if(r){let l=await r.getHeartbeatsHeader();l&&i.append("x-firebase-client",l)}let o={fid:n,authVersion:ns,appId:e.appId,sdkVersion:ts},a={method:"POST",headers:i,body:JSON.stringify(o)},c=await cs(()=>fetch(s,a));if(c.ok){let l=await c.json();return{fid:l.fid||n,registrationStatus:2,refreshToken:l.refreshToken,authToken:rs(l.authToken)}}else throw await os("Create Installation",c)}function ls(e){return new Promise(t=>{setTimeout(t,e)})}function Do(e){return btoa(String.fromCharCode(...e)).replace(/\+/g,"-").replace(/\//g,"_")}var No=/^[cdef][\w-]{21}$/,Rt="";function Po(){try{let e=new Uint8Array(17);(self.crypto||self.msCrypto).getRandomValues(e),e[0]=112+e[0]%16;let n=Lo(e);return No.test(n)?n:Rt}catch{return Rt}}function Lo(e){return Do(e).substr(0,22)}function Oe(e){return`${e.appName}!${e.appId}`}var us=new Map;function ds(e,t){let n=Oe(e);fs(n,t),Mo(n,t)}function fs(e,t){let n=us.get(e);if(n)for(let s of n)s(t)}function Mo(e,t){let n=xo();n&&n.postMessage({key:e,fid:t}),Fo()}var K=null;function xo(){return!K&&"BroadcastChannel"in self&&(K=new BroadcastChannel("[Firebase] FID Change"),K.onmessage=e=>{fs(e.data.key,e.data.fid)}),K}function Fo(){us.size===0&&K&&(K.close(),K=null)}var $o="firebase-installations-database",Uo=1,J="firebase-installations-store",St=null;function vt(){return St||(St=pe($o,Uo,{upgrade:(e,t)=>{t===0&&e.createObjectStore(J)}})),St}async function Re(e,t){let n=Oe(e),i=(await vt()).transaction(J,"readwrite"),r=i.objectStore(J),o=await r.get(n);return await r.put(t,n),await i.done,(!o||o.fid!==t.fid)&&ds(e,t.fid),t}async function hs(e){let t=Oe(e),s=(await vt()).transaction(J,"readwrite");await s.objectStore(J).delete(t),await s.done}async function ve(e,t){let n=Oe(e),i=(await vt()).transaction(J,"readwrite"),r=i.objectStore(J),o=await r.get(n),a=t(o);return a===void 0?await r.delete(n):await r.put(a,n),await i.done,a&&(!o||o.fid!==a.fid)&&ds(e,a.fid),a}async function kt(e){let t,n=await ve(e.appConfig,s=>{let i=Bo(s),r=Ho(e,i);return t=r.registrationPromise,r.installationEntry});return n.fid===Rt?{installationEntry:await t}:{installationEntry:n,registrationPromise:t}}function Bo(e){let t=e||{fid:Po(),registrationStatus:0};return ps(t)}function Ho(e,t){if(t.registrationStatus===0){if(!navigator.onLine){let i=Promise.reject(Y.create("app-offline"));return{installationEntry:t,registrationPromise:i}}let n={fid:t.fid,registrationStatus:1,registrationTime:Date.now()},s=Go(e,n);return{installationEntry:n,registrationPromise:s}}else return t.registrationStatus===1?{installationEntry:t,registrationPromise:Vo(e)}:{installationEntry:t}}async function Go(e,t){try{let n=await ko(e,t);return Re(e.appConfig,n)}catch(n){throw ss(n)&&n.customData.serverCode===409?await hs(e.appConfig):await Re(e.appConfig,{fid:t.fid,registrationStatus:0}),n}}async function Vo(e){let t=await Xn(e.appConfig);for(;t.registrationStatus===1;)await ls(100),t=await Xn(e.appConfig);if(t.registrationStatus===0){let{installationEntry:n,registrationPromise:s}=await kt(e);return s||n}return t}function Xn(e){return ve(e,t=>{if(!t)throw Y.create("installation-not-found");return ps(t)})}function ps(e){return jo(e)?{fid:e.fid,registrationStatus:0}:e}function jo(e){return e.registrationStatus===1&&e.registrationTime+es<Date.now()}async function Wo({appConfig:e,heartbeatServiceProvider:t},n){let s=qo(e,n),i=Ro(e,n),r=t.getImmediate({optional:!0});if(r){let l=await r.getHeartbeatsHeader();l&&i.append("x-firebase-client",l)}let o={installation:{sdkVersion:ts,appId:e.appId}},a={method:"POST",headers:i,body:JSON.stringify(o)},c=await cs(()=>fetch(s,a));if(c.ok){let l=await c.json();return rs(l)}else throw await os("Generate Auth Token",c)}function qo(e,{fid:t}){return`${is(e)}/${t}/authTokens:generate`}async function Dt(e,t=!1){let n,s=await ve(e.appConfig,r=>{if(!ms(r))throw Y.create("not-registered");let o=r.authToken;if(!t&&Yo(o))return r;if(o.requestStatus===1)return n=zo(e,t),r;{if(!navigator.onLine)throw Y.create("app-offline");let a=Xo(r);return n=Ko(e,a),a}});return n?await n:s.authToken}async function zo(e,t){let n=await Qn(e.appConfig);for(;n.authToken.requestStatus===1;)await ls(100),n=await Qn(e.appConfig);let s=n.authToken;return s.requestStatus===0?Dt(e,t):s}function Qn(e){return ve(e,t=>{if(!ms(t))throw Y.create("not-registered");let n=t.authToken;return Qo(n)?{...t,authToken:{requestStatus:0}}:t})}async function Ko(e,t){try{let n=await Wo(e,t),s={...t,authToken:n};return await Re(e.appConfig,s),n}catch(n){if(ss(n)&&(n.customData.serverCode===401||n.customData.serverCode===404))await hs(e.appConfig);else{let s={...t,authToken:{requestStatus:0}};await Re(e.appConfig,s)}throw n}}function ms(e){return e!==void 0&&e.registrationStatus===2}function Yo(e){return e.requestStatus===2&&!Jo(e)}function Jo(e){let t=Date.now();return t<e.creationTime||e.creationTime+e.expiresIn<t+Io}function Xo(e){let t={requestStatus:1,requestTime:Date.now()};return{...e,authToken:t}}function Qo(e){return e.requestStatus===1&&e.requestTime+es<Date.now()}async function Zo(e){let t=e,{installationEntry:n,registrationPromise:s}=await kt(t);return s?s.catch(console.error):Dt(t).catch(console.error),n.fid}async function ea(e,t=!1){let n=e;return await ta(n),(await Dt(n,t)).token}async function ta(e){let{registrationPromise:t}=await kt(e);t&&await t}function na(e){if(!e||!e.options)throw Ct("App Configuration");if(!e.name)throw Ct("App Name");let t=["projectId","apiKey","appId"];for(let n of t)if(!e.options[n])throw Ct(n);return{appName:e.name,projectId:e.options.projectId,apiKey:e.options.apiKey,appId:e.options.appId}}function Ct(e){return Y.create("missing-app-config-values",{valueName:e})}var gs="installations",sa="installations-internal",ia=e=>{let t=e.getProvider("app").getImmediate(),n=na(t),s=D(t,"heartbeat");return{app:t,appConfig:n,heartbeatServiceProvider:s,_delete:()=>Promise.resolve()}},ra=e=>{let t=e.getProvider("app").getImmediate(),n=D(t,gs).getImmediate();return{getId:()=>Zo(n),getToken:i=>ea(n,i)}};function oa(){A(new g(gs,ia,"PUBLIC")),A(new g(sa,ra,"PRIVATE"))}oa();b(Zn,Ot);b(Zn,Ot,"esm2020");var ke="analytics",aa="firebase_id",ca="origin",la=60*1e3,ua="https://firebase.googleapis.com/v1alpha/projects/-/apps/{app-id}/webConfig",Is="https://www.googletagmanager.com/gtag/js";var I=new O("@firebase/analytics");function Ts(e){return Promise.all(e.map(t=>t.catch(n=>n)))}function da(e,t){let n=document.createElement("script");Xe(n,`${Is}?l=${e}&id=${t}`),n.async=!0,document.head.appendChild(n)}function fa(e){let t=[];return Array.isArray(window[e])?t=window[e]:window[e]=t,t}async function ha(e,t,n,s,i,r){let o=s[i];try{if(o)await t[o];else{let c=(await Ts(n)).find(l=>l.measurementId===i);c&&await t[c.appId]}}catch(a){I.error(a)}e("config",i,r)}async function pa(e,t,n,s,i){try{let r=[];if(i&&i.send_to){let o=i.send_to;Array.isArray(o)||(o=[o]);let a=await Ts(n);for(let c of o){let l=a.find(p=>p.measurementId===c),f=l&&t[l.appId];if(f)r.push(f);else{r=[];break}}}r.length===0&&(r=Object.values(t)),await Promise.all(r),e("event",s,i||{})}catch(r){I.error(r)}}function ma(e,t,n,s){async function i(r,...o){try{if(r==="event"){let[a,c]=o;await pa(e,t,n,a,c)}else if(r==="config"){let[a,c]=o;await ha(e,t,n,s,a,c)}else if(r==="consent"){let[a,c]=o;e("consent",a,c)}else if(r==="get"){let[a,c,l]=o;e("get",a,c,l)}else if(r==="set"){let[a]=o;e("set",a)}else e(r,...o)}catch(a){I.error(a)}}return i}function ga(e,t,n,s,i){let r=function(...o){window[s].push(arguments)};return window[i]&&typeof window[i]=="function"&&(r=window[i]),window[i]=ma(r,e,t,n),{gtagCore:r,wrappedGtag:window[i]}}function Ea(e){let t=window.document.getElementsByTagName("script");for(let n of Object.values(t))if(n.src&&n.src.includes(Is)&&n.src.includes(e))return n;return null}var wa={"already-exists":"A Firebase Analytics instance with the appId {$id}  already exists. Only one Firebase Analytics instance can be created for each appId.","already-initialized":"initializeAnalytics() cannot be called again with different options than those it was initially called with. It can be called again with the same options to return the existing instance, or getAnalytics() can be used to get a reference to the already-initialized instance.","already-initialized-settings":"Firebase Analytics has already been initialized.settings() must be called before initializing any Analytics instanceor it will have no effect.","interop-component-reg-failed":"Firebase Analytics Interop Component failed to instantiate: {$reason}","invalid-analytics-context":"Firebase Analytics is not supported in this environment. Wrap initialization of analytics in analytics.isSupported() to prevent initialization in unsupported environments. Details: {$errorInfo}","indexeddb-unavailable":"IndexedDB unavailable or restricted in this environment. Wrap initialization of analytics in analytics.isSupported() to prevent initialization in unsupported environments. Details: {$errorInfo}","fetch-throttle":"The config fetch request timed out while in an exponential backoff state. Unix timestamp in milliseconds when fetch request throttling ends: {$throttleEndTimeMillis}.","config-fetch-failed":"Dynamic config fetch failed: [{$httpStatus}] {$responseMessage}","no-api-key":'The "apiKey" field is empty in the local Firebase config. Firebase Analytics requires this field tocontain a valid API key.',"no-app-id":'The "appId" field is empty in the local Firebase config. Firebase Analytics requires this field tocontain a valid app ID.',"no-client-id":'The "client_id" field is empty.'},C=new R("analytics","Analytics",wa);var ba=30,ya=1e3,Pt=class{constructor(t={},n=ya){this.throttleMetadata=t,this.intervalMillis=n}getThrottleMetadata(t){return this.throttleMetadata[t]}setThrottleMetadata(t,n){this.throttleMetadata[t]=n}deleteThrottleMetadata(t){delete this.throttleMetadata[t]}},Ss=new Pt;function _a(e){return new Headers({Accept:"application/json","x-goog-api-key":e})}async function Aa(e){let{appId:t,apiKey:n}=e,s={method:"GET",headers:_a(n)},i=ua.replace("{app-id}",t),r=await fetch(i,s);if(r.status!==200&&r.status!==304){let o="";try{let a=await r.json();a.error?.message&&(o=a.error.message)}catch{}throw C.create("config-fetch-failed",{httpStatus:r.status,responseMessage:o})}return r.json()}async function Ia(e,t=Ss,n){let{appId:s,apiKey:i,measurementId:r}=e.options;if(!s)throw C.create("no-app-id");if(!i){if(r)return{measurementId:r,appId:s};throw C.create("no-api-key")}let o=t.getThrottleMetadata(s)||{backoffCount:0,throttleEndTimeMillis:Date.now()},a=new Lt;return setTimeout(async()=>{a.abort()},la),Cs({appId:s,apiKey:i,measurementId:r},o,a,t)}async function Cs(e,{throttleEndTimeMillis:t,backoffCount:n},s,i=Ss){let{appId:r,measurementId:o}=e;try{await Ta(s,t)}catch(a){if(o)return I.warn(`Timed out fetching this Firebase app's measurement ID from the server. Falling back to the measurement ID ${o} provided in the "measurementId" field in the local Firebase config. [${a?.message}]`),{appId:r,measurementId:o};throw a}try{let a=await Aa(e);return i.deleteThrottleMetadata(r),a}catch(a){let c=a;if(!Sa(c)){if(i.deleteThrottleMetadata(r),o)return I.warn(`Failed to fetch this Firebase app's measurement ID from the server. Falling back to the measurement ID ${o} provided in the "measurementId" field in the local Firebase config. [${c?.message}]`),{appId:r,measurementId:o};throw a}let l=Number(c?.customData?.httpStatus)===503?de(n,i.intervalMillis,ba):de(n,i.intervalMillis),f={throttleEndTimeMillis:Date.now()+l,backoffCount:n+1};return i.setThrottleMetadata(r,f),I.debug(`Calling attemptFetch again in ${l} millis`),Cs(e,f,s,i)}}function Ta(e,t){return new Promise((n,s)=>{let i=Math.max(t-Date.now(),0),r=setTimeout(n,i);e.addEventListener(()=>{clearTimeout(r),s(C.create("fetch-throttle",{throttleEndTimeMillis:t}))})})}function Sa(e){if(!(e instanceof _)||!e.customData)return!1;let t=Number(e.customData.httpStatus);return t===429||t===500||t===503||t===504}var Lt=class{constructor(){this.listeners=[]}addEventListener(t){this.listeners.push(t)}abort(){this.listeners.forEach(t=>t())}};var Mt;async function Ca(e,t,n,s,i){if(i&&i.global){e("event",n,s);return}else{let r=await t,o={...s,send_to:r};e("event",n,o)}}async function Ra(e,t,n,s){if(s&&s.global){let i={};for(let r of Object.keys(n))i[`user_properties.${r}`]=n[r];return e("set",i),Promise.resolve()}else{let i=await t;e("config",i,{update:!0,user_properties:n})}}var xt;function Oa(e){xt=e}function va(e){Mt=e}async function ka(){if(B())try{await se()}catch(e){return I.warn(C.create("indexeddb-unavailable",{errorInfo:e?.toString()}).message),!1}else return I.warn(C.create("indexeddb-unavailable",{errorInfo:"IndexedDB is not available in this environment."}).message),!1;return!0}async function Da(e,t,n,s,i,r,o){let a=Ia(e);a.then(h=>{n[h.measurementId]=h.appId,e.options.measurementId&&h.measurementId!==e.options.measurementId&&I.warn(`The measurement ID in the local Firebase config (${e.options.measurementId}) does not match the measurement ID fetched from the server (${h.measurementId}). To ensure analytics events are always sent to the correct Analytics property, update the measurement ID field in the local config or remove it from the local config.`)}).catch(h=>I.error(h)),t.push(a);let c=ka().then(h=>{if(h)return s.getId()}),[l,f]=await Promise.all([a,c]);Ea(r)||da(r,l.measurementId),xt&&(i("consent","default",xt),Oa(void 0)),i("js",new Date);let p=o?.config??{};return p[ca]="firebase",p.update=!0,f!=null&&(p[aa]=f),i("config",l.measurementId,p),Mt&&(i("set",Mt),va(void 0)),l.measurementId}var Ft=class{constructor(t){this.app=t}_delete(){return delete ee[this.app.options.appId],Promise.resolve()}},ee={},Es=[],ws={},Nt="dataLayer",Na="gtag",bs,$t,ys=!1;function Pa(){let e=[];if(ne()&&e.push("This is a browser extension environment."),Me()||e.push("Cookies are not available."),e.length>0){let t=e.map((s,i)=>`(${i+1}) ${s}`).join(" "),n=C.create("invalid-analytics-context",{errorInfo:t});I.warn(n.message)}}function La(e,t,n){Pa();let s=e.options.appId;if(!s)throw C.create("no-app-id");if(!e.options.apiKey)if(e.options.measurementId)I.warn(`The "apiKey" field is empty in the local Firebase config. This is needed to fetch the latest measurement ID for this Firebase app. Falling back to the measurement ID ${e.options.measurementId} provided in the "measurementId" field in the local Firebase config.`);else throw C.create("no-api-key");if(ee[s]!=null)throw C.create("already-exists",{id:s});if(!ys){fa(Nt);let{wrappedGtag:r,gtagCore:o}=ga(ee,Es,ws,Nt,Na);$t=r,bs=o,ys=!0}return ee[s]=Da(e,Es,ws,t,bs,Nt,n),new Ft(e)}function Ma(e=G()){e=H(e);let t=D(e,ke);return t.isInitialized()?t.getImmediate():xa(e)}function xa(e,t={}){let n=D(e,ke);if(n.isInitialized()){let i=n.getImmediate();if(X(t,n.getOptions()))return i;throw C.create("already-initialized")}return n.initialize({options:t})}async function Fa(){if(ne()||!Me()||!B())return!1;try{return await se()}catch{return!1}}function $a(e,t,n){e=H(e),Ra($t,ee[e.app.options.appId],t,n).catch(s=>I.error(s))}function Ua(e,t,n,s){e=H(e),Ca($t,ee[e.app.options.appId],t,n,s).catch(i=>I.error(i))}var _s="@firebase/analytics",As="0.10.27";function Ba(){A(new g(ke,(t,{options:n})=>{let s=t.getProvider("app").getImmediate(),i=t.getProvider("installations-internal").getImmediate();return La(s,i,n)},"PUBLIC")),A(new g("analytics-internal",e,"PRIVATE")),b(_s,As),b(_s,As,"esm2020");function e(t){try{let n=t.getProvider(ke).getImmediate();return{logEvent:(s,i,r)=>Ua(n,s,i,r),setUserProperties:(s,i)=>$a(n,s,i)}}catch(n){throw C.create("interop-component-reg-failed",{reason:n})}}}Ba();export{yt as CustomProvider,Z as GoogleAIBackend,Fa as analyticsSupported,$r as getAI,Ma as getAnalytics,G as getApp,Ui as getApps,Br as getGenerativeModel,an as initializeApp,wo as initializeAppCheck};
/*! Bundled license information:

@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/util/dist/index.esm.js:
@firebase/logger/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/util/dist/index.esm.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2022 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/util/dist/index.esm.js:
  (**
   * @license
   * Copyright 2017 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2021 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/util/dist/index.esm.js:
  (**
   * @license
   * Copyright 2022 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/util/dist/index.esm.js:
@firebase/installations/dist/esm/index.esm.js:
@firebase/analytics/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2020 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/util/dist/index.esm.js:
  (**
   * @license
   * Copyright 2021 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2025 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/util/dist/index.esm.js:
@firebase/ai/dist/esm/index.esm.js:
@firebase/ai/dist/esm/index.esm.js:
@firebase/ai/dist/esm/index.esm.js:
@firebase/ai/dist/esm/index.esm.js:
@firebase/ai/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2025 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/component/dist/esm/index.esm.js:
@firebase/app/dist/esm/index.esm.js:
@firebase/app/dist/esm/index.esm.js:
@firebase/app/dist/esm/index.esm.js:
@firebase/installations/dist/esm/index.esm.js:
@firebase/installations/dist/esm/index.esm.js:
@firebase/installations/dist/esm/index.esm.js:
@firebase/installations/dist/esm/index.esm.js:
@firebase/analytics/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/app/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2019 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2023 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/app/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2021 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2019 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2026 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

firebase/app/dist/esm/index.esm.js:
@firebase/app-check/dist/esm/index.esm.js:
@firebase/app-check/dist/esm/index.esm.js:
@firebase/app-check/dist/esm/index.esm.js:
@firebase/app-check/dist/esm/index.esm.js:
@firebase/app-check/dist/esm/index.esm.js:
@firebase/installations/dist/esm/index.esm.js:
@firebase/analytics/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2020 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/ai/dist/esm/index.esm.js:
@firebase/ai/dist/esm/index.esm.js:
@firebase/ai/dist/esm/index.esm.js:
@firebase/ai/dist/esm/index.esm.js:
@firebase/ai/dist/esm/index.esm.js:
@firebase/ai/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2024 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/ai/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2024 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2025 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/ai/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2025 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2024 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/ai/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2026 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2024 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2025 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/ai/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2026 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/app-check/dist/esm/index.esm.js:
@firebase/app-check/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2021 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)

@firebase/analytics/dist/esm/index.esm.js:
  (**
   * @license
   * Copyright 2020 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
  (**
   * @license
   * Copyright 2019 Google LLC
   *
   * Licensed under the Apache License, Version 2.0 (the "License");
   * you may not use this file except in compliance with the License.
   * You may obtain a copy of the License at
   *
   *   http://www.apache.org/licenses/LICENSE-2.0
   *
   * Unless required by applicable law or agreed to in writing, software
   * distributed under the License is distributed on an "AS IS" BASIS,
   * WITHOUT WARRANTIES OR CONDITIONS OF ANY KIND, either express or implied.
   * See the License for the specific language governing permissions and
   * limitations under the License.
   *)
*/
