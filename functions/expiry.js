'use strict';
const week=7*86400000;
const owner='saimohan5942@gmail.com';
function eligible(account,receipt,start,now){
  const created=account?.createdAt?.toMillis?.();
  return Number.isFinite(start) && Number.isFinite(created) && created>=start && created+week<=now &&
    account.role==='creator' && typeof account.email==='string' && account.email.toLowerCase()!==owner &&
    (!receipt || receipt.state==='rejected');
}
async function sweep(db,auth,now=Date.now()){
  const settings=await db.doc('paymentSettings/upi').get();
  const start=settings.data()?.cleanupFrom?.toMillis();
  if(!Number.isFinite(start))return 0;
  let removed=0;
  const candidates=db.collection('users').where('createdAt','>=',new Date(start)).where('createdAt','<=',new Date(now-week));
  for await(const snap of candidates.stream()){
    const uid=snap.id,user=snap.data();
    if(uid!==user.uid||!eligible(user,null,start,now))continue;
    const bill=db.doc('manualPayments/'+uid);
    const pointers=await db.collection('creators').where('ownerUid','==',uid).get();
    if(pointers.docs.some(p=>p.data().published))continue;
    const canRemove=await db.runTransaction(async tx=>{
      const [current,payment]=await tx.getAll(snap.ref,bill);
      if(!eligible(current.data(),payment.data(),start,now))return false;
      tx.set(db.doc('expiredAccounts/'+uid),{at:new Date(now)});
      return true;
    });
    if(!canRemove)continue;
    try{await auth.deleteUser(uid);}catch(e){if(e.code!=='auth/user-not-found')throw e;}
    for(const pointer of pointers.docs){
      await db.runTransaction(async tx=>{
        const p=await tx.get(pointer.ref);
        if(p.data()?.ownerUid===uid && !p.data().published)tx.delete(pointer.ref);
      });
    }
    await db.doc('loginActivity/'+uid).delete();
    await db.recursiveDelete(snap.ref);
    removed++;
  }
  return removed;
}
module.exports={eligible,sweep};
