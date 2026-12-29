# しおかぜ牧場

[**無料で遊ぶ**](https://greenwakame.github.io/shiokaze/)　・　[牧場ツアー](https://greenwakame.github.io/shiokaze/guide.html)　・　[作品紹介とPV](https://greenwakame.github.io/greenwakame/works/shiokaze/)　・　[更新履歴](CHANGELOG.md)

[![海を見下ろす牧場で、収穫した赤かぶを掲げる主人公と郵便屋のポチ](docs/og.jpg)](https://greenwakame.github.io/shiokaze/)

海の見える六つの畑から始まるブラウザゲームです。ポチと一緒に作物を育て、ご近所を訪ね、島の注文を船で届けましょう。畑が広がると夕市や丘の記念庭園が待っています。

## 最初のひと株

1. 光っているトマトを収穫し、空いた畑に赤かぶをまきます。
2. 芽に水をやり、「次へ進む」で収穫までの時間を進めます。実際の時間でも育ちます。
3. 案内に沿って注文を選び、ご近所の畑を訪ねて、最初の船を出しましょう。

10種類のミニゲームにも挑戦できます。操作を試したいときはセーブに影響しない全6章の牧場ツアーへ。

## セーブと日付

登録・課金はありません。日本時間の午前0時にその日の畑や所持コインがリセットされます。図鑑、写真、相棒、記念庭園などは同じブラウザに残ります。端末間の同期はありません。サイトデータの消去やプライベートブラウズの終了で記録が消えることがあります。

## 開発

配信対象は docs/ の静的ファイルです。ビルド不要で、ローカルでは次のコマンドで起動できます。

```sh
python3 -m http.server 8000 --bind 127.0.0.1 --directory docs
```

[ローカルの牧場](http://127.0.0.1:8000/) を開きます。テストにはNode.js、Playwright、Chromeを使用します。

```sh
npm install --no-save --package-lock=false playwright@1.60.0
node tests/guide.cjs
node tests/daycycle.cjs
node tests/playthrough.cjs
STAND=garden HILL=play PARTY=1 DUET=1 node tests/evening.cjs
```

通常はローカルファイルを使います。FARM_URL に公開ゲームのURLを指定すると、同じ操作を公開版で確認できます。時間や乱数を固定して再現性を高めるテストもあります。

[クレジット・利用について](CREDITS.md)　・　[不具合報告](https://github.com/greenwakame/shiokaze/issues)
