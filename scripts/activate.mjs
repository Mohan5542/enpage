// Run in the project owner's Google Cloud Shell, never in a browser or public workflow.
import {execFileSync} from 'node:child_process';
import {readFileSync} from 'node:fs';
import {randomBytes} from 'node:crypto';
import {createInterface} from 'node:readline/promises';
import {fileURLToPath} from 'node:url';
process.chdir(fileURLToPath(new URL('..',import.meta.url)));
const {projectId,firestoreDatabaseId}=JSON.parse(readFileSync('firebase-applet-config.json'));
if(projectId!=='enpage-database'||!firestoreDatabaseId)throw Error('Check Firebase project');
const email='saimohan5942@gmail.com',host='mohan5542.github.io';
const token=execFileSync('gcloud',['auth','print-access-token'],{encoding:'utf8'}).trim();
async function call(url,method='GET',data){
  const response=await fetch(url,{method,headers:{Authorization:'Bearer '+token,'Content-Type':'application/json','X-Goog-User-Project':projectId},body:data?JSON.stringify(data):undefined});
  const result=await response.json();
  if(!response.ok)throw Error(result.error?.message||'Firebase request failed');
  return result;
}
const auth='https://identitytoolkit.googleapis.com/admin/v2/projects/'+projectId+'/config';
const accounts='https://identitytoolkit.googleapis.com/v1/projects/'+projectId+'/accounts';
const config=await call(auth);
const domains=[...new Set([...(config.authorizedDomains||[]),host])];
const account=async()=> (await call(accounts+':lookup','POST',{email:[email]})).users?.[0];
const existing=await account();
console.log('Project',projectId,'Firestore database',firestoreDatabaseId);
console.log('Keep all authorized domains, add',host,'and enable email/password authentication.');
console.log('Publish firestore.rules to the named database. This replaces its current rules.');
console.log(existing?'Keep the existing administrator identity.':'Create an unverified administrator identity for mailbox setup.');
const cli=createInterface({input:process.stdin,output:process.stdout});
const ask=async question=>(await cli.question(question+' [y/N] ')).trim().toLowerCase()==='y';
function deploy(target){
  execFileSync('npx',['--yes','firebase-tools@14','deploy','--project',projectId,'--only',target],{stdio:'inherit'});
}
try{
  if(!await ask('Proceed after reviewing the rules?'))process.exit(0);
  await call(auth+'?updateMask=authorizedDomains,signIn.email.enabled,signIn.email.passwordRequired','PATCH',
    {authorizedDomains:domains,signIn:{email:{enabled:true,passwordRequired:true}}});
  const updated=await call(auth);
  if(!updated.authorizedDomains.includes(host)||!updated.signIn?.email?.enabled)throw Error('Verify Firebase Auth configuration');
  if(!existing){
    // Only the mailbox owner can choose the password. Never print or persist this initial value.
    await call(accounts,'POST',{email,password:randomBytes(40).toString('base64url'),emailVerified:false});
    if(!await account())throw Error('Could not create the administrator identity');
  }
  deploy('firestore:rules');
  console.log('Open https://mohan5542.github.io/enpage/admin/ and choose Set or reset password. Complete verification in your mailbox and sign in to activate UPI.');
  if(await ask('Deploy scheduled expiry for new unpaid accounts? Requires Blaze billing and may incur Google Cloud charges.')){
    execFileSync('npm',['--prefix','functions','install','--ignore-scripts','--no-audit','--no-fund'],{stdio:'inherit'});
    deploy('functions:enpage-expiry');
  }
}finally{cli.close();}
