const express = require("express");
const cors = require("cors");
const path = require("path");

const app = express();
app.use(cors());
app.use(express.json());
app.use(express.urlencoded({ extended: true }));

// ===== 基本設定 =====
const ADMIN_PASSWORD = "roadmind-admin-123"; // 請改成你自己的密碼

// 模擬資料庫
let KEYS = {
  "RM-2026-A1": { active: true, expire: "2026-12-31" },
  "RM-2026-B7": { active: true, expire: "2026-06-30" }
};

// ===== 使用者端：驗證金鑰 =====
app.post("/verify", (req, res) => {
  const { key } = req.body;
  if (!key || !KEYS[key]) {
    return res.json({ ok: false, msg: "金鑰不存在" });
  }

  const info = KEYS[key];
  if (!info.active) {
    return res.json({ ok: false, msg: "金鑰已停用" });
  }

  const today = new Date().toISOString().slice(0, 10);
  if (info.expire < today) {
    return res.json({ ok: false, msg: "金鑰已過期" });
  }

  return res.json({ ok: true });
});

// ===== 後台頁面 =====
app.get("/admin", (req, res) => {
  res.send(`
<!DOCTYPE html>
<html lang="zh-Hant">
<head>
<meta charset="UTF-8">
<title>RoadMind 後台</title>
<style>
body{font-family:sans-serif;background:#0b0f14;color:#eee;padding:20px}
input,button{padding:6px;margin:4px}
table{border-collapse:collapse;margin-top:12px}
td,th{border:1px solid #444;padding:6px 10px}
</style>
</head>
<body>
<h2>RoadMind 金鑰管理後台</h2>

<div id="login">
  <input id="pwd" type="password" placeholder="管理密碼">
  <button onclick="login()">登入</button>
</div>

<div id="panel" style="display:none;">
  <h3>新增金鑰</h3>
  <input id="newKey" placeholder="金鑰">
  <input id="newExpire" type="date">
  <button onclick="addKey()">新增</button>

  <h3>現有金鑰</h3>
  <table id="table">
    <tr><th>金鑰</th><th>到期日</th><th>狀態</th><th>操作</th></tr>
  </table>
</div>

<script>
let token = "";

function login(){
  token = document.getElementById("pwd").value;
  fetch("/api/keys?pwd="+token)
    .then(r=>r.json())
    .then(d=>{
      if(!d.ok){ alert("密碼錯誤"); return; }
      document.getElementById("login").style.display="none";
      document.getElementById("panel").style.display="block";
      render(d.keys);
    });
}

function render(keys){
  const table = document.getElementById("table");
  table.innerHTML = "<tr><th>金鑰</th><th>到期日</th><th>狀態</th><th>操作</th></tr>";
  for(const k in keys){
    const v = keys[k];
    table.innerHTML += \`
      <tr>
        <td>\${k}</td>
        <td>\${v.expire}</td>
        <td>\${v.active ? "啟用" : "停用"}</td>
        <td>
          <button onclick="toggleKey('\${k}')">切換</button>
          <button onclick="delKey('\${k}')">刪除</button>
        </td>
      </tr>
    \`;
  }
}

function addKey(){
  fetch("/api/keys",{
    method:"POST",
    headers:{ "Content-Type":"application/json" },
    body: JSON.stringify({
      pwd: token,
      key: document.getElementById("newKey").value,
      expire: document.getElementById("newExpire").value
    })
  }).then(r=>r.json()).then(d=>render(d.keys));
}

function toggleKey(k){
  fetch("/api/keys/toggle",{
    method:"POST",
    headers:{ "Content-Type":"application/json" },
    body: JSON.stringify({ pwd: token, key: k })
  }).then(r=>r.json()).then(d=>render(d.keys));
}

function delKey(k){
  fetch("/api/keys/delete",{
    method:"POST",
    headers:{ "Content-Type":"application/json" },
    body: JSON.stringify({ pwd: token, key: k })
  }).then(r=>r.json()).then(d=>render(d.keys));
}
</script>
</body>
</html>
  `);
});

// ===== API：管理金鑰 =====
app.get("/api/keys", (req, res) => {
  if (req.query.pwd !== ADMIN_PASSWORD) return res.json({ ok: false });
  res.json({ ok: true, keys: KEYS });
});

app.post("/api/keys", (req, res) => {
  const { pwd, key, expire } = req.body;
  if (pwd !== ADMIN_PASSWORD) return res.json({ ok: false });
  KEYS[key] = { active: true, expire };
  res.json({ ok: true, keys: KEYS });
});

app.post("/api/keys/toggle", (req, res) => {
  const { pwd, key } = req.body;
  if (pwd !== ADMIN_PASSWORD) return res.json({ ok: false });
  if (KEYS[key]) KEYS[key].active = !KEYS[key].active;
  res.json({ ok: true, keys: KEYS });
});

app.post("/api/keys/delete", (req, res) => {
  const { pwd, key } = req.body;
  if (pwd !== ADMIN_PASSWORD) return res.json({ ok: false });
  delete KEYS[key];
  res.json({ ok: true, keys: KEYS });
});

const PORT = process.env.PORT || 3000;
app.listen(PORT, () => {
  console.log("RoadMind Auth Server running on " + PORT);
});
