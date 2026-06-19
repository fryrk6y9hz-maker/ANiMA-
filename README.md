# ANIMA!

一台での二人プレイ向けデスクトップMVPです。

## 起動

`start.command` を開くか、以下を実行します。

```sh
export PATH="/Users/nagairaimu/.cache/codex-runtimes/codex-primary-runtime/dependencies/node/bin:$PATH"
/Users/nagairaimu/.cache/codex-runtimes/codex-primary-runtime/dependencies/bin/pnpm start
```

## できること

- 森・沼・海デッキを選んでゲーム開始
- 初期手札はメイン3枚 + 資源1枚
- ターン交代時に手札を非表示
- 手札から召喚、場のカード移動、位置交換
- 正面攻撃、直接攻撃、シカ攻撃の補助
- 生贄、死亡、手札戻し、山札戻し、攻撃力補正、得点操作
- 得点差7点と30ターンの勝敗表示

初版は手動補助型なので、特殊効果の細かい裁定はプレイヤー操作で解決します。
