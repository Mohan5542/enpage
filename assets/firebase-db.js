// Firebase Firestore & Auth integration for Enpage (project: enpage-database)
// Uses Zero-Build CDN ESM modules + /firebase-applet-config.json so static HTML pages load cleanly.

const FIREBASE_SDK_VERSION = '11.4.0';
const CDN_BASE = `https://www.gstatic.com/firebasejs/${FIREBASE_SDK_VERSION}`;

export const OperationType = Object.freeze({
  CREATE: 'create',
  UPDATE: 'update',
  DELETE: 'delete',
  LIST: 'list',
  GET: 'get',
  WRITE: 'write',
});

const DRAFT_FIELDS = [
  'ownerUid', 'username', 'name', 'role', 'roleSuggestion', 'introSuggestion',
  'country', 'countryName', 'city', 'location', 'currency', 'phoneCode',
  'phoneNumber', 'phoneManual', 'currencyManual', 'waCode', 'waNumber',
  'waManual', 'whatsapp', 'publicEmail', 'publicPhone', 'headline', 'about',
  'program', 'priceType', 'priceAmount', 'price', 'duration', 'spots',
  'noResults', 'resultsList', 'results', 'instagram', 'youtube', 'linkedin',
  'website', 'calendar', 'botTone', 'botHours', 'botGreeting', 'botIdeal',
  'botIncluded', 'botSchedule', 'botPaymentInfo', 'botPrereq', 'botLanguages',
  'faqs', 'customQa', 'extra', 'avatarUrl', 'availabilityStatus', 'nextOpening',
  'responseTime', 'clientsHelped', 'yearsExp', 'services', 'videos',
  'portfolioItems', 'credentials', 'processSteps', 'guarantees', 'guides',
  'customDomain', 'growthConciergeNote',
  'primaryRemoved', 'isStarterSeed', 'samplesCleared', 'schemaVersion',
];

const PUBLIC_FIELDS = [
  'ownerUid', 'slug', 'published', 'plan', 'name', 'role', 'city', 'location',
  'currency', 'phoneCode', 'botHours', 'botTone', 'avatarUrl', 'headline', 'about',
  'instagram', 'website', 'linkedin', 'youtube', 'calendar', 'whatsapp',
  'publicEmail', 'publicPhone', 'availabilityStatus', 'nextOpening',
  'responseTime', 'clientsHelped', 'yearsExp', 'botLanguages',
  'botPaymentInfo', 'botSchedule', 'botPrereq', 'botGreeting',
  'botIncluded', 'botIdeal', 'services', 'videos', 'guides',
  'portfolioItems', 'credentials', 'processSteps', 'guarantees',
  'resultsList', 'customQa',
];

function slugify(val) {
  return String(val || '')
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 40);
}

function cleanId(prefix) {
  const rand = (globalThis.crypto && typeof globalThis.crypto.randomUUID === 'function')
    ? globalThis.crypto.randomUUID().replace(/-/g, '').slice(0, 16)
    : `${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 10)}`;
  return `${prefix}_${rand}`;
}

function sanitizeDraftPayload(raw, uid, slug) {
  const out = {};
  for (const key of DRAFT_FIELDS) {
    if (raw && raw[key] !== undefined && raw[key] !== null) {
      out[key] = raw[key];
    }
  }
  out.ownerUid = uid;
  out.username = slug;
  out.name = String(out.name || 'Creator').trim().slice(0, 120) || 'Creator';
  if (typeof out.schemaVersion !== 'number' || !Number.isInteger(out.schemaVersion)) {
    out.schemaVersion = 2;
  }
  return out;
}

function sanitizePublicPayload(projected, uid, slug, published) {
  const out = {};
  for (const key of PUBLIC_FIELDS) {
    if (projected && projected[key] !== undefined && projected[key] !== null) {
      out[key] = projected[key];
    }
  }
  out.ownerUid = uid;
  out.slug = slug;
  out.published = Boolean(published);
  out.name = String(out.name || 'Creator').trim().slice(0, 120) || 'Creator';
  return out;
}

function toIso(ts) {
  if (!ts) return '';
  if (typeof ts === 'string') return ts;
  if (typeof ts.toDate === 'function') return ts.toDate().toISOString();
  if (typeof ts.seconds === 'number') return new Date(ts.seconds * 1000).toISOString();
  return '';
}

function getLocalJson(key, fallback) {
  try {
    const parsed = JSON.parse(localStorage.getItem(key) || 'null');
    return parsed == null ? fallback : parsed;
  } catch {
    return fallback;
  }
}

function setLocalJson(key, value) {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch {}
}

function buildConfigUrl() {
  try {
    const root = (globalThis.EnpageUrls && globalThis.EnpageUrls.siteRoot)
      ? globalThis.EnpageUrls.siteRoot
      : new URL('../', import.meta.url).href;
    return new URL('firebase-applet-config.json', root).href;
  } catch {
    return '/firebase-applet-config.json';
  }
}

async function initEnpageFirebase() {
  let config;
  try {
    const res = await fetch(buildConfigUrl(), { cache: 'no-store' });
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    config = await res.json();
    if (!config || !config.projectId || !config.apiKey || !config.firestoreDatabaseId) {
      throw new Error('Incomplete Firebase config');
    }
  } catch (err) {
    return {
      available: false,
      error: err,
      currentUser: () => null,
      waitForAuth: async () => null,
    };
  }

  let appMod;
  let authMod;
  let fsMod;
  try {
    [appMod, authMod, fsMod] = await Promise.all([
      import(`${CDN_BASE}/firebase-app.js`),
      import(`${CDN_BASE}/firebase-auth.js`),
      import(`${CDN_BASE}/firebase-firestore.js`),
    ]);
  } catch (err) {
    return {
      available: false,
      error: err,
      projectId: config.projectId,
      databaseId: config.firestoreDatabaseId,
      currentUser: () => null,
      waitForAuth: async () => null,
    };
  }

  const { initializeApp, getApps } = appMod;
  const { getAuth, GoogleAuthProvider, signInWithPopup, signOut: fbSignOut, onAuthStateChanged } = authMod;
  const {
    getFirestore,
    collection,
    doc,
    getDoc,
    getDocFromServer,
    getDocs,
    setDoc,
    updateDoc,
    deleteDoc,
    query,
    where,
    orderBy,
    serverTimestamp,
  } = fsMod;

  const isAdmin=document.body.classList.contains('ep-admin');
  const app = isAdmin
    ? (getApps().find(a=>a.name==='reviewer') || initializeApp(config,'reviewer'))
    : (getApps().find(a=>a.name==='[DEFAULT]') || initializeApp(config));
  const auth = getAuth(app);
  if(isAdmin){
    try{await authMod.setPersistence(auth,authMod.browserSessionPersistence);}catch{}
  }
  const db = getFirestore(app, config.firestoreDatabaseId);
  const googleProvider = new GoogleAuthProvider();
  googleProvider.setCustomParameters({ prompt: 'select_account' });

  function handleFirestoreError(error, operationType, path) {
    console.error('Firestore', operationType, error.code || 'request failed');
    throw error;
  }

  // Startup connection validation to verify Firestore reaches enpage-database backend
  async function testConnection() {
    try {
      await getDocFromServer(doc(db, 'test', 'connection'));
    } catch (error) {
      if (error instanceof Error && error.message.includes('the client is offline')) {
        console.error('Please check your Firebase configuration.');
      }
    }
  }
  testConnection().catch(()=>{});

  let authResolved = false;
  let resolveAuthReady;
  const authReadyPromise = new Promise((resolve) => {
    resolveAuthReady = resolve;
  });

  onAuthStateChanged(auth, (user) => {
    if (!authResolved) {
      authResolved = true;
      resolveAuthReady(user || null);
    }
  });

  async function waitForAuth() {
    await authReadyPromise;
    return auth.currentUser || null;
  }

  async function findAvailableSlug(baseName, uid) {
    const base = slugify(baseName) || 'creator';
    let candidate = base;
    for (let i = 1; i <= 25; i++) {
      if(candidate==='mohan'||!ProfilePolicy.validUsername(candidate)){candidate=base.slice(0,32)+'-'+(i+1);continue;}
      const ref = doc(db, 'creators', candidate);
      try {
        const snap = await getDoc(ref);
        if (!snap.exists() || snap.data().ownerUid === uid) {
          return candidate;
        }
      } catch (err) {
        // If existing doc is owned by someone else and unpublished, get throws permission-denied
        if (err && (err.code === 'permission-denied' || String(err.message).includes('permission'))) {
          candidate = `${base.slice(0, 34)}-${i + 1}`;
          continue;
        }
        handleFirestoreError(err, OperationType.GET, `creators/${candidate}`);
      }
      candidate = `${base.slice(0, 34)}-${i + 1}`;
    }
    return `${base.slice(0, 28)}-${uid.slice(0, 8).toLowerCase()}`;
  }

  async function syncSessionToLocalCache(firebaseUser, userDocData, draftData) {
    if (!firebaseUser || !firebaseUser.email) return;
    const email = firebaseUser.email.trim().toLowerCase();
    const slug = (userDocData && userDocData.username) || (draftData && draftData.username) || slugify(firebaseUser.displayName || email.split('@')[0]) || 'creator';

    const usersMap = getLocalJson('enpage_users', {});
    const existing = usersMap[email]?.firebaseUid === firebaseUser.uid ? usersMap[email] : {};
    usersMap[email] = {
      ...existing,
      firebaseUid: firebaseUser.uid,
      name: (draftData && draftData.name) || (userDocData && userDocData.displayName) || firebaseUser.displayName || email.split('@')[0],
      selectedPlan: (userDocData && userDocData.selectedPlan) || existing.selectedPlan || 'complete',
      details: {
        ...(existing.details || {}),
        ...(draftData || {}),
        username: slug,
        email,
      },
    };
    setLocalJson('enpage_users', usersMap);

    if (draftData) {
      const pagesMap = getLocalJson('enpage_pages', {});
      const norm = globalThis.EnpageStore
        ? globalThis.EnpageStore.normalizeCreatorRecord({ ...draftData, email, username: slug }, slug)
        : { ...draftData, email, username: slug };
      pagesMap[slug] = norm;
      setLocalJson('enpage_pages', pagesMap);
    }
    setLocalJson('enpage_session', email);
  }

  const ADMIN_EMAILS = ['saimohan5942@gmail.com', 'saimohan5542@gmail.com'];
  const isAdminEmail = (value) => ADMIN_EMAILS.includes(String(value || '').trim().toLowerCase());

  function clearLocalAccountCache(email, slug) {
    try {
      const cleanEmail = String(email || '').trim().toLowerCase();
      const usersMap = getLocalJson('enpage_users', {});
      const targetSlug = slug || usersMap[cleanEmail]?.details?.username || '';
      if (cleanEmail && usersMap[cleanEmail]) {
        delete usersMap[cleanEmail];
        setLocalJson('enpage_users', usersMap);
      }
      if (targetSlug) {
        for (const mapKey of ['enpage_pages', 'enpage_orders_v2', 'enpage_analytics_v2']) {
          const map = getLocalJson(mapKey, {});
          if (Object.hasOwn(map, targetSlug)) {
            delete map[targetSlug];
            setLocalJson(mapKey, map);
          }
        }
      }
      if (getLocalJson('enpage_session', null) === cleanEmail) {
        localStorage.removeItem('enpage_session');
      }
    } catch {}
  }

  async function purgeFirebaseUserDocs(uid, slug, receiptState) {
    const cleanSlug = slugify(slug);
    if (cleanSlug) {
      try {
        const cSnap = await getDoc(doc(db, 'creators', cleanSlug));
        if (cSnap.exists() && cSnap.data().ownerUid === uid && !cSnap.data().published) {
          await deleteDoc(doc(db, 'creators', cleanSlug));
        }
      } catch {}
      await deleteDoc(doc(db, 'users', uid, 'drafts', cleanSlug)).catch(() => {});
    }
    if (receiptState === 'rejected') {
      await deleteDoc(doc(db, 'manualPayments', uid)).catch(() => {});
    }
    await deleteDoc(doc(db, 'loginActivity', uid)).catch(() => {});
    await deleteDoc(doc(db, 'users', uid)).catch(() => {});
    await setDoc(doc(db, 'expiredAccounts', uid), { at: serverTimestamp() }).catch(() => {});
  }

  async function expireOwnAccount(firebaseUser, slug) {
    if (!firebaseUser || !firebaseUser.uid) return false;
    const uid = firebaseUser.uid;
    const email = String(firebaseUser.email || '').trim().toLowerCase();
    if (isAdminEmail(email)) return false;
    let receiptState = 'unpaid';
    try {
      const billSnap = await getDocFromServer(doc(db, 'manualPayments', uid));
      receiptState = billSnap.data()?.state || 'unpaid';
    } catch {}
    if (receiptState === 'approved' || receiptState === 'pending') return false;
    await purgeFirebaseUserDocs(uid, slug, receiptState);
    clearLocalAccountCache(email, slug);
    try {
      if (auth.currentUser && auth.currentUser.uid === uid && typeof firebaseUser.delete === 'function') {
        await firebaseUser.delete();
      } else {
        await fbSignOut(auth);
      }
    } catch {
      await fbSignOut(auth).catch(() => {});
    }
    return true;
  }

  async function ensureUserAndCreator(firebaseUser, options = {}) {
    if (!firebaseUser || !firebaseUser.uid) return null;
    const uid = firebaseUser.uid;
    const email = String(firebaseUser.email || '').trim().toLowerCase();
    if (!email) throw new Error('Google account has no verified email.');

    const userRef = doc(db, 'users', uid);
    let userSnap;
    try {
      userSnap = await getDoc(userRef);
    } catch (err) {
      if (err?.code === 'permission-denied' && !isAdminEmail(email)) {
        const exp = await getDocFromServer(doc(db, 'expiredAccounts', uid)).catch(() => null);
        if (exp?.exists()) {
          clearLocalAccountCache(email);
          try { await firebaseUser.delete(); } catch { await fbSignOut(auth).catch(() => {}); }
          throw Object.assign(new Error('Your seven-day setup period ended. The unpaid account was removed.'), { code: 'enpage/account-expired' });
        }
      }
      handleFirestoreError(err, OperationType.GET, `users/${uid}`);
    }

    let userDoc;
    let slug;
    if (userSnap.exists()) {
      userDoc = userSnap.data();
      slug = slugify(userDoc.username || options.preferredUsername || firebaseUser.displayName || email.split('@')[0]) || 'creator';
      const createdMs = userDoc.createdAt?.toMillis?.();
      if (!isAdminEmail(email) && Number.isFinite(createdMs) && createdMs + 604800000 <= Date.now()) {
        let state = 'unpaid';
        try {
          const billSnap = await getDocFromServer(billRef(uid));
          state = billSnap.data()?.state || 'unpaid';
        } catch {}
        if (state === 'unpaid' || state === 'rejected') {
          await expireOwnAccount(firebaseUser, slug);
          throw Object.assign(new Error('Your seven-day setup period ended. The unpaid account was removed.'), { code: 'enpage/account-expired' });
        }
      }
      if (options.selectedPlan && ['starter', 'complete', 'growth'].includes(options.selectedPlan) && options.selectedPlan !== userDoc.selectedPlan) {
        try {
          await updateDoc(userRef, {
            selectedPlan: options.selectedPlan,
            updatedAt: serverTimestamp(),
          });
          userDoc.selectedPlan = options.selectedPlan;
        } catch (err) {
          handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`);
        }
      }
    } else {
      const desired = options.preferredUsername || options.displayName || firebaseUser.displayName || email.split('@')[0];
      slug = await findAvailableSlug(desired, uid);
      const displayName = String(options.displayName || firebaseUser.displayName || slug).trim().slice(0, 100) || 'Creator';
      const selectedPlan = ['starter', 'complete', 'growth'].includes(options.selectedPlan) ? options.selectedPlan : 'complete';
      const newUserPayload = {
        uid,
        email,
        displayName,
        ...(firebaseUser.photoURL ? { photoURL: String(firebaseUser.photoURL).slice(0, 1500) } : {}),
        username: slug,
        selectedPlan,
        role: 'creator',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(userRef, newUserPayload);
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${uid}`);
      }
      userDoc = (await getDocFromServer(userRef)).data();
    }

    // Ensure private creator draft exists
    const draftRef = doc(db, 'users', uid, 'drafts', slug);
    let draftSnap;
    try {
      draftSnap = await getDoc(draftRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${uid}/drafts/${slug}`);
    }

    let draftData;
    if (draftSnap.exists()) {
      draftData = draftSnap.data();
    } else {
      draftData = sanitizeDraftPayload({
        name: userDoc.displayName || firebaseUser.displayName || 'Creator',
        avatarUrl: firebaseUser.photoURL ? String(firebaseUser.photoURL).slice(0, 1500) : '',
        publicEmail: '',
        currency: 'USD',
      }, uid, slug);
      try {
        await setDoc(draftRef, {
          ...draftData,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `users/${uid}/drafts/${slug}`);
      }
    }

    // Ensure creator pointer document exists so leads/orders/visits ownership rules succeed
    const creatorRef = doc(db, 'creators', slug);
    let creatorSnap;
    try {
      creatorSnap = await getDoc(creatorRef);
    } catch (err) {
      if (!String(err.message || '').includes('permission')) {
        handleFirestoreError(err, OperationType.GET, `creators/${slug}`);
      }
    }

    if (!creatorSnap || !creatorSnap.exists()) {
      const publicSeed = sanitizePublicPayload({
        name: draftData.name,
        avatarUrl: draftData.avatarUrl || '',
      }, uid, slug, false);
      try {
        await setDoc(creatorRef, {
          ...publicSeed,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        });
      } catch (err) {
        handleFirestoreError(err, OperationType.CREATE, `creators/${slug}`);
      }
      draftData.published = false;
    } else {
      draftData.published = Boolean(creatorSnap.data().published);
    }

    const token=await firebaseUser.getIdTokenResult();
    const loginRef=doc(db,'loginActivity',uid);
    const loginTime=Number(token.claims.auth_time);
    try{
      const last=await getDocFromServer(loginRef);
      if(!last.exists() || last.data().authTime!==loginTime){
        await setDoc(loginRef,{authTime:loginTime,provider:token.signInProvider||'password',lastLogin:serverTimestamp()},{merge:true});
      }
    }catch(err){if(err.code!=='permission-denied')throw err;}
    await syncSessionToLocalCache(firebaseUser, userDoc, draftData);
    return {
      user: firebaseUser,
      profile: userDoc,
      slug,
      draft: draftData,
    };
  }

  const billRef=uid=>doc(db,'manualPayments',uid);
  const adminMail='saimohan5942@gmail.com';
  const prices={starter:16498,complete:32498,growth:64998};
  const usdPrices={starter:328,complete:648,growth:1298};
  const INR_BILLING={
    starter:{monthly:16498,split50:7500},
    complete:{monthly:32498,split50:15000,founding:21998},
    growth:{monthly:64998,split50:30000}
  };
  const USD_BILLING={
    starter:{monthly:328},
    complete:{monthly:648,founding:438},
    growth:{monthly:1298}
  };
  function resolveBillingAmount(plan,isUpi,billingOption='monthly'){
    const cleanPlan=['starter','complete','growth'].includes(plan)?plan:'complete';
    const rawOpt=String(billingOption||'monthly').trim().toLowerCase();
    const table=isUpi?INR_BILLING[cleanPlan]:USD_BILLING[cleanPlan];
    const opt=Object.hasOwn(table,rawOpt)?rawOpt:'monthly';
    return {plan:cleanPlan,billingOption:opt,amount:table[opt]};
  }
  const MANUAL_METHODS=['upi','paypal','card','bank'];
  const settings=doc(db,'paymentSettings','upi');
  const methodsSettings=doc(db,'paymentSettings','methods');
  function safePayUrl(value,isHandle=false){
    const s=String(value||'').trim();
    if(!s) return '';
    if(s.startsWith('http://')||s.startsWith('https://')){
      try{const u=new URL(s);return u.protocol==='https:'?u.href:'';}catch{return '';}
    }
    if(isHandle && /^[a-zA-Z0-9._-]{2,80}$/.test(s)) return s;
    return '';
  }
  async function getPaymentMethodsConfig(){
    const base={upiVpa:'7093320572@kotakbank',upiPayee:'Kutikuppala Mohan Rao',paypalMe:'',paypalEmail:'',cardLink:'',bankInstructions:''};
    try{
      const snap=await getDocFromServer(methodsSettings);
      if(snap.exists()){
        const d=snap.data()||{};
        return {
          upiVpa:String(d.upiVpa||base.upiVpa).trim(),
          upiPayee:String(d.upiPayee||base.upiPayee).trim(),
          paypalMe:safePayUrl(d.paypalMe,true),
          paypalEmail:String(d.paypalEmail||'').trim(),
          cardLink:safePayUrl(d.cardLink,false),
          bankInstructions:String(d.bankInstructions||'').trim()
        };
      }
    }catch{}
    return base;
  }
  async function emailLogin(email,password,options){
    const normalizedEmail=String(email||'').trim().toLowerCase();
    const key='ep-registration:'+normalizedEmail;
    let result;
    if(options){
      if(isAdminEmail(normalizedEmail)) throw Error('Use the admin sign-in page.');
      result=await authMod.createUserWithEmailAndPassword(auth,normalizedEmail,password);
      setLocalJson(key,options);
    }else result=await authMod.signInWithEmailAndPassword(auth,normalizedEmail,password);
    if(!result.user.emailVerified){
      try{await authMod.sendEmailVerification(result.user);}
      finally{await signOut();}
      return {verify:true};
    }
    const profile=await ensureUserAndCreator(result.user,options||getLocalJson(key,{}));
    localStorage.removeItem(key);
    return profile;
  }
  async function accountState(user){
    const [record,bill]=await Promise.all([
      getDocFromServer(doc(db,'users',user.uid)),getDocFromServer(billRef(user.uid))
    ]);
    let settingData=null;
    try{
      const setting=await getDocFromServer(settings);
      if(setting.exists()) settingData=setting.data();
    }catch{}
    const state=bill.data()?.state || 'unpaid';
    const ready=settingData ? settingData.enabled===true : true;
    const createdMs=record.exists() && record.data().createdAt?.toMillis ? record.data().createdAt.toMillis() : Date.now();
    const rawPlan=bill.data()?.plan || (record.exists() ? record.data().selectedPlan : '') || 'complete';
    const plan=globalThis.ProfilePolicy ? globalThis.ProfilePolicy.normalizePlan(rawPlan) : (['starter','complete','growth'].includes(rawPlan)?rawPlan:'complete');
    return {state,expires:createdMs+604800000,ready,plan};
  }
  async function quote(plan,method='upi',billingOption='monthly'){
    const user=auth.currentUser;
    const status=await accountState(user);
    if(!status.ready || !['unpaid','rejected'].includes(status.state)||Date.now()>=status.expires||!Object.hasOwn(prices,plan)) throw Error('Checkout unavailable');
    await updateDoc(doc(db,'users',user.uid),{selectedPlan:plan,updatedAt:serverTimestamp()});
    const payMethod=MANUAL_METHODS.includes(method)?method:'upi';
    const isUpi=payMethod==='upi';
    const resolved=resolveBillingAmount(plan,isUpi,billingOption);
    const cfg=await getPaymentMethodsConfig();
    if(isUpi){
      return {id:crypto.randomUUID(),method:'upi',currency:'INR',billingOption:resolved.billingOption,amount:resolved.amount,vpa:cfg.upiVpa,payee:cfg.upiPayee};
    }
    return {
      id:crypto.randomUUID(),method:payMethod,currency:'USD',billingOption:resolved.billingOption,amount:resolved.amount,
      payee:cfg.upiPayee,paypalMe:cfg.paypalMe,paypalEmail:cfg.paypalEmail,
      cardLink:cfg.cardLink,bankInstructions:cfg.bankInstructions
    };
  }
  async function receipt({plan,slug,utr,phone,payer,name,address,method='upi',billingOption='monthly'}){
    const {uid,email}=auth.currentUser;
    const payMethod=MANUAL_METHODS.includes(method)?method:'upi';
    const isUpi=payMethod==='upi';
    const cleanRef=String(utr||'').trim();
    const resolved=resolveBillingAmount(plan,isUpi,billingOption);
    const amount=resolved.amount;
    const currency=isUpi?'INR':'USD';
    const batch=fsMod.writeBatch(db);
    batch.set(doc(db,'upiClaims',cleanRef),{uid,plan,amount,submitted:serverTimestamp()});
    batch.set(billRef(uid),{uid,slug,email,utr:cleanRef,plan,amount,method:payMethod,currency,billingOption:resolved.billingOption,state:'pending',name,phone,payer,address:address||'',submitted:serverTimestamp()});
    await batch.commit();
  }
  function watchPayment(uid,initial){
    return fsMod.onSnapshot(billRef(uid),snap=>{
      if(!snap.metadata.fromCache&&!snap.metadata.hasPendingWrites && (snap.data()?.state||'unpaid')!==initial)location.reload();
    },()=>{});
  }
  function watchAdmin(change){
    let t;
    const unsubscribe=['users','manualPayments','loginActivity'].map(path=>{
      return fsMod.onSnapshot(collection(db,path),{includeMetadataChanges:true},snap=>{
        if(snap.metadata.fromCache || snap.metadata.hasPendingWrites)return;
        clearTimeout(t);t=setTimeout(change,350);
      },()=>{});
    });
    return ()=>{clearTimeout(t);unsubscribe.forEach(stop=>stop());};
  }
  async function reviewer(action,data={}){
    let cred=null;
    if(action==='login' && data.google){
      // Call popup synchronously before any await to preserve the browser click gesture.
      cred=await signInWithPopup(auth,googleProvider);
    }else{
      await waitForAuth();
      if(action==='logout')return fbSignOut(auth);
      if(action==='reset'){
        const target=isAdminEmail(data.email)?data.email.trim().toLowerCase():adminMail;
        return authMod.sendPasswordResetEmail(auth,target);
      }
      if(action==='login'){
        const loginEmail=String(data.email||'').trim().toLowerCase();
        if(!isAdminEmail(loginEmail)) throw Error('Use saimohan5942@gmail.com or saimohan5542@gmail.com as the administrator email.');
        cred=await authMod.signInWithEmailAndPassword(auth,loginEmail,data.password);
      }
    }
    const current=cred?.user||auth.currentUser;
    if(!current)throw Object.assign(Error('Sign in'),{status:401});
    if(!isAdminEmail(current.email)){
      await fbSignOut(auth);
      throw Error('Use saimohan5942@gmail.com or saimohan5542@gmail.com to sign in as administrator.');
    }
    if(!current.emailVerified){
      await authMod.sendEmailVerification(current).catch(()=>{});
      await fbSignOut(auth);
      throw Error('Verify your administrator email from the link we just sent, or continue with Google.');
    }
    if(action==='login')return {ok:true,email:current.email,idToken:await current.getIdToken()};
    if(action==='review'){
      return fsMod.runTransaction(db,async tx=>{
        const ref=billRef(data.id),snap=await tx.get(ref);
        if(snap.data()?.state!=='pending'||snap.data().utr!==data.utr)throw Error('Refresh the payment list first.');
        tx.update(ref,{state:data.decision==='approve'?'approved':'rejected',reviewed:serverTimestamp()});
      });
    }
    if(action==='upgradePlan'){
      const nextPlan=String(data.plan||'').trim().toLowerCase();
      if(!Object.hasOwn(prices,nextPlan))throw Error('Select a valid plan.');
      return fsMod.runTransaction(db,async tx=>{
        const ref=billRef(data.id),snap=await tx.get(ref);
        if(!snap.exists() || snap.data()?.state!=='approved')throw Error('Only approved accounts can change plan here.');
        const curCur=String(snap.data()?.currency||'INR').toUpperCase();
        const nextAmt=curCur==='USD'?usdPrices[nextPlan]:prices[nextPlan];
        tx.update(ref,{plan:nextPlan,amount:nextAmt,reviewed:serverTimestamp()});
      });
    }
    if(action==='savePaymentSettings'){
      const payload={
        upiVpa:String(data.upiVpa||'').trim().slice(0,140),
        upiPayee:String(data.upiPayee||'').trim().slice(0,120),
        paypalMe:safePayUrl(data.paypalMe,true).slice(0,200),
        paypalEmail:String(data.paypalEmail||'').trim().slice(0,160),
        cardLink:safePayUrl(data.cardLink,false).slice(0,500),
        bankInstructions:String(data.bankInstructions||'').trim().slice(0,500),
        updatedAt:serverTimestamp()
      };
      if(payload.upiVpa && !/^[\w.-]{2,128}@[a-z0-9.-]{2,64}$/i.test(payload.upiVpa)) throw Error('Invalid UPI ID format.');
      if(payload.paypalEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(payload.paypalEmail)) throw Error('Invalid PayPal email format.');
      if(data.paypalMe && String(data.paypalMe).trim() && !payload.paypalMe) throw Error('PayPal.Me must be a handle or https:// link.');
      if(data.cardLink && String(data.cardLink).trim() && !payload.cardLink) throw Error('Payment link must start with https://');
      await setDoc(methodsSettings,payload);
      return {ok:true,settings:await getPaymentMethodsConfig()};
    }
    if(action==='getPaymentSettings'){
      return {ok:true,settings:await getPaymentMethodsConfig()};
    }
    if(action!=='reviews' && action!=='purge')throw Error('Invalid action');
    const [people,bills,logins,claims]=await Promise.all(['users','manualPayments','loginActivity','upiClaims'].map(path=>fsMod.getDocsFromServer(collection(db,path))));
    const byUid=new Map(bills.docs.map(d=>[d.id,d.data()]));
    const activity=new Map(logins.docs.map(d=>[d.id,d.data()]));
    const history=new Map();
    for(const claim of claims.docs){
      const item=claim.data();
      if(byUid.get(item.uid)?.utr===claim.id)continue;
      if(!history.has(item.uid))history.set(item.uid,[]);
      history.get(item.uid).push({utr:claim.id,plan:item.plan,amount:item.amount,submitted:item.submitted?.toMillis?.()});
    }
    const now=Date.now();
    const activeRows=[];
    let purgedCount=0;
    for(const d of people.docs){
      const u=d.data(),b=byUid.get(d.id),login=activity.get(d.id);
      const createdMs=u.createdAt?.toMillis?.()||now;
      const expired=!isAdminEmail(u.email) && createdMs+604800000<=now && (!b || b.state==='rejected');
      if(expired){
        try{
          const pub=u.username?await getDocFromServer(doc(db,'creators',u.username)).catch(()=>null):null;
          if(!pub?.exists() || !pub.data().published){
            await purgeFirebaseUserDocs(d.id,u.username,b?.state||'unpaid');
            purgedCount++;
            continue;
          }
        }catch{}
      }
      activeRows.push({
        id:d.id,source:'firebase',history:history.get(d.id),slug:u.username,email:u.email,name:b?.name||u.displayName,phone:b?.phone||login?.phone,address:b?.address||login?.address,
        created:createdMs,last:login?.lastLogin?.toMillis?.(),provider:login?.provider,plan:b?.plan||u.selectedPlan,
        method:b?.method||'upi',currency:b?.currency||'INR',billingOption:b?.billingOption||'monthly',
        state:b?.state||(createdMs+604800000<=now?'expired':'unpaid'),
        amount:b?.amount||prices[u.selectedPlan]||prices.complete,utr:b?.utr,payer:b?.payer,submitted:b?.submitted?.toMillis?.(),reviewed:b?.reviewed?.toMillis?.()
      });
    }
    const ready=await getDocFromServer(settings);
    // Keep the review queue usable during a staged rules rollout.
    if(!ready.exists()){
      try{await setDoc(settings,{enabled:true,cleanupFrom:serverTimestamp()});}
      catch(error){
        if(error.code!=='permission-denied')throw error;
        if(!(await getDocFromServer(settings)).exists())await setDoc(settings,{enabled:true});
      }
    }else if(!ready.data().cleanupFrom || ready.data().enabled!==true){
      const patch={};
      if(!ready.data().cleanupFrom) patch.cleanupFrom=serverTimestamp();
      if(ready.data().enabled!==true) patch.enabled=true;
      try{await updateDoc(settings,patch);}
      catch(error){if(error.code!=='permission-denied')throw error;}
    }
    if(action==='purge')return {ok:true,removed:purgedCount};
    const paymentSettings=await getPaymentMethodsConfig();
    return {rows:activeRows.sort((a,b)=>(b.state==='pending')-(a.state==='pending') || (b.submitted||b.last||b.created)-(a.submitted||a.last||a.created)),removed:purgedCount,paymentSettings};
  }

  async function signInWithGoogle(options = {}) {
    const result = await signInWithPopup(auth, googleProvider);
    return ensureUserAndCreator(result.user, options);
  }

  async function signOut() {
    try {
      await fbSignOut(auth);
    } catch {}
    try {
      localStorage.removeItem('enpage_session');
    } catch {}
  }

  async function getCreatorForOwner(username) {
    const key = slugify(username);
    const user = await waitForAuth();
    if (!key || !user) return null;

    const draftRef = doc(db, 'users', user.uid, 'drafts', key);
    let draftSnap;
    try {
      draftSnap = await getDoc(draftRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${user.uid}/drafts/${key}`);
    }

    let creatorSnap = null;
    try {
      creatorSnap = await getDoc(doc(db, 'creators', key));
    } catch {}

    const base = draftSnap.exists()
      ? draftSnap.data()
      : (creatorSnap && creatorSnap.exists() && creatorSnap.data().ownerUid === user.uid ? creatorSnap.data() : null);
    if (!base) return null;

    const email = String(user.email || '').trim().toLowerCase();
    const published = Boolean(creatorSnap && creatorSnap.exists() && creatorSnap.data().published);
    const merged = {
      ...base,
      username: key,
      email,
      ownerUid: user.uid,
      published,
    };
    return globalThis.EnpageStore
      ? globalThis.EnpageStore.normalizeCreatorRecord(merged, key)
      : merged;
  }

  async function getPublicCreator(username) {
    const key = slugify(username);
    if (!key) return null;
    const ref = doc(db, 'creators', key);
    let snap;
    try {
      snap = await getDoc(ref);
    } catch (err) {
      if (err && (err.code === 'permission-denied' || String(err.message).includes('permission'))) {
        return null;
      }
      handleFirestoreError(err, OperationType.GET, `creators/${key}`);
    }
    if (!snap || !snap.exists()) return null;
    const data = snap.data();
    const user = auth.currentUser;
    if (!data.published && (!user || data.ownerUid !== user.uid)) return null;
    const resolvedPlan = globalThis.ProfilePolicy
      ? globalThis.ProfilePolicy.normalizePlan(data.plan || 'complete')
      : (['starter', 'complete', 'growth'].includes(data.plan) ? data.plan : 'complete');
    const projected = globalThis.ProfilePolicy
      ? globalThis.ProfilePolicy.project({ ...data, username: key }, resolvedPlan)
      : { ...data, username: key };
    projected.username = key;
    projected.plan = resolvedPlan;
    projected.published = Boolean(data.published);
    projected.firebaseBacked = true;
    projected.ownerUid = data.ownerUid;
    return projected;
  }

  async function saveCreatorDraft(username, record) {
    const key = slugify(username || (record && record.username));
    const user = await waitForAuth();
    if (!key || !user) throw new Error('Sign in required to save changes.');

    const draftRef = doc(db, 'users', user.uid, 'drafts', key);
    let existingSnap;
    try {
      existingSnap = await getDoc(draftRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `users/${user.uid}/drafts/${key}`);
    }

    const prev = existingSnap.exists() ? existingSnap.data() : {};
    const email = String(user.email || '').trim().toLowerCase();
    const mergedRaw = { ...prev, ...record, username: key, ownerUid: user.uid, email };
    const normalized = globalThis.EnpageStore
      ? globalThis.EnpageStore.normalizeCreatorRecord(mergedRaw, key)
      : mergedRaw;

    const cleanDraft = sanitizeDraftPayload(normalized, user.uid, key);
    // A full document replacement drops cleared optional fields.
    for(const [field,value] of Object.entries(cleanDraft)){
      if(value==='' || (Array.isArray(value)&&!value.length))delete cleanDraft[field];
    }
    const payload = {
      ...cleanDraft,
      createdAt: existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp(),
      updatedAt: serverTimestamp(),
    };

    try {
      await setDoc(draftRef, payload);
      const phone=[record.phoneCode,record.phoneNumber].filter(Boolean).join(' ');
      await setDoc(doc(db,'loginActivity',user.uid),{phone:record.phoneNumber?phone:'',address:record.location||''},{merge:true});
    } catch (err) {
      handleFirestoreError(err, existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE, `users/${user.uid}/drafts/${key}`);
    }

    // Mirror latest draft into local browser storage so live UI/preview updates immediately
    const pagesMap = getLocalJson('enpage_pages', {});
    pagesMap[key] = normalized;
    setLocalJson('enpage_pages', pagesMap);
    return normalized;
  }

  async function publishCreator(username, draftOrSnapshot) {
    const key = slugify(username);
    const user = await waitForAuth();
    if (!key || !user) throw new Error('Sign in required to publish.');

    const source = draftOrSnapshot || (await getCreatorForOwner(key));
    if (!source) throw new Error('Creator profile not found.');

    const state = await accountState(user).catch(() => ({ plan: 'complete' }));
    const ownerPlan = globalThis.ProfilePolicy
      ? globalThis.ProfilePolicy.normalizePlan(state.plan || source.plan || 'complete')
      : 'complete';

    const projected = globalThis.ProfilePolicy
      ? globalThis.ProfilePolicy.project({ ...source, username: key }, ownerPlan)
      : source;
    projected.plan = ownerPlan;

    const creatorRef = doc(db, 'creators', key);
    let existingSnap;
    try {
      existingSnap = await getDoc(creatorRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `creators/${key}`);
    }

    const cleanPublic = sanitizePublicPayload(projected, user.uid, key, true);
    cleanPublic.plan = ownerPlan;
    try {
      await setDoc(creatorRef, {
        ...cleanPublic,
        createdAt: existingSnap.exists() ? existingSnap.data().createdAt : serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, existingSnap.exists() ? OperationType.UPDATE : OperationType.CREATE, `creators/${key}`);
    }
    return getPublicCreator(key);
  }

  async function unpublishCreator(username) {
    const key = slugify(username);
    const user = await waitForAuth();
    if (!key || !user) throw new Error('Sign in required.');
    const creatorRef = doc(db, 'creators', key);
    let existingSnap;
    try {
      existingSnap = await getDoc(creatorRef);
    } catch (err) {
      handleFirestoreError(err, OperationType.GET, `creators/${key}`);
    }
    if (!existingSnap.exists()) return true;
    try {
      await updateDoc(creatorRef, {
        published: false,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `creators/${key}`);
    }
    return true;
  }

  async function migrateSlug(oldSlug, newSlug) {
    const oldKey = slugify(oldSlug);
    const newKey = slugify(newSlug);
    const user = await waitForAuth();
    if (!oldKey || !newKey || oldKey === newKey || !user) return false;

    const newCreatorRef = doc(db, 'creators', newKey);
    try {
      const takenSnap = await getDoc(newCreatorRef);
      if (takenSnap.exists() && takenSnap.data().ownerUid !== user.uid) return false;
    } catch (err) {
      if (err && (err.code === 'permission-denied' || String(err.message).includes('permission'))) {
        return false;
      }
      handleFirestoreError(err, OperationType.GET, `creators/${newKey}`);
    }

    const cur = await getCreatorForOwner(oldKey);
    if (!cur) return false;

    const newDraftRef = doc(db, 'users', user.uid, 'drafts', newKey);
    const draftPayload = sanitizeDraftPayload(cur, user.uid, newKey);
    try {
      await setDoc(newDraftRef, {
        ...draftPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `users/${user.uid}/drafts/${newKey}`);
    }

    const state = await accountState(user).catch(() => ({ plan: 'complete' }));
    const ownerPlan = globalThis.ProfilePolicy
      ? globalThis.ProfilePolicy.normalizePlan(state.plan || cur.plan || 'complete')
      : 'complete';
    const pubPayload = sanitizePublicPayload(
      globalThis.ProfilePolicy ? globalThis.ProfilePolicy.project({ ...cur, username: newKey }, ownerPlan) : cur,
      user.uid,
      newKey,
      Boolean(cur.published)
    );
    if (cur.published) pubPayload.plan = ownerPlan;
    try {
      await setDoc(newCreatorRef, {
        ...pubPayload,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `creators/${newKey}`);
    }

    try {
      await updateDoc(doc(db, 'users', user.uid), {
        username: newKey,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `users/${user.uid}`);
    }

    try {
      await deleteDoc(doc(db, 'users', user.uid, 'drafts', oldKey));
      await deleteDoc(doc(db, 'creators', oldKey));
    } catch {}
    return true;
  }

  async function listLeads(username) {
    const key = slugify(username);
    if (!key) return [];
    await waitForAuth();
    const q = query(collection(db, 'creators', key, 'leads'), orderBy('createdAt', 'desc'));
    let snap;
    try {
      snap = await getDocs(q);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `creators/${key}/leads`);
    }
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ...data,
        id: d.id,
        createdAt: toIso(data.createdAt) || new Date().toISOString(),
        at: data.at || (toIso(data.createdAt) ? new Date(toIso(data.createdAt)).toLocaleDateString('en-US', { month: 'short', day: 'numeric' }) : ''),
      };
    });
  }

  async function createLead(username, leadInput) {
    const key = slugify(username);
    if (!key) throw new Error('Creator not found');
    const leadId = cleanId('lead');
    const payload = {
      id: leadId,
      name: String(leadInput.name || '').trim().slice(0, 120),
      email: String(leadInput.email || '').trim().slice(0, 160),
      phone: String(leadInput.phone || '').trim().slice(0, 40),
      serviceInterest: String(leadInput.serviceInterest || '').trim().slice(0, 160),
      message: String(leadInput.message || '').trim().slice(0, 2000),
      status: 'new',
      source: String(leadInput.source || (globalThis.EnpageStore ? globalThis.EnpageStore.detectSource() : 'direct')).slice(0, 30) || 'direct',
      createdAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'creators', key, 'leads', leadId), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `creators/${key}/leads/${leadId}`);
    }
    return {
      ...payload,
      at: new Date().toLocaleDateString('en-US', { month: 'short', day: 'numeric' }),
      createdAt: new Date().toISOString(),
    };
  }

  async function updateLeadStatus(username, leadId, status) {
    const allowed = ['new', 'contacted', 'converted', 'archived'];
    if (!allowed.includes(status)) return null;
    const key = slugify(username);
    await waitForAuth();
    const ref = doc(db, 'creators', key, 'leads', leadId);
    try {
      await updateDoc(ref, {
        status,
        updatedAt: serverTimestamp(),
      });
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `creators/${key}/leads/${leadId}`);
    }
    return { id: leadId, status };
  }

  async function listOrders(username) {
    const key = slugify(username);
    if (!key) return [];
    await waitForAuth();
    const q = query(collection(db, 'creators', key, 'orders'), orderBy('createdAt', 'desc'));
    let snap;
    try {
      snap = await getDocs(q);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `creators/${key}/orders`);
    }
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        ...data,
        id: d.id,
        createdAt: toIso(data.createdAt) || new Date().toISOString(),
        updatedAt: toIso(data.updatedAt) || new Date().toISOString(),
      };
    });
  }

  async function createOrder(username, orderInput) {
    const key = slugify(username);
    if (!key) throw new Error('Creator not found');
    const orderId = cleanId('ord');
    const yr = new Date().getFullYear();
    const num = Math.floor(1000 + Math.random() * 9000);
    const tail = Date.now().toString(36).slice(-3).toUpperCase();
    const priceType = ['fixed', 'free', 'custom', 'unlisted'].includes(orderInput.priceType) ? orderInput.priceType : 'fixed';
    const paymentMethod = ['card', 'upi', 'bank', 'free', 'quote'].includes(orderInput.paymentMethod) ? orderInput.paymentMethod : 'card';
    const paymentState = priceType === 'free' ? 'free_booking' : priceType === 'custom' ? 'quote_requested' : 'preview_paid';
    const amount = globalThis.EnpageStore ? globalThis.EnpageStore.parseNumericAmount(orderInput.amount) : Number(orderInput.amount) || 0;

    const payload = {
      id: orderId,
      orderRef: `ENP-${yr}-${num}${tail}`,
      creatorSlug: key,
      serviceId: String(orderInput.serviceId || '').slice(0, 100),
      serviceTitle: String(orderInput.serviceTitle || 'Service').trim().slice(0, 160) || 'Service',
      buyerName: String(orderInput.buyerName || '').trim().slice(0, 120),
      buyerEmail: String(orderInput.buyerEmail || '').trim().slice(0, 160),
      buyerPhone: String(orderInput.buyerPhone || '').trim().slice(0, 40),
      goalNote: String(orderInput.goalNote || '').trim().slice(0, 2000),
      preferredStart: String(orderInput.preferredStart || '').trim().slice(0, 40),
      amount,
      currency: String(orderInput.currency || 'USD').toUpperCase().slice(0, 3),
      priceType,
      paymentMethod,
      paymentState,
      fulfillmentStatus: 'new',
      source: String(orderInput.source || (globalThis.EnpageStore ? globalThis.EnpageStore.detectSource() : 'direct')).slice(0, 30) || 'direct',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'creators', key, 'orders', orderId), payload);
    } catch (err) {
      handleFirestoreError(err, OperationType.CREATE, `creators/${key}/orders/${orderId}`);
    }
    return {
      ...payload,
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
    };
  }

  async function updateOrderStatus(username, orderId, status) {
    const allowed = ['new', 'in_progress', 'completed', 'refunded'];
    if (!allowed.includes(status)) return null;
    const key = slugify(username);
    await waitForAuth();
    const ref = doc(db, 'creators', key, 'orders', orderId);
    const patch = {
      fulfillmentStatus: status,
      updatedAt: serverTimestamp(),
    };
    if (status === 'refunded') patch.paymentState = 'refunded';
    try {
      await updateDoc(ref, patch);
    } catch (err) {
      handleFirestoreError(err, OperationType.UPDATE, `creators/${key}/orders/${orderId}`);
    }
    return { id: orderId, fulfillmentStatus: status };
  }

  async function deleteOrder(username, orderId) {
    const key = slugify(username);
    await waitForAuth();
    try {
      await deleteDoc(doc(db, 'creators', key, 'orders', orderId));
    } catch (err) {
      handleFirestoreError(err, OperationType.DELETE, `creators/${key}/orders/${orderId}`);
    }
    return true;
  }

  async function recordPageView(username, meta) {
    const key = slugify(username);
    if (!key) return null;
    const opts = meta || {};
    const cooldownMs = 30 * 60 * 1000;
    const sessionKey = `enpage_viewed_${key}`;
    let isUnique = true;
    try {
      const last = Number(sessionStorage.getItem(sessionKey) || 0);
      if (last && Date.now() - last < cooldownMs) {
        isUnique = false;
      } else {
        sessionStorage.setItem(sessionKey, String(Date.now()));
      }
      const reloadKey = `enpage_last_hit_${key}`;
      const lastHit = Number(sessionStorage.getItem(reloadKey) || 0);
      if (lastHit && Date.now() - lastHit < 15000 && !opts.force) {
        return null;
      }
      sessionStorage.setItem(reloadKey, String(Date.now()));
    } catch {}

    const visitId = cleanId('vw');
    const payload = {
      id: visitId,
      source: String(opts.source || (globalThis.EnpageStore ? globalThis.EnpageStore.detectSource() : 'direct')).slice(0, 30) || 'direct',
      device: opts.device === 'mobile' ? 'mobile' : 'desktop',
      ...(opts.serviceId ? { serviceId: String(opts.serviceId).slice(0, 100) } : {}),
      unique: isUnique,
      at: new Date().toISOString(),
      createdAt: serverTimestamp(),
    };
    try {
      await setDoc(doc(db, 'creators', key, 'visits', visitId), payload);
    } catch (err) {
      if (err && (err.code === 'permission-denied' || String(err.message).includes('permission'))) {
        return null;
      }
      handleFirestoreError(err, OperationType.CREATE, `creators/${key}/visits/${visitId}`);
    }
    return payload;
  }

  async function getAnalytics(username) {
    const key = slugify(username);
    const out = {
      totalViews: 0,
      uniqueSessionViews: 0,
      dailyViews: {},
      sources: {},
      devices: { mobile: 0, desktop: 0 },
      serviceViews: {},
      recentEvents: [],
      updatedAt: new Date().toISOString(),
    };
    if (!key) return out;
    await waitForAuth();
    const q = query(collection(db, 'creators', key, 'visits'), orderBy('createdAt', 'desc'));
    let snap;
    try {
      snap = await getDocs(q);
    } catch (err) {
      handleFirestoreError(err, OperationType.LIST, `creators/${key}/visits`);
    }
    for (const d of snap.docs) {
      const ev = d.data();
      out.totalViews += 1;
      if (ev.unique) out.uniqueSessionViews += 1;
      const day = String(ev.at || toIso(ev.createdAt) || '').slice(0, 10);
      if (day) out.dailyViews[day] = (out.dailyViews[day] || 0) + 1;
      const src = ev.source || 'direct';
      out.sources[src] = (out.sources[src] || 0) + 1;
      const dev = ev.device === 'mobile' ? 'mobile' : 'desktop';
      out.devices[dev] = (out.devices[dev] || 0) + 1;
      if (ev.serviceId) {
        out.serviceViews[ev.serviceId] = (out.serviceViews[ev.serviceId] || 0) + 1;
      }
      if (out.recentEvents.length < 30) {
        out.recentEvents.push({
          id: d.id,
          at: ev.at || toIso(ev.createdAt),
          source: src,
          device: dev,
          serviceId: ev.serviceId || '',
          unique: Boolean(ev.unique),
        });
      }
    }
    return out;
  }

  // Register Firestore repository driver into EnpageStore when Firebase user session is active
  function installFirestoreDriver() {
    if (!globalThis.EnpageStore || globalThis.__enpageFirestoreDriverInstalled) return;
    globalThis.__enpageFirestoreDriverInstalled = true;

    const fallbackDriver = globalThis.EnpageStore.browserDriver;

    const isFirebaseSession = () => Boolean(auth.currentUser);

    const firestoreDriver = {
      name: 'firebase_firestore_enpage_database',

      async getAllCreators() {
        const user = auth.currentUser;
        if (!user) return fallbackDriver.getAllCreators();
        const q = query(collection(db, 'creators'), where('ownerUid', '==', user.uid));
        let snap;
        try {
          snap = await getDocs(q);
        } catch (err) {
          handleFirestoreError(err, OperationType.LIST, 'creators');
        }
        const out = {};
        for (const d of snap.docs) {
          const rec = await getCreatorForOwner(d.id);
          if (rec) out[d.id] = rec;
        }
        return out;
      },

      async getCreator(username) {
        if (isFirebaseSession()) {
          const own = await getCreatorForOwner(username);
          if (own) return own;
        }
        const pub = await getPublicCreator(username);
        if (pub) return pub;
        return fallbackDriver.getCreator(username);
      },

      async saveCreator(username, record) {
        if (isFirebaseSession()) {
          return saveCreatorDraft(username, record);
        }
        return fallbackDriver.saveCreator(username, record);
      },

      async migrateCreatorSlug(oldSlug, newSlug) {
        if (isFirebaseSession()) {
          return migrateSlug(oldSlug, newSlug);
        }
        return fallbackDriver.migrateCreatorSlug(oldSlug, newSlug);
      },

      async listOrders(username) {
        if (isFirebaseSession()) return listOrders(username);
        return fallbackDriver.listOrders(username);
      },

      async createOrder(username, orderInput) {
        const pub = await getPublicCreator(username);
        if (pub || isFirebaseSession()) return createOrder(username, orderInput);
        return fallbackDriver.createOrder(username, orderInput);
      },

      async updateOrderStatus(username, orderId, status) {
        if (isFirebaseSession()) return updateOrderStatus(username, orderId, status);
        return fallbackDriver.updateOrderStatus(username, orderId, status);
      },

      async deleteOrder(username, orderId) {
        if (isFirebaseSession()) return deleteOrder(username, orderId);
        return fallbackDriver.deleteOrder(username, orderId);
      },

      async listLeads(username) {
        if (isFirebaseSession()) return listLeads(username);
        return fallbackDriver.listLeads(username);
      },

      async createLead(username, leadInput) {
        const pub = await getPublicCreator(username);
        if (pub) return createLead(username, leadInput);
        return fallbackDriver.createLead(username, leadInput);
      },

      async updateLeadStatus(username, leadId, status) {
        if (isFirebaseSession()) return updateLeadStatus(username, leadId, status);
        return fallbackDriver.updateLeadStatus(username, leadId, status);
      },

      async getAnalytics(username) {
        if (isFirebaseSession()) return getAnalytics(username);
        return fallbackDriver.getAnalytics(username);
      },

      async recordPageView(username, meta) {
        const pub = await getPublicCreator(username);
        if (pub) return recordPageView(username, meta);
        return fallbackDriver.recordPageView(username, meta);
      },

      async recordServiceInterest(username, serviceId) {
        const pub = await getPublicCreator(username);
        if (pub) return recordPageView(username, { serviceId, force: true });
        return fallbackDriver.recordServiceInterest(username, serviceId);
      },

      async exportCreatorBundle(username) {
        const key = slugify(username);
        const creator = await this.getCreator(key);
        const orders = await this.listOrders(key);
        const analytics = await this.getAnalytics(key);
        return {
          exportedAt: new Date().toISOString(),
          schemaVersion: 2,
          driver: this.name,
          creator,
          orders,
          analytics,
        };
      },

      async importCreatorBundle(bundle) {
        if (!bundle || typeof bundle !== 'object' || !bundle.creator) {
          throw new Error('Invalid backup JSON file');
        }
        const key = slugify(bundle.creator.username || bundle.creator.name);
        if (!key) throw new Error('Backup is missing a creator username');
        await this.saveCreator(key, bundle.creator);
        return key;
      },
    };

    globalThis.EnpageStore.useDriver(firestoreDriver);
  }

  installFirestoreDriver();

  return {
    available: true,
    projectId: config.projectId,
    databaseId: config.firestoreDatabaseId,
    app,
    auth,
    db,
    currentUser: () => auth.currentUser || null,
    waitForAuth,
    ensureUserAndCreator,
    signInWithGoogle,emailLogin,accountState,quote,receipt,reviewer,watchPayment,watchAdmin,
    expireOwnAccount,
    clearLocalAccountCache,
    isAdminEmail,
    getIdToken:()=>auth.currentUser?auth.currentUser.getIdToken():Promise.resolve(''),
    resetEmail:email=>authMod.sendPasswordResetEmail(auth,email),
    signOut,
    getCreatorForOwner,
    getPublicCreator,
    saveCreatorDraft,
    publishCreator,
    unpublishCreator,
    listLeads,
    createLead,
    updateLeadStatus,
    listOrders,
    createOrder,
    updateOrderStatus,
    deleteOrder,
    recordPageView,
    getAnalytics,
    installFirestoreDriver,
  };
}

if (typeof window !== 'undefined') {
  window.EnpageFirebaseReady = initEnpageFirebase()
    .then((api) => {
      window.EnpageFirebase = api;
      return api;
    })
    .catch((err) => {
      const fallback = { available: false, error: err, currentUser: () => null, waitForAuth: async () => null };
      window.EnpageFirebase = fallback;
      return fallback;
    });
}
