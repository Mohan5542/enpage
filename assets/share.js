// Offline-friendly public copies. No account records or private storage are serialized.
window.PortfolioShare = (() => {
  async function transform(bytes, stream, limit) {
    const reader = new Blob([bytes]).stream().pipeThrough(stream).getReader();
    const chunks = [];
    let size = 0;
    for (;;) {
      const {done,value} = await reader.read();
      if (done) break;
      if ((size += value.length) > limit) {
        await reader.cancel();
        throw Error('Profile too large');
      }
      chunks.push(value);
    }
    return new Uint8Array(await new Blob(chunks).arrayBuffer());
  }

  async function encode(profile, address, compact) {
    const safe = ProfilePolicy.project(profile);
    if (!safe.name) throw Error('Please enter a name in Edit profile.');
    const card = {};
    for (const key of ['name','role','headline','website','instagram','linkedin','whatsapp','youtube','calendar']) {
      card[key] = safe[key];
    }
    const json = JSON.stringify(compact ? card : safe, (k,v) => {
      if (Array.isArray(v) && !v.length || v === false) return;
      if (['avatarUrl','imageUrl'].includes(k) && /^data:/i.test(v)) return;
      return v;
    });
    const bytes = new TextEncoder().encode(json);
    if (bytes.length > 65536) throw Error('Profile too large');
    const data = await transform(bytes,new CompressionStream('deflate'),1600);
    const fragment = btoa(String.fromCharCode(...data)).replaceAll('+','-').replaceAll('/','_').replace(/=+$/,'');
    return address+'#p1.'+fragment;
  }

  async function read(hash) {
    if (!/^#p1\.[\w-]{1,2140}$/.test(hash)) throw Error('Incomplete link');
    const data = atob(hash.slice(4).replaceAll('-','+').replaceAll('_','/'));
    const bytes = await transform(Uint8Array.from(data,c=>c.charCodeAt(0)),new DecompressionStream('deflate'),65536);
    const page = ProfilePolicy.project(JSON.parse(new TextDecoder().decode(bytes)));
    if (!page.name) throw Error('Invalid profile');
    return page;
  }

  function qrImage(url) {
    const code = qrcode(0,'M');
    code.addData(url,'Byte');
    code.make();
    const count = code.getModuleCount();
    const canvas = document.createElement('canvas');
    const scale = 8;
    canvas.width = canvas.height = (count+8)*scale;
    const ctx = canvas.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0,0,canvas.width,canvas.height);
    ctx.fillStyle = '#000';
    for (let y=0;y<count;y++) for (let x=0;x<count;x++) {
      if (code.isDark(y,x)) ctx.fillRect((x+4)*scale,(y+4)*scale,scale,scale);
    }
    return canvas.toDataURL();
  }

  function show(profile, address, published, username='') {
    const dialog = document.createElement('dialog');
    dialog.className='ep-share';
    dialog.setAttribute('aria-labelledby','shareTitle');
    dialog.innerHTML = `
      <button class="db-row-act" type="button" aria-label="Close" style="float:right">✕</button>
      <div class="kicker">${published?'Published profile':'Shared copy'}</div>
      <h2 id="shareTitle">Share your profile</h2>
      ${published?'<p>This link and QR open the published version. Draft edits stay private.</p>':`
        <p>Your short link will be available after the site owner publishes your public profile. A local draft does not reserve a username across devices.</p>
        <details><summary>Optional temporary link with embedded details</summary>
        <p>Anyone with the link can read and forward this copy. It cannot be recalled. After edits, create a new link and QR.</p>
        <p>Uploaded images stay on this device. Linked images and public contact details are included. Visitors can use your links to reach you.</p>
        <form>
          <label><input type="checkbox" name="compact"> Contact card only · name, role, headline and links</label>
          <label><input type="checkbox" required> I reviewed the details and approve sharing them.</label>
          <button class="btn btn-clay">Create link &amp; QR</button>
        </form></details>`}
      <p role="status"></p>
      <section hidden>
        <img alt="QR code for this profile">
        <input type="text" readonly aria-label="Share link">
        <div class="ep-actions">
          <button class="btn btn-clay">Copy link</button>
          <a class="btn btn-ghost" download="enpage-qr.png">Save QR</a>
          <a target="_blank" rel="noopener" class="db-row-act">Open profile ↗</a>
        </div>
      </section>
      ${username?`<div class="ep-export">
        <h3>${published?'Update your public page':'Prepare your public page'}</h3>
        <p>Export your public profile with photos, contact links, services and work for site owner review. Only send this file if you agree to publish its contents in the public repository. Previous versions can remain in Git history.</p>
        <button class="btn btn-ghost" id="exportPublic">Download public profile</button>
      </div>`:''}`;
    document.body.append(dialog);
    const find = s=>dialog.querySelector(s);
    find('button').onclick = ()=>dialog.close();
    dialog.onclose = ()=>dialog.remove();
    dialog.showModal();
    const status = find('[role=status]');
    if (username) find('#exportPublic').onclick=()=>{
      const record = {username,profile:ProfilePolicy.project(profile)};
      const link=document.createElement('a');
      link.download=username+'.public.json';
      link.href=URL.createObjectURL(new Blob([JSON.stringify(record,null,2)],{type:'application/json'}));
      link.click();
      setTimeout(()=>URL.revokeObjectURL(link.href),30000);
    };
    async function generate(event) {
      event?.preventDefault();
      status.textContent='Preparing link…';
      try {
        const url = published ? address : await encode(profile,address,find('[name=compact]').checked);
        find('img').src = find('[download]').href = qrImage(url);
        find('a[target]').href = find('[readonly]').value = url;
        find('section').hidden=false;
        find('details')?.remove();
        status.textContent='';
        find('.ep-actions button').onclick = async () => {
          try {
            await navigator.clipboard.writeText(url);
            status.textContent='Link copied';
          } catch {
            find('[readonly]').select();
            status.textContent='Copy the selected link.';
          }
        };
        if (navigator.share) {
          const share=document.createElement('button');
          share.className='db-row-act';
          share.textContent='Share…';
          share.onclick=()=>navigator.share({url}).catch(()=>{});
          find('.ep-actions').append(share);
        }
      } catch(error) {
        status.textContent = !published && !window.CompressionStream ? 'Use a recent browser to create a copy.' :
          error.message?.startsWith('Please') ? error.message : 'Too much text for a QR. Choose contact card only or shorten the details.';
      }
    }
    if (published) generate();
    else find('form').onsubmit=generate;
  }
  return {read,show,encode,qrImage};
})();
