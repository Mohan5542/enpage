'use strict';
const {initializeApp}=require('firebase-admin/app');
const {getAuth}=require('firebase-admin/auth');
const {getFirestore}=require('firebase-admin/firestore');
const {onSchedule}=require('firebase-functions/v2/scheduler');
const {sweep}=require('./expiry');
const app=initializeApp();
exports.expireEnpageDrafts=onSchedule({schedule:'every 5 minutes',maxInstances:1,timeoutSeconds:240},async()=>{
  const db=getFirestore(app,'ai-studio-enpage-09163048-da0c-41ed-bb97-b7dc04747ebf');
  const removed=await sweep(db,getAuth(app));
  console.log('Expired unpaid Enpage accounts',removed);
});
