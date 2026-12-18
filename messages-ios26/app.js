(() => {
  'use strict';
  const DAYS = ['duminică', 'luni', 'marți', 'miercuri', 'joi', 'vineri', 'sâmbătă'];
  const pad = (n) => String(n).padStart(2, '0');
  const hhmm = (d) => `${pad(d.getHours())}:${pad(d.getMinutes())}`;
  const startOfDay = (d) => new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
  const dayDiff = (ts) => Math.round((startOfDay(new Date()) - startOfDay(new Date(ts))) / 86400000);
  const esc = (s) => String(s).replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

  // Moment relativ: "daysAgo" zile in urma, la ora "time" (azi: nu mai tarziu de acum)
  const at = (daysAgo, time) => {
    const [h, m] = time.split(':').map(Number);
    const d = new Date(); d.setDate(d.getDate() - daysAgo); d.setHours(h, m, 0, 0);
    return Math.min(d.getTime(), Date.now() - 60000);
  };

  // Toate conversatiile sunt fictive.
  let convos = [
    { id: 1, name: 'Servicii Mobile', badge: 'P', kind: 'sms', messages: [
      { from: 'them', ts: at(0, '10:25'), text: 'Atenție la fraude! Nu accesa linkuri suspecte primite prin SMS, în special cele care promit rambursări sau premii.' } ] },
    { id: 2, name: 'Andrei Lungu', kind: 'imsg', messages: [
      { from: 'me', ts: at(2, '18:40'), text: 'Ai ajuns?' },
      { from: 'them', ts: at(2, '18:52'), text: 'Da, acum' },
      { from: 'them', ts: at(2, '18:52'), text: 'Mi-am luat telefonul și tastatura' } ] },
    { id: 3, name: 'Mama', initials: 'M', badge: 'P', kind: 'sms', messages: [
      { from: 'them', ts: at(4, '17:11'), text: 'Apeluri pierdute:\n14-12-2026 17:11:58' } ] },
    { id: 4, name: 'InfoNet', badge: 'R', kind: 'sms', messages: [
      { from: 'them', ts: at(4, '09:30'), text: 'IMPORTANT! Stimate client, vă informăm că în acest moment folosiți serviciul de Roaming și serviciile de date mobile sunt tarifate separat.' } ] },
    { id: 5, name: 'Marius Cojocaru', initials: 'MC', kind: 'imsg', messages: [
      { from: 'them', ts: at(6, '21:03'), text: 'De ce nu joci?' } ] },
    { id: 6, name: 'Livrare Rapidă', kind: 'sms', messages: [
      { from: 'them', ts: at(8, '12:15'), text: 'Coletul tău ajunge mâine între 10:00 și 14:00. Urmărește comanda în aplicație.' } ] },
    { id: 7, name: '+373 (60) 123456', badge: 'P', kind: 'sms', messages: [
      { from: 'them', ts: at(8, '08:47'), text: 'Rambursare pentru energie de 342,50 MDL. Consultați contul de client în aplicația furnizorului.' } ] },
    { id: 8, name: 'Verificare Cont', badge: 'P', kind: 'sms', messages: [
      { from: 'them', ts: at(10, '19:22'), text: 'Codul tău de verificare este 482913. Nu-l spune nimănui.' } ] },
    { id: 9, name: 'Tati', initials: 'T', kind: 'imsg', messages: [
      { from: 'me', ts: at(12, '15:30'), text: 'Ne vedem diseară?' },
      { from: 'them', ts: at(12, '15:41'), text: 'Da, ajung repede acasă' } ] },
    { id: 10, name: 'Ioana Popescu', initials: 'IP', kind: 'imsg', messages: [
      { from: 'them', ts: at(14, '20:10'), text: 'Mulțumesc pentru ajutor!' } ] },
    { id: 11, name: '4000', badge: 'P', kind: 'sms', messages: [
      { from: 'them', ts: at(1, '14:20'), text: 'Cererea ta a fost primită. Vei primi un răspuns în cel mai scurt timp.' },
      { from: 'me', ts: at(1, '14:23'), text: 'Mulțumesc' },
      { from: 'them', ts: at(1, '14:24'), text: 'Mesajul tău a fost înregistrat. Pentru informații suplimentare, contactează-ne.' } ] },
  ];
  let nextId = 100, activeId = null, editing = false, query = '';

  const $ = (id) => document.getElementById(id);
  const el = { app: $('app'), list: $('convoList'), listScreen: $('listScreen'), chatScreen: $('chatScreen'),
    messages: $('messages'), input: $('input'), send: $('sendBtn'), mic: $('micBtn'), search: $('searchInput'),
    empty: $('emptyState'), edit: $('editBtn'), video: $('videoBtn') };

  const PERSON = '<svg viewBox="0 0 40 40"><circle cx="20" cy="15.5" r="6.4" fill="#fff"/><path d="M7.5 36c0-7.4 5.2-11.4 12.5-11.4S32.5 28.6 32.5 36z" fill="#fff"/></svg>';
  const avatar = (c) => c.initials ? `<div class="av initials">${esc(c.initials)}</div>` : `<div class="av">${PERSON}</div>`;

  const last = (c) => c.messages[c.messages.length - 1];
  const listStamp = (ts) => {
    const n = dayDiff(ts), d = new Date(ts);
    if (n <= 0) return hhmm(d);
    if (n === 1) return 'ieri';
    if (n < 7) return DAYS[d.getDay()];
    return `${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}`;
  };
  const chatStamp = (ts) => {
    const n = dayDiff(ts), d = new Date(ts), t = hhmm(d);
    if (n <= 0) return `<b>Azi</b> ${t}`;
    if (n === 1) return `<b>Ieri</b> ${t}`;
    if (n < 7) return `<b>${DAYS[d.getDay()]}</b> ${t}`;
    return `<b>${pad(d.getDate())}.${pad(d.getMonth() + 1)}.${d.getFullYear()}</b> ${t}`;
  };

  function renderList() {
    const q = query.trim().toLowerCase();
    const rows = convos
      .filter((c) => !q || c.name.toLowerCase().includes(q) || c.messages.some((m) => m.text.toLowerCase().includes(q)))
      .sort((a, b) => (last(b) ? last(b).ts : 0) - (last(a) ? last(a).ts : 0));
    el.list.innerHTML = rows.map((c) => {
      const m = last(c);
      const preview = m ? m.text.replace(/\n+/g, ' ') : '';
      return `<li class="convo ${c.unread ? 'unread' : ''}" data-id="${c.id}">
        <button class="del" type="button" aria-label="Ștergeți"><svg width="12" height="3" viewBox="0 0 12 3"><rect width="12" height="3" rx="1.5" fill="#fff"/></svg></button>
        ${avatar(c)}
        <div class="convo-main">
          <div class="convo-line1"><span class="convo-name">${esc(c.name)}</span>
            <span class="convo-meta"><span>${m ? listStamp(m.ts) : ''}</span>
              <svg width="8" height="14" viewBox="0 0 8 14" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"><polyline points="1.2 1.2 6.8 7 1.2 12.8"/></svg></span></div>
          <div class="convo-preview">${c.badge ? `<span class="sim">${c.badge}</span>` : ''}${esc(preview)}</div>
        </div></li>`;
    }).join('');
    el.empty.hidden = rows.length > 0;
  }

  function renderChat() {
    const c = convos.find((x) => x.id === activeId); if (!c) return;
    $('capAvatar').innerHTML = avatar(c);
    $('capName').textContent = c.name;
    el.video.classList.toggle('hidden', c.kind === 'sms');
    el.input.placeholder = c.kind === 'sms' ? 'Mesaj text' : 'iMessage';
    el.send.classList.toggle('imsg', c.kind === 'imsg');
    let html = '', lastStamp = 0;
    c.messages.forEach((m, i) => {
      if (i === 0 || m.ts - lastStamp > 15 * 60 * 1000) {
        html += `<div class="stamp">${i === 0 ? `<div>${c.kind === 'sms' ? 'Mesaj text • SMS' : 'iMessage'}</div>` : ''}<div>${chatStamp(m.ts)}</div></div>`;
        lastStamp = m.ts;
      }
      const next = c.messages[i + 1];
      const end = !next || next.from !== m.from || next.ts - m.ts > 15 * 60 * 1000;
      const me = m.from === 'me';
      html += `<div class="row ${me ? 'me' : 'them'} ${end ? 'end' : ''}"><div class="bubble ${me ? c.kind : ''}">${esc(m.text)}</div></div>`;
    });
    el.messages.innerHTML = html;
    el.messages.scrollTop = el.messages.scrollHeight;
  }

  function openChat(id) {
    activeId = id;
    const c = convos.find((x) => x.id === id); c.unread = false;
    renderChat();
    el.chatScreen.classList.add('open'); el.chatScreen.setAttribute('aria-hidden', 'false');
    el.listScreen.classList.add('pushed');
  }
  function closeChat() {
    el.chatScreen.classList.remove('open'); el.chatScreen.setAttribute('aria-hidden', 'true');
    el.listScreen.classList.remove('pushed');
    el.input.value = ''; syncInput();
    activeId = null; renderList();
  }

  function syncInput() {
    el.input.style.height = 'auto';
    el.input.style.height = Math.min(el.input.scrollHeight, 120) + 'px';
    const has = el.input.value.trim().length > 0;
    el.send.hidden = !has; el.mic.hidden = has;
  }
  function sendMessage() {
    const text = el.input.value.trim(); if (!text) return;
    const c = convos.find((x) => x.id === activeId); if (!c) return;
    c.messages.push({ from: 'me', ts: Date.now(), text });
    el.input.value = ''; syncInput(); renderChat();
  }

  el.list.addEventListener('click', (e) => {
    const row = e.target.closest('.convo'); if (!row) return;
    const id = Number(row.dataset.id);
    if (e.target.closest('.del')) { convos = convos.filter((c) => c.id !== id); renderList(); return; }
    if (!editing) openChat(id);
  });
  $('backBtn').addEventListener('click', closeChat);
  el.input.addEventListener('input', syncInput);
  el.input.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); sendMessage(); } });
  el.send.addEventListener('click', sendMessage);
  el.search.addEventListener('input', () => { query = el.search.value; renderList(); });
  el.edit.addEventListener('click', () => {
    editing = !editing; el.app.classList.toggle('editing', editing); el.edit.textContent = editing ? 'Gata' : 'Editați';
  });
  $('composeBtn').addEventListener('click', () => {
    const name = (window.prompt('Către:') || '').trim(); if (!name) return;
    const c = { id: nextId++, name, kind: 'imsg', messages: [] };
    convos.push(c); renderList(); openChat(c.id);
  });

  renderList();
})();
