
// === Theme Manager ===
(function(){
  const storeKey="AT_THEME";
  function applyTheme(cfg){
    if(!cfg) return;
    const html=document.documentElement;
    html.removeAttribute("data-theme");
    html.removeAttribute("data-custom-brand");
    if(cfg.preset){
      html.setAttribute("data-theme", cfg.preset);
    }
    if(cfg.custom){
      html.setAttribute("data-custom-brand","1");
      if(cfg.custom.brand) html.style.setProperty("--custom-brand", cfg.custom.brand);
      if(cfg.custom.brand2) html.style.setProperty("--custom-brand2", cfg.custom.brand2);
    }
    if(cfg.dark) html.setAttribute("data-mode","dark"); else html.setAttribute("data-mode","light");
  }
  window.AT_THEME = {
    load(){ try{return JSON.parse(localStorage.getItem(storeKey)||"{}");}catch(_){return {preset:"indigo-cyan",dark:false};} },
    save(cfg){ localStorage.setItem(storeKey, JSON.stringify(cfg)); applyTheme(cfg); },
    apply: applyTheme
  };
  // Apply on load
  applyTheme(AT_THEME.load());
})();

(function(){
  // Session check
  try{ var s=JSON.parse(sessionStorage.getItem("AT_SESSION")||"null"); if(!s) location.href="../"; }catch(_){ location.href="../"; }

  const $=(s,p=document)=>p.querySelector(s), $$=(s,p=document)=>Array.from(p.querySelectorAll(s));
  const view=$("#view"), welcome=$("#welcome");
  const role=(()=>{ try{const x=JSON.parse(sessionStorage.getItem("AT_SESSION")||"{}"); return x.r||"مستخدم";}catch(_){return "مستخدم";} })();
  try{ const sess=JSON.parse(sessionStorage.getItem("AT_SESSION")||"{}"); welcome.textContent = "مرحبًا " + (sess.u||""); }catch(_){}

  // Splash 3s
  const splash=$("#app-splash"); $("#skip-splash")?.addEventListener("click", ()=>splash.remove()); setTimeout(()=>splash?.remove(), 3000);

  // Routes
  const routes={
    "#/dashboard": dashboard,
    "#/orders": orders,
    "#/assign": assign,
    "#/drivers": drivers,
    "#/companies": companies,
    "#/payroll": payroll,
    "#/reports": reports,
    "#/map": mapView,
    "#/vehicles": vehicles,
    "#/audit": audit,
    "#/settings": settings,
    "#/accounting": accounting,
    "#/dev": dev
  };
  function router(){ const r=location.hash||"#/dashboard"; (routes[r]||dashboard)(); highlight(r); }
  function highlight(r){ $$("#menu .item>button").forEach(b=>{ const on=b.getAttribute("data-route")===r; b.style.borderColor=on?"var(--brand2)":"var(--line)"; b.style.transform=on?"translateY(-1px)":"none"; b.style.boxShadow=on?"var(--shadow)":"none"; }); }
  window.addEventListener("hashchange", router);
  $$("#menu .item>button").forEach(btn=>btn.addEventListener("click", ()=>location.hash=btn.getAttribute("data-route")));

  // Notifications + logout
  $("#notify").addEventListener("click", ()=>alert("تم إرسال إشعار تجريبي."));
  $("#logout").addEventListener("click", ()=>{ sessionStorage.removeItem("AT_SESSION"); location.href="../"; });

  // Data (in-memory mock)
  const data={
    drivers:[
      {id:1,name:"سالم العازمي",phone:"50000001",car:"Toyota",contract:"salary",salary:350,percent:0,perOrder:0,status:"active"},
      {id:2,name:"محمود المصري",phone:"50000002",car:"Kia",contract:"percent",salary:0,percent:10,perOrder:0,status:"active"},
      {id:3,name:"أحمد عبدالله",phone:"50000003",car:"Hyundai",contract:"perOrder",salary:0,percent:0,perOrder:1.2,status:"vacation"}
    ],
    companies:[
      {id:1,name:"مطاعم السعادة",contact:"22223333",contract:"percent",percent:8,address:"مدينة الكويت"},
      {id:2,name:"صيدلية الشفاء",contact:"22224444",contract:"perOrder",perOrder:0.8,address:"السالمية"}
    ],
    orders:[
      {id:1001, company:1, customer:"عميل 101", address:"شارع 1", price:5.5, status:"pending", driver:null, ts:"2025-08-10 10:20"},
      {id:1002, company:2, customer:"عميل 102", address:"شارع 2", price:3.2, status:"assigned", driver:2, ts:"2025-08-10 10:40"},
      {id:1003, company:1, customer:"عميل 103", address:"شارع 3", price:7.0, status:"delivered", driver:1, ts:"2025-08-10 11:10"}
    ],
    audit:[]
  };
  const pushAudit=(act,details)=>data.audit.unshift({t:new Date().toLocaleString("ar-EG"), user:(JSON.parse(sessionStorage.getItem("AT_SESSION")||"{}").u||""), act, details});

  // Helpers
  function card(title, body){ return `<div class="card"><div class="hd">${title}</div><div class="bd">${body}</div></div>`; }
  function exportCSV(filename, rows){
    const escape=v=>`"${String(v).replace(/"/g,'""')}"`; const csv=[Object.keys(rows[0]||{}).join(",")].concat(rows.map(r=>Object.values(r).map(escape).join(","))).join("\n");
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download=filename; a.click();
  }
  const fmtCurrency = n => (n||0).toLocaleString("ar-EG", {minimumFractionDigits:2, maximumFractionDigits:2});

  // Views
  function dashboard(){
    // Alerts for renewals due
    try{
      const soon=(AT_DATA.vehicles||[]).filter(v=>{
        const days=(d)=> (new Date(d).getTime()-Date.now())/(1000*60*60*24);
        return (v.insuranceExp && days(v.insuranceExp)<=30) || (v.regExp && days(v.regExp)<=30);
      }).length;
      if(soon>0){ document.title='⚠ ' + document.title; }
    }catch(_){}

    const totalOrders=data.orders.length;
    const delivered=data.orders.filter(o=>o.status==="delivered").length;
    const assigned=data.orders.filter(o=>o.status==="assigned").length;
    const pending=data.orders.filter(o=>o.status==="pending").length;
    view.innerHTML=`
      <div class="kpis">
        <div class="kpi"><div><div class="t">إجمالي الطلبات</div><div class="v">${totalOrders}</div></div><div class="pill">اليوم</div></div>
        <div class="kpi"><div><div class="t">تم التسليم</div><div class="v">${delivered}</div></div><div class="pill ok">+جيد</div></div>
        <div class="kpi"><div><div class="t">قيد التنفيذ</div><div class="v">${assigned}</div></div><div class="pill">↻</div></div>
        <div class="kpi"><div><div class="t">معلّق</div><div class="v">${pending}</div></div><div class="pill warn">⚠</div></div>
      </div>
      ${card("نظرة عامة",`
        <table class="tbl"><thead><tr><th>#</th><th>الشركة</th><th>العميل</th><th>الحالة</th><th>السائق</th><th>السعر</th></tr></thead>
        <tbody>${data.orders.slice(0,8).map(o=>`<tr>
          <td>${o.id}</td><td>${(data.companies.find(c=>c.id==o.company)||{}).name||"-"}</td>
          <td>${o.customer}</td><td>${o.status}</td><td>${(data.drivers.find(d=>d.id==o.driver)||{}).name||"-"}</td>
          <td>${fmtCurrency(o.price)}</td></tr>`).join("")}</tbody></table>
      `)}`;
  }

  function orders(){
    view.innerHTML = card("الطلبات", `
      <div class="filters">
        <input id="q" placeholder="بحث بالعميل/الشركة"/>
        <select id="st">
          <option value="">الكل</option>
          <option value="pending">معلّق</option>
          <option value="assigned">قيد التنفيذ</option>
          <option value="delivered">تم التسليم</option>
        </select>
        <button class="btn pri" id="add">طلب جديد</button>
        <button class="btn" id="csv">تصدير CSV</button>
      </div>
      <table class="tbl" id="tb">
        <thead><tr><th>#</th><th>الشركة</th><th>العميل</th><th>العنوان</th><th>السعر</th><th>الحالة</th><th>السائق</th><th>تحكم</th></tr></thead>
        <tbody></tbody>
      </table>
    `);
    const tbody=$("#tb tbody");
    function paint(list){
      tbody.innerHTML = list.map(o=>`<tr>
        <td>${o.id}</td>
        <td>${(data.companies.find(c=>c.id==o.company)||{}).name||"-"}</td>
        <td>${o.customer}</td><td>${o.address}</td>
        <td>${fmtCurrency(o.price)}</td>
        <td>${o.status}</td>
        <td>${(data.drivers.find(d=>d.id==o.driver)||{}).name||"-"}</td>
        <td>
          <button class="btn" data-act="assign" data-id="${o.id}">إسناد</button>
          <button class="btn" data-act="done" data-id="${o.id}">تم</button>
          <button class="btn" data-act="del" data-id="${o.id}">حذف</button>
        </td>
      </tr>`).join("");
    }
    function getList(){
      const q=$("#q").value.trim(); const st=$("#st").value;
      return data.orders.filter(o=>(!st||o.status===st) && (!q || o.customer.includes(q) || (data.companies.find(c=>c.id==o.company)||{}).name.includes(q)));
    }
    paint(getList());
    $("#q").addEventListener("input", ()=>paint(getList()));
    $("#st").addEventListener("change", ()=>paint(getList()));
    $("#csv").addEventListener("click", ()=>exportCSV("orders.csv", data.orders));

    $("#add").addEventListener("click", ()=>{
      const id=(data.orders.at(-1)?.id||1000)+1;
      const company=+(prompt("ID الشركة (مثلاً 1):")||"1");
      const customer=prompt("اسم العميل:","عميل جديد")||"عميل";
      const address=prompt("العنوان:","الكويت")||"الكويت";
      const price=+(prompt("السعر:","2.5")||"2.5");
      data.orders.push({id,company,customer,address,price,status:"pending",driver:null,ts:new Date().toLocaleString("ar-EG")});
      pushAudit("إضافة طلب", `#${id}`); paint(getList());
    });

    tbody.addEventListener("click", (e)=>{
      const btn=e.target.closest("button[data-act]"); if(!btn) return;
      const id=+btn.getAttribute("data-id"); const o=data.orders.find(x=>x.id===id); if(!o) return;
      if(btn.dataset.act==="assign"){ const d=+prompt("ID السائق:"); if(!d) return; o.driver=d; o.status="assigned"; pushAudit("إسناد", `طلب #${id} -> سائق ${d}`); }
      if(btn.dataset.act==="done"){ o.status="delivered"; pushAudit("تسليم", `طلب #${id}`); }
      if(btn.dataset.act==="del"){ const i=data.orders.findIndex(x=>x.id===id); if(i>-1) data.orders.splice(i,1); pushAudit("حذف طلب", `#${id}`); }
      paint(getList());
    });
  }

  function assign(){
    view.innerHTML = card("الإسناد السريع", `
      <div class="filters">
        <select id="orderSel" class="full"></select>
        <select id="driverSel" class="full"></select>
        <button class="btn pri" id="assignDo">إسناد الآن</button>
      </div>
    `);
    const os=$("#orderSel"), ds=$("#driverSel");
    os.innerHTML = data.orders.filter(o=>o.status!=="delivered").map(o=>`<option value="${o.id}">#${o.id} — ${(data.companies.find(c=>c.id==o.company)||{}).name} / ${o.customer}</option>`).join("");
    ds.innerHTML = data.drivers.map(d=>`<option value="${d.id}">${d.name} — ${d.contract}</option>`).join("");
    $("#assignDo").addEventListener("click", ()=>{
      const oid=+os.value, did=+ds.value; const o=data.orders.find(x=>x.id===oid); if(o){ o.driver=did; o.status="assigned"; pushAudit("إسناد", `طلب #${oid} -> سائق ${did}`); alert("تم الإسناد."); }
    });
  }

  function drivers(){
    view.innerHTML = card("السائقون", `
      <div class="filters">
        <input id="name" placeholder="اسم السائق"/>
        <input id="phone" placeholder="الهاتف"/>
        <input id="car" placeholder="السيارة"/>
        <select id="contract">
          <option value="salary">راتب</option><option value="percent">نسبة</option><option value="perOrder">بالطلب</option>
        </select>
        <input id="salary" placeholder="راتب شهري (KD)" value="0"/>
        <input id="percent" placeholder="نسبة %" value="0"/>
        <input id="perOrder" placeholder="نسبة/طلب (KD)" value="0"/>
        <button class="btn pri" id="addD">إضافة</button>
      </div>
      <table class="tbl" id="dt"><thead><tr><th>#</th><th>الاسم</th><th>الهاتف</th><th>السيارة</th><th>التعاقد</th><th>القيمة</th><th>الحالة</th><th>تحكم</th></tr></thead><tbody></tbody></table>
    `);
    const tbody=$("#dt tbody");
    function paint(){
      tbody.innerHTML = data.drivers.map(d=>`<tr>
        <td>${d.id}</td><td>${d.name}</td><td>${d.phone}</td><td>${d.car}</td>
        <td>${d.contract}</td><td>${d.contract==="salary"?fmtCurrency(d.salary):d.contract==="percent"?d.percent+"%":fmtCurrency(d.perOrder)+"/طلب"}</td>
        <td>${d.status}</td>
        <td><button class="btn" data-id="${d.id}" data-act="edit">تعديل</button>
            <button class="btn" data-id="${d.id}" data-act="del">حذف</button></td>
      </tr>`).join("");
    }
    paint();
    $("#addD").addEventListener("click", ()=>{
      const id=(data.drivers.at(-1)?.id||0)+1;
      const d={id,
        name:$("#name").value||"سائق", phone:$("#phone").value||"", car:$("#car").value||"",
        contract:$("#contract").value, salary:+$("#salary").value||0, percent:+$("#percent").value||0, perOrder:+$("#perOrder").value||0,
        status:"active"
      };
      data.drivers.push(d); pushAudit("إضافة سائق", d.name); paint();
      $$("#drivers .filters input").forEach(i=>i.value="");
    });
    tbody.addEventListener("click",(e)=>{
      const b=e.target.closest("button[data-act]"); if(!b) return;
      const id=+b.getAttribute("data-id"); const idx=data.drivers.findIndex(x=>x.id===id); if(idx<0) return;
      if(b.dataset.act==="del"){ data.drivers.splice(idx,1); pushAudit("حذف سائق", id); paint(); }
      if(b.dataset.act==="edit"){ const n=prompt("اسم جديد", data.drivers[idx].name)||data.drivers[idx].name; data.drivers[idx].name=n; pushAudit("تعديل سائق", n); paint(); }
    });
  }

  function companies(){
    view.innerHTML = card("الشركات المتعاقدة", `
      <div class="filters">
        <input id="cname" placeholder="اسم الشركة"/>
        <input id="ctel" placeholder="هاتف"/>
        <select id="ctype"><option value="salary">راتب</option><option value="percent">نسبة</option><option value="perOrder">بالطلب</option></select>
        <input id="cpercent" placeholder="نسبة %" value="0"/>
        <input id="cper" placeholder="سعر/طلب (KD)" value="0"/>
        <button class="btn pri" id="addC">إضافة</button>
      </div>
      <table class="tbl" id="ct"><thead><tr><th>#</th><th>الاسم</th><th>الهاتف</th><th>التعاقد</th><th>القيمة</th><th>تحكم</th></tr></thead><tbody></tbody></table>
    `);
    const tbody=$("#ct tbody");
    function paint(){ tbody.innerHTML=data.companies.map(c=>`<tr>
      <td>${c.id}</td><td>${c.name}</td><td>${c.contact}</td>
      <td>${c.contract}</td><td>${c.contract==="percent"?c.percent+"%":fmtCurrency(c.perOrder)+"/طلب"}</td>
      <td><button class="btn" data-id="${c.id}" data-act="edit">تعديل</button><button class="btn" data-id="${c.id}" data-act="del">حذف</button></td>
    </tr>`).join(""); }
    paint();
    $("#addC").addEventListener("click", ()=>{
      const id=(data.companies.at(-1)?.id||0)+1;
      data.companies.push({id,name:$("#cname").value||"شركة",contact:$("#ctel").value||"",contract:$("#ctype").value,percent:+$("#cpercent").value||0,perOrder:+$("#cper").value||0,address:""});
      pushAudit("إضافة شركة", $("#cname").value); paint();
      $$("#companies .filters input").forEach(i=>i.value="");
    });
    tbody.addEventListener("click",(e)=>{
      const b=e.target.closest("button[data-act]"); if(!b) return;
      const id=+b.getAttribute("data-id"); const idx=data.companies.findIndex(x=>x.id===id); if(idx<0) return;
      if(b.dataset.act==="del"){ data.companies.splice(idx,1); pushAudit("حذف شركة", id); paint(); }
      if(b.dataset.act==="edit"){ const n=prompt("اسم جديد", data.companies[idx].name)||data.companies[idx].name; data.companies[idx].name=n; pushAudit("تعديل شركة", n); paint(); }
    });
  }

  function payroll(){
    view.innerHTML = card("حساب الرواتب والعمولات", `
      <div class="filters">
        <select id="month" class="full">
          ${Array.from({length:12},(_,i)=>`<option value="${i+1}">شهر ${i+1}</option>`).join("")}
        </select>
        <button class="btn pri" id="calc">حساب</button>
        <button class="btn" id="csv">تصدير CSV</button>
      </div>
      <table class="tbl" id="pt"><thead><tr><th>السائق</th><th>نوع التعاقد</th><th>المُستحق (KD)</th><th>تفاصيل</th></tr></thead><tbody></tbody></table>
    `);
    const tbody=$("#pt tbody");
    function calc(){
      const res = data.drivers.map(d=>{
        // Filter orders delivered by this driver (mock month filter ignored in mock data)
        const myOrders = data.orders.filter(o=>o.driver===d.id && o.status==="delivered");
        let due=0, detail="";
        if(d.contract==="salary"){ due=d.salary; detail="راتب ثابت"; }
        if(d.contract==="percent"){ const sum=myOrders.reduce((a,b)=>a+(b.price||0),0); due=sum*(d.percent/100); detail=`نسبة ${d.percent}% من ${fmtCurrency(sum)}`; }
        if(d.contract==="perOrder"){ const cnt=myOrders.length; due=cnt*d.perOrder; detail=`${cnt} طلب × ${fmtCurrency(d.perOrder)}`; }
        return {driver:d.name, type:d.contract, due: +due.toFixed(2), detail};
      });
      tbody.innerHTML = res.map(r=>`<tr><td>${r.driver}</td><td>${r.type}</td><td>${fmtCurrency(r.due)}</td><td>${r.detail}</td></tr>`).join("");
      return res;
    }
    const last = calc();
    $("#calc").addEventListener("click", calc);
    $("#csv").addEventListener("click", ()=>exportCSV("payroll.csv", last));
  }

  function reports(){
    view.innerHTML = card("التقارير العامة", `
      <div class="filters">
        <input id="q" placeholder="بحث"/>
        <button class="btn" id="csv">تصدير CSV</button>
      </div>
      <table class="tbl" id="rp"><thead><tr><th>الوقت</th><th>المستخدم</th><th>العملية</th><th>تفاصيل</th></tr></thead><tbody></tbody></table>
    `);
    const tbody=$("#rp tbody");
    function paint(list){ tbody.innerHTML=list.map(x=>`<tr><td>${x.t}</td><td>${x.user}</td><td>${x.act}</td><td>${x.details}</td></tr>`).join(""); }
    paint(data.audit);
    $("#q").addEventListener("input", e=>{
      const q=e.target.value.trim(); paint(data.audit.filter(a=>!q||a.act.includes(q)||a.details.includes(q)||a.user.includes(q)));
    });
    $("#csv").addEventListener("click", ()=>exportCSV("audit.csv", data.audit));
  }

  function mapView(){
    view.innerHTML = card("الخريطة", `
      <div class="mapWrap">
        <div class="mapHead">أماكن الطلبات</div>
        <div id="map"></div>
      </div>
    `);
    const map=L.map('map').setView([29.3759,47.9774],11);
    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png',{maxZoom:19}).addTo(map);
    const pts=[[29.3759,47.9774,"المقر"],[29.35,47.9,"نقطة 1"],[29.42,48.02,"نقطة 2"]];
    pts.forEach(([lat,lng,name])=>L.marker([lat,lng]).addTo(map).bindPopup(name));
  }

  function audit(){
    view.innerHTML = card("سجل النشاطات", `
      <table class="tbl"><thead><tr><th>الوقت</th><th>المستخدم</th><th>الإجراء</th><th>التفاصيل</th></tr></thead><tbody>
      ${data.audit.map(a=>`<tr><td>${a.t}</td><td>${a.user}</td><td>${a.act}</td><td>${a.details}</td></tr>`).join("")}
      </tbody></table>
    `);
  }

  function settings(){
    view.innerHTML = card("الإعدادات", `
      <div class="filters">
        <label class="pill"><input type="checkbox" id="dark"> الوضع الداكن</label>
        <label class="pill"><input type="checkbox" id="en"> EN</label>
      </div>
      <div class="card"><div class="hd">الصلاحيات</div><div class="bd">
        الدور الحالي: <b>${role}</b><br/>
        ${role==="مبرمج" ? "يمكنك الوصول الكامل لكل المزايا." : "صلاحياتك محدودة كأدمن/موظف."}
      </div></div>
    `);
    $("#dark").addEventListener("change",(e)=>document.documentElement.setAttribute("data-mode", e.target.checked?"dark":"light"));
    $("#en").addEventListener("change",(e)=>alert("دعم اللغات: سنضيف ملفات ترجمة لاحقًا."));
  }

  router();
})();


  function dev(){
    const sess = JSON.parse(sessionStorage.getItem("AT_SESSION")||"{}");
    if((sess.u||"").toLowerCase()!=="ahmedallam"){
      view.innerHTML = card("إعدادات المطور", "مسموح بها فقط للمستخدم Ahmedallam.");
      return;
    }
    view.innerHTML = card("إعدادات المطور", `
      <div class="filters">
        <select id="preset">
          <option value="indigo-cyan">Indigo & Cyan</option>
          <option value="emerald-blue">Emerald & Blue</option>
          <option value="rose-amber">Rose & Amber</option>
          <option value="teal-indigo">Teal & Indigo</option>
          <option value="mono-dark">Mono Dark</option>
        </select>
        <input id="c1" placeholder="لون رئيسي #HEX" />
        <input id="c2" placeholder="لون ثانوي #HEX" />
        <label class="pill"><input type="checkbox" id="dark"> وضع داكن</label>
        <button class="btn pri" id="apply">تطبيق</button>
        <button class="btn" id="reset">استعادة الافتراضي</button>
      </div>
      <div class="card"><div class="hd">ملاحظات</div><div class="bd">
        يمكنك من هنا تغيير ألوان الثيم بالكامل، والتبديل بين الثيمات الجاهزة،
        أو تحديد ألوان مخصّصة. يتم حفظ الإعدادات في المتصفح (localStorage).
      </div></div>
    `);
    const cfg = AT_THEME.load() || {preset:"indigo-cyan",dark:false};
    document.getElementById("preset").value = cfg.preset || "indigo-cyan";
    document.getElementById("dark").checked = !!cfg.dark;
    document.getElementById("c1").value = (cfg.custom && cfg.custom.brand) || "";
    document.getElementById("c2").value = (cfg.custom && cfg.custom.brand2) || "";
    document.getElementById("apply").addEventListener("click", ()=>{
      const preset = document.getElementById("preset").value;
      const dark = document.getElementById("dark").checked;
      const c1 = document.getElementById("c1").value.trim();
      const c2 = document.getElementById("c2").value.trim();
      const custom = (c1||c2) ? {brand:c1||undefined, brand2:c2||undefined} : null;
      AT_THEME.save({preset, dark, custom});
      alert("تم تطبيق الثيم.");
    });
    document.getElementById("reset").addEventListener("click", ()=>{
      AT_THEME.save({preset:"indigo-cyan", dark:false});
      document.getElementById("preset").value="indigo-cyan";
      document.getElementById("dark").checked=false;
      document.getElementById("c1").value=""; document.getElementById("c2").value="";
    });
  }



// ===== Utilities: Smart Select & Date Helpers & Global Search =====
function smartSelect(id, options){
  // options = [{value,label}] ; returns selected value
  const wrap = document.getElementById(id);
  if(!wrap) return {get:()=>null};
  wrap.classList.add('select');
  wrap.innerHTML = `<input placeholder="اختر..." readonly/><div class="list"></div>`;
  const inp = wrap.querySelector('input'); const list = wrap.querySelector('.list');
  let selected = null;
  function render(q=""){
    list.innerHTML = options.filter(o=>!q || o.label.includes(q) || String(o.value).includes(q))
      .map(o=>`<div class="opt" data-v="${o.value}">${o.label}</div>`).join("");
  }
  render();
  inp.addEventListener('click', ()=>{ wrap.classList.toggle('open'); });
  inp.addEventListener('input', e=>render(e.target.value.trim()));
  list.addEventListener('click', e=>{
    const item = e.target.closest('.opt'); if(!item) return;
    selected = item.getAttribute('data-v');
    inp.value = options.find(o=>String(o.value)===String(selected))?.label || "";
    wrap.classList.remove('open');
  });
  // allow typing to filter
  inp.removeAttribute('readonly'); inp.setAttribute('placeholder','بحث/اختيار...');
  return { get:()=>selected, set:(v)=>{ selected=v; inp.value = options.find(o=>String(o.value)===String(v))?.label||""; } };
}
function dateStr(d){ const x=new Date(d); return `${x.getFullYear()}-${String(x.getMonth()+1).padStart(2,"0")}-${String(x.getDate()).padStart(2,"0")}`; }
function inRange(d, from, to){
  const t = new Date(d).getTime();
  const a = from ? new Date(from).getTime() : -Infinity;
  const b = to ? new Date(to).getTime() : Infinity;
  return t>=a && t<=b;
}
// Global Search across orders/drivers/companies/transactions
(function(){
  const box = document.getElementById("global-search");
  if(!box) return;
  box.addEventListener("input", ()=>{
    const q = box.value.trim();
    if(!q){ return; }
    const results = [];
    // orders
    (window.AT_DATA?.orders||[]).forEach(o=>{
      if([o.id, o.customer, o.address].some(v=>String(v).includes(q)))
        results.push({kind:"طلب", label:`#${o.id} - ${o.customer}`, route:"#/orders"});
    });
    // drivers
    (window.AT_DATA?.drivers||[]).forEach(d=>{
      if([d.name, d.phone, d.car].some(v=>String(v).includes(q)))
        results.push({kind:"سائق", label:d.name, route:"#/drivers"});
    });
    // companies
    (window.AT_DATA?.companies||[]).forEach(c=>{
      if([c.name, c.contact, c.address||""].some(v=>String(v).includes(q)))
        results.push({kind:"شركة", label:c.name, route:"#/companies"});
    });
    // transactions
    (window.AT_DATA?.transactions||[]).forEach(t=>{
      if([t.note||"", t.category, t.type, t.entityName||""].some(v=>String(v).includes(q)))
        results.push({kind:"قيد", label:`${t.type} ${t.amount} - ${t.category}`, route:"#/accounting"});
    });
    if(results.length){ location.hash = results[0].route; }
  });
})();

// Expose data for search
window.AT_DATA = window.AT_DATA || {};

// ===== Accounting Module =====
function accounting(){
  // Init store
  AT_DATA.transactions = AT_DATA.transactions || [
    {id:1, date: dateStr(new Date()), type:"إيراد", category:"عمولة", amount:12.5, entityType:"شركة", entityId:1, entityName:"مطاعم السعادة", note:"عمولة يوم 10"},
    {id:2, date: dateStr(new Date()), type:"مصروف", category:"وقود", amount:6.0, entityType:"سائق", entityId:1, entityName:"سالم العازمي", note:"بنزين"},
    {id:3, date: dateStr(new Date()), type:"مصروف", category:"صيانة", amount:4.0, entityType:"سائق", entityId:2, entityName:"محمود المصري", note:"صيانة خفيفة"}
  ];

  const cats = ["عمولة","رواتب","وقود","صيانة","مصاريف إدارية","تحصيلات"];
  const entities = [
    ...AT_DATA.companies.map(c=>({value:`C${c.id}`, label:`شركة: ${c.name}`})),
    ...AT_DATA.drivers.map(d=>({value:`D${d.id}`, label:`سائق: ${d.name}`}))
  ];

  view.innerHTML = `
    <div class="tabs">
      <div class="tab active" data-tab="tx">قيود محاسبية</div>
      <div class="tab" data-tab="rep">تقارير</div>
      <div class="tab" data-tab="stmt">كشف حساب</div>
    </div>
    <div id="tab-tx">
      <div class="card">
        <div class="hd">إضافة قيد</div>
        <div class="bd">
          <div class="filters">
            <input id="dDate" type="date" value="${dateStr(new Date())}" />
            <select id="dType"><option>إيراد</option><option>مصروف</option></select>
            <div id="dCatWrap"></div>
            <div id="dEntityWrap" class="full"></div>
            <input id="dAmount" placeholder="المبلغ (د.ك)" />
            <input id="dNote" class="full" placeholder="وصف/ملاحظة" />
            <button class="btn pri" id="addTx">إضافة</button>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="hd">القيود</div>
        <div class="bd">
          <div class="filters">
            <input id="from" type="date" />
            <input id="to" type="date" />
            <select id="tType"><option value="">النوع</option><option>إيراد</option><option>مصروف</option></select>
            <select id="tCat"><option value="">الفئة</option>${cats.map(c=>`<option>${c}</option>`).join("")}</select>
            <button class="btn" id="flt">تصفية</button>
            <button class="btn" id="csvTx">تصدير CSV</button>
            <button class="btn" id="printTx">طباعة</button>
          </div>
          <table class="tbl" id="txTbl">
            <thead><tr><th>#</th><th>التاريخ</th><th>النوع</th><th>الفئة</th><th>الجهة</th><th>المبلغ</th><th>وصف</th><th>تحكم</th></tr></thead>
            <tbody></tbody>
          </table>
          <div class="kpis">
            <div class="kpi"><div><div class="t">إجمالي الإيرادات</div><div class="v" id="sumInc">0</div></div></div>
            <div class="kpi"><div><div class="t">إجمالي المصروفات</div><div class="v" id="sumExp">0</div></div></div>
            <div class="kpi"><div><div class="t">صافي الربح</div><div class="v" id="sumNet">0</div></div></div>
          </div>
        </div>
      </div>
    </div>

    <div id="tab-rep" class="hidden">
      <div class="card">
        <div class="hd">تقرير مالي (من → إلى)</div>
        <div class="bd">
          <div class="filters">
            <input id="rf" type="date"/><input id="rt" type="date"/>
            <select id="rType"><option value="">النوع</option><option>إيراد</option><option>مصروف</option></select>
            <select id="rCat"><option value="">الفئة</option>${cats.map(c=>`<option>${c}</option>`).join("")}</select>
            <button class="btn pri" id="run">تشغيل التقرير</button>
            <button class="btn" id="csvRep">CSV</button>
            <button class="btn" id="printRep">طباعة</button>
          </div>
          <div id="repView"></div>
        </div>
      </div>
    </div>

    <div id="tab-stmt" class="hidden">
      <div class="card">
        <div class="hd">كشف حساب جهة</div>
        <div class="bd">
          <div class="filters">
            <div id="sEntity" class="full"></div>
            <input id="sf" type="date"/><input id="st" type="date"/>
            <button class="btn pri" id="showStmt">عرض</button>
            <button class="btn" id="csvStmt">CSV</button>
            <button class="btn" id="printStmt">طباعة</button>
          </div>
          <div id="stmtView"></div>
        </div>
      </div>
    </div>
  `;

  // Smart dropdowns
  const catSel = smartSelect("dCatWrap", cats.map(c=>({value:c,label:c})));
  const entSel = smartSelect("dEntityWrap", entities);
  const stmtSel = smartSelect("sEntity", entities);

  // Add Tx
  document.getElementById("addTx").addEventListener("click", ()=>{
    const id = (AT_DATA.transactions.at(-1)?.id||0)+1;
    const date = document.getElementById("dDate").value||dateStr(new Date());
    const type = document.getElementById("dType").value;
    const category = catSel.get()||"غير محدد";
    const ent = stmtSel.get() || entSel.get();
    let entityType=""; let entityId=null; let entityName="";
    if(ent){ if(String(ent).startsWith("C")){ entityType="شركة"; entityId=+String(ent).slice(1); entityName=(AT_DATA.companies.find(c=>c.id==entityId)||{}).name||""; }
             if(String(ent).startsWith("D")){ entityType="سائق"; entityId=+String(ent).slice(1); entityName=(AT_DATA.drivers.find(d=>d.id==entityId)||{}).name||""; } }
    const amount = +document.getElementById("dAmount").value||0;
    const note = document.getElementById("dNote").value||"";
    AT_DATA.transactions.push({id,date,type,category,amount,entityType,entityId,entityName,note});
    alert("تم إضافة القيد.");
    paintTx(); // refresh
  });

  // Paint Tx table with filters
  function paintTx(){
    const from = document.getElementById("from").value;
    const to = document.getElementById("to").value;
    const tType = document.getElementById("tType").value;
    const tCat = document.getElementById("tCat").value;
    const rows = AT_DATA.transactions.filter(t=>(!tType||t.type===tType)&&(!tCat||t.category===tCat)&&inRange(t.date,from,to));
    const tb = document.querySelector("#txTbl tbody");
    tb.innerHTML = rows.map(t=>`<tr>
      <td>${t.id}</td><td>${t.date}</td><td>${t.type}</td><td>${t.category}</td><td>${t.entityType} ${t.entityName||""}</td>
      <td>${t.amount.toLocaleString("ar-EG",{minimumFractionDigits:2})}</td><td>${t.note||""}</td>
      <td><button class="btn" data-id="${t.id}" data-act="del">حذف</button></td>
    </tr>`).join("");
    // totals
    const inc = rows.filter(x=>x.type==="إيراد").reduce((a,b)=>a+b.amount,0);
    const exp = rows.filter(x=>x.type==="مصروف").reduce((a,b)=>a+b.amount,0);
    document.getElementById("sumInc").textContent = inc.toLocaleString("ar-EG",{minimumFractionDigits:2});
    document.getElementById("sumExp").textContent = exp.toLocaleString("ar-EG",{minimumFractionDigits:2});
    document.getElementById("sumNet").textContent = (inc-exp).toLocaleString("ar-EG",{minimumFractionDigits:2});
    // actions
    tb.addEventListener("click", (e)=>{
      const b = e.target.closest("button[data-act]"); if(!b) return;
      const id = +b.getAttribute("data-id"); const i = AT_DATA.transactions.findIndex(x=>x.id===id);
      if(i>-1){ AT_DATA.transactions.splice(i,1); paintTx(); }
    }, {once:true});
    return rows;
  }
  paintTx();
  document.getElementById("flt").addEventListener("click", paintTx);
  document.getElementById("csvTx").addEventListener("click", ()=>{
    const rows = paintTx();
    if(!rows.length) return;
    const csv = [Object.keys(rows[0]).join(",")].concat(rows.map(r=>Object.values(r).map(v=>`"${String(v).replace(/"/g,'""')}"`).join(","))).join("\\n");
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="transactions.csv"; a.click();
  });
  document.getElementById("printTx").addEventListener("click", ()=>window.print());

  // Reports tab
  function runReport(){
    const from = document.getElementById("rf").value;
    const to = document.getElementById("rt").value;
    const rType = document.getElementById("rType").value;
    const rCat = document.getElementById("rCat").value;
    const rows = AT_DATA.transactions.filter(t=>inRange(t.date,from,to)&&(!rType||t.type===rType)&&(!rCat||t.category===rCat));
    const totInc = rows.filter(x=>x.type==="إيراد").reduce((a,b)=>a+b.amount,0);
    const totExp = rows.filter(x=>x.type==="مصروف").reduce((a,b)=>a+b.amount,0);
    const net = totInc - totExp;
    document.getElementById("repView").innerHTML = `
      <div class="kpis">
        <div class="kpi"><div><div class="t">إيرادات</div><div class="v">${totInc.toLocaleString("ar-EG",{minimumFractionDigits:2})}</div></div></div>
        <div class="kpi"><div><div class="t">مصروفات</div><div class="v">${totExp.toLocaleString("ar-EG",{minimumFractionDigits:2})}</div></div></div>
        <div class="kpi"><div><div class="t">صافي</div><div class="v">${net.toLocaleString("ar-EG",{minimumFractionDigits:2})}</div></div></div>
      </div>
      <table class="tbl"><thead><tr><th>التاريخ</th><th>النوع</th><th>الفئة</th><th>الجهة</th><th>المبلغ</th><th>وصف</th></tr></thead>
      <tbody>${rows.map(r=>`<tr><td>${r.date}</td><td>${r.type}</td><td>${r.category}</td><td>${r.entityType} ${r.entityName||""}</td><td>${r.amount.toLocaleString("ar-EG",{minimumFractionDigits:2})}</td><td>${r.note||""}</td></tr>`).join("")}</tbody></table>
    `;
    return rows;
  }
  document.getElementById("run").addEventListener("click", runReport);
  document.getElementById("csvRep").addEventListener("click", ()=>{
    const rows = runReport(); if(!rows.length) return;
    const csv = [Object.keys(rows[0]).join(",")].concat(rows.map(r=>Object.values(r).map(v=>`"${String(v).replace(/"/g,'""')}"`).join(","))).join("\\n");
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="report.csv"; a.click();
  });
  document.getElementById("printRep").addEventListener("click", ()=>window.print());

  // Statement tab
  function runStmt(){
    const ent = stmtSel.get();
    if(!ent){ alert("اختر جهة أولاً"); return []; }
    const from = document.getElementById("sf").value;
    const to = document.getElementById("st").value;
    const list = AT_DATA.transactions.filter(t=>{
      const tag = (t.entityType==="شركة"?"C":"D")+t.entityId;
      return tag===ent && inRange(t.date, from, to);
    });
    const totInc = list.filter(x=>x.type==="إيراد").reduce((a,b)=>a+b.amount,0);
    const totExp = list.filter(x=>x.type==="مصروف").reduce((a,b)=>a+b.amount,0);
    const net = totInc - totExp;
    const entName = entities.find(e=>String(e.value)===String(ent))?.label || "";
    document.getElementById("stmtView").innerHTML = `
      <div class="kpis">
        <div class="kpi"><div><div class="t">الجهة</div><div class="v">${entName}</div></div></div>
        <div class="kpi"><div><div class="t">إيرادات</div><div class="v">${totInc.toLocaleString("ar-EG",{minimumFractionDigits:2})}</div></div></div>
        <div class="kpi"><div><div class="t">مصروفات</div><div class="v">${totExp.toLocaleString("ar-EG",{minimumFractionDigits:2})}</div></div></div>
        <div class="kpi"><div><div class="t">صافي</div><div class="v">${net.toLocaleString("ar-EG",{minimumFractionDigits:2})}</div></div></div>
      </div>
      <table class="tbl"><thead><tr><th>التاريخ</th><th>النوع</th><th>الفئة</th><th>المبلغ</th><th>الوصف</th></tr></thead>
      <tbody>${list.map(r=>`<tr><td>${r.date}</td><td>${r.type}</td><td>${r.category}</td><td>${r.amount.toLocaleString("ar-EG",{minimumFractionDigits:2})}</td><td>${r.note||""}</td></tr>`).join("")}</tbody></table>
    `;
    return list;
  }
  document.getElementById("showStmt").addEventListener("click", runStmt);
  document.getElementById("csvStmt").addEventListener("click", ()=>{
    const rows = runStmt(); if(!rows.length) return;
    const csv = [Object.keys(rows[0]).join(",")].concat(rows.map(r=>Object.values(r).map(v=>`"${String(v).replace(/"/g,'""')}"`).join(","))).join("\\n");
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="statement.csv"; a.click();
  });
  document.getElementById("printStmt").addEventListener("click", ()=>window.print());

  // Tabs switching
  document.querySelectorAll(".tab").forEach(t=>t.addEventListener("click", ()=>{
    document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active")); t.classList.add("active");
    document.getElementById("tab-tx").classList.toggle("hidden", t.dataset.tab!=="tx");
    document.getElementById("tab-rep").classList.toggle("hidden", t.dataset.tab!=="rep");
    document.getElementById("tab-stmt").classList.toggle("hidden", t.dataset.tab!=="stmt");
  }));
}



// ===== Vehicles & Maintenance Module =====
function vehicles(){
  // Seed data store
  AT_DATA.vehicles = AT_DATA.vehicles || [
    {id:1, plate:"ك و 12345", vin:"VIN001", make:"Toyota", model:"Yaris", year:2022, driver:1, odometer:45200,
     serviceEveryKm:8000, serviceEveryDays:180, lastServiceKm:40000, lastServiceDate:"2025-05-01",
     insuranceExp:"2026-01-31", regExp:"2025-12-31", status:"نشطة"},
    {id:2, plate:"ك و 67890", vin:"VIN002", make:"Kia", model:"Rio", year:2021, driver:2, odometer:61200,
     serviceEveryKm:10000, serviceEveryDays:200, lastServiceKm:52000, lastServiceDate:"2025-04-20",
     insuranceExp:"2025-10-15", regExp:"2025-11-30", status:"نشطة"}
  ];
  AT_DATA.serviceLog = AT_DATA.serviceLog || [
    {id:1, vid:1, date:"2025-05-01", type:"تغيير زيت", odometer:40000, cost:12.5, note:"فلتر + زيت تويوتا"},
    {id:2, vid:2, date:"2025-04-20", type:"فرامل", odometer:52000, cost:18.0, note:"تيل أمامي"}
  ];
  AT_DATA.fuelLog = AT_DATA.fuelLog || [
    {id:1, vid:1, date:"2025-08-09", liters:30, cost:7.5, odometer:45100, note:"95"},
    {id:2, vid:2, date:"2025-08-09", liters:28, cost:7.0, odometer:61120, note:"95"}
  ];

  // UI
  view.innerHTML = `
    <div class="tabs">
      <div class="tab active" data-tab="fleet">الأسطول</div>
      <div class="tab" data-tab="plan">خطة الصيانة</div>
      <div class="tab" data-tab="service">سجل الصيانة</div>
      <div class="tab" data-tab="fuel">سجل الوقود</div>
      <div class="tab" data-tab="renew">التجديدات</div>
    </div>

    <div id="tab-fleet">
      <div class="card">
        <div class="hd">إضافة سيارة</div>
        <div class="bd">
          <div class="filters">
            <input id="vPlate" placeholder="لوحة"/>
            <input id="vVIN" placeholder="VIN"/>
            <input id="vMake" placeholder="الماركة"/>
            <input id="vModel" placeholder="الموديل"/>
            <input id="vYear" placeholder="السنة"/>
            <div id="vDriver" class="full"></div>
            <input id="vOdo" placeholder="عداد (كم)"/>
            <button class="btn pri" id="addV">إضافة</button>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="hd">قائمة السيارات</div>
        <div class="bd">
          <div class="filters">
            <input id="vQ" placeholder="بحث باللوحة/الماركة/السائق" class="full"/>
            <button class="btn" id="csvFleet">تصدير CSV</button>
          </div>
          <table class="tbl" id="vTbl">
            <thead><tr><th>#</th><th>لوحة</th><th>ماركة/موديل</th><th>السنة</th><th>السائق</th><th>عداد</th><th>الحالة</th><th>الاستحقاقات</th><th>تحكم</th></tr></thead>
            <tbody></tbody>
          </table>
        </div>
      </div>
    </div>

    <div id="tab-plan" class="hidden">
      <div class="card">
        <div class="hd">خطة الصيانة لكل سيارة</div>
        <div class="bd">
          <table class="tbl" id="pTbl">
            <thead><tr><th>السيارة</th><th>كل (كم)</th><th>كل (يوم)</th><th>آخر صيانة (كم/تاريخ)</th><th>القادم (كم/تاريخ)</th><th>حالة</th></tr></thead>
            <tbody></tbody>
          </table>
        </div>
      </div>
    </div>

    <div id="tab-service" class="hidden">
      <div class="card">
        <div class="hd">تسجيل صيانة</div>
        <div class="bd">
          <div class="filters">
            <div id="sVeh" class="full"></div>
            <input id="sDate" type="date" value="${(new Date()).toISOString().slice(0,10)}"/>
            <input id="sType" placeholder="نوع الصيانة"/>
            <input id="sOdo" placeholder="عداد (كم)"/>
            <input id="sCost" placeholder="التكلفة (د.ك)"/>
            <input id="sNote" class="full" placeholder="ملاحظات"/>
            <button class="btn pri" id="addS">حفظ</button>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="hd">سجل الصيانة</div>
        <div class="bd">
          <div class="filters">
            <div id="sfVeh" class="full"></div>
            <input id="sf" type="date"/><input id="st" type="date"/>
            <button class="btn" id="fltS">تصفية</button>
            <button class="btn" id="csvS">CSV</button>
          </div>
          <table class="tbl" id="sTbl">
            <thead><tr><th>التاريخ</th><th>السيارة</th><th>النوع</th><th>العداد</th><th>التكلفة</th><th>ملاحظات</th></tr></thead>
            <tbody></tbody>
          </table>
        </div>
      </div>
    </div>

    <div id="tab-fuel" class="hidden">
      <div class="card">
        <div class="hd">تسجيل وقود</div>
        <div class="bd">
          <div class="filters">
            <div id="fVeh" class="full"></div>
            <input id="fDate" type="date" value="${(new Date()).toISOString().slice(0,10)}"/>
            <input id="fLiters" placeholder="لترات"/>
            <input id="fCost" placeholder="تكلفة (د.ك)"/>
            <input id="fOdo" placeholder="عداد (كم)"/>
            <button class="btn pri" id="addF">حفظ</button>
          </div>
        </div>
      </div>
      <div class="card">
        <div class="hd">سجل الوقود</div>
        <div class="bd">
          <div class="filters">
            <div id="ffVeh" class="full"></div>
            <input id="ff" type="date"/><input id="ft" type="date"/>
            <button class="btn" id="fltF">تصفية</button>
            <button class="btn" id="csvF">CSV</button>
          </div>
          <table class="tbl" id="fTbl">
            <thead><tr><th>التاريخ</th><th>السيارة</th><th>لترات</th><th>التكلفة</th><th>العداد</th><th>ملاحظات</th></tr></thead>
            <tbody></tbody>
          </table>
        </div>
      </div>
    </div>

    <div id="tab-renew" class="hidden">
      <div class="card">
        <div class="hd">تواريخ التجديد</div>
        <div class="bd">
          <table class="tbl" id="rTbl">
            <thead><tr><th>السيارة</th><th>تأمين ينتهي</th><th>رخصة ينتهي</th><th>الحالة</th></tr></thead>
            <tbody></tbody>
          </table>
        </div>
      </div>
    </div>
  `;

  // Smart selects
  const optDrivers = (AT_DATA.drivers||[]).map(d=>({value:d.id, label:`${d.name} (${d.phone})`}));
  const vDriverSel = smartSelect("vDriver", optDrivers);
  const vSel = (id)=>smartSelect(id, (AT_DATA.vehicles||[]).map(v=>({value:v.id,label:`${v.plate} — ${v.make} ${v.model}`})));
  const sv = vSel("sVeh"), sfv = vSel("sfVeh"), fv = vSel("fVeh"), ffv = vSel("ffVeh");

  // Add Vehicle
  document.getElementById("addV").addEventListener("click", ()=>{
    const id=(AT_DATA.vehicles.at(-1)?.id||0)+1;
    const v={
      id, plate:document.getElementById("vPlate").value||"", vin:document.getElementById("vVIN").value||"",
      make:document.getElementById("vMake").value||"", model:document.getElementById("vModel").value||"", year:+(document.getElementById("vYear").value||0),
      driver:+(vDriverSel.get()||0), odometer:+(document.getElementById("vOdo").value||0),
      serviceEveryKm:8000, serviceEveryDays:180, lastServiceKm:+(document.getElementById("vOdo").value||0), lastServiceDate:dateStr(new Date()),
      insuranceExp:"", regExp:"", status:"نشطة"
    };
    AT_DATA.vehicles.push(v); alert("تمت الإضافة."); paintFleet(); paintPlan(); paintRenew();
  });

  // Fleet table
  function nextServiceKm(v){ return (v.lastServiceKm||0)+(v.serviceEveryKm||0); }
  function nextServiceDate(v){ const d=new Date(v.lastServiceDate||new Date()); d.setDate(d.getDate()+(v.serviceEveryDays||0)); return dateStr(d); }
  function dueBadge(v){
    const kmLeft = nextServiceKm(v) - (v.odometer||0);
    const daysLeft = (new Date(nextServiceDate(v)).getTime()-Date.now())/(1000*60*60*24);
    let cls="", txt="جيد";
    if(kmLeft<=500 || daysLeft<=7){ cls="badge alert"; txt="مستحق الآن"; }
    else if(kmLeft<=1500 || daysLeft<=30){ cls="badge due"; txt="قرب الاستحقاق"; }
    return `<span class="badge ${cls}">${txt}</span>`;
  }
  function paintFleet(){
    const q = (document.getElementById("vQ").value||"").trim();
    const rows = (AT_DATA.vehicles||[]).filter(v=>!q || [v.plate,v.make,v.model,(AT_DATA.drivers.find(d=>d.id==v.driver)||{}).name||""].some(x=>String(x).includes(q)));
    const tb=document.querySelector("#vTbl tbody");
    tb.innerHTML = rows.map(v=>`<tr>
      <td>${v.id}</td><td>${v.plate}</td><td>${v.make} ${v.model}</td><td>${v.year||""}</td>
      <td>${(AT_DATA.drivers.find(d=>d.id==v.driver)||{}).name||"-"}</td>
      <td>${(v.odometer||0).toLocaleString("ar-EG")} كم</td>
      <td>${v.status}</td>
      <td>${dueBadge(v)}</td>
      <td>
        <button class="btn" data-id="${v.id}" data-act="odo">تحديث عداد</button>
        <button class="btn" data-id="${v.id}" data-act="assign">تعيين سائق</button>
        <button class="btn" data-id="${v.id}" data-act="del">حذف</button>
      </td>
    </tr>`).join("");

    tb.onclick = (e)=>{
      const b = e.target.closest("button[data-act]"); if(!b) return;
      const id = +b.getAttribute("data-id"); const v = AT_DATA.vehicles.find(x=>x.id===id); if(!v) return;
      if(b.dataset.act==="odo"){ const n=+prompt("عداد جديد (كم):", v.odometer||0); if(n){ v.odometer=n; paintFleet(); paintPlan(); } }
      if(b.dataset.act==="assign"){ const did=+prompt("ID السائق:", v.driver||""); if(did){ v.driver=did; paintFleet(); } }
      if(b.dataset.act==="del"){ const i=AT_DATA.vehicles.findIndex(x=>x.id===id); if(i>-1){ AT_DATA.vehicles.splice(i,1); paintFleet(); paintPlan(); paintRenew(); } }
    };
  }
  document.getElementById("vQ").addEventListener("input", paintFleet);
  document.getElementById("csvFleet").addEventListener("click", ()=>{
    const rows = AT_DATA.vehicles; if(!rows.length) return;
    const csv = [Object.keys(rows[0]).join(",")].concat(rows.map(r=>Object.values(r).map(v=>`"${String(v).replace(/"/g,'""')}"`).join(","))).join("\\n");
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="fleet.csv"; a.click();
  });
  paintFleet();

  // Plan table
  function paintPlan(){
    const tb=document.querySelector("#pTbl tbody");
    tb.innerHTML = (AT_DATA.vehicles||[]).map(v=>`<tr>
      <td>${v.plate} — ${v.make} ${v.model}</td>
      <td contenteditable data-vid="${v.id}" data-k="serviceEveryKm">${v.serviceEveryKm||8000}</td>
      <td contenteditable data-vid="${v.id}" data-k="serviceEveryDays">${v.serviceEveryDays||180}</td>
      <td>${(v.lastServiceKm||0).toLocaleString("ar-EG")} / ${v.lastServiceDate||""}</td>
      <td>${(nextServiceKm(v)).toLocaleString("ar-EG")} / ${nextServiceDate(v)}</td>
      <td>${dueBadge(v)}</td>
    </tr>`).join("");
    tb.oninput = (e)=>{
      const cell = e.target.closest("[contenteditable]"); if(!cell) return;
      const id = +cell.getAttribute("data-vid"); const k = cell.getAttribute("data-k");
      const v = AT_DATA.vehicles.find(x=>x.id===id); if(v){ v[k]= +cell.textContent.trim() || v[k]; paintPlan(); paintFleet(); }
    };
  }
  paintPlan();

  // Service log
  function paintService(){
    const vid = + (sfv.get() || 0);
    const from = document.getElementById("sf").value;
    const to = document.getElementById("st").value;
    const rows = AT_DATA.serviceLog.filter(s=>(!vid||s.vid===vid) && inRange(s.date, from, to));
    const tb = document.querySelector("#sTbl tbody");
    tb.innerHTML = rows.map(s=>`<tr>
      <td>${s.date}</td><td>${(AT_DATA.vehicles.find(v=>v.id==s.vid)||{}).plate||""}</td>
      <td>${s.type}</td><td>${s.odometer.toLocaleString("ar-EG")}</td><td>${s.cost.toLocaleString("ar-EG",{minimumFractionDigits:2})}</td>
      <td>${s.note||""}</td>
    </tr>`).join("");
  }
  document.getElementById("addS").addEventListener("click", ()=>{
    const vid = + (sv.get()||0); if(!vid){ alert("اختر سيارة"); return; }
    const date = document.getElementById("sDate").value || dateStr(new Date());
    const type = document.getElementById("sType").value || "صيانة";
    const odometer = + (document.getElementById("sOdo").value||0);
    const cost = + (document.getElementById("sCost").value||0);
    const note = document.getElementById("sNote").value || "";
    const id = (AT_DATA.serviceLog.at(-1)?.id||0)+1;
    AT_DATA.serviceLog.push({id, vid, date, type, odometer, cost, note});
    // update vehicle last service if relevant
    const v = AT_DATA.vehicles.find(x=>x.id===vid);
    if(v){ v.lastServiceKm = odometer || v.lastServiceKm; v.lastServiceDate = date; }
    // push to Accounting as expense
    AT_DATA.transactions = AT_DATA.transactions || [];
    AT_DATA.transactions.push({id:(AT_DATA.transactions.at(-1)?.id||0)+1, date, type:"مصروف", category:"صيانة", amount:cost, entityType:"سيارة", entityId:vid, entityName:(v?.plate||""), note:`${type} — ${note}`});
    alert("تم حفظ الصيانة وإضافتها للمحاسبة.");
    paintService(); paintPlan(); paintFleet();
  });
  document.getElementById("fltS").addEventListener("click", paintService);
  document.getElementById("csvS").addEventListener("click", ()=>{
    const rows = AT_DATA.serviceLog; if(!rows.length) return;
    const csv = [Object.keys(rows[0]).join(",")].concat(rows.map(r=>Object.values(r).map(v=>`"${String(v).replace(/"/g,'""')}"`).join(","))).join("\\n");
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="service_log.csv"; a.click();
  });
  paintService();

  // Fuel log
  function paintFuel(){
    const vid = + (ffv.get()||0);
    const from = document.getElementById("ff").value;
    const to = document.getElementById("ft").value;
    const rows = AT_DATA.fuelLog.filter(f=>(!vid||f.vid===vid)&&inRange(f.date,from,to));
    const tb=document.querySelector("#fTbl tbody");
    tb.innerHTML = rows.map(f=>`<tr>
      <td>${f.date}</td><td>${(AT_DATA.vehicles.find(v=>v.id==f.vid)||{}).plate||""}</td>
      <td>${f.liters}</td><td>${f.cost.toLocaleString("ar-EG",{minimumFractionDigits:2})}</td><td>${f.odometer}</td><td>${f.note||""}</td>
    </tr>`).join("");
  }
  document.getElementById("addF").addEventListener("click", ()=>{
    const vid = + (fv.get()||0); if(!vid){ alert("اختر سيارة"); return; }
    const date = document.getElementById("fDate").value || dateStr(new Date());
    const liters = + (document.getElementById("fLiters").value||0);
    const cost = + (document.getElementById("fCost").value||0);
    const odometer = + (document.getElementById("fOdo").value||0);
    const id = (AT_DATA.fuelLog.at(-1)?.id||0)+1;
    AT_DATA.fuelLog.push({id, vid, date, liters, cost, odometer, note:""});
    // update odometer & push cost to accounting
    const v = AT_DATA.vehicles.find(x=>x.id===vid); if(v && odometer>v.odometer) v.odometer=odometer;
    AT_DATA.transactions = AT_DATA.transactions || [];
    AT_DATA.transactions.push({id:(AT_DATA.transactions.at(-1)?.id||0)+1, date, type:"مصروف", category:"وقود", amount:cost, entityType:"سيارة", entityId:vid, entityName:(v?.plate||""), note:`وقود ${liters} لتر`});
    alert("تم تسجيل الوقود وإضافته للمحاسبة."); paintFuel(); paintFleet();
  });
  document.getElementById("fltF").addEventListener("click", paintFuel);
  document.getElementById("csvF").addEventListener("click", ()=>{
    const rows = AT_DATA.fuelLog; if(!rows.length) return;
    const csv = [Object.keys(rows[0]).join(",")].concat(rows.map(r=>Object.values(r).map(v=>`"${String(v).replace(/"/g,'""')}"`).join(","))).join("\\n");
    const blob=new Blob([csv],{type:"text/csv;charset=utf-8;"}); const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="fuel_log.csv"; a.click();
  });
  paintFuel();

  // Renewals
  function badgeExp(dateStrVal){
    if(!dateStrVal) return '<span class="badge">غير محدد</span>';
    const days = (new Date(dateStrVal).getTime()-Date.now())/(1000*60*60*24);
    if(days<=0) return '<span class="badge alert">منتهي</span>';
    if(days<=30) return '<span class="badge due">قرب الانتهاء</span>';
    return '<span class="badge">ساري</span>';
  }
  function paintRenew(){
    const tb=document.querySelector("#rTbl tbody");
    tb.innerHTML = (AT_DATA.vehicles||[]).map(v=>`<tr>
      <td>${v.plate} — ${v.make} ${v.model}</td>
      <td>${v.insuranceExp||"-"} ${badgeExp(v.insuranceExp)}</td>
      <td>${v.regExp||"-"} ${badgeExp(v.regExp)}</td>
      <td>${v.status}</td>
    </tr>`).join("");
  }
  paintRenew();

  // Tabs switching
  document.querySelectorAll(".tab").forEach(t=>t.addEventListener("click", ()=>{
    document.querySelectorAll(".tab").forEach(x=>x.classList.remove("active")); t.classList.add("active");
    document.getElementById("tab-fleet").classList.toggle("hidden", t.dataset.tab!=="fleet");
    document.getElementById("tab-plan").classList.toggle("hidden", t.dataset.tab!=="plan");
    document.getElementById("tab-service").classList.toggle("hidden", t.dataset.tab!=="service");
    document.getElementById("tab-fuel").classList.toggle("hidden", t.dataset.tab!=="fuel");
    document.getElementById("tab-renew").classList.toggle("hidden", t.dataset.tab!=="renew");
  }));
}



// ====== V3 Upgrades ======

// Company profile store
window.AT_PROFILE = JSON.parse(localStorage.getItem("AT_PROFILE")||'{"name":"AllamTechno","phone":"","address":"","logo":""}');
function saveProfile(){ localStorage.setItem("AT_PROFILE", JSON.stringify(AT_PROFILE)); }

// Backup/Restore
function exportBackup(){
  const dump = {
    profile: AT_PROFILE,
    data: {drivers:data.drivers, companies:data.companies, orders:data.orders},
    at: AT_DATA
  };
  const blob=new Blob([JSON.stringify(dump,null,2)],{type:"application/json"});
  const a=document.createElement("a"); a.href=URL.createObjectURL(blob); a.download="AllamTechno_Backup.json"; a.click();
}
function importBackup(file){
  const reader=new FileReader();
  reader.onload=()=>{
    try{
      const dump = JSON.parse(reader.result);
      if(dump.profile){ window.AT_PROFILE = dump.profile; saveProfile(); }
      if(dump.data){
        data.drivers = dump.data.drivers||data.drivers;
        data.companies = dump.data.companies||data.companies;
        data.orders = dump.data.orders||data.orders;
      }
      if(dump.at){ window.AT_DATA = dump.at; }
      alert("تم استعادة النسخة بنجاح.");
      location.reload();
    }catch(e){ alert("ملف غير صالح."); }
  };
  reader.readAsText(file);
}

// Simple inline SVG chart (line chart)
function svgLineChart(containerId, vals, colorVar="--brand"){
  const el=document.getElementById(containerId); if(!el) return;
  const w=el.clientWidth||600, h=el.clientHeight||180, p=20;
  if(!vals.length){ el.innerHTML=""; return; }
  const min=Math.min(...vals), max=Math.max(...vals);
  const norm=v=> (h-p) - ( (v-min)/(max-min||1) * (h-2*p) ) + p;
  const step=(w-2*p)/Math.max(vals.length-1,1);
  const pts=vals.map((v,i)=>[p+i*step, norm(v)]);
  const path="M"+pts.map(([x,y])=>`${x.toFixed(1)},${y.toFixed(1)}`).join(" L ");
  el.innerHTML = `<svg width="${w}" height="${h}" viewBox="0 0 ${w} ${h}">
    <path d="${path}" fill="none" stroke="var(${colorVar})" stroke-width="2"/>
    ${pts.map(([x,y])=>`<circle cx="${x}" cy="${y}" r="3" fill="var(${colorVar})"/>`).join("")}
  </svg>`;
}

// Enhance Global Search: results dropdown
(function(){
  const box=document.getElementById("global-search"); const panel=document.getElementById("gs-results");
  if(!box||!panel) return;
  function build(q){
    const results=[];
    (AT_DATA.orders||[]).forEach(o=>{ if([o.id,o.customer,o.address].some(v=>String(v).includes(q))) results.push({kind:"طلب",label:`#${o.id} - ${o.customer}`,route:"#/orders"}); });
    (AT_DATA.drivers||[]).forEach(d=>{ if([d.name,d.phone,d.car].some(v=>String(v).includes(q))) results.push({kind:"سائق",label:d.name,route:"#/drivers"}); });
    (AT_DATA.companies||[]).forEach(c=>{ if([c.name,c.contact,c.address||""].some(v=>String(v).includes(q))) results.push({kind:"شركة",label:c.name,route:"#/companies"}); });
    (AT_DATA.transactions||[]).forEach(t=>{ if([t.category,t.type,t.note||"",t.entityName||""].some(v=>String(v).includes(q))) results.push({kind:"محاسبة",label:`${t.type} ${t.amount} - ${t.category}`,route:"#/accounting"}); });
    (AT_DATA.vehicles||[]).forEach(v=>{ if([v.plate,v.make,v.model].some(vv=>String(vv).includes(q))) results.push({kind:"سيارة",label:`${v.plate} — ${v.make} ${v.model}`,route:"#/vehicles"}); });
    panel.innerHTML = results.slice(0,20).map(r=>`<div class="gs-item" data-route="${r.route}"><span class="gs-kind">${r.kind}</span> ${r.label}</div>`).join("") || "<div class='gs-item'>لا توجد نتائج</div>";
  }
  box.addEventListener("input", ()=>{
    const q=box.value.trim(); if(!q){ panel.style.display="none"; return; }
    build(q); panel.style.display="block";
  });
  panel.addEventListener("click", e=>{
    const it=e.target.closest(".gs-item"); if(!it) return;
    location.hash = it.getAttribute("data-route"); panel.style.display="none";
  });
  document.addEventListener("click", e=>{ if(!panel.contains(e.target) && e.target!==box){ panel.style.display="none"; } });
})();

// Extend Settings with Company Profile + Backup/Restore + mini analytics
const _settings = settings;
settings = function(){
  _settings();
  // Append company profile & backup section
  const container = document.querySelector("#view");
  const prof = document.createElement("div");
  prof.className="card"; prof.innerHTML=`
    <div class="hd">بيانات الشركة</div>
    <div class="bd">
      <div class="profile-grid">
        <input id="pName" placeholder="اسم الشركة" value="${AT_PROFILE.name||""}"/>
        <input id="pPhone" placeholder="هاتف" value="${AT_PROFILE.phone||""}"/>
        <input id="pAddr" class="full" placeholder="العنوان" value="${AT_PROFILE.address||""}"/>
        <input id="pLogo" class="full" placeholder="رابط لوجو (اختياري)" value="${AT_PROFILE.logo||""}"/>
        <button class="btn pri" id="saveProf">حفظ</button>
      </div>
    </div>`;
  container.appendChild(prof);

  const backup = document.createElement("div");
  backup.className="card"; backup.innerHTML=`
    <div class="hd">النسخ الاحتياطي</div>
    <div class="bd">
      <button class="btn pri" id="bkExp">تصدير نسخة احتياطية</button>
      <label class="btn" style="display:inline-block; margin-inline-start:8px">
        استعادة نسخة<input type="file" id="bkImp" accept=".json" style="display:none"/>
      </label>
    </div>`;
  container.appendChild(backup);

  // Mini analytics
  const mini = document.createElement("div");
  mini.className="card"; mini.innerHTML=`
    <div class="hd">لمحة مالية سريعة</div>
    <div class="bd">
      <div id="miniChart" class="svgChart"></div>
    </div>`;
  container.appendChild(mini);

  document.getElementById("saveProf").onclick = ()=>{
    AT_PROFILE.name = document.getElementById("pName").value||AT_PROFILE.name;
    AT_PROFILE.phone = document.getElementById("pPhone").value||"";
    AT_PROFILE.address = document.getElementById("pAddr").value||"";
    AT_PROFILE.logo = document.getElementById("pLogo").value||"";
    saveProfile(); alert("تم الحفظ.");
  };
  document.getElementById("bkExp").onclick = exportBackup;
  document.getElementById("bkImp").onchange = (e)=>{ const f=e.target.files[0]; if(f) importBackup(f); };

  // Build mini chart (last 12 tx totals per month)
  const byMonth = {};
  (AT_DATA.transactions||[]).forEach(t=>{
    const m=(t.date||"").slice(0,7); const s=(t.type==="مصروف"?-1:1)*(+t.amount||0);
    byMonth[m]=(byMonth[m]||0)+s;
  });
  const months = Object.keys(byMonth).sort().slice(-12);
  const vals = months.map(m=>byMonth[m]);
  svgLineChart("miniChart", vals);
};

// Attachments helpers (base64 in localStorage) - lightweight
window.AT_FILES = JSON.parse(localStorage.getItem("AT_FILES")||"{}"); // {key: {name, dataURL}}
function saveFile(key, file, cb){
  const reader=new FileReader();
  reader.onload=()=>{ AT_FILES[key]={name:file.name, dataURL:reader.result}; localStorage.setItem("AT_FILES", JSON.stringify(AT_FILES)); cb && cb(AT_FILES[key]); };
  reader.readAsDataURL(file);
}
function openFile(key){
  const f=AT_FILES[key]; if(!f) return alert("لا يوجد مرفق.");
  const a=document.createElement("a"); a.href=f.dataURL; a.download=f.name||"attachment"; a.click();
}

// Extend Accounting forms with attachment field
const _accounting = accounting;
accounting = function(){
  _accounting();
  // Inject attachments UI for "إضافة قيد"
  const box = document.querySelector("#tab-tx .card .bd .filters");
  if(box && !document.getElementById("attTx")){
    const lab = document.createElement("label"); lab.className="attach"; lab.innerHTML = 'مرفق: <input id="attTx" type="file" accept=".jpg,.png,.pdf,.jpeg,.webp" /> <span class="att-tag">اختياري</span>';
    box.appendChild(lab);
    document.getElementById("attTx").addEventListener("change", e=>{
      const f=e.target.files[0]; if(!f) return;
      const nextId = (AT_DATA.transactions?.at(-1)?.id||0)+1;
      saveFile("TX_"+nextId, f, ()=>{});
    });
  }
  // When table paints, add link if exists
  const oldPaint = document.querySelector("#txTbl tbody")?.innerHTML;
  // Repaint to include attachment column if not already
  const thead = document.querySelector("#txTbl thead tr");
  if(thead && thead.children.length<9){
    thead.insertAdjacentHTML("beforeend","<th>مرفق</th>");
  }
  function refreshAttachCells(){
    const rows = document.querySelectorAll("#txTbl tbody tr");
    rows.forEach(r=>{
      const id = +r.children[0].textContent;
      const has = !!AT_FILES["TX_"+id];
      const td = document.createElement("td");
      td.innerHTML = has ? `<span class="att-tag link" data-k="TX_${id}">تنزيل</span>` : "-";
      r.appendChild(td);
    });
    document.querySelectorAll(".att-tag.link").forEach(a=>a.addEventListener("click", ()=>openFile(a.getAttribute("data-k"))));
  }
  setTimeout(refreshAttachCells, 100);
};

// Extend Vehicles Service Log with attachment (invoice/receipt)
const _vehicles = vehicles;
vehicles = function(){
  _vehicles();
  const fwrap = document.querySelector("#tab-service .filters");
  if(fwrap && !document.getElementById("attSrv")){
    const lab = document.createElement("label"); lab.className="attach"; lab.innerHTML='مرفق فاتورة: <input id="attSrv" type="file" accept=".jpg,.png,.pdf,.jpeg,.webp" />';
    fwrap.appendChild(lab);
    document.getElementById("attSrv").addEventListener("change", e=>{
      const f=e.target.files[0]; if(!f) return;
      const nextId = (AT_DATA.serviceLog?.at(-1)?.id||0)+1;
      saveFile("SV_"+nextId, f, ()=>{});
    });
  }
  // Add attachment column to service table
  const thead = document.querySelector("#sTbl thead tr");
  if(thead && thead.children.length<7){
    thead.insertAdjacentHTML("beforeend","<th>مرفق</th>");
  }
  function refreshSrv(){
    const rows = document.querySelectorAll("#sTbl tbody tr");
    rows.forEach((r,i)=>{
      const vidText = r.children[1].textContent.trim();
      // We don't have direct id in row; attempt by index map (best effort for mock data)
      const idCell = r.children[0].textContent + r.children[1].textContent + r.children[2].textContent;
      const key = "SV_"+(i+1);
      const has = !!AT_FILES[key];
      const td = document.createElement("td");
      td.innerHTML = has ? `<span class="att-tag link" data-k="${key}">تنزيل</span>` : "-";
      r.appendChild(td);
    });
    document.querySelectorAll(".att-tag.link").forEach(a=>a.addEventListener("click", ()=>openFile(a.getAttribute("data-k"))));
  }
  setTimeout(refreshSrv, 120);
};

