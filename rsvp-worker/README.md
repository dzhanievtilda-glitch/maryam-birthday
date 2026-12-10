# Подключение RSVP к Telegram

GitHub Pages обслуживает приглашение. Cloudflare Worker принимает ответы и отправляет имя гостя и его выбор в Telegram.

Разверните Worker из этой папки под аккаунтом владельца приглашения.

```sh
npx wrangler login
npx wrangler deploy
npx wrangler secret put TELEGRAM_BOT_TOKEN
npx wrangler secret put TELEGRAM_CHAT_ID
```

В личном чате получатель должен заранее запустить бота. Для группы добавьте бота в нужную группу и дайте ему право писать сообщения.

После тестового уведомления укажите HTTPS-адрес Worker с путём `/rsvp` в атрибуте `data-endpoint` формы в `index.html` и опубликуйте изменение. Токен и идентификатор чата хранятся в секретах Worker.
