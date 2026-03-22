import { useState, useEffect, useRef } from "react";

const API = process.env.REACT_APP_API_URL || "http://localhost:5000";

const INDUSTRIES = [
  { id: "healthcare", icon: "✦", label: "Healthcare", services: ["General Checkup", "Dental", "Eye Care", "Physiotherapy", "Cardiology", "Dermatology"] },
  { id: "education", icon: "✦", label: "Education", services: ["Tutoring", "Career Counseling", "Admission Guidance", "Skill Workshop", "Language Class"] },
  { id: "corporate", icon: "✦", label: "Corporate", services: ["Business Consultation", "HR Meeting", "Finance Advisory", "Legal Consultation", "Strategy Session"] },
  { id: "service", icon: "✦", label: "Service Business", services: ["Home Repair", "Plumbing", "Electrician", "Cleaning Service", "AC Service"] },
  { id: "government", icon: "✦", label: "Government", services: ["Document Processing", "License Renewal", "Tax Filing", "Permit Application"] },
  { id: "lifestyle", icon: "✦", label: "Lifestyle", services: ["Personal Training", "Yoga", "Nutrition Consultation", "Life Coaching", "Meditation"] },
];

const checkPwd = (p) => {
  const c = { length: p.length >= 8, upper: /[A-Z]/.test(p), lower: /[a-z]/.test(p), number: /[0-9]/.test(p), symbol: /[!@#$%^&*]/.test(p) };
  return { checks: c, score: Object.values(c).filter(Boolean).length };
};

const Eye = ({ open }) => open
  ? <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M1 12s4-8 11-8 11 8 11 8-4 8-11 8-11-8-11-8z"/><circle cx="12" cy="12" r="3"/></svg>
  : <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M17.94 17.94A10.07 10.07 0 0112 20c-7 0-11-8-11-8a18.45 18.45 0 015.06-5.94M9.9 4.24A9.12 9.12 0 0112 4c7 0 11 8 11 8a18.5 18.5 0 01-2.16 3.19m-6.72-1.07a3 3 0 11-4.24-4.24"/><line x1="1" y1="1" x2="23" y2="23"/></svg>;

const css = `
@import url('https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,300;0,400;0,600;1,300;1,400&family=Space+Mono:wght@400;700&display=swap');

*,*::before,*::after{margin:0;padding:0;box-sizing:border-box}

:root{
  --void:#050505;
  --black:#0c0c0c;
  --stone:#161614;
  --ash:#222220;
  --cement:#7a7672;
  --smoke:#b8b4ae;
  --cream:#e8e4dc;
  --white:#f2ede6;
  --b0:rgba(242,237,230,0.04);
  --b1:rgba(242,237,230,0.08);
  --b2:rgba(242,237,230,0.14);
  --b3:rgba(242,237,230,0.22);
  --green:#7a9e7e;
  --amber:#9e8a5a;
  --red:#9e6a5a;
  --blue:#5a7a9e;
}

html,body{min-height:100vh;background:var(--void);color:var(--white);font-family:'Space Mono',monospace;font-weight:400;overflow-x:hidden;-webkit-font-smoothing:antialiased}

/* NOISE GRAIN */
body::after{content:'';position:fixed;inset:0;z-index:9999;pointer-events:none;opacity:0.025;background-image:url("data:image/svg+xml,%3Csvg viewBox='0 0 200 200' xmlns='http://www.w3.org/2000/svg'%3E%3Cfilter id='n'%3E%3CfeTurbulence type='fractalNoise' baseFrequency='0.85' numOctaves='4' stitchTiles='stitch'/%3E%3C/filter%3E%3Crect width='100%25' height='100%25' filter='url(%23n)'/%3E%3C/svg%3E")}

.app{position:relative;z-index:1;min-height:100vh}

/* ─── NAV ─── */
.nav{
  position:fixed;top:0;left:0;right:0;z-index:300;
  height:58px;padding:0 40px;
  display:flex;align-items:center;justify-content:space-between;
  background:rgba(5,5,5,0.94);
  backdrop-filter:blur(32px);
  border-bottom:1px solid var(--b1);
}
.logo{
  font-family:'Cormorant Garamond',serif;
  font-size:20px;font-weight:300;letter-spacing:6px;
  text-transform:uppercase;color:var(--white);
}
.logo em{font-style:italic;color:var(--cement)}
.nav-r{display:flex;gap:10px;align-items:center}

/* ─── BUTTONS ─── */
.btn{
  font-family:'Space Mono',monospace;
  font-size:9px;letter-spacing:2px;text-transform:uppercase;
  padding:9px 20px;cursor:pointer;border:none;
  transition:all 0.2s;line-height:1;
}
.btn-p{background:var(--white);color:var(--void)}
.btn-p:hover{background:var(--cream)}
.btn-g{background:transparent;color:var(--smoke);border:1px solid var(--b2)}
.btn-g:hover{color:var(--white);border-color:var(--b3)}
.btn-ok{background:transparent;color:var(--green);border:1px solid rgba(122,158,126,0.3)}
.btn-ok:hover{background:rgba(122,158,126,0.06)}
.btn-info{background:transparent;color:var(--blue);border:1px solid rgba(90,122,158,0.3)}
.btn-info:hover{background:rgba(90,122,158,0.06)}
.btn-del{background:transparent;color:var(--red);border:1px solid rgba(158,106,90,0.3)}
.btn-del:hover{background:rgba(158,106,90,0.06)}
.btn-wl{background:transparent;color:var(--amber);border:1px solid rgba(158,138,90,0.3)}
.btn-bk{background:transparent;color:var(--cement);border:1px solid var(--b2);cursor:default}
.btn-sm{padding:6px 13px;font-size:8px}
.btn:disabled{opacity:0.3;cursor:not-allowed}

/* ─── INPUTS ─── */
.inp{
  width:100%;padding:11px 14px;
  background:var(--b0);border:1px solid var(--b1);
  color:var(--white);font-size:11px;font-family:'Space Mono',monospace;
  outline:none;transition:all 0.2s;letter-spacing:0.5px;
}
.inp:focus{border-color:var(--b3);background:rgba(242,237,230,0.05)}
.inp::placeholder{color:var(--cement);font-size:10px}
.sel{
  width:100%;padding:11px 14px;
  background:var(--b0);border:1px solid var(--b1);
  color:var(--white);font-size:11px;font-family:'Space Mono',monospace;
  outline:none;cursor:pointer;-webkit-appearance:none;letter-spacing:0.5px;
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='10' height='6' viewBox='0 0 10 6'%3E%3Cpath fill='%237a7672' d='M5 6L0 0h10z'/%3E%3C/svg%3E");
  background-repeat:no-repeat;background-position:right 13px center;
}
.sel option{background:#111}
.iw{position:relative}.iw .inp{padding-right:40px}
.eyeb{position:absolute;right:12px;top:50%;transform:translateY(-50%);background:none;border:none;color:var(--cement);cursor:pointer;display:flex;align-items:center}

/* PW STRENGTH */
.pb{display:flex;gap:2px;margin-top:7px}
.ps{height:2px;flex:1;background:var(--b1);transition:all 0.3s}
.ph{display:flex;flex-wrap:wrap;gap:4px;margin-top:5px}
.pc{font-size:8px;letter-spacing:1px;padding:2px 7px;border:1px solid var(--b1);color:var(--cement)}
.pc.ok{border-color:rgba(122,158,126,0.4);color:var(--green)}

/* ROLE TOGGLE */
.rt{display:flex;border:1px solid var(--b1)}
.rb{flex:1;padding:10px;border:none;background:transparent;color:var(--cement);cursor:pointer;font-family:'Space Mono',monospace;font-size:9px;letter-spacing:1.5px;text-transform:uppercase;transition:all 0.2s}
.rb.on{background:var(--white);color:var(--void)}

/* DIVIDER */
.dv{display:flex;align-items:center;gap:14px;color:var(--cement);font-size:9px;letter-spacing:2px;margin:14px 0}
.dv::before,.dv::after{content:'';flex:1;height:1px;background:var(--b1)}

/* ─── HERO ─── */
.hero{
  min-height:100vh;display:flex;flex-direction:column;
  align-items:center;justify-content:center;
  text-align:center;padding:80px 24px 60px;
  position:relative;overflow:hidden;
}
.hero::before{
  content:'';position:absolute;inset:0;pointer-events:none;
  background:radial-gradient(ellipse 80% 60% at 50% -10%,rgba(242,237,230,0.03) 0%,transparent 70%);
}
.hero-eyebrow{
  font-size:9px;letter-spacing:5px;text-transform:uppercase;
  color:var(--cement);margin-bottom:44px;
  display:flex;align-items:center;gap:16px;
}
.hero-eyebrow::before,.hero-eyebrow::after{content:'';width:48px;height:1px;background:var(--b2)}
.hero-title{
  font-family:'Cormorant Garamond',serif;
  font-size:clamp(56px,10vw,130px);
  font-weight:300;line-height:0.9;
  letter-spacing:-3px;color:var(--white);
  margin-bottom:36px;
}
.hero-title em{font-style:italic;color:var(--cement)}
.hero-sub{
  font-size:10px;letter-spacing:1.5px;color:var(--cement);
  max-width:360px;line-height:2;margin-bottom:52px;text-transform:uppercase;
}
.hero-btns{display:flex;gap:10px;flex-wrap:wrap;justify-content:center;margin-bottom:80px}

/* MARQUEE */
.mq-wrap{
  width:100%;overflow:hidden;
  border-top:1px solid var(--b1);border-bottom:1px solid var(--b1);
  padding:12px 0;margin-bottom:64px;
}
.mq-track{display:flex;gap:0;animation:mq 35s linear infinite;width:max-content}
.mq-item{
  padding:0 36px;border-right:1px solid var(--b1);
  font-size:8px;letter-spacing:3px;text-transform:uppercase;
  color:var(--cement);white-space:nowrap;
}
@keyframes mq{from{transform:translateX(0)}to{transform:translateX(-50%)}}

/* STATS */
.hero-stats{display:flex;gap:64px;flex-wrap:wrap;justify-content:center}
.hs-item{text-align:center}
.hs-num{font-family:'Cormorant Garamond',serif;font-size:44px;font-weight:300;color:var(--white);line-height:1;margin-bottom:8px}
.hs-label{font-size:8px;letter-spacing:2.5px;text-transform:uppercase;color:var(--cement)}

/* ─── AUTH ─── */
.auth-wrap{min-height:100vh;display:flex;align-items:center;justify-content:center;padding:80px 20px 20px}
.auth-box{
  width:100%;max-width:392px;
  background:rgba(242,237,230,0.02);
  border:1px solid var(--b1);
  padding:44px;
}
.auth-title{font-family:'Cormorant Garamond',serif;font-size:30px;font-weight:300;margin-bottom:4px;letter-spacing:-0.5px}
.auth-title em{font-style:italic;color:var(--cement)}
.auth-sub{font-size:9px;letter-spacing:2px;color:var(--cement);text-transform:uppercase;margin-bottom:32px}
.fc{display:flex;flex-direction:column;gap:14px}
.fl{font-size:8px;letter-spacing:2px;text-transform:uppercase;color:var(--cement);display:block;margin-bottom:5px}
.g-btn{
  width:100%;padding:12px;
  background:var(--stone);border:1px solid var(--b2);
  color:var(--smoke);font-family:'Space Mono',monospace;font-size:10px;
  letter-spacing:1.5px;cursor:pointer;
  display:flex;align-items:center;justify-content:center;gap:10px;
  transition:all 0.2s;
}
.g-btn:hover{background:var(--ash);border-color:var(--b3)}

/* ─── DASHBOARD LAYOUT ─── */
.dl{display:flex;min-height:100vh;padding-top:58px}
.sb{
  width:208px;flex-shrink:0;
  border-right:1px solid var(--b1);
  padding:28px 0;
  position:sticky;top:58px;height:calc(100vh - 58px);
  overflow-y:auto;display:flex;flex-direction:column;
}
.sb-sec{font-size:7px;letter-spacing:3px;text-transform:uppercase;color:#3a3835;padding:0 22px;margin:18px 0 6px}
.sb-item{
  display:flex;align-items:center;gap:10px;
  padding:10px 22px;
  color:var(--cement);cursor:pointer;font-size:10px;letter-spacing:0.5px;
  border:none;background:none;width:100%;text-align:left;
  border-left:2px solid transparent;transition:all 0.15s;
}
.sb-item:hover{color:var(--white);background:var(--b0)}
.sb-item.on{color:var(--white);border-left-color:var(--white);background:rgba(242,237,230,0.03)}
.sb-icon{width:16px;text-align:center;font-size:13px;opacity:0.5}
.mc{flex:1;padding:36px 44px;overflow-y:auto;min-width:0}

/* PAGE HEADER */
.ph2{margin-bottom:28px;padding-bottom:22px;border-bottom:1px solid var(--b1)}
.pt{font-family:'Cormorant Garamond',serif;font-size:34px;font-weight:300;letter-spacing:-0.5px;margin-bottom:4px}
.pt em{font-style:italic;color:var(--cement)}
.ps2{font-size:8px;letter-spacing:2px;text-transform:uppercase;color:var(--cement)}

/* STATS GRID */
.sg{display:grid;grid-template-columns:repeat(auto-fit,minmax(130px,1fr));gap:1px;background:var(--b1);border:1px solid var(--b1);margin-bottom:28px}
.sc{background:var(--void);padding:22px 18px}
.sc-icon{font-size:14px;opacity:0.4;margin-bottom:12px}
.sc-val{font-family:'Cormorant Garamond',serif;font-size:30px;font-weight:300;color:var(--white);line-height:1;margin-bottom:5px}
.sc-lbl{font-size:8px;letter-spacing:1.5px;text-transform:uppercase;color:var(--cement)}

/* CARD */
.card{border:1px solid var(--b1);background:var(--b0);padding:22px;margin-bottom:22px}
.card-title{font-size:8px;letter-spacing:2px;text-transform:uppercase;color:var(--cement);margin-bottom:14px}

/* SLOT CARDS */
.slot-card{border:1px solid var(--b1);background:transparent;margin-bottom:1px;transition:all 0.2s}
.slot-card:hover{border-color:var(--b2);background:var(--b0)}
.slot-body{padding:18px 22px;display:flex;justify-content:space-between;align-items:flex-start;gap:14px}
.slot-svc{font-family:'Cormorant Garamond',serif;font-size:19px;font-weight:300;margin-bottom:3px}
.slot-prov{font-size:9px;letter-spacing:0.5px;color:var(--cement);margin-bottom:10px}
.slot-meta{display:flex;gap:14px;flex-wrap:wrap;margin-bottom:8px}
.slot-meta span{font-size:9px;letter-spacing:0.5px;color:var(--cement)}

/* CAP BAR */
.cap-wrap{padding:0 22px 18px}
.cap-track{height:2px;background:rgba(242,237,230,0.06);margin-bottom:7px;overflow:hidden}
.cap-fill{height:100%;transition:width 0.4s}
.cap-row{display:flex;justify-content:space-between}
.cap-row span{font-size:9px;letter-spacing:0.5px;color:var(--cement)}

/* QUEUE TAGS */
.q-box{display:inline-flex;align-items:center;gap:6px;font-size:8px;letter-spacing:1px;padding:4px 10px;border:1px solid var(--b2);color:var(--smoke)}
.q-box.full{color:var(--amber);border-color:rgba(158,138,90,0.25)}
.q-box.pos{color:var(--blue);border-color:rgba(90,122,158,0.25)}

/* APPT ROW */
.ar{border:1px solid var(--b1);padding:16px 20px;margin-bottom:1px;display:flex;justify-content:space-between;align-items:center;gap:14px;transition:all 0.2s}
.ar:hover{border-color:var(--b2);background:var(--b0)}
.ar-svc{font-family:'Cormorant Garamond',serif;font-size:17px;font-weight:300;margin-bottom:3px}
.ar-meta{font-size:9px;letter-spacing:0.5px;color:var(--cement);margin-bottom:8px}
.ar-btns{display:flex;gap:5px;flex-wrap:wrap;justify-content:flex-end}

/* BADGES */
.badge{font-family:'Space Mono',monospace;font-size:7px;letter-spacing:1.5px;text-transform:uppercase;padding:3px 8px;border:1px solid;display:inline-block}
.badge-confirmed{color:var(--green);border-color:rgba(122,158,126,0.35)}
.badge-pending{color:var(--amber);border-color:rgba(158,138,90,0.35)}
.badge-cancelled{color:var(--red);border-color:rgba(158,106,90,0.35)}
.badge-completed{color:var(--blue);border-color:rgba(90,122,158,0.3)}
.badge-rescheduled{color:#8a7aae;border-color:rgba(138,122,174,0.3)}
.badge-waiting{color:var(--cement);border-color:var(--b2)}
.badge-admin{color:var(--red);border-color:rgba(158,106,90,0.35)}
.badge-provider{color:#8a7aae;border-color:rgba(138,122,174,0.3)}
.badge-user{color:var(--blue);border-color:rgba(90,122,158,0.3)}

/* PROVIDER SLOT VIEW */
.prov-slot{border:1px solid var(--b1);margin-bottom:18px}
.prov-hd{padding:16px 22px;border-bottom:1px solid var(--b1);background:rgba(242,237,230,0.015)}
.prov-svc{font-family:'Cormorant Garamond',serif;font-size:20px;font-weight:300;margin-bottom:3px}
.prov-meta{font-size:9px;color:var(--cement);letter-spacing:0.5px}
.prov-caps{display:flex;gap:7px;margin-top:10px;flex-wrap:wrap}
.ctag{font-size:8px;letter-spacing:1px;padding:3px 9px;border:1px solid var(--b1);color:var(--cement)}
.ctag.g{color:var(--green);border-color:rgba(122,158,126,0.28)}
.ctag.a{color:var(--amber);border-color:rgba(158,138,90,0.28)}
.ctag.b{color:var(--blue);border-color:rgba(90,122,158,0.28)}
.bk-list{padding:6px;display:flex;flex-direction:column;gap:1px}
.bk-row{display:flex;justify-content:space-between;align-items:center;padding:11px 14px;background:rgba(242,237,230,0.01);gap:10px;transition:all 0.15s}
.bk-row:hover{background:rgba(242,237,230,0.025)}
.bk-row.pri{background:rgba(122,158,126,0.04);border-left:2px solid rgba(122,158,126,0.4)}
.bk-row.wl{background:rgba(158,138,90,0.03);border-left:2px solid rgba(158,138,90,0.25)}
.bk-num{font-size:9px;color:var(--cement);width:22px;flex-shrink:0;font-family:'Space Mono',monospace}
.bk-name{font-size:13px;font-weight:300;margin-bottom:2px}
.bk-email{font-size:9px;color:var(--cement);letter-spacing:0.5px}
.next-tag{font-size:7px;letter-spacing:1.5px;color:var(--green);border:1px solid rgba(122,158,126,0.3);padding:2px 6px}
.wl-tag{font-size:7px;letter-spacing:1.5px;color:var(--amber);border:1px solid rgba(158,138,90,0.3);padding:2px 6px}

/* TABS */
.tabs{display:flex;border-bottom:1px solid var(--b1);margin-bottom:22px}
.tab-btn{padding:11px 22px;border:none;background:none;color:var(--cement);cursor:pointer;font-family:'Space Mono',monospace;font-size:9px;letter-spacing:1.5px;text-transform:uppercase;transition:all 0.2s;border-bottom:1px solid transparent;margin-bottom:-1px}
.tab-btn.on{color:var(--white);border-bottom-color:var(--white)}

/* TABLE */
.tbl{width:100%;border-collapse:collapse;font-size:11px}
.tbl th{text-align:left;padding:9px 12px;color:var(--cement);font-size:7px;letter-spacing:2px;text-transform:uppercase;border-bottom:1px solid var(--b1);font-weight:400}
.tbl td{padding:11px 12px;border-bottom:1px solid rgba(242,237,230,0.04);vertical-align:middle;font-weight:300}
.tbl tr:hover td{background:rgba(242,237,230,0.015)}

/* STEPPER */
.stepper{display:flex;align-items:center;border:1px solid var(--b1);width:fit-content}
.step-btn{width:38px;height:38px;background:var(--b0);border:none;color:var(--white);font-size:16px;cursor:pointer;transition:background 0.2s}
.step-btn:hover{background:rgba(242,237,230,0.08)}
.step-val{width:68px;text-align:center;font-size:13px;background:transparent;border:none;border-left:1px solid var(--b1);border-right:1px solid var(--b1);color:var(--white);font-family:'Space Mono',monospace;height:38px}
.step-val:focus{outline:none}

/* PROFILE */
.prof-wrap{max-width:560px}
.prof-card{border:1px solid var(--b1);padding:36px}
.prof-grid{display:grid;grid-template-columns:1fr 108px;gap:36px;align-items:start;margin-bottom:28px}
.prof-fields{display:flex;flex-direction:column;gap:16px}
.fl2{font-size:8px;letter-spacing:2px;text-transform:uppercase;color:var(--cement);margin-bottom:5px;display:block}
.avatar{width:92px;height:92px;border:1px solid var(--b2);display:flex;align-items:center;justify-content:center;font-family:'Cormorant Garamond',serif;font-size:26px;font-weight:300;color:var(--cement);cursor:pointer;overflow:hidden;transition:border-color 0.2s}
.avatar:hover{border-color:var(--b3)}
.avatar img{width:100%;height:100%;object-fit:cover}
.pdiv{height:1px;background:var(--b1);margin:28px 0}
.pactions{display:flex;gap:8px;flex-wrap:wrap}
.info-box{padding:11px 14px;background:var(--b0);border:1px solid var(--b1);font-size:11px;color:var(--cement)}

/* MODAL */
.mo{position:fixed;inset:0;z-index:500;background:rgba(0,0,0,0.88);backdrop-filter:blur(16px);display:flex;align-items:center;justify-content:center;padding:20px}
.mc2{background:var(--stone);border:1px solid var(--b2);padding:34px;width:100%;max-width:420px;max-height:88vh;overflow-y:auto}
.mtit{font-family:'Cormorant Garamond',serif;font-size:20px;font-weight:300;margin-bottom:22px;display:flex;justify-content:space-between;align-items:center}
.xb{background:none;border:none;color:var(--cement);cursor:pointer;font-size:20px;line-height:1}

/* TIMELINE */
.tline{display:flex;flex-direction:column}
.tli{display:flex;gap:12px;padding-bottom:18px;position:relative}
.tli:not(:last-child)::before{content:'';position:absolute;left:10px;top:22px;bottom:0;width:1px;background:var(--b1)}
.tld{width:21px;height:21px;border:1px solid;flex-shrink:0;display:flex;align-items:center;justify-content:center;font-size:9px}
.tlc{flex:1;padding-top:1px}
.tls{font-size:9px;letter-spacing:1.5px;text-transform:uppercase;margin-bottom:2px}
.tlt{font-size:9px;color:var(--cement)}
.tln{font-size:10px;color:var(--smoke);margin-top:3px;font-style:italic;font-family:'Cormorant Garamond',serif}

/* TOAST */
.toast{position:fixed;bottom:80px;right:22px;z-index:999;padding:12px 18px;border:1px solid var(--b2);background:var(--stone);font-size:9px;letter-spacing:1px;animation:tin 0.3s ease;max-width:300px;display:flex;align-items:center;gap:9px}
.toast-success{border-color:rgba(122,158,126,0.4);color:var(--green)}
.toast-error{border-color:rgba(158,106,90,0.4);color:var(--red)}
.toast-info{border-color:rgba(90,122,158,0.35);color:var(--blue)}
@keyframes tin{from{opacity:0;transform:translateX(18px)}to{opacity:1;transform:translateX(0)}}

/* EMPTY */
.empty{text-align:center;padding:52px 20px;color:var(--cement)}
.empty-ico{font-family:'Cormorant Garamond',serif;font-size:44px;font-weight:300;margin-bottom:14px;opacity:0.3}
.empty-txt{font-size:8px;letter-spacing:2.5px;text-transform:uppercase}

/* MOBILE NAV */
.bn{display:none;position:fixed;bottom:0;left:0;right:0;z-index:200;background:rgba(5,5,5,0.96);backdrop-filter:blur(32px);border-top:1px solid var(--b1);padding:5px 0 8px}
.bni{display:flex;justify-content:space-around}
.bi{display:flex;flex-direction:column;align-items:center;gap:3px;padding:5px 10px;border:none;background:none;cursor:pointer;color:var(--cement);font-family:'Space Mono',monospace;font-size:7px;letter-spacing:1px;text-transform:uppercase;transition:color 0.2s;min-width:44px}
.bi.on{color:var(--white)}
.bic{font-size:15px}

/* FADE */
@keyframes fu{from{opacity:0;transform:translateY(10px)}to{opacity:1;transform:translateY(0)}}
.fu{animation:fu 0.28s ease forwards}

@media(max-width:768px){
  .nav{padding:0 18px}
  .sb{display:none}.bn{display:block}
  .mc{padding:22px 18px 96px}
  .hero-title{letter-spacing:-1.5px}
  .hero-stats{gap:36px}
  .auth-box{padding:28px 22px}
  .ar{flex-direction:column;align-items:flex-start}
  .prof-grid{grid-template-columns:1fr}
  .slot-body{flex-direction:column}
}
@media(min-width:769px){.bn{display:none!important}.toast{bottom:28px;right:28px}}
::-webkit-scrollbar{width:3px}
::-webkit-scrollbar-thumb{background:var(--b2)}
`;

export default function App() {
  const [token, setToken] = useState(() => localStorage.getItem('token'));
  const [user, setUser] = useState(() => { const u = localStorage.getItem('user'); return u ? JSON.parse(u) : null; });
  const [screen, setScreen] = useState(() => localStorage.getItem('token') ? 'app' : 'landing');
  const [tab, setTab] = useState("dashboard");
  const [slots, setSlots] = useState([]);
  const [myAppts, setMyAppts] = useState([]);
  const [allBookings, setAllBookings] = useState([]);
  const [allUsers, setAllUsers] = useState([]);
  const [dashData, setDashData] = useState(null);
  const [toast, setToast] = useState(null);
  const [loading, setLoading] = useState(false);
  const [isLogin, setIsLogin] = useState(true);
  const [showPw, setShowPw] = useState(false);
  const [showNPw, setShowNPw] = useState(false);
  const [selRole, setSelRole] = useState("user");
  const [selInd, setSelInd] = useState("");
  const [pwS, setPwS] = useState({ checks: {}, score: 0 });
  const [pwS2, setPwS2] = useState({ checks: {}, score: 0 });
  const [bookedIds, setBookedIds] = useState(new Set());
  const [form, setForm] = useState({ name: "", email: "", password: "", role: "user", service_name: "" });
  const [newSlot, setNewSlot] = useState({ slot_date: "", start_time: "", end_time: "", max_capacity: 1 });
  const [rescModal, setRescModal] = useState(null);
  const [tlModal, setTlModal] = useState(null);
  const [timeline, setTimeline] = useState([]);
  const [rescSlot, setRescSlot] = useState("");
  const [apptTab, setApptTab] = useState("upcoming");
  const [prof, setProf] = useState({ name: "", email: "" });
  const [pwChange, setPwChange] = useState({ cur: "", nw: "", conf: "" });
  const [photo, setPhoto] = useState(null);
  const photoRef = useRef(null);
  const pwColors = ["#9e6a5a","#9e8a5a","#8a9e5a","#7a9e7e","#5a9e7e"];

  useEffect(() => {
    if (token && user) { setProf({ name: user.name||"", email: user.email||"" }); loadSlots(token); loadMyAppts(token); }
  }, []);

  useEffect(() => {
    const p = new URLSearchParams(window.location.search);
    const t = p.get("token"), n = p.get("name"), r = p.get("role"), id = p.get("id"), em = p.get("email");
    if (t && n && r) {
      const u = { id, name: decodeURIComponent(n), email: decodeURIComponent(em||""), role: r };
      localStorage.setItem('token',t); localStorage.setItem('user',JSON.stringify(u));
      setToken(t); setUser(u); setScreen("app"); setTab("dashboard");
      setProf({ name: decodeURIComponent(n), email: decodeURIComponent(em||"") });
      loadSlots(t); loadMyAppts(t);
      window.history.replaceState({},""," /");
      notify(`Welcome, ${decodeURIComponent(n)}.`);
    }
  }, []);

  const notify = (msg, type="success") => { setToast({msg,type}); setTimeout(()=>setToast(null),3800); };

  const api = async (url, method="GET", body=null, tok=null) => {
    const h = { "Content-Type": "application/json" };
    const t = tok||token||localStorage.getItem('token');
    if (t) h["Authorization"] = `Bearer ${t}`;
    const r = await fetch(`${API}${url}`, { method, headers:h, body: body?JSON.stringify(body):null });
    return r.json();
  };

  const doAuth = async () => {
    if (!isLogin && pwS.score < 3) { notify("Password too weak.", "error"); return; }
    setLoading(true);
    const ep = isLogin ? "/api/auth/login" : "/api/auth/register";
    const payload = isLogin ? { email:form.email, password:form.password } : { ...form, role:selRole };
    const d = await api(ep, "POST", payload);
    setLoading(false);
    if (d.success) {
      localStorage.setItem('token',d.token); localStorage.setItem('user',JSON.stringify(d.user));
      setToken(d.token); setUser(d.user);
      setProf({ name:d.user.name||"", email:d.user.email||"" });
      setScreen("app"); setTab("dashboard");
      loadSlots(d.token); loadMyAppts(d.token);
      notify(`Welcome, ${d.user.name}.`);
    } else notify(d.message||"Authentication failed.", "error");
  };

  const googleLogin = () => { window.location.href = `${API}/auth/google`; };

  const logout = () => {
    localStorage.removeItem('token'); localStorage.removeItem('user');
    setToken(null); setUser(null); setScreen("landing");
    setMyAppts([]); setAllBookings([]); setSlots([]);
    setBookedIds(new Set()); setPhoto(null);
    setProf({ name:"", email:"" });
  };

  const loadSlots = async (t) => { const d = await api("/slots","GET",null,t); if(d.success) setSlots(d.slots); };
  const loadMyAppts = async (t) => { const d = await api("/appointments","GET",null,t); if(d.success) setMyAppts(d.appointments); };
  const loadAllBookings = async () => { const d = await api("/admin/bookings"); if(d.success) setAllBookings(d.bookings); };
  const loadAllUsers = async () => { const d = await api("/admin/users"); if(d.success) setAllUsers(d.users); };
  const loadDash = async () => { const d = await api("/admin/dashboard"); if(d.success) setDashData(d.dashboard); };
  const loadTimeline = async (id) => {
    const d = await api(`/appointments/${id}/timeline`);
    if(d.success) { setTimeline(d.timeline); setTlModal(id); } else notify("No history.","error");
  };

  const bookSlot = async (id) => {
    const d = await api("/appointments","POST",{slot_id:id,notes:"Booked via BookEase"});
    if(d.success) {
      setBookedIds(p=>new Set([...p,id])); loadSlots(); loadMyAppts();
      notify("Appointment confirmed."); setTimeout(()=>notify("Confirmation email sent.","info"),1100);
    } else notify(d.message,"error");
  };

  const cancelAppt = async (id) => {
    if(!window.confirm("Cancel this appointment?")) return;
    const d = await api(`/appointments/${id}`,"DELETE");
    notify(d.message, d.success?"success":"error");
    if(d.success) { loadMyAppts(); loadSlots(); }
  };

  const reschedule = async () => {
    if(!rescSlot) { notify("Select a slot.","error"); return; }
    const d = await api(`/appointments/${rescModal}`,"PUT",{slot_id:parseInt(rescSlot)});
    notify(d.message, d.success?"success":"error");
    if(d.success) { setRescModal(null); setRescSlot(""); loadMyAppts(); }
  };

  const provConfirm = async (id) => {
    const d = await api(`/appointments/${id}/confirm`,"PUT");
    notify(d.message, d.success?"success":"error");
    if(d.success) { loadAllBookings(); setTimeout(()=>notify("Confirmation sent to client.","info"),700); }
  };

  const provComplete = async (id) => {
    const d = await api(`/appointments/${id}/complete`,"PUT");
    notify(d.message, d.success?"success":"error");
    if(d.success) { loadAllBookings(); setTimeout(()=>notify("Next in queue notified.","info"),600); }
  };

  const provCancel = async (id) => {
    if(!window.confirm("Cancel this appointment?")) return;
    const d = await api(`/appointments/${id}/provider-cancel`,"PUT");
    notify(d.message, d.success?"success":"error");
    if(d.success) { loadAllBookings(); setTimeout(()=>notify("Queue updated. Next notified.","info"),600); }
  };

  const createSlot = async () => {
    if(!newSlot.slot_date||!newSlot.start_time||!newSlot.end_time) { notify("Fill all fields.","error"); return; }
    const d = await api("/slots","POST",newSlot);
    notify(d.message||"Slot created.", d.success?"success":"error");
    if(d.success) { setNewSlot({slot_date:"",start_time:"",end_time:"",max_capacity:1}); loadSlots(); }
  };

  const saveProfile = async () => {
    if(!prof.name||!prof.email) { notify("Name and email required.","error"); return; }
    const d = await api("/api/auth/profile","PUT",prof);
    if(d.success) {
      const u={...user,name:prof.name,email:prof.email};
      localStorage.setItem('user',JSON.stringify(u)); setUser(u);
      notify("Profile updated.");
    } else notify(d.message||"Failed.","error");
  };

  const changePwd = async () => {
    if(!pwChange.cur){notify("Enter current password.","error");return;}
    if(pwChange.nw!==pwChange.conf){notify("Passwords do not match.","error");return;}
    if(pwS2.score<3){notify("New password too weak.","error");return;}
    const d = await api("/api/auth/change-password","PUT",{currentPassword:pwChange.cur,newPassword:pwChange.nw});
    if(d.success){notify("Password updated.");setPwChange({cur:"",nw:"",conf:""});}
    else notify(d.message||"Failed.","error");
  };

  const handlePhoto = (e) => {
    const file = e.target.files[0]; if(!file) return;
    const r = new FileReader();
    r.onload = ev => { setPhoto(ev.target.result); notify("Photo updated."); };
    r.readAsDataURL(file);
  };

  const loadMe = async () => {
    const d = await api("/api/auth/me");
    if(d.success) {
      const u={...user,...d.user};
      localStorage.setItem('user',JSON.stringify(u)); setUser(u);
      setProf({name:d.user.name||"",email:d.user.email||""});
    }
  };

  const sBadge = (s) => {
    const m={confirmed:"badge-confirmed",pending:"badge-pending",cancelled:"badge-cancelled",completed:"badge-completed",rescheduled:"badge-rescheduled",waiting:"badge-waiting"};
    return <span className={`badge ${m[s]||"badge-waiting"}`}>{s?.toUpperCase()}</span>;
  };

  const rBadge = (r) => {
    const m={admin:"badge-admin",provider:"badge-provider",user:"badge-user"};
    return <span className={`badge ${m[r]||"badge-user"}`}>{r?.toUpperCase()}</span>;
  };

  const getInd = (svc) => INDUSTRIES.find(i=>i.services.includes(svc));
  const getInitials = (n) => n?n.split(" ").map(x=>x[0]).join("").toUpperCase().slice(0,2):"—";
  const capColor = (pct) => pct>=1?"#9e6a5a":pct>=0.75?"#9e8a5a":pct>=0.4?"#8a9e5a":"#7a9e7e";

  const tlColors = {pending:"#9e8a5a",confirmed:"#7a9e7e",cancelled:"#9e6a5a",completed:"#5a7a9e",rescheduled:"#8a7aae"};

  const groupedBookings = () => {
    const map={};
    allBookings.forEach(b=>{
      const key=b.slot_id||`${b.start_time}_${b.slot_date}`;
      if(!map[key]) map[key]={slot_id:key,date:b.slot_date,time:b.start_time,service:b.service_name,max_cap:b.max_capacity||0,bookings:[]};
      map[key].bookings.push(b);
    });
    Object.values(map).forEach(g=>{
      const order={confirmed:0,pending:1,completed:2,cancelled:3,waiting:4};
      g.bookings.sort((a,b)=>(order[a.status]??9)-(order[b.status]??9)||a.id-b.id);
    });
    return Object.values(map);
  };

  const role = user?.role||"user";
  const navCfg = {
    user:[{id:"dashboard",icon:"⊞",label:"Home"},{id:"slots",icon:"◫",label:"Book"},{id:"appointments",icon:"≡",label:"Bookings"},{id:"profile",icon:"○",label:"Profile"}],
    provider:[{id:"dashboard",icon:"⊞",label:"Home"},{id:"create-slot",icon:"+",label:"New Slot"},{id:"my-slots",icon:"◫",label:"My Slots"},{id:"bookings",icon:"≡",label:"Bookings"},{id:"profile",icon:"○",label:"Profile"}],
    admin:[{id:"dashboard",icon:"⊞",label:"Home"},{id:"all-bookings",icon:"≡",label:"Bookings"},{id:"all-users",icon:"◎",label:"Users"},{id:"slots",icon:"◫",label:"Slots"},{id:"profile",icon:"○",label:"Profile"}],
  };
  const navItems = navCfg[role]||navCfg.user;

  const initTab = (id) => {
    setTab(id);
    if(id==="slots"||id==="my-slots") loadSlots();
    if(id==="appointments"){loadMyAppts();loadSlots();}
    if(id==="bookings"||id==="all-bookings") loadAllBookings();
    if(id==="all-users") loadAllUsers();
    if(id==="dashboard"){loadDash();if(role==="user"){loadSlots();loadMyAppts();}}
    if(id==="profile") loadMe();
  };

  const upAppts = myAppts.filter(a=>!["cancelled","completed"].includes(a.status));
  const pastAppts = myAppts.filter(a=>["cancelled","completed"].includes(a.status));

  const getQI = (s) => {
    const booked=s.booked_count||0, cap=s.max_capacity||1, waitMins=s.estimated_wait_minutes||30;
    return {booked,cap,pct:booked/cap,spotsLeft:Math.max(0,cap-booked),waitMins};
  };

  const mq = [...INDUSTRIES,...INDUSTRIES,...INDUSTRIES].map((i,idx)=>(
    <div key={idx} className="mq-item">{i.label}</div>
  ));

  const getDashTitle = () => {
    if(role==="admin") return <>Admin <em>Dashboard</em></>;
    if(role==="provider"){const ind=getInd(user?.service_name);return ind?<><em>{ind.label}</em> Dashboard</>:<>Provider <em>Dashboard</em></>;}
    return <>Welcome, <em>{user?.name?.split(" ")[0]}</em></>;
  };

  // ─── LANDING ───
  if(screen==="landing") return (
    <>
      <style>{css}</style>
      <div className="app">
        <nav className="nav">
          <span className="logo">Book<em>Ease</em></span>
          <div className="nav-r">
            <button className="btn btn-g btn-sm" onClick={()=>{setIsLogin(true);setScreen("auth");}}>Sign In</button>
            <button className="btn btn-p btn-sm" onClick={()=>{setIsLogin(false);setScreen("auth");}}>Get Started</button>
          </div>
        </nav>
        <div className="hero">
          <div className="hero-eyebrow">Universal Appointment System</div>
          <h1 className="hero-title">
            Schedule<br/>
            <em>Anything.</em><br/>
            Anywhere.
          </h1>
          <p className="hero-sub">Healthcare · Education · Corporate<br/>Government · Services · Lifestyle</p>
          <div className="hero-btns">
            <button className="btn btn-p" style={{padding:"13px 36px",fontSize:"10px",letterSpacing:"2.5px"}} onClick={()=>{setIsLogin(false);setScreen("auth");}}>Open Platform</button>
            <button className="btn btn-g" style={{padding:"13px 28px",fontSize:"10px",letterSpacing:"2.5px"}} onClick={()=>{setIsLogin(true);setScreen("auth");}}>Sign In</button>
          </div>
          <div className="mq-wrap"><div className="mq-track">{mq}</div></div>
          <div className="hero-stats">
            {[["10K+","Appointments"],["6","Industries"],["99.9%","Uptime"],["4.9","Rating"]].map(([n,l])=>(
              <div key={l} className="hs-item"><div className="hs-num">{n}</div><div className="hs-label">{l}</div></div>
            ))}
          </div>
        </div>
      </div>
    </>
  );

  // ─── AUTH ───
  if(screen==="auth") return (
    <>
      <style>{css}</style>
      <div className="app">
        <nav className="nav">
          <span className="logo">Book<em>Ease</em></span>
          <button className="btn btn-g btn-sm" onClick={()=>setScreen("landing")}>← Back</button>
        </nav>
        <div className="auth-wrap">
          <div className="auth-box fu">
            <div className="auth-title">{isLogin?<>Welcome <em>back</em></>:<>Create <em>account</em></>}</div>
            <div className="auth-sub">{isLogin?"// Sign in to continue":"// Join BookEase"}</div>
            {isLogin&&(
              <>
                <button className="g-btn" onClick={googleLogin}>
                  <svg width="15" height="15" viewBox="0 0 24 24"><path fill="#4285F4" d="M22.56 12.25c0-.78-.07-1.53-.2-2.25H12v4.26h5.92c-.26 1.37-1.04 2.53-2.21 3.31v2.77h3.57c2.08-1.92 3.28-4.74 3.28-8.09z"/><path fill="#34A853" d="M12 23c2.97 0 5.46-.98 7.28-2.66l-3.57-2.77c-.98.66-2.23 1.06-3.71 1.06-2.86 0-5.29-1.93-6.16-4.53H2.18v2.84C3.99 20.53 7.7 23 12 23z"/><path fill="#FBBC05" d="M5.84 14.09c-.22-.66-.35-1.36-.35-2.09s.13-1.43.35-2.09V7.07H2.18C1.43 8.55 1 10.22 1 12s.43 3.45 1.18 4.93l2.85-2.22.81-.62z"/><path fill="#EA4335" d="M12 5.38c1.62 0 3.06.56 4.21 1.64l3.15-3.15C17.45 2.09 14.97 1 12 1 7.7 1 3.99 3.47 2.18 7.07l3.66 2.84c.87-2.6 3.3-4.53 6.16-4.53z"/></svg>
                  Continue with Google
                </button>
                <div className="dv">or</div>
              </>
            )}
            <div className="fc">
              {!isLogin&&(
                <>
                  <div>
                    <label className="fl">Account Type</label>
                    <div className="rt">
                      {[{v:"user",l:"User"},{v:"provider",l:"Provider"}].map(r=>(
                        <button key={r.v} className={`rb ${selRole===r.v?"on":""}`} onClick={()=>{setSelRole(r.v);setForm({...form,role:r.v});}}>{r.l}</button>
                      ))}
                    </div>
                  </div>
                  <div><label className="fl">Full Name</label><input className="inp" placeholder="Your name" value={form.name} onChange={e=>setForm({...form,name:e.target.value})} /></div>
                  {selRole==="provider"&&(
                    <>
                      <div>
                        <label className="fl">Industry</label>
                        <select className="sel" value={selInd} onChange={e=>{setSelInd(e.target.value);setForm({...form,service_name:""});}}>
                          <option value="">Select industry</option>
                          {INDUSTRIES.map(i=><option key={i.id} value={i.id}>{i.label}</option>)}
                        </select>
                      </div>
                      {selInd&&<div>
                        <label className="fl">Service</label>
                        <select className="sel" value={form.service_name} onChange={e=>setForm({...form,service_name:e.target.value})}>
                          <option value="">Select service</option>
                          {INDUSTRIES.find(i=>i.id===selInd)?.services.map(s=><option key={s} value={s}>{s}</option>)}
                        </select>
                      </div>}
                    </>
                  )}
                </>
              )}
              <div><label className="fl">Email</label><input className="inp" placeholder="you@example.com" value={form.email} onChange={e=>setForm({...form,email:e.target.value})} onKeyDown={e=>e.key==="Enter"&&doAuth()} /></div>
              <div>
                <label className="fl">Password</label>
                <div className="iw">
                  <input className="inp" type={showPw?"text":"password"} placeholder="••••••••" value={form.password}
                    onChange={e=>{setForm({...form,password:e.target.value});if(!isLogin)setPwS(checkPwd(e.target.value));}}
                    onKeyDown={e=>e.key==="Enter"&&doAuth()} />
                  <button className="eyeb" type="button" onClick={()=>setShowPw(!showPw)}><Eye open={showPw}/></button>
                </div>
                {!isLogin&&form.password.length>0&&(
                  <>
                    <div className="pb">{[1,2,3,4,5].map(i=><div key={i} className="ps" style={{background:i<=pwS.score?pwColors[pwS.score-1]:"rgba(242,237,230,0.06)"}} />)}</div>
                    <div className="ph">{[{k:"length",l:"8+"},{k:"upper",l:"A-Z"},{k:"lower",l:"a-z"},{k:"number",l:"0-9"},{k:"symbol",l:"!@#"}].map(c=>(
                      <span key={c.k} className={`pc ${pwS.checks[c.k]?"ok":""}`}>{pwS.checks[c.k]?"✓":"·"} {c.l}</span>
                    ))}</div>
                  </>
                )}
              </div>
              <button className="btn btn-p" style={{width:"100%",padding:"13px",fontSize:"10px",letterSpacing:"2px",marginTop:"4px"}} onClick={doAuth} disabled={loading}>
                {loading?"Processing...":isLogin?"Sign In":"Create Account"}
              </button>
              <p style={{textAlign:"center",color:"var(--cement)",fontSize:"9px",cursor:"pointer",letterSpacing:"1px"}} onClick={()=>{setIsLogin(!isLogin);setPwS({checks:{},score:0});}}>
                {isLogin?"No account? Register →":"Have account? Sign in →"}
              </p>
            </div>
          </div>
        </div>
        {toast&&<div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
      </div>
    </>
  );

  // ─── APP ───
  return (
    <>
      <style>{css}</style>
      <div className="app">
        <nav className="nav">
          <span className="logo">Book<em>Ease</em></span>
          <div style={{display:"flex",alignItems:"center",gap:"14px"}}>
            {rBadge(role)}
            <div style={{display:"flex",alignItems:"center",gap:"8px",cursor:"pointer"}} onClick={()=>initTab("profile")}>
              <div style={{width:"28px",height:"28px",border:"1px solid var(--b2)",display:"flex",alignItems:"center",justifyContent:"center",fontFamily:"'Cormorant Garamond',serif",fontSize:"12px",fontWeight:"300",color:"var(--smoke)",overflow:"hidden"}}>
                {photo?<img src={photo} alt="" style={{width:"100%",height:"100%",objectFit:"cover"}}/>:getInitials(user?.name)}
              </div>
              <span style={{color:"var(--cement)",fontSize:"10px",maxWidth:"110px",overflow:"hidden",textOverflow:"ellipsis",whiteSpace:"nowrap",letterSpacing:"0.5px"}}>{user?.name}</span>
            </div>
            <button className="btn btn-g btn-sm" onClick={logout}>Sign Out</button>
          </div>
        </nav>

        <div className="dl">
          <div className="sb">
            <div className="sb-sec">Navigation</div>
            {navItems.map(item=>(
              <button key={item.id} className={`sb-item ${tab===item.id?"on":""}`} onClick={()=>initTab(item.id)}>
                <span className="sb-icon">{item.icon}</span><span>{item.label}</span>
              </button>
            ))}
          </div>

          <div className="mc">

            {/* DASHBOARD */}
            {tab==="dashboard"&&(
              <div className="fu">
                <div className="ph2">
                  <div className="pt">{getDashTitle()}</div>
                  <div className="ps2">// {role==="admin"?"System Overview":role==="provider"?"Manage Schedule":"Appointment Summary"}</div>
                </div>
                <div className="sg">
                  {role==="user"&&[
                    {icon:"◫",val:slots.length,label:"Open Slots"},
                    {icon:"≡",val:upAppts.length,label:"Active Bookings"},
                    {icon:"@",val:"Live",label:"Email Alerts"},
                    {icon:"∞",val:"Auto",label:"Waitlist"},
                  ].map((s,i)=><div key={i} className="sc"><div className="sc-icon">{s.icon}</div><div className="sc-val">{s.val}</div><div className="sc-lbl">{s.label}</div></div>)}
                  {role==="provider"&&[
                    {icon:"○",val:dashData?.pending_count??"—",label:"Pending"},
                    {icon:"✓",val:dashData?.confirmed_count??"—",label:"Confirmed"},
                    {icon:"◫",val:dashData?.upcoming_appointments??"—",label:"Upcoming"},
                    {icon:"✦",val:dashData?.completed_count??"—",label:"Completed"},
                  ].map((s,i)=><div key={i} className="sc"><div className="sc-icon">{s.icon}</div><div className="sc-val">{s.val}</div><div className="sc-lbl">{s.label}</div></div>)}
                  {role==="admin"&&[
                    {icon:"○",val:dashData?.pending_count??"—",label:"Pending"},
                    {icon:"✓",val:dashData?.confirmed_count??"—",label:"Confirmed"},
                    {icon:"✗",val:dashData?.cancelled_count??"—",label:"Cancelled"},
                    {icon:"◫",val:dashData?.upcoming_appointments??"—",label:"Upcoming"},
                    {icon:"≡",val:dashData?.waitlist_count??"—",label:"Waitlist"},
                  ].map((s,i)=><div key={i} className="sc"><div className="sc-icon">{s.icon}</div><div className="sc-val">{s.val}</div><div className="sc-lbl">{s.label}</div></div>)}
                </div>
                <div className="card">
                  <div className="card-title">Quick Actions</div>
                  <div style={{display:"flex",gap:"8px",flexWrap:"wrap"}}>
                    {role==="user"&&<><button className="btn btn-p btn-sm" onClick={()=>initTab("slots")}>Book Now</button><button className="btn btn-g btn-sm" onClick={()=>initTab("appointments")}>My Bookings</button></>}
                    {role==="provider"&&<><button className="btn btn-p btn-sm" onClick={()=>initTab("create-slot")}>New Slot</button><button className="btn btn-g btn-sm" onClick={()=>initTab("bookings")}>Manage</button><button className="btn btn-g btn-sm" onClick={()=>initTab("my-slots")}>My Slots</button></>}
                    {role==="admin"&&<><button className="btn btn-p btn-sm" onClick={()=>initTab("all-bookings")}>All Bookings</button><button className="btn btn-g btn-sm" onClick={()=>initTab("all-users")}>Users</button><button className="btn btn-g btn-sm" onClick={()=>initTab("slots")}>Slots</button></>}
                  </div>
                </div>
                {role==="user"&&slots.length>0&&(
                  <div>
                    <div style={{fontSize:"8px",letterSpacing:"2px",textTransform:"uppercase",color:"var(--cement)",marginBottom:"12px"}}>Available Now</div>
                    {slots.slice(0,3).map(s=>{
                      const isBooked=bookedIds.has(s.id)||myAppts.some(a=>a.slot_id===s.id&&!["cancelled"].includes(a.status));
                      const {booked,cap,spotsLeft,waitMins}=getQI(s);
                      return (
                        <div key={s.id} className="ar">
                          <div>
                            <div className="ar-svc">{s.service_name}</div>
                            <div className="ar-meta">{s.provider_name} · {new Date(s.slot_date).toDateString()} · {s.start_time}</div>
                            <div style={{display:"flex",gap:"7px",flexWrap:"wrap"}}>
                              <span className="q-box">{booked}/{cap} booked</span>
                              {spotsLeft>0?<span className="q-box">~{waitMins}m wait</span>:<span className="q-box full">Full — Waitlist</span>}
                            </div>
                          </div>
                          <button className={`btn btn-sm ${isBooked?"btn-bk":s.is_full?"btn-wl":"btn-ok"}`} onClick={()=>!isBooked&&bookSlot(s.id)} disabled={isBooked}>
                            {isBooked?"Booked":s.is_full?"Waitlist":"Book"}
                          </button>
                        </div>
                      );
                    })}
                    {slots.length>3&&<button className="btn btn-g btn-sm" style={{width:"100%",marginTop:"8px"}} onClick={()=>initTab("slots")}>View all {slots.length} slots</button>}
                  </div>
                )}
              </div>
            )}

            {/* USER: SLOTS */}
            {tab==="slots"&&role==="user"&&(
              <div className="fu">
                <div className="ph2">
                  <div className="pt">Available <em>Slots</em></div>
                  <div className="ps2">// Book · Email Confirmation · Priority Queue</div>
                </div>
                {slots.length===0?<div className="empty"><div className="empty-ico">◫</div><div className="empty-txt">No slots available</div></div>
                  :slots.map(s=>{
                    const isBooked=bookedIds.has(s.id)||myAppts.some(a=>a.slot_id===s.id&&!["cancelled"].includes(a.status));
                    const {booked,cap,pct,spotsLeft,waitMins}=getQI(s);
                    const myA=myAppts.find(a=>a.slot_id===s.id&&!["cancelled"].includes(a.status));
                    const qPos=myA?.queue_position;
                    return (
                      <div key={s.id} className="slot-card">
                        <div className="slot-body">
                          <div style={{flex:1}}>
                            <div className="slot-svc">{s.service_name}</div>
                            <div className="slot-prov">by {s.provider_name}</div>
                            <div className="slot-meta">
                              <span>◫ {new Date(s.slot_date).toDateString()}</span>
                              <span>⏱ {s.start_time} – {s.end_time}</span>
                            </div>
                            <div style={{display:"flex",gap:"7px",flexWrap:"wrap"}}>
                              {spotsLeft>0?<span className="q-box">~{waitMins} min wait</span>:<span className="q-box full">Full · Join Waitlist</span>}
                              {isBooked&&qPos&&<span className="q-box pos">#{qPos} in queue</span>}
                            </div>
                          </div>
                          <button className={`btn btn-sm ${isBooked?"btn-bk":s.is_full?"btn-wl":"btn-ok"}`} style={{flexShrink:0}} onClick={()=>!isBooked&&bookSlot(s.id)} disabled={isBooked}>
                            {isBooked?"Booked":s.is_full?"Waitlist":"Book"}
                          </button>
                        </div>
                        <div className="cap-wrap">
                          <div className="cap-track"><div className="cap-fill" style={{width:`${Math.min(100,pct*100)}%`,background:capColor(pct)}} /></div>
                          <div className="cap-row">
                            <span>{booked} of {cap} filled</span>
                            <span style={{color:spotsLeft===0?"var(--red)":spotsLeft<=2?"var(--amber)":"var(--green)"}}>{spotsLeft===0?"Full":`${spotsLeft} remaining`}</span>
                          </div>
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}

            {/* USER: APPOINTMENTS */}
            {tab==="appointments"&&(
              <div className="fu">
                <div className="ph2">
                  <div className="pt">My <em>Appointments</em></div>
                  <div className="ps2">// Track · Reschedule · Cancel</div>
                </div>
                <div className="tabs">
                  {[{v:"upcoming",l:`Upcoming (${upAppts.length})`},{v:"past",l:`Past (${pastAppts.length})`}].map(t=>(
                    <button key={t.v} className={`tab-btn ${apptTab===t.v?"on":""}`} onClick={()=>setApptTab(t.v)}>{t.l}</button>
                  ))}
                </div>
                {(apptTab==="upcoming"?upAppts:pastAppts).length===0
                  ?<div className="empty"><div className="empty-ico">≡</div><div className="empty-txt">{apptTab==="upcoming"?"No upcoming appointments":"No history"}</div></div>
                  :(apptTab==="upcoming"?upAppts:pastAppts).map(a=>(
                    <div key={a.id} className="ar">
                      <div>
                        <div className="ar-svc">{a.service_name}</div>
                        <div className="ar-meta">{a.provider_name} · {new Date(a.slot_date).toDateString()} · {a.start_time}</div>
                        <div style={{display:"flex",gap:"6px",flexWrap:"wrap",alignItems:"center"}}>
                          {sBadge(a.status)}
                          {a.queue_position&&<span className="q-box pos" style={{fontSize:"8px",padding:"2px 8px"}}>#{a.queue_position} in queue</span>}
                        </div>
                      </div>
                      <div className="ar-btns">
                        <button className="btn btn-g btn-sm" onClick={()=>loadTimeline(a.id)}>History</button>
                        {a.status==="pending"&&<button className="btn btn-info btn-sm" onClick={()=>{setRescModal(a.id);loadSlots();}}>Reschedule</button>}
                        {!["cancelled","completed"].includes(a.status)&&<button className="btn btn-del btn-sm" onClick={()=>cancelAppt(a.id)}>Cancel</button>}
                      </div>
                    </div>
                  ))}
              </div>
            )}

            {/* PROVIDER: CREATE SLOT */}
            {tab==="create-slot"&&(
              <div className="fu">
                <div className="ph2">
                  <div className="pt">Create <em>Slot</em></div>
                  <div className="ps2">// Date · Time · Capacity</div>
                </div>
                <div className="card" style={{maxWidth:"400px"}}>
                  <div className="fc">
                    <div><label className="fl">Date</label><input className="inp" type="date" value={newSlot.slot_date} onChange={e=>setNewSlot({...newSlot,slot_date:e.target.value})} /></div>
                    <div style={{display:"flex",gap:"12px"}}>
                      <div style={{flex:1}}><label className="fl">Start</label><input className="inp" type="time" value={newSlot.start_time} onChange={e=>setNewSlot({...newSlot,start_time:e.target.value})} /></div>
                      <div style={{flex:1}}><label className="fl">End</label><input className="inp" type="time" value={newSlot.end_time} onChange={e=>setNewSlot({...newSlot,end_time:e.target.value})} /></div>
                    </div>
                    <div>
                      <label className="fl">Capacity</label>
                      <div className="stepper">
                        <button className="step-btn" onClick={()=>setNewSlot({...newSlot,max_capacity:Math.max(1,newSlot.max_capacity-1)})}>−</button>
                        <input className="step-val" type="number" min="1" max="500" value={newSlot.max_capacity} onChange={e=>setNewSlot({...newSlot,max_capacity:Math.max(1,Math.min(500,parseInt(e.target.value)||1))})} />
                        <button className="step-btn" onClick={()=>setNewSlot({...newSlot,max_capacity:Math.min(500,newSlot.max_capacity+1)})}>+</button>
                      </div>
                      <div style={{fontSize:"9px",color:"var(--cement)",marginTop:"7px",letterSpacing:"0.5px"}}>{newSlot.max_capacity===1?"Private appointment":`Up to ${newSlot.max_capacity} clients`}</div>
                    </div>
                    <button className="btn btn-p" style={{marginTop:"8px",padding:"12px",letterSpacing:"2px"}} onClick={createSlot}>Create Slot</button>
                  </div>
                </div>
              </div>
            )}

            {/* PROVIDER: MY SLOTS */}
            {tab==="my-slots"&&(
              <div className="fu">
                <div className="ph2">
                  <div className="pt">My <em>Slots</em></div>
                  <div className="ps2">// Capacity · Live Status</div>
                </div>
                {slots.length===0?<div className="empty"><div className="empty-ico">◫</div><div className="empty-txt">No slots created</div></div>
                  :slots.map(s=>{
                    const pct=s.max_capacity>0?(s.booked_count||0)/s.max_capacity:0;
                    const spotsLeft=Math.max(0,s.max_capacity-(s.booked_count||0));
                    return (
                      <div key={s.id} className="slot-card">
                        <div className="slot-body">
                          <div>
                            <div className="slot-svc">{s.service_name}</div>
                            <div className="slot-meta"><span>◫ {new Date(s.slot_date).toDateString()}</span><span>⏱ {s.start_time} – {s.end_time}</span></div>
                            <div style={{display:"flex",gap:"6px",flexWrap:"wrap"}}>
                              <span className="ctag g">✓ {s.booked_count||0} booked</span>
                              {spotsLeft>0?<span className="ctag b">{spotsLeft} open</span>:<span className="ctag a">Full</span>}
                              {(s.waitlist_count||0)>0&&<span className="ctag a">⏳ {s.waitlist_count} waiting</span>}
                            </div>
                          </div>
                          <div style={{textAlign:"right",flexShrink:0}}>
                            <div style={{fontFamily:"'Cormorant Garamond',serif",fontSize:"28px",fontWeight:"300",color:"var(--smoke)",lineHeight:"1"}}>{s.booked_count||0}<span style={{fontSize:"15px",color:"var(--cement)"}}>/{s.max_capacity}</span></div>
                            <div style={{fontSize:"8px",color:"var(--cement)",letterSpacing:"1px",marginTop:"4px",textTransform:"uppercase"}}>Capacity</div>
                          </div>
                        </div>
                        <div className="cap-wrap"><div className="cap-track"><div className="cap-fill" style={{width:`${Math.min(100,pct*100)}%`,background:capColor(pct)}} /></div></div>
                      </div>
                    );
                  })}
              </div>
            )}

            {/* PROVIDER: BOOKINGS */}
            {tab==="bookings"&&(
              <div className="fu">
                <div className="ph2">
                  <div className="pt">Manage <em>Bookings</em></div>
                  <div className="ps2">// Slot-wise · Priority Order · Auto-Promotion</div>
                </div>
                {allBookings.length===0?<div className="empty"><div className="empty-ico">≡</div><div className="empty-txt">No bookings yet</div></div>
                  :groupedBookings().map((grp,gi)=>{
                    const active=grp.bookings.filter(b=>["confirmed","pending"].includes(b.status)).length;
                    const done=grp.bookings.filter(b=>b.status==="completed").length;
                    const cancelled=grp.bookings.filter(b=>b.status==="cancelled").length;
                    return (
                      <div key={gi} className="prov-slot">
                        <div className="prov-hd">
                          <div className="prov-svc">{grp.service}</div>
                          <div className="prov-meta">◫ {new Date(grp.date).toDateString()} · ⏱ {grp.time} · {grp.bookings.length} total</div>
                          <div className="prov-caps">
                            <span className="ctag g">{active} active</span>
                            {done>0&&<span className="ctag b">{done} completed</span>}
                            {cancelled>0&&<span className="ctag">{cancelled} cancelled</span>}
                          </div>
                        </div>
                        <div className="bk-list">
                          {grp.bookings.map((b,bi)=>{
                            const isNext=b.status==="pending"&&grp.bookings.findIndex(x=>x.status==="pending")===bi;
                            const isWl=b.status==="waiting";
                            return (
                              <div key={b.id} className={`bk-row ${isNext?"pri":""} ${isWl?"wl":""}`}>
                                <div style={{display:"flex",alignItems:"flex-start",gap:"11px"}}>
                                  <div className="bk-num">#{bi+1}</div>
                                  <div>
                                    <div style={{display:"flex",gap:"7px",alignItems:"center",flexWrap:"wrap",marginBottom:"2px"}}>
                                      <div className="bk-name">{b.user_name}</div>
                                      {isNext&&<span className="next-tag">Next</span>}
                                      {isWl&&<span className="wl-tag">Waitlist</span>}
                                    </div>
                                    <div className="bk-email">{b.user_email||"—"}</div>
                                    <div style={{marginTop:"5px"}}>{sBadge(b.status)}</div>
                                  </div>
                                </div>
                                <div style={{display:"flex",gap:"5px",flexShrink:0}}>
                                  {b.status==="pending"&&<button className="btn btn-ok btn-sm" onClick={()=>provConfirm(b.id)}>Confirm</button>}
                                  {b.status==="confirmed"&&<button className="btn btn-info btn-sm" onClick={()=>provComplete(b.id)}>Complete</button>}
                                  {["pending","confirmed"].includes(b.status)&&<button className="btn btn-del btn-sm" onClick={()=>provCancel(b.id)}>Cancel</button>}
                                </div>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
              </div>
            )}

            {/* ADMIN: ALL BOOKINGS */}
            {tab==="all-bookings"&&(
              <div className="fu">
                <div className="ph2">
                  <div className="pt">All <em>Bookings</em></div>
                  <div className="ps2">// System-wide Overview</div>
                </div>
                <div style={{overflowX:"auto",border:"1px solid var(--b1)"}}>
                  <table className="tbl">
                    <thead><tr><th>#</th><th>Client</th><th>Service</th><th>Provider</th><th>Date</th><th>Status</th></tr></thead>
                    <tbody>
                      {allBookings.length===0?<tr><td colSpan="6"><div className="empty">No bookings</div></td></tr>
                        :allBookings.map(b=>(
                          <tr key={b.id}>
                            <td style={{color:"var(--cement)"}}>#{b.id}</td>
                            <td>{b.user_name}</td>
                            <td style={{color:"var(--smoke)"}}>{b.service_name}</td>
                            <td style={{color:"var(--cement)"}}>{b.provider_name}</td>
                            <td style={{color:"var(--cement)"}}>{new Date(b.slot_date).toDateString()}</td>
                            <td>{sBadge(b.status)}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ADMIN: USERS */}
            {tab==="all-users"&&(
              <div className="fu">
                <div className="ph2">
                  <div className="pt">User <em>Management</em></div>
                  <div className="ps2">// All Registered Accounts</div>
                </div>
                <div style={{overflowX:"auto",border:"1px solid var(--b1)"}}>
                  <table className="tbl">
                    <thead><tr><th>#</th><th>Name</th><th>Email</th><th>Role</th><th>Service</th><th>Joined</th></tr></thead>
                    <tbody>
                      {allUsers.length===0?<tr><td colSpan="6"><div className="empty">No users</div></td></tr>
                        :allUsers.map(u=>(
                          <tr key={u.id}>
                            <td style={{color:"var(--cement)"}}>#{u.id}</td>
                            <td>{u.name}</td>
                            <td style={{color:"var(--cement)"}}>{u.email}</td>
                            <td>{rBadge(u.role)}</td>
                            <td style={{color:"var(--cement)"}}>{u.service_name||"—"}</td>
                            <td style={{color:"var(--cement)"}}>{new Date(u.created_at).toDateString()}</td>
                          </tr>
                        ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}

            {/* ADMIN: SLOTS */}
            {tab==="slots"&&role==="admin"&&(
              <div className="fu">
                <div className="ph2">
                  <div className="pt">All <em>Slots</em></div>
                  <div className="ps2">// System-wide Capacity</div>
                </div>
                {slots.map(s=>{
                  const pct=s.max_capacity>0?(s.booked_count||0)/s.max_capacity:0;
                  return (
                    <div key={s.id} className="slot-card">
                      <div className="slot-body">
                        <div>
                          <div className="slot-svc">{s.service_name}</div>
                          <div className="slot-meta"><span>{s.provider_name}</span><span>◫ {new Date(s.slot_date).toDateString()}</span><span>{s.start_time}</span></div>
                          <span className="ctag b">{s.booked_count||0}/{s.max_capacity} booked</span>
                        </div>
                        {s.is_full?<span className="ctag a">Full</span>:<span className="ctag g">Open</span>}
                      </div>
                      <div className="cap-wrap"><div className="cap-track"><div className="cap-fill" style={{width:`${Math.min(100,pct*100)}%`,background:capColor(pct)}} /></div></div>
                    </div>
                  );
                })}
              </div>
            )}

            {/* PROFILE */}
            {tab==="profile"&&(
              <div className="fu prof-wrap">
                <div className="ph2">
                  <div className="pt">Account <em>Settings</em></div>
                  <div className="ps2">// Profile · Security</div>
                </div>
                <div className="prof-card">
                  <div className="prof-grid">
                    <div className="prof-fields">
                      <div><label className="fl2">Full Name</label><input className="inp" value={prof.name} onChange={e=>setProf({...prof,name:e.target.value})} placeholder="Your name" /></div>
                      <div>
                        <label className="fl2">Email Address</label>
                        <input className="inp" value={prof.email} onChange={e=>setProf({...prof,email:e.target.value})} placeholder="Email" />
                        <div style={{fontSize:"9px",color:"var(--cement)",marginTop:"5px",letterSpacing:"0.5px"}}>Used for login & notifications</div>
                      </div>
                      {role==="provider"&&(
                        <div>
                          <label className="fl2">Service</label>
                          <div className="info-box">{user?.service_name||"Not set"}</div>
                        </div>
                      )}
                      <div>
                        <label className="fl2">Account</label>
                        <div className="info-box" style={{display:"flex",alignItems:"center",gap:"10px"}}>{rBadge(role)}<span style={{fontSize:"9px",letterSpacing:"0.5px"}}>JWT + bcrypt secured</span></div>
                      </div>
                    </div>
                    <div style={{display:"flex",flexDirection:"column",alignItems:"center",gap:"10px"}}>
                      <div className="avatar" onClick={()=>photoRef.current?.click()}>
                        {photo?<img src={photo} alt=""/>:getInitials(user?.name)}
                      </div>
                      <input ref={photoRef} type="file" accept="image/*" style={{display:"none"}} onChange={handlePhoto} />
                      <button className="btn btn-g btn-sm" onClick={()=>photoRef.current?.click()}>Upload</button>
                    </div>
                  </div>
                  <div className="pdiv"/>
                  <div style={{marginBottom:"22px"}}>
                    <label className="fl2" style={{display:"block",marginBottom:"14px"}}>Change Password</label>
                    <div className="fc">
                      <div className="iw">
                        <input className="inp" type={showPw?"text":"password"} placeholder="Current password" value={pwChange.cur} onChange={e=>setPwChange({...pwChange,cur:e.target.value})} />
                        <button className="eyeb" type="button" onClick={()=>setShowPw(!showPw)}><Eye open={showPw}/></button>
                      </div>
                      <div className="iw">
                        <input className="inp" type={showNPw?"text":"password"} placeholder="New password" value={pwChange.nw} onChange={e=>{setPwChange({...pwChange,nw:e.target.value});setPwS2(checkPwd(e.target.value));}} />
                        <button className="eyeb" type="button" onClick={()=>setShowNPw(!showNPw)}><Eye open={showNPw}/></button>
                      </div>
                      {pwChange.nw.length>0&&(
                        <>
                          <div className="pb">{[1,2,3,4,5].map(i=><div key={i} className="ps" style={{background:i<=pwS2.score?pwColors[pwS2.score-1]:"rgba(242,237,230,0.06)"}} />)}</div>
                          <div className="ph">{[{k:"length",l:"8+"},{k:"upper",l:"A-Z"},{k:"lower",l:"a-z"},{k:"number",l:"0-9"},{k:"symbol",l:"!@#"}].map(c=>(
                            <span key={c.k} className={`pc ${pwS2.checks[c.k]?"ok":""}`}>{pwS2.checks[c.k]?"✓":"·"} {c.l}</span>
                          ))}</div>
                        </>
                      )}
                      <input className="inp" type="password" placeholder="Confirm new password" value={pwChange.conf} onChange={e=>setPwChange({...pwChange,conf:e.target.value})} />
                      {pwChange.conf&&pwChange.nw!==pwChange.conf&&<div style={{fontSize:"9px",color:"var(--red)",letterSpacing:"0.5px"}}>Passwords do not match</div>}
                    </div>
                  </div>
                  <div className="pactions">
                    <button className="btn btn-p" style={{fontSize:"9px",letterSpacing:"1.5px"}} onClick={saveProfile}>Save Changes</button>
                    <button className="btn btn-g" style={{fontSize:"9px",letterSpacing:"1.5px"}} onClick={changePwd}>Update Password</button>
                    <button className="btn btn-del btn-sm" style={{marginLeft:"auto"}} onClick={logout}>Sign Out</button>
                  </div>
                </div>
              </div>
            )}

          </div>
        </div>

        {/* MOBILE NAV */}
        <div className="bn">
          <div className="bni">
            {navItems.map(item=>(
              <button key={item.id} className={`bi ${tab===item.id?"on":""}`} onClick={()=>initTab(item.id)}>
                <span className="bic">{item.icon}</span><span>{item.label}</span>
              </button>
            ))}
          </div>
        </div>

        {/* RESCHEDULE MODAL */}
        {rescModal&&(
          <div className="mo" onClick={()=>setRescModal(null)}>
            <div className="mc2" onClick={e=>e.stopPropagation()}>
              <div className="mtit">Reschedule <button className="xb" onClick={()=>setRescModal(null)}>×</button></div>
              <div className="fc">
                <div>
                  <label className="fl">Select New Slot</label>
                  <select className="sel" value={rescSlot} onChange={e=>setRescSlot(e.target.value)}>
                    <option value="">Choose a slot...</option>
                    {slots.filter(s=>!s.is_full).map(s=><option key={s.id} value={s.id}>{s.service_name} · {new Date(s.slot_date).toDateString()} · {s.start_time} ({s.booked_count}/{s.max_capacity})</option>)}
                  </select>
                </div>
                <div style={{display:"flex",gap:"8px",marginTop:"8px"}}>
                  <button className="btn btn-p" style={{flex:1,fontSize:"9px",letterSpacing:"1.5px"}} onClick={reschedule}>Confirm</button>
                  <button className="btn btn-g" onClick={()=>setRescModal(null)}>Cancel</button>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* TIMELINE MODAL */}
        {tlModal&&(
          <div className="mo" onClick={()=>setTlModal(null)}>
            <div className="mc2" onClick={e=>e.stopPropagation()}>
              <div className="mtit">Booking History <button className="xb" onClick={()=>setTlModal(null)}>×</button></div>
              {timeline.length===0?<div className="empty">No history</div>
                :<div className="tline">
                  {timeline.map((t,i)=>(
                    <div key={i} className="tli">
                      <div className="tld" style={{borderColor:tlColors[t.status]||"var(--b2)",background:`${tlColors[t.status]}10`}}>
                        <span style={{color:tlColors[t.status]}}>{t.status==="confirmed"?"✓":t.status==="cancelled"?"✗":t.status==="completed"?"★":"·"}</span>
                      </div>
                      <div className="tlc">
                        <div className="tls" style={{color:tlColors[t.status]||"var(--cement)"}}>{t.status?.toUpperCase()}</div>
                        <div className="tlt">{new Date(t.changed_at).toLocaleString()}</div>
                        {t.note&&<div className="tln">{t.note}</div>}
                      </div>
                    </div>
                  ))}
                </div>}
            </div>
          </div>
        )}

        {toast&&<div className={`toast toast-${toast.type}`}>{toast.msg}</div>}
      </div>
    </>
  );
}