// ============================================================
//  Приём жалоб с сайта и запись их в Google ТАБЛИЦУ
//  (каждая жалоба = новая строка)
// ============================================================
//  КАК НАСТРОИТЬ (один раз, ~5 минут):
//  1. Создайте новую Google Таблицу (sheets.google.com), назовите её, например, «Жалобы».
//  2. Придумайте любой длинный секретный пароль и вставьте его в SECRET ниже.
//     Тот же пароль потом пойдёт в config.json (reportSecret).
//  3. В таблице: Расширения → Apps Script. Удалите всё, что там есть,
//     вставьте весь этот файл и нажмите «Сохранить».
//     (Скрипт привязан к этой таблице, ID таблицы вписывать не нужно.)
//  4. Нажмите «Начать развёртывание» → «Новое развёртывание» → тип «Веб-приложение»:
//       Выполнять от имени: Я (ваш аккаунт)
//       У кого есть доступ: Все
//     Нажмите «Развернуть», разрешите доступ (Google попросит подтвердить аккаунт;
//     если пишет «приложение не проверено» → «Дополнительно» → «Перейти»).
//  5. Скопируйте «URL веб-приложения» (оканчивается на /exec).
//  6. Откройте config.json проекта и впишите:
//       "reportUrl": "ВАШ_URL_ИЗ_ШАГА_5",
//       "reportSecret": "ТОТ_ЖЕ_ПАРОЛЬ_ИЗ_ШАГА_2"
//  7. Перезапустите сервер (npm start).
//  8. Проверка: откройте URL /exec в браузере, должно появиться «Приёмник жалоб работает»,
//     а на сайте внизу любой страницы нажмите «Повідомити про проблему» и отправьте тест.
//
//  Если позже поменяете этот код, нужно снова «Развернуть» → «Управление развёртываниями»
//  → карандаш → «Новая версия», иначе сайт будет работать по старой версии.
//
//  Если скрипт создан не из таблицы (отдельный проект), впишите ID таблицы в SHEET_ID:
//  https://docs.google.com/spreadsheets/d/ВОТ_ЭТО_И_ЕСТЬ_ID/edit
// ============================================================

const SECRET = 'ВСТАВЬТЕ_СЕКРЕТНЫЙ_ПАРОЛЬ';
const SHEET_ID = '';            // можно оставить пустым, если скрипт открыт из самой таблицы
const SHEET_NAME = 'Жалобы';    // лист создастся сам
const TIMEZONE = 'Europe/Kiev';

const ROLES = { streamer: 'Стример', player: 'Игрок', visitor: 'Гость' };
const HEADER = ['Дата', 'Роль', 'Ник', 'Сообщение', 'Страница', 'Игра', 'Комната', 'Язык', 'Браузер', 'Статус'];

// Защита от «формул»: если текст начинается с = + - @, таблица сочла бы его формулой
function safe(v) {
  const s = String(v == null ? '' : v);
  return /^[=+\-@\t\r]/.test(s) ? "'" + s : s;
}

function getSheet() {
  const ss = SHEET_ID ? SpreadsheetApp.openById(SHEET_ID) : SpreadsheetApp.getActiveSpreadsheet();
  let sh = ss.getSheetByName(SHEET_NAME);
  if (!sh) {
    sh = ss.insertSheet(SHEET_NAME);
  }
  if (sh.getLastRow() === 0) {
    sh.appendRow(HEADER);
    sh.getRange(1, 1, 1, HEADER.length).setFontWeight('bold').setBackground('#eeeeee');
    sh.setFrozenRows(1);
    sh.setColumnWidth(4, 420);
    sh.getRange('D:D').setWrap(true);
  }
  return sh;
}

function doPost(e) {
  // Не даём двум жалобам записываться одновременно
  const lock = LockService.getScriptLock();
  try {
    lock.waitLock(10000);
    const d = JSON.parse(e.postData.contents);
    if (d.secret !== SECRET) return ContentService.createTextOutput('forbidden');

    const when = Utilities.formatDate(new Date(d.time || Date.now()), TIMEZONE, 'dd.MM.yyyy HH:mm:ss');
    getSheet().appendRow([
      when,
      ROLES[d.role] || 'Гость',
      safe(d.user),
      safe(d.text),
      safe(d.page),
      safe(d.game),
      safe(d.room),
      safe(d.lang),
      safe(d.agent),
      'Новая'                  // колонку «Статус» удобно менять вручную: Новая → В работе → Готово
    ]);
    return ContentService.createTextOutput('ok');
  } catch (err) {
    return ContentService.createTextOutput('error: ' + err);
  } finally {
    lock.releaseLock();
  }
}

// Для проверки: если открыть URL /exec в браузере, увидите это сообщение
function doGet() {
  return ContentService.createTextOutput('Приёмник жалоб работает');
}
