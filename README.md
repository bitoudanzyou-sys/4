# ご愁傷さまライフ
2〜4人用のブラックジョーク人生すごろく。`index.html` 1ファイルだけで動きます(登録・サーバー・外部読み込みなし)。

- 公開: `index.html` を https の静的ホスティングに置く。
- 通信: 公開MQTT中継所3つを同時に使用(`src/net.js` の `BROKERS`)。内容は部屋コードから作った鍵で暗号化。どれか1つにつながれば遊べる。
- 編集: カードと文章は `src/content.js` `src/content2.js`、家族の流れと大人向けは `src/content3.js`、相手選びと服役は `src/content4.js`、陥れる・闇市・株・賭場は `src/content5.js`、ルールは `src/game.js`。変更後に `node build.js`。
- 確認: `node test-sim.js long 4`(CPU同士で300回遊び、長さと得点を集計)
