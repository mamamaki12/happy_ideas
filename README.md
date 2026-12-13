# ひらめき工房（happy_ideas）

## 新作: 家族の記録と、俳句の広場

| アプリ | できること |
|---|---|
| [法要ごよみ](products/hoyo/) | 命日から初七日〜五十回忌と祥月命日を計算（関西式の数え方にも対応）。法要ごとの準備の目安・直前の土曜日へのずらし・お布施のメモ、家族のカレンダー用ファイル（.ics）、家族へのリンク共有 |
| [ぽんぽん日記](products/ponpon/) | 子どものうんち（7段階のかたさ）・おくすり・トイレにすわったをワンタップで記録。何日出ていないか、月のカレンダー、ごほうびシール、受診のときに見せる2週間・4週間のまとめ（印刷・文章コピー） |
| [句ひろば](products/kuhiroba/) | 季語のお題（週替わり）で一句。五・七・五の音の数、写真を添えた句帳、みんなの広場（いいね・報告で自動非表示・自分の句を下げる） |

法要ごよみとぽんぽん日記は、記録を端末の中だけに保存します。句ひろばの「みんなの広場」は、下の Cloudflare Pages の設定をしたときだけ動き、GitHub Pages では「準備中」と出て句帳だけ使えます。

## 暮らしの新作アプリ6つ

| アプリ | できること |
|---|---|
| [どこだっけ](products/home-finder/) | 写真・部屋・収納場所・別名で持ち物を検索 |
| [すきまスイッチ](products/gap-time/) | 時間・場所・気力で活動を絞り、ひとつ提案。完了・取り消しも記録 |
| [ひと晩カート](products/cooldown-cart/) | 欲しい物を一定期間寝かせ、買う・見送るを記録 |
| [わたしの攻略本](products/life-manual/) | 生活の発見を検索・お気に入り・役立った回数で振り返る |
| [そろそろ家事](products/chore-meter/) | 家事の間隔と完了日から次の目安を表示。完了取り消し対応 |
| [なくなる前に](products/refill-forecast/) | 開封・使い切り・未開封ストックを記録し、直近5回の平均から予報 |

どれもアカウント・外部API不要。スマホ対応、編集・削除・お試しデータ・アプリ別JSONバックアップと復元付きです。詳しい使い方と制約は [暮らしのアプリガイド](docs/daily-apps.md) にあります。

- ◈ **モトログ** → [`products/use-value/`](products/use-value/) — 写真付きの持ち物を登録し、使うたびに1回あたりの購入額を表示。目標達成・満足度・未使用順の並び替え・JSONバックアップと復元に対応。データはブラウザ内に保存します。使用回数は1日に複数回記録でき、最後の1回を取り消せます。持ち物200件まで。写真はJPEGに縮小して保存し、容量不足は画面に表示します。ブラウザのデータ削除で記録も消えるため、定期的にバックアップしてください。

Webブラウザの機能（カメラ・通知・位置情報・センサー・マイク・音声認識・WebRTC など）を使った**100個のアプリアイデア**と、その**動く試作100個**、さらに **Claude API を使うAIアプリ10個**を集めたリポジトリです（合計110個）。

- 試作はすべてアカウント不要・外部ライブラリなし。AIアプリ以外は端末内保存だけ
- 実現性の判定: Webだけで製品にできる 60 ／ 制約あり 43（AIアプリ10を含む） ／ 技術検証どまり 7
- テスト: 単体 114件、E2E 505件（全試作の起動・操作・XSSファズ・アクセシビリティ・AI中継）

- ㊞ **製品版: ラリーメーカー** → [`products/rally/`](products/rally/)（競合調査後の1位。サーバーなしの位置情報スタンプラリー）
- 📔 **製品版: 推し活手帳** → [`products/oshi-techo/`](products/oshi-techo/)（2位。支出・当落・予定・写真・年間まとめ）
- 📷 **てもとフォト（写真編集）** → [`products/photo-editor/`](products/photo-editor/)（写真を端末の外に出さずに編集。RAW（DNG の現像・各社 RAW のプレビュー）とグリッド（2〜9枚を1枚に）にも対応。一般的な写真編集アプリとの比較は [`docs/photo-editor.md`](docs/photo-editor.md)）
- 🤖 **Claude API を使うアプリ10個** → [`docs/ai-apps.md`](docs/ai-apps.md)（中継サーバー・回数制限・プロンプトインジェクション対策。サーバー未設定ならデモ表示）
- ⚔ 競合調査: [`docs/competition.md`](docs/competition.md)
- 🚀 公開と検証のプラン: [`docs/launch-plan.md`](docs/launch-plan.md)
- 📊 市場調査: [`docs/market-research.md`](docs/market-research.md)
- 💡 アイデア100: [`ideas/IDEAS.md`](ideas/IDEAS.md)
- 🔬 機能ごとの実現性レポート: [`docs/feasibility.md`](docs/feasibility.md)（試作ごと: [`docs/feasibility-apps.md`](docs/feasibility-apps.md)）
- 🏆 おすすめの次の一手: [`docs/recommendations.md`](docs/recommendations.md)
- 🔒 セキュリティ: [`docs/security.md`](docs/security.md)
- 📝 開発メモ: [`docs/NOTES.md`](docs/NOTES.md)

## 動かし方

```bash
python3 -m http.server 4173   # = npm run serve。http://localhost:4173 で開く（ページは生成済み）
```

詳しい手順（スマホで試す・AIアプリを本物の Claude で動かす・サーバー機能・テスト・よくあるつまずき）は **[`docs/local-setup.md`](docs/local-setup.md)**、アプリごとの場所と準備することは **[`docs/app-list.md`](docs/app-list.md)** にあります。

カメラ・マイク・位置情報は **HTTPS または localhost** でしか動きません。スマホで試す場合は GitHub Pages などHTTPSで配信してください。

## スマホで試す（GitHub Pages で公開）

カメラ・位置情報・マイクは HTTPS が必要なので、GitHub Pages で公開するとスマホでそのまま試せます。

1. GitHub のリポジトリで **Settings → Pages → Build and deployment → Source** を **「GitHub Actions」** にする
2. このブランチを `main` にマージする（または Actions タブから「Deploy to GitHub Pages」を手動実行）
3. テストが通ると `https://<ユーザー名>.github.io/happy_ideas/` に公開される

iPhone で通知を試すときは、Safari の共有ボタンから「ホーム画面に追加」してから開いてください。

### 参加人数の集計・句ひろばの広場も使う場合（Cloudflare Pages）

ラリーメーカーの「参加状況」（参加・完走の人数）と、句ひろばの「みんなの広場」は、小さなサーバー（Cloudflare Pages Functions + D1）があるときだけ動きます。GitHub Pages では自動的にオフ（句ひろばは「準備中」の表示）になり、それ以外の機能はそのまま使えます。

1. Cloudflare Pages でこのリポジトリをつなぎ、ビルドコマンド `npm run site`、出力ディレクトリ `_site`
2. `npx wrangler d1 create happy-ideas` → `wrangler.toml` に database_id を記入
3. `npx wrangler d1 execute happy-ideas --remote --file=server/schema.sql`（新しい版に更新したときも、もう一度実行してください。足りない表を足すだけで、記録は消えません）
4. Pages の設定で D1 バインディング `DB` を追加

集計APIのコードは [`functions/api/rally/`](functions/api/rally/)、テストは `tests/unit/rally-api.test.js`（本物のSQLiteで実行）。句ひろばの広場のAPIは [`functions/api/haiku/`](functions/api/haiku/)、テストは `tests/unit/haiku-api.test.js`。投稿・いいね・報告は同じ回線から1日の上限まで（`server/limits.js`）、別々の回線から3件報告された句は自動で非表示になります。

推し活手帳の**サーバー通知**も同じ D1 を使います。`node scripts/vapid-keys.mjs` で鍵を作り、Pages の環境変数に `VAPID_PUBLIC_KEY`、通知送信用 Worker（[`wrangler.push.toml`](wrangler.push.toml)、15分ごとのCron）に公開鍵・秘密鍵を `wrangler secret` で登録します。

## チェック

```bash
npm run security     # 静的セキュリティチェック（CSP・innerHTML禁止など）
npm run unit         # ロジックの単体テスト
npx playwright test  # 全試作の起動・操作テスト（スマホ幅のChromium）
npm run check        # 上記すべて
```

## 構成

```
index.html, gallery.*   ギャラリー（トップページ）
ideas/ideas.js          100アイデアのデータ（唯一の元データ）
apps/<slug>/app.js      各試作（index.html は build で生成）
shared/lib.js           共通ユーティリティ（DOM組み立て・保存・通知・カメラ・位置情報…）
shared/style.css        共通スタイル（ライト/ダーク対応）
sw.js                   オフライン対応・通知用 Service Worker
scripts/                生成スクリプト・セキュリティチェック
tests/                  単体テスト・E2Eテスト
```


## 利用について

無断転載・再配布不可。
