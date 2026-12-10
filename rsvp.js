const form = document.querySelector('#guest-form');
const endpoint = form?.dataset.endpoint;

if (endpoint) {
  const nameField = form.elements.namedItem('name');
  const choices = form.querySelector('.attendance');
  const submit = form.querySelector('button[type="submit"]');
  const status = form.querySelector('.rsvp-status');

  nameField.disabled = false;
  choices.disabled = false;
  submit.disabled = false;
  status.textContent = '';
  nameField.addEventListener('input', () => nameField.setCustomValidity(''));

  form.addEventListener('submit', async event => {
    event.preventDefault();
    if (submit.disabled) return;

    const values = new FormData(form);
    const name = String(values.get('name') ?? '').trim();
    if (!name) {
      nameField.setCustomValidity('Введите имя и фамилию.');
      nameField.reportValidity();
      return;
    }

    const attendance = values.get('attendance');
    submit.disabled = true;
    status.textContent = 'Отправляем ответ…';
    try {
      const response = await fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ name, attendance }),
        signal: AbortSignal.timeout(15000),
      });
      if (!response.ok || (await response.json()).sent !== true) {
        throw new Error('Delivery failed');
      }
      form.reset();
      status.textContent = 'Спасибо, ответ отправлен.';
    } catch {
      status.textContent = 'Ответ пока не отправлен. Попробуйте ещё раз.';
    } finally {
      submit.disabled = false;
    }
  });
}
