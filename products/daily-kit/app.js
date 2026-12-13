import { CONFIGS } from './config.js';
import {
  today,
  days,
  addDays,
  yen,
  due,
  cooling,
  forecast,
  eligible,
  matches,
  validate,
  safeLink,
  backupDue,
} from './logic.js';
const config = CONFIGS[document.body.dataset.app];
const $ = (s) => document.querySelector(s);
const key = `happy-daily-${config.slug}-v1`;
const blank = () => ({ version: 1, app: config.slug, items: [] });
let state = blank(),
  editing = null,
  photo = '',
  imageJob = 0,
  noticeTimer,
  loadError = '',
  picked = null;
function h(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k.startsWith('on')) n.addEventListener(k.slice(2), v);
    else if (v !== false && v !== null) n.setAttribute(k, v === true ? '' : String(v));
  }
  for (const k of kids.flat())
    if (k !== null && k !== undefined)
      n.append(k instanceof Node ? k : document.createTextNode(String(k)));
  return n;
}
function button(label, fn, attrs = {}) {
  return h('button', { type: 'button', onclick: fn, ...attrs }, label);
}
/** 画面下のお知らせ。undo を渡すと「元に戻す」ボタンも出す */
function say(message, undo) {
  const n = $('#notice');
  clearTimeout(noticeTimer);
  n.replaceChildren(
    message,
    ...(undo
      ? [
          button('元に戻す', () => {
            clearTimeout(noticeTimer);
            n.replaceChildren();
            undo();
          }),
        ]
      : []),
  );
  noticeTimer = setTimeout(
    () => {
      n.replaceChildren();
    },
    undo ? 10000 : 7000,
  );
}
// 最後にバックアップした日と「あとで」の期限（記録とは別のキーに保存。読めなくても記録には影響しない）
const backupKey = `${key}-backup`;
function backupMeta() {
  try {
    return JSON.parse(localStorage.getItem(backupKey)) || {};
  } catch {
    return {};
  }
}
function setBackupMeta(m) {
  try {
    localStorage.setItem(backupKey, JSON.stringify({ ...backupMeta(), ...m }));
  } catch {
    /* noop */
  }
}
/** バックアップのすすめ（記録が増えたのに、しばらくバックアップしていないとき）と、最後にバックアップした日 */
function drawBackup() {
  const meta = backupMeta();
  $('#backup-last').textContent = meta.last
    ? `最後のバックアップ: ${meta.last}`
    : 'まだバックアップを保存していません。';
  const box = $('#backup-reminder');
  if (loadError || !backupDue(meta, state.items.length)) {
    box.replaceChildren();
    return;
  }
  box.replaceChildren(
    h(
      'p',
      {},
      meta.last
        ? `最後のバックアップから${days(meta.last, today())}日たちました。新しい記録も保存しておきましょう。`
        : 'まだバックアップを保存していません。記録はこのブラウザの中だけにあるので、ブラウザのデータを消すと記録も消えます。',
    ),
    button('バックアップを保存', () => $('#export').click(), { class: 'primary' }),
    button('あとで', () => {
      setBackupMeta({ snooze: addDays(today(), 7) });
      drawBackup();
    }),
  );
}
try {
  const raw = localStorage.getItem(key);
  if (raw) state = validate(JSON.parse(raw), config);
} catch {
  loadError =
    '保存データを読み込めませんでした。元データを上書きしないよう保存を止めています。バックアップから復元してください。';
}
function save(next, restore = false) {
  if (loadError && !restore) {
    say(loadError);
    return false;
  }
  try {
    const checked = validate(next, config);
    localStorage.setItem(key, JSON.stringify(checked));
    state = checked;
    loadError = '';
    $('#load-error').textContent = '';
    render();
    return true;
  } catch (e) {
    say(
      e.name === 'QuotaExceededError'
        ? '保存容量が不足しています。写真を減らすか、バックアップして不要な記録を削除してください。'
        : `保存できませんでした。${e.message}`,
    );
    return false;
  }
}
function change(id, fn, message = '記録しました。') {
  const next = structuredClone(state);
  const item = next.items.find((i) => i.id === id);
  if (!item) return;
  fn(item);
  if (save(next)) say(message);
}
function lastDate(i) {
  return i.history?.at(-1) || i.last;
}
function stat(value, label) {
  return h('div', { class: 'stat' }, h('strong', {}, value), h('span', {}, label));
}
function summary() {
  const items = state.items;
  switch (config.slug) {
    case 'home-finder':
      return [
        [items.length, '登録した物'],
        [new Set(items.map((i) => i.room)).size, '部屋'],
        [items.filter((i) => i.photo).length, '写真付き'],
      ];
    case 'gap-time':
      return [
        [items.length, '小さなやること'],
        [items.reduce((s, i) => s + i.done.length, 0), 'できた回数'],
        [items.reduce((s, i) => s + i.done.length * i.minutes, 0) + '分', '記録した活動時間'],
      ];
    case 'cooldown-cart':
      return [
        [items.filter((i) => i.status === 'waiting').length, '考え中'],
        [items.filter((i) => i.status === 'waiting' && !cooling(i).left).length, '見直せる物'],
        [
          yen(items.filter((i) => i.status === 'skipped').reduce((s, i) => s + i.price, 0)),
          '見送った予定金額',
        ],
      ];
    case 'life-manual':
      return [
        [items.length, '生活の発見'],
        [items.filter((i) => i.pinned).length, 'お気に入り'],
        [items.reduce((s, i) => s + i.used, 0), '役立った回数'],
      ];
    case 'chore-meter':
      return [
        [items.filter((i) => due(i).left <= 0).length, 'そろそろの家事'],
        [items.filter((i) => lastDate(i) === today()).length, '今日済んだ家事'],
        [items.reduce((s, i) => s + i.history.length, 0), '完了の記録'],
      ];
    case 'refill-forecast':
      return [
        [items.length, '日用品'],
        [
          items.filter((i) => forecast(i).left !== null && forecast(i).left <= 7 && i.stock === 0)
            .length,
          '7日以内・ストックなし',
        ],
        [items.reduce((s, i) => s + i.stock, 0), '未開封のストック'],
      ];
  }
}
function setup() {
  $('#brand').textContent = config.name;
  $('#eyebrow').textContent = config.en;
  $('#title').textContent = config.title;
  $('#lead').textContent = config.lead;
  $('#symbol').textContent = config.icon;
  $('#add').textContent = `＋ ${config.add}`;
  $('#load-error').textContent = loadError;
  $('#tips').textContent = {
    'home-finder':
      '収納場所は「部屋 → 棚 → 引き出し」のように具体的に。別名も登録すると見つけやすくなります。',
    'gap-time':
      '条件に合う候補だけを表示します。完了した活動は繰り返せます。活動時間は登録した所要時間の合計です。',
    'cooldown-cart':
      '見送った予定金額は、実際の貯金額ではありません。期限になると、この画面で見直せます。',
    'life-manual':
      '検索はタイトル・カテゴリ・場面・メモが対象。「役立った」を押すと、頼れるメモが育ちます。',
    'chore-meter': '間隔は自分の目安です。完了を押すと、その日を基準に次の目安を計算します。',
    'refill-forecast':
      '予報は直近5回の平均使用日数です。履歴がなければ予想日数を使います。容量や使う人数が変わると誤差が出ます。',
  }[config.slug];
  const filters = $('#filters');
  const selectControl = (id, label, values) =>
    h(
      'label',
      {},
      label,
      h(
        'select',
        { id, onchange: render },
        values.map(([value, name]) => h('option', { value }, name)),
      ),
    );
  if (config.slug === 'gap-time')
    filters.append(
      selectControl('minutes', '空き時間', [
        [15, '15分'],
        [5, '5分'],
        [10, '10分'],
        [30, '30分'],
        [60, '60分'],
        [180, '180分'],
      ]),
      selectControl('place', 'いまいる場所', [
        ['家', '家'],
        ['外出先', '外出先'],
      ]),
      selectControl('energy', 'いまの気力', [
        [1, '少なめ'],
        [2, 'ふつう'],
        [3, '元気'],
      ]),
      button(
        'ひとつ選んで！',
        () => {
          const list = visible();
          if (!list.length) {
            say('条件に合う候補がありません。時間や気力を変えてみてください。');
            return;
          }
          picked = list[Math.floor(Math.random() * list.length)].id;
          render();
          document
            .querySelector('[data-picked]')
            ?.scrollIntoView({
              behavior: matchMedia('(prefers-reduced-motion: reduce)').matches
                ? 'instant'
                : 'smooth',
              block: 'center',
            });
        },
        { class: 'primary' },
      ),
    );
  else if (config.slug === 'cooldown-cart')
    filters.append(
      selectControl('filter', '表示する記録', [
        ['waiting', '考え中'],
        ['all', 'すべて'],
        ['bought', '買った'],
        ['skipped', '見送った'],
      ]),
    );
  else if (config.slug === 'life-manual')
    filters.append(
      selectControl('filter', '表示する記録', [
        ['all', 'すべて'],
        ['pinned', 'お気に入り'],
        ...['買い物', '料理', '服・洗濯', 'お出かけ', '家事', 'その他'].map((v) => [v, v]),
      ]),
    );
  else if (config.slug === 'chore-meter')
    filters.append(
      selectControl('filter', '表示する家事', [
        ['all', 'すべて'],
        ['due', 'そろそろ'],
        ['today', '今日完了'],
      ]),
    );
  else if (config.slug === 'refill-forecast')
    filters.append(
      selectControl('filter', '表示する日用品', [
        ['all', 'すべて'],
        ['shopping', '買い物候補'],
        ['closed', '使用中なし'],
      ]),
    );
  $('#fields').replaceChildren(
    ...config.fields.map((f) => {
      const attrs = { name: f.key, id: `field-${f.key}`, required: !!f.required };
      let control;
      if (f.type === 'select')
        control = h(
          'select',
          attrs,
          f.options.map(([value, label]) => h('option', { value }, label)),
        );
      else if (f.type === 'textarea')
        control = h('textarea', { ...attrs, maxlength: f.maxLength, rows: 4 });
      else
        control = h('input', {
          ...attrs,
          type: f.type,
          min: f.min ?? null,
          max: f.type === 'date' ? today() : (f.max ?? null),
          step: f.type === 'number' ? 1 : null,
          maxlength: f.maxLength ?? null,
        });
      return h('label', {}, f.label, control);
    }),
  );
  $('#photo-area').hidden = !config.photo;
  $('#search').addEventListener('input', render);
  $('#add').onclick = () => openEditor();
  $('#close').onclick = () => $('#editor').close();
  $('#editor').addEventListener('close', () => {
    imageJob++;
  });
  $('#demo').onclick = () => {
    const samples = config.samples();
    if (
      !confirm(
        `お試しデータを${samples.length}件追加しますか？自分の記録とは区別して削除できます。`,
      )
    )
      return;
    const items = samples.map((i) => ({
      id: crypto.randomUUID(),
      ...i,
      name: `${i.name}（お試し）`,
    }));
    if (save({ ...state, items: [...state.items, ...items] })) say('お試しデータを追加しました。');
  };
  $('#form').onsubmit = submit;
  $('#photo').onchange = readPhoto;
  $('#remove-photo').onclick = () => {
    imageJob++;
    photo = '';
    $('#photo').value = '';
    $('#photo-message').textContent = '写真を外しました。';
    $('#save').disabled = false;
  };
  $('#load-error').after(h('div', { id: 'backup-reminder', class: 'reminder' }));
  $('.backup').append(h('p', { id: 'backup-last' }));
  $('#export').onclick = () => {
    if (loadError) {
      say('保存済みの記録を読み込めていないため、バックアップを作れません。');
      return;
    }
    setBackupMeta({ last: today() });
    drawBackup();
    const url = URL.createObjectURL(
      new Blob([JSON.stringify(state, null, 2)], { type: 'application/json' }),
    );
    const a = h('a', { href: url, download: `${config.slug}-${today()}.json` });
    document.body.append(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10000);
  };
  $('#import').onchange = async (e) => {
    const file = e.target.files[0];
    if (!file) return;
    try {
      if (file.size > 110 * 1024 * 1024) throw Error('ファイルが大きすぎます。');
      const data = validate(JSON.parse(await file.text()), config);
      if (
        confirm(`${data.items.length}件のデータで、このアプリの記録を置き換えますか？`) &&
        save(data, true)
      )
        say('復元しました。');
    } catch (err) {
      say(`復元できませんでした。${err.message}`);
    } finally {
      e.target.value = '';
    }
  };
  window.addEventListener('storage', (e) => {
    if (e.key !== key) return;
    try {
      state = e.newValue ? validate(JSON.parse(e.newValue), config) : blank();
      loadError = '';
      $('#load-error').textContent = '';
      if ($('#editor').open) $('#editor').close();
      render();
      say('別のタブの更新を反映しました。');
    } catch {
      loadError = '別のタブの記録を読み込めません。バックアップから復元してください。';
      $('#load-error').textContent = loadError;
    }
  });
  window.addEventListener('focus', render);
  document.addEventListener('visibilitychange', () => {
    if (!document.hidden) render();
  });
  setInterval(() => {
    if (!document.hidden) render();
  }, 60000);
  render();
}
function visible() {
  let list = state.items.filter((i) => matches(i, $('#search').value));
  const filter = $('#filter')?.value;
  switch (config.slug) {
    case 'gap-time':
      list = list
        .filter((i) =>
          eligible(i, Number($('#minutes').value), $('#place').value, Number($('#energy').value)),
        )
        .sort((a, b) => a.done.length - b.done.length);
      break;
    case 'cooldown-cart':
      list = list
        .filter((i) => filter === 'all' || i.status === filter)
        .sort((a, b) => cooling(a).left - cooling(b).left);
      break;
    case 'life-manual':
      list = list
        .filter((i) => filter === 'all' || (filter === 'pinned' ? i.pinned : i.category === filter))
        .sort((a, b) => Number(b.pinned) - Number(a.pinned) || b.used - a.used);
      break;
    case 'chore-meter':
      list = list
        .filter(
          (i) =>
            filter === 'all' || (filter === 'due' ? due(i).left <= 0 : lastDate(i) === today()),
        )
        .sort((a, b) => due(a).left - due(b).left);
      break;
    case 'refill-forecast':
      list = list
        .filter(
          (i) =>
            filter === 'all' ||
            (filter === 'closed'
              ? !i.opened
              : i.stock === 0 && (!i.opened || forecast(i).left <= 7)),
        )
        .sort((a, b) => (forecast(a).left ?? -999) - (forecast(b).left ?? -999));
      break;
    default:
      list.reverse();
  }
  return list;
}
function render() {
  if (!$('#cards')) return;
  drawBackup();
  $('#stats').replaceChildren(...summary().map(([v, l]) => stat(v, l)));
  const list = visible();
  $('#count').textContent = `${list.length}件を表示 / 全${state.items.length}件`;
  $('#cards').replaceChildren(
    ...(list.length
      ? list.map(card)
      : [
          h(
            'div',
            { class: 'empty' },
            h('span', { 'aria-hidden': 'true' }, config.icon),
            h(
              'h2',
              {},
              state.items.length ? '条件に合う記録がありません' : '今日から、ちょっと楽に。',
            ),
            h('p', {}, state.items.length ? '検索や絞り込みを変えてみてください。' : config.empty),
          ),
        ]),
  );
}
function card(i) {
  const body = h('div', { class: 'card-body' });
  const top = h('div', { class: 'card-top' }, h('h2', {}, i.name));
  body.append(top);
  const p = (s, cl = 'detail') => body.append(h('p', { class: cl }, s));
  const badge = (s) => body.append(h('span', { class: 'badge' }, s));
  const actions = h('div', { class: 'actions' });
  const action = (s, fn, disabled = false, primary = false) =>
    actions.append(button(s, fn, { disabled, class: primary ? 'primary' : '' }));
  switch (config.slug) {
    case 'home-finder':
      badge(i.room);
      p(i.spot, 'big location');
      if (i.tags) p(`別名: ${i.tags}`);
      break;
    case 'gap-time':
      badge(`${i.minutes}分 · ${i.place} · 気力${i.energy}`);
      p(`${i.done.length}回できた`, 'big');
      if (i.done.length) p(`最後の完了 ${i.done.at(-1)}`);
      if (i.id === picked) badge('✦ 今はこれをやってみよう');
      action(
        'できた！',
        () => change(i.id, (x) => x.done.push(today()), '小さな「できた」を記録しました。'),
        false,
        true,
      );
      action(
        '1回戻す',
        () => change(i.id, (x) => x.done.pop(), '最後の完了を取り消しました。'),
        !i.done.length,
      );
      break;
    case 'cooldown-cart': {
      const c = cooling(i);
      badge({ waiting: '考え中', bought: '買った', skipped: '見送った' }[i.status]);
      p(yen(i.price), 'big');
      p(
        i.status === 'waiting'
          ? c.left
            ? `あと${c.left}日寝かせよう · ${c.date}に見直し`
            : 'ひと呼吸おけました。今も欲しい？'
          : '判断を記録しました。',
      );
      if (i.url)
        body.append(
          h(
            'a',
            { href: safeLink(i.url), target: '_blank', rel: 'noopener noreferrer' },
            '商品ページを見る ↗',
          ),
        );
      if (i.status === 'waiting') {
        action(
          'やっぱり買う',
          () => change(i.id, (x) => (x.status = 'bought'), '買う判断を記録しました。'),
          c.left > 0,
          true,
        );
        action('今回は見送る', () =>
          change(i.id, (x) => (x.status = 'skipped'), '見送る判断を記録しました。'),
        );
      } else action('考え中に戻す', () => change(i.id, (x) => (x.status = 'waiting')));
      break;
    }
    case 'life-manual':
      badge(i.category);
      if (i.trigger) p(i.trigger, 'location');
      p(`${i.used}回役立った`, 'detail');
      action(i.pinned ? '★ お気に入り解除' : '☆ お気に入り', () =>
        change(i.id, (x) => (x.pinned = !x.pinned)),
      );
      action('役立った ＋1', () => change(i.id, (x) => x.used++), false, true);
      action('1回戻す', () => change(i.id, (x) => x.used--), !i.used);
      break;
    case 'chore-meter': {
      const d = due(i);
      badge(i.room);
      p(
        d.left < 0
          ? `${-d.left}日、目安を過ぎています`
          : d.left === 0
            ? '今日が目安'
            : `あと${d.left}日`,
        'big',
      );
      body.append(
        h('progress', { max: 100, value: d.progress, 'aria-label': '次の家事の目安までの経過' }),
      );
      p(`前回 ${d.last} · ${i.interval}日ごと`);
      action(
        lastDate(i) === today() ? '今日は完了済み' : '今日やった！',
        () =>
          change(i.id, (x) => x.history.push(today()), 'おつかれさま！次の目安を更新しました。'),
        lastDate(i) === today(),
        true,
      );
      action(
        '最後の完了を戻す',
        () => change(i.id, (x) => x.history.pop(), '最後の記録を取り消しました。'),
        !i.history.length,
      );
      break;
    }
    case 'refill-forecast': {
      const f = forecast(i);
      badge(`ストック ${i.stock}個`);
      p(
        !i.opened
          ? '使用中の物なし'
          : f.left < 0
            ? '予想日を過ぎています'
            : f.left === 0
              ? '今日が使い切り予想'
              : `あと約${f.left}日`,
        'big',
      );
      p(
        f.date
          ? `予想 ${f.date} · 開封 ${i.opened}`
          : '新しい物を開けたら、開封を記録してください。',
      );
      p(
        f.samples
          ? `直近${f.samples}回の平均: ${f.duration}日`
          : `初期の予想: ${f.duration}日（まだ履歴なし）`,
      );
      if (i.opened)
        action(
          '今日使い切った',
          () =>
            change(
              i.id,
              (x) => {
                x.cycles.push({ start: x.opened, end: today() });
                x.opened = '';
              },
              '使用期間を記録しました。次の開封も記録できます。',
            ),
          days(i.opened, today()) < 1,
          true,
        );
      else {
        action(
          i.stock ? 'ストックを今日開封' : '購入分を今日開封',
          () =>
            change(i.id, (x) => {
              x.opened = today();
              x.stock = Math.max(0, x.stock - 1);
            }),
          false,
          true,
        );
        if (i.cycles.length)
          action('使い切りを取り消す', () =>
            change(i.id, (x) => {
              x.opened = x.cycles.pop().start;
            }),
          );
      }
      action('ストック ＋1', () => change(i.id, (x) => x.stock++), i.stock >= 99);
      if (i.opened === today())
        p('開封当日の使い切りは、使用日数を計算できないため記録できません。');
      if (i.cycles.length)
        body.append(
          h(
            'details',
            {},
            h('summary', {}, '使用期間の履歴'),
            h(
              'ul',
              {},
              i.cycles
                .slice(-5)
                .reverse()
                .map((c) => h('li', {}, `${c.start} → ${c.end}（${days(c.start, c.end)}日）`)),
            ),
          ),
        );
      break;
    }
  }
  if (i.note) p(i.note, 'note');
  body.append(
    actions,
    h(
      'div',
      { class: 'edit-actions' },
      button('編集', () => openEditor(i)),
      button(
        '削除',
        () => {
          if (!confirm(`「${i.name}」を履歴ごと削除しますか？`)) return;
          const at = state.items.findIndex((x) => x.id === i.id);
          if (save({ ...state, items: state.items.filter((x) => x.id !== i.id) }))
            say(`「${i.name}」を削除しました。`, () => {
              if (state.items.some((x) => x.id === i.id)) return;
              const items = [...state.items];
              items.splice(Math.min(at, items.length), 0, i);
              if (save({ ...state, items })) say('元に戻しました。');
            });
        },
        { class: 'danger' },
      ),
    ),
  );
  return h(
    'article',
    {
      class: `card${picked === i.id ? ' picked' : ''}`,
      'data-picked': picked === i.id ? true : null,
    },
    i.photo
      ? h('img', { class: 'cover', src: i.photo, alt: `${i.name}の写真`, loading: 'lazy' })
      : null,
    body,
  );
}
function openEditor(i) {
  editing = i?.id || null;
  photo = i?.photo || '';
  imageJob++;
  $('#form').reset();
  $('#save').disabled = false;
  $('#form-error').textContent = '';
  $('#photo-message').textContent = photo ? '写真が登録されています。' : '';
  $('#editor-title').textContent = i ? '記録を編集' : config.add;
  for (const f of config.fields) {
    const control = $(`#field-${f.key}`);
    control.value = i
      ? i[f.key]
      : typeof f.value === 'function'
        ? f.value()
        : (f.value ?? f.options?.[0][0] ?? '');
    if (f.type === 'date') control.max = today();
  }
  $('#editor').showModal();
}
function submit(e) {
  e.preventDefault();
  const old = state.items.find((i) => i.id === editing);
  const item = old
    ? structuredClone(old)
    : { id: crypto.randomUUID(), ...structuredClone(config.defaults) };
  for (const f of config.fields) {
    const v = $(`#field-${f.key}`).value;
    item[f.key] = f.type === 'number' ? Number(v) : v.trim();
  }
  if (config.photo) item.photo = photo;
  const next = {
    ...state,
    items: editing ? state.items.map((i) => (i.id === editing ? item : i)) : [...state.items, item],
  };
  try {
    validate(next, config);
  } catch {
    $('#form-error').textContent =
      '入力内容を確認してください。日付は未来や保存済みの履歴と矛盾する日にできません。記録は300件までです。';
    return;
  }
  if (save(next)) {
    $('#editor').close();
    say('保存しました。');
  }
}
async function readPhoto(e) {
  const f = e.target.files[0];
  if (!f) return;
  const job = ++imageJob;
  $('#save').disabled = true;
  try {
    if (f.size > 10 * 1024 * 1024) throw Error('写真は10MB以下にしてください。');
    const url = await new Promise((resolve, reject) => {
      const r = new FileReader();
      r.onload = () => resolve(r.result);
      r.onerror = () => reject(Error('読み込みに失敗しました。'));
      r.readAsDataURL(f);
    });
    const img = new Image();
    img.src = url;
    await img.decode();
    const scale = Math.min(1, 600 / Math.max(img.width, img.height));
    const c = document.createElement('canvas');
    c.width = Math.max(1, Math.round(img.width * scale));
    c.height = Math.max(1, Math.round(img.height * scale));
    const ctx = c.getContext('2d');
    ctx.fillStyle = '#fff';
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(img, 0, 0, c.width, c.height);
    const result = c.toDataURL('image/jpeg', 0.7);
    if (result.length > 350000) throw Error('もっと小さい写真を選んでください。');
    if (job === imageJob) {
      photo = result;
      $('#photo-message').textContent = '写真を準備しました。保存すると反映されます。';
      $('#form-error').textContent = '';
    }
  } catch (err) {
    if (job === imageJob)
      $('#form-error').textContent = err.message || 'この写真を読み込めません。';
  } finally {
    if (job === imageJob) $('#save').disabled = false;
  }
}
setup();
