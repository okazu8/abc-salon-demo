# ABC SALON Demo

ABC SALON のフロントデモです。  
トップページ・予約ページ・マイページの3画面を、HTML / CSS / JavaScript を分けた構成で管理しています。

## DB確認メモ（Djangoバックエンド）

- 予約データは [backend/db.sqlite3](backend/db.sqlite3) に保存されます。
- ルート直下の [db.sqlite3](db.sqlite3) は Django の本体DBではありません（同名で混同しやすいので注意）。

## Pages

- `index.html`  
  トップページ

- `reserve.html`  
  予約ページ  
  メニュー選択、指名選択、空き枠選択、お客様情報入力、問診票の仮UIを実装

- `mypage.html`  
  マイページ  
  来店履歴、アフターフォロー、次回予約導線の仮UIを実装

## Directory Structure

```text
project-root/
├─ index.html
├─ reserve.html
├─ mypage.html
├─ css/
│  ├─ common.css
│  ├─ index.css
│  ├─ reserve.css
│  └─ mypage.css
├─ js/
│  ├─ common.js
│  ├─ index.js
│  ├─ reserve.js
│  └─ mypage.js
└─ img/