const clock = document.querySelector('.clock');
const numbers = Array.from(clock.querySelectorAll('[data-seconds]'));
const deadline = Date.parse(clock.dataset.deadline);
const plural = new Intl.PluralRules('ru');
const unitLabels = [
  { one: 'день', few: 'дня', many: 'дней' },
  { one: 'час', few: 'часа', many: 'часов' },
  { one: 'минута', few: 'минуты', many: 'минут' },
  { one: 'секунда', few: 'секунды', many: 'секунд' },
];

function updateCountdown() {
  const remaining = deadline - Date.now();
  let seconds = Math.max(0, Math.ceil(remaining / 1000));
  for (const [index, number] of numbers.entries()) {
    const unit = Number(number.dataset.seconds);
    const amount = Math.floor(seconds / unit);
    const value = String(amount).padStart(2, '0');
    if (number.textContent !== value) number.textContent = value;
    const label = number.nextElementSibling;
    const unitText = unitLabels[index][plural.select(amount)] ?? unitLabels[index].many;
    if (label.textContent !== unitText) label.textContent = unitText;
    seconds %= unit;
  }
  if (remaining > 0) window.setTimeout(updateCountdown, remaining % 1000 + 18);
}

updateCountdown();

if ('IntersectionObserver' in window) {
  const observer = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (!entry.isIntersecting || entry.intersectionRatio < .11) continue;
      entry.target.classList.add('is-revealed');
      observer.unobserve(entry.target);
    }
  }, { threshold: .12 });

  for (const section of document.querySelectorAll('.greeting, .timeline')) {
    section.classList.add('is-animated');
  }
  for (const element of document.querySelectorAll('[data-reveal], .programme .panel-photo, .closing .panel-photo')) {
    observer.observe(element);
  }
}
