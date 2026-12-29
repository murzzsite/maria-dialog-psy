'use strict';
// A separate activation step puts the verified relay URL here. Never expose an unbound ref.
const LEAD_ENDPOINT = '';
const el = id => document.getElementById(id);
const menu = document.querySelector('.menu');
const nav = el('nav');
function toggleMenu(show) {
  nav.classList.toggle('open', show);
  menu.setAttribute('aria-expanded', String(show));
  menu.textContent = show ? 'Закрыть' : 'Меню';
}
menu.addEventListener('click', () => toggleMenu(!nav.classList.contains('open')));
nav.addEventListener('click', () => toggleMenu(false));
document.addEventListener('keydown', e => {
  if (e.key === 'Escape' && nav.classList.contains('open')) { toggleMenu(false); menu.focus(); }
});
const form = el('leadForm');
const statusLine = el('status');
function draft() {
  const format = el('format').value;
  const place = el('place').value;
  el('message').value = 'Мария, здравствуйте! ' +
    (el('format').selectedIndex ? 'Мой вопрос — «' + format + '». ' : 'Хочу подобрать формат консультации. ') +
    ['Мне удобно онлайн.', 'Мне удобно в Москве.', 'Мне удобно в Санкт-Петербурге.', 'Пока выбираю между личной и онлайн-встречей.'][el('place').selectedIndex] +
    ' Подскажите, пожалуйста, стоимость и ближайшее свободное время.';
  statusLine.textContent = '';
}
form.addEventListener('change', draft);
draft();
el('copy').addEventListener('click', async () => {
  try {
    await navigator.clipboard.writeText(el('message').value);
    statusLine.textContent = 'Текст скопирован. Теперь его можно вставить в переписку.';
  } catch {
    el('message').focus(); el('message').select();
    statusLine.textContent = 'Текст выделен. Выберите «Копировать» на вашем устройстве.';
  }
});
if (LEAD_ENDPOINT) {
  el('draft').hidden = true;
  el('live').disabled = false;
  el('live').hidden = false;
}
form.addEventListener('submit', async e => {
  e.preventDefault();
  if (!LEAD_ENDPOINT || el('live').disabled) return;
  const data = Object.fromEntries(new FormData(form));
  if (!data.name.trim() || data.contact.trim().length < 4) {
    statusLine.textContent = 'Проверьте имя и контакт для ответа.'; return;
  }
  el('live').disabled = true;
  statusLine.textContent = 'Отправляем…';
  try {
    const response = await fetch(LEAD_ENDPOINT, {method:'POST',headers:{'Content-Type':'application/json'},
      body:JSON.stringify({name:data.name.trim(),contact:data.contact.trim(),service:data.service,comment:data.place}),
      signal:AbortSignal.timeout(15000)});
    if (!response.ok || !(await response.json()).ok) throw Error('Delivery unconfirmed');
    form.reset();
    statusLine.textContent = 'Заявка отправлена. Спасибо!';
  } catch {
    statusLine.textContent = 'Отправка не подтверждена. Попробуйте позже или напишите Марии напрямую.';
  } finally { el('live').disabled = false; }
});