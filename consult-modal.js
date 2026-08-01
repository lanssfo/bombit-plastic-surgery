/**
 * 봄빛 성형외과 — Consultation Modal + Mobile Nav + Supabase Integration
 *
 * ── Supabase Setup ──────────────────────────────────────────────────────────
 * 1. In your Supabase project, run:
 *
 *    CREATE TABLE consultations (
 *      id          uuid DEFAULT gen_random_uuid() PRIMARY KEY,
 *      created_at  timestamptz DEFAULT now(),
 *      name        text NOT NULL,
 *      phone       text NOT NULL,
 *      area        text NOT NULL,
 *      message     text,
 *      source_page text
 *    );
 *    ALTER TABLE consultations ENABLE ROW LEVEL SECURITY;
 *    CREATE POLICY "allow_insert" ON consultations FOR INSERT WITH CHECK (true);
 *
 * 2. Set credentials by adding to <head> before this script:
 *    <script>
 *      window.SUPABASE_URL     = 'https://xxxx.supabase.co';
 *      window.SUPABASE_ANON_KEY = 'eyJ...';
 *    </script>
 *
 *    OR update the defaults below directly.
 * ────────────────────────────────────────────────────────────────────────────
 */

(function () {
  'use strict';

  /* ── Supabase credentials ─────────────────────────────────────── */
  const SUPABASE_URL     = window.SUPABASE_URL     || 'https://chckflaktqpimqlhzjpc.supabase.co';
  const SUPABASE_ANON_KEY = window.SUPABASE_ANON_KEY || 'sb_publishable_AuCLc75uTZQYDRqeCA7_ZQ_XFNa1A4e';
  const TABLE = 'consultations';

  /* ── Validation ───────────────────────────────────────────────── */
  function validateName(v) {
    const s = (v || '').trim();
    if (!s) return '이름을 입력해주세요.';
    if (s.length < 2) return '이름은 2자 이상 입력해주세요.';
    return null;
  }

  function validatePhone(v) {
    const s = (v || '').trim().replace(/[\s\-]/g, '');
    if (!s) return '연락처를 입력해주세요.';
    if (!/^01[0-9]\d{7,8}$/.test(s)) return '올바른 연락처를 입력해주세요. (예: 010-1234-5678)';
    return null;
  }

  function validateArea(v) {
    if (!v) return '관심 분야를 선택해주세요.';
    return null;
  }

  function validateConsent(checked) {
    if (!checked) return '개인정보 수집·이용에 동의해주세요.';
    return null;
  }

  /* ── Supabase REST submit ─────────────────────────────────────── */
  async function submitToSupabase(data) {
    if (!SUPABASE_URL || !SUPABASE_ANON_KEY) {
      console.info('[봄빛] Supabase 미설정 — 제출 데이터:', data);
      return { ok: true, dev: true };
    }
    try {
      const res = await fetch(SUPABASE_URL + '/rest/v1/' + TABLE, {
        method: 'POST',
        headers: {
          'apikey': SUPABASE_ANON_KEY,
          'Authorization': 'Bearer ' + SUPABASE_ANON_KEY,
          'Content-Type': 'application/json',
          'Prefer': 'return=minimal',
        },
        body: JSON.stringify(data),
      });
      return { ok: res.ok, status: res.status };
    } catch (err) {
      console.error('[봄빛] Supabase fetch error:', err);
      return { ok: false, error: err };
    }
  }

  /* ── Modal markup & CSS ───────────────────────────────────────── */
  const MODAL_ID = 'bv-consult-modal';

  function buildModal() {
    const el = document.createElement('div');
    el.id = MODAL_ID;
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-label', '온라인 상담 예약');
    el.style.cssText = 'display:none;position:fixed;inset:0;z-index:9999;align-items:center;justify-content:center;background:rgba(22,56,43,0.45);padding:16px;';

    el.innerHTML = `
<style>
#bv-consult-modal { display:none; }
#bv-consult-modal.bv-open { display:flex !important; }
.bv-m-box {
  background:#fff;border-radius:10px;width:100%;max-width:520px;
  max-height:92vh;overflow-y:auto;padding:40px 40px 36px;
  font-family:'Gothic A1',sans-serif;
  box-shadow:0 24px 64px rgba(22,56,43,0.2);
}
.bv-m-head { display:flex;justify-content:space-between;align-items:flex-start;margin-bottom:28px; }
.bv-m-title { font-size:22px;font-weight:700;color:#16382b;letter-spacing:-0.02em; }
.bv-m-sub { font-size:14px;color:#8a938e;margin-top:5px; }
.bv-m-close {
  background:none;border:none;cursor:pointer;padding:4px;
  color:#8a938e;font-size:22px;line-height:1;flex-shrink:0;
  transition:color .2s;
}
.bv-m-close:hover { color:#16382b; }
.bv-field { margin-bottom:18px; }
.bv-field label {
  display:block;font-size:14px;font-weight:600;color:#4a5551;margin-bottom:7px;
}
.bv-field label .req { color:#1f7a52;margin-left:2px; }
.bv-field input,
.bv-field select,
.bv-field textarea {
  width:100%;box-sizing:border-box;
  padding:12px 14px;border:1.5px solid rgba(27,43,36,0.2);
  border-radius:7px;font-family:inherit;font-size:15px;color:#1b2b24;
  background:#fff;outline:none;transition:border-color .2s,box-shadow .2s;
  -webkit-appearance:none;appearance:none;
}
.bv-field select {
  background-image:url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='7' viewBox='0 0 12 7'%3E%3Cpath d='M1 1l5 5 5-5' stroke='%238a938e' stroke-width='1.5' fill='none' stroke-linecap='round' stroke-linejoin='round'/%3E%3C/svg%3E");
  background-repeat:no-repeat;background-position:right 14px center;
  padding-right:36px;cursor:pointer;
}
.bv-field input:focus,
.bv-field select:focus,
.bv-field textarea:focus {
  border-color:#1f7a52;
  box-shadow:0 0 0 3px rgba(31,122,82,0.12);
}
.bv-field input.bv-err,
.bv-field select.bv-err,
.bv-field textarea.bv-err { border-color:#c0392b; }
.bv-errmsg {
  font-size:13px;color:#c0392b;margin-top:5px;
  display:none;
}
.bv-errmsg.show { display:block; }
.bv-field textarea { resize:vertical;min-height:90px; }
.bv-consent-row {
  display:flex;align-items:flex-start;gap:10px;
  margin-bottom:24px;
}
.bv-consent-row input[type="checkbox"] {
  width:18px;height:18px;flex-shrink:0;margin-top:2px;
  cursor:pointer;accent-color:#1f7a52;
}
.bv-consent-label {
  font-size:14px;color:#55605b;cursor:pointer;line-height:1.6;
}
.bv-consent-label .bv-privacy-note { color:#8a938e;font-size:13px; }
.bv-consent-err { margin-top:4px; }
.bv-submit-btn {
  background:#1f7a52;color:#fff;border:none;
  width:100%;padding:15px;border-radius:7px;
  font-family:inherit;font-size:16px;font-weight:600;
  cursor:pointer;transition:background .2s;
}
.bv-submit-btn:hover:not(:disabled) { background:#186642; }
.bv-submit-btn:disabled { background:#8a938e;cursor:not-allowed; }
.bv-success-box { text-align:center;padding:16px 0; }
.bv-success-icon {
  width:60px;height:60px;border-radius:50%;background:#eef3f0;
  display:flex;align-items:center;justify-content:center;
  margin:0 auto 20px;font-size:28px;color:#1f7a52;
}
.bv-success-box h3 { font-size:20px;font-weight:700;color:#16382b;margin:0 0 10px; }
.bv-success-box p { font-size:15px;color:#55605b;line-height:1.75;margin:0 0 24px; }
.bv-success-close {
  background:#16382b;color:#fff;border:none;
  padding:13px 36px;border-radius:7px;
  font-family:inherit;font-size:15px;font-weight:600;cursor:pointer;
  transition:background .2s;
}
.bv-success-close:hover { background:#0e2419; }
@media (max-width:560px) {
  .bv-m-box { padding:28px 20px 24px; }
  .bv-m-title { font-size:19px; }
}
</style>

<div class="bv-m-box" role="document">
  <div class="bv-m-head">
    <div>
      <div class="bv-m-title">온라인 상담 예약</div>
      <div class="bv-m-sub">담당 원장이 1–2 영업일 내 직접 연락드립니다</div>
    </div>
    <button class="bv-m-close" id="bv-modal-close" aria-label="닫기">✕</button>
  </div>

  <form id="bv-consult-form" novalidate autocomplete="on">

    <div class="bv-field">
      <label for="bv-f-name">이름<span class="req">*</span></label>
      <input type="text" id="bv-f-name" name="name"
             placeholder="홍길동" autocomplete="name"
             inputmode="text">
      <div class="bv-errmsg" id="bv-err-name"></div>
    </div>

    <div class="bv-field">
      <label for="bv-f-phone">연락처<span class="req">*</span></label>
      <input type="tel" id="bv-f-phone" name="phone"
             placeholder="010-1234-5678" autocomplete="tel"
             inputmode="numeric" maxlength="13">
      <div class="bv-errmsg" id="bv-err-phone"></div>
    </div>

    <div class="bv-field">
      <label for="bv-f-area">관심 분야<span class="req">*</span></label>
      <select id="bv-f-area" name="area">
        <option value="">선택해주세요</option>
        <option value="눈 성형">눈 성형</option>
        <option value="코 성형">코 성형</option>
        <option value="안면 윤곽">안면 윤곽</option>
        <option value="가슴 성형">가슴 성형</option>
        <option value="기타">기타 / 복합 상담</option>
      </select>
      <div class="bv-errmsg" id="bv-err-area"></div>
    </div>

    <div class="bv-field">
      <label for="bv-f-msg">문의 내용 <span style="font-weight:400;color:#8a938e;">(선택)</span></label>
      <textarea id="bv-f-msg" name="message"
                placeholder="궁금하신 점이나 원하시는 변화를 편하게 적어주세요."></textarea>
    </div>

    <div class="bv-consent-row">
      <input type="checkbox" id="bv-f-consent" name="consent">
      <div style="flex:1;">
        <label class="bv-consent-label" for="bv-f-consent">
          개인정보 수집·이용에 동의합니다.
          <span class="bv-privacy-note"> (이름·연락처를 상담 목적으로만 사용하며, 1년 후 삭제합니다.)</span>
        </label>
        <div class="bv-errmsg bv-consent-err" id="bv-err-consent"></div>
      </div>
    </div>

    <button type="submit" class="bv-submit-btn" id="bv-submit-btn">상담 예약 신청</button>

  </form>

  <div id="bv-success-box" class="bv-success-box" style="display:none;">
    <div class="bv-success-icon">✓</div>
    <h3>신청이 완료되었습니다</h3>
    <p>담당 원장이 1–2 영업일 내 연락드립니다.<br>급하신 경우 <strong>02-1588-0000</strong>으로 전화 주세요.</p>
    <button class="bv-success-close" id="bv-success-close">확인</button>
  </div>
</div>`;

    return el;
  }

  /* ── Error helpers ────────────────────────────────────────────── */
  function clearErrors() {
    document.querySelectorAll('#' + MODAL_ID + ' .bv-err').forEach(el => el.classList.remove('bv-err'));
    document.querySelectorAll('#' + MODAL_ID + ' .bv-errmsg').forEach(el => {
      el.textContent = '';
      el.classList.remove('show');
    });
  }

  function setError(inputId, errId, msg) {
    const inp = document.getElementById(inputId);
    const err = document.getElementById(errId);
    if (inp) inp.classList.add('bv-err');
    if (err) { err.textContent = msg; err.classList.add('show'); }
  }

  function clearError(inputId, errId) {
    const inp = document.getElementById(inputId);
    const err = document.getElementById(errId);
    if (inp) inp.classList.remove('bv-err');
    if (err) { err.textContent = ''; err.classList.remove('show'); }
  }

  /* ── Modal open / close ───────────────────────────────────────── */
  function openModal(area) {
    let modal = document.getElementById(MODAL_ID);
    if (!modal) {
      modal = buildModal();
      document.body.appendChild(modal);
      bindModalEvents(modal);
    }

    // Pre-select area if given
    const sel = document.getElementById('bv-f-area');
    if (sel && area) {
      const opt = Array.from(sel.options).find(o => o.value === area);
      if (opt) sel.value = area;
    }

    // Reset
    const form = document.getElementById('bv-consult-form');
    const success = document.getElementById('bv-success-box');
    if (form) { form.reset(); form.style.display = ''; clearErrors(); }
    if (success) success.style.display = 'none';

    const btn = document.getElementById('bv-submit-btn');
    if (btn) { btn.disabled = false; btn.textContent = '상담 예약 신청'; }

    modal.classList.add('bv-open');
    document.body.style.overflow = 'hidden';
    setTimeout(() => document.getElementById('bv-f-name')?.focus(), 60);
  }

  function closeModal() {
    const modal = document.getElementById(MODAL_ID);
    if (modal) modal.classList.remove('bv-open');
    document.body.style.overflow = '';
  }

  /* ── Modal event bindings ─────────────────────────────────────── */
  function bindModalEvents(modal) {
    // Close buttons
    document.getElementById('bv-modal-close')?.addEventListener('click', closeModal);
    document.getElementById('bv-success-close')?.addEventListener('click', closeModal);

    // Backdrop click
    modal.addEventListener('click', e => { if (e.target === modal) closeModal(); });

    // Escape key
    document.addEventListener('keydown', e => { if (e.key === 'Escape') closeModal(); });

    // Blur-time validation
    document.getElementById('bv-f-name')?.addEventListener('blur', function () {
      const err = validateName(this.value);
      err ? setError('bv-f-name', 'bv-err-name', err) : clearError('bv-f-name', 'bv-err-name');
    });
    document.getElementById('bv-f-phone')?.addEventListener('blur', function () {
      const err = validatePhone(this.value);
      err ? setError('bv-f-phone', 'bv-err-phone', err) : clearError('bv-f-phone', 'bv-err-phone');
    });
    document.getElementById('bv-f-area')?.addEventListener('change', function () {
      const err = validateArea(this.value);
      err ? setError('bv-f-area', 'bv-err-area', err) : clearError('bv-f-area', 'bv-err-area');
    });

    // Phone auto-format: 010-1234-5678
    document.getElementById('bv-f-phone')?.addEventListener('input', function () {
      let d = this.value.replace(/\D/g, '');
      if (d.length > 11) d = d.slice(0, 11);
      if (d.length >= 8) d = d.slice(0, 3) + '-' + d.slice(3, 7) + '-' + d.slice(7);
      else if (d.length >= 4) d = d.slice(0, 3) + '-' + d.slice(3);
      this.value = d;
    });

    // Form submit
    document.getElementById('bv-consult-form')?.addEventListener('submit', async function (e) {
      e.preventDefault();
      clearErrors();

      const name    = (document.getElementById('bv-f-name')?.value    || '').trim();
      const phone   = (document.getElementById('bv-f-phone')?.value   || '').trim();
      const area    = document.getElementById('bv-f-area')?.value    || '';
      const message = (document.getElementById('bv-f-msg')?.value     || '').trim();
      const consent = document.getElementById('bv-f-consent')?.checked || false;

      const nameErr    = validateName(name);
      const phoneErr   = validatePhone(phone);
      const areaErr    = validateArea(area);
      const consentErr = validateConsent(consent);

      let valid = true;
      if (nameErr)    { setError('bv-f-name',    'bv-err-name',    nameErr);    valid = false; }
      if (phoneErr)   { setError('bv-f-phone',   'bv-err-phone',   phoneErr);   valid = false; }
      if (areaErr)    { setError('bv-f-area',    'bv-err-area',    areaErr);    valid = false; }
      if (consentErr) { setError('bv-f-consent', 'bv-err-consent', consentErr); valid = false; }

      if (!valid) {
        // Focus first error field
        modal.querySelector('.bv-err')?.focus();
        return;
      }

      const btn = document.getElementById('bv-submit-btn');
      btn.disabled = true;
      btn.textContent = '제출 중…';

      const result = await submitToSupabase({
        name,
        phone,
        area,
        message: message || null,
        source_page: location.pathname.split('/').pop() || 'home',
      });

      if (result.ok) {
        this.style.display = 'none';
        document.getElementById('bv-success-box').style.display = 'block';
      } else {
        btn.disabled = false;
        btn.textContent = '상담 예약 신청';
        alert('오류가 발생했습니다. 잠시 후 다시 시도하거나 전화(02-1588-0000)로 연락 주세요.');
      }
    });
  }

  /* ── Mobile hamburger nav ─────────────────────────────────────── */
  function initMobileNav() {
    const nav = document.querySelector('.bv-nav');
    if (!nav) return;

    const links = nav.querySelector('.bv-nav-links');
    if (!links) return;

    // Build toggle button
    const toggle = document.createElement('button');
    toggle.className = 'bv-nav-toggle';
    toggle.setAttribute('aria-label', '메뉴 열기');
    toggle.setAttribute('aria-expanded', 'false');
    toggle.innerHTML = '<span></span><span></span><span></span>';

    // Build drawer
    const drawer = document.createElement('div');
    drawer.className = 'bv-nav-drawer';

    // Clone links into drawer
    links.querySelectorAll('a').forEach(a => {
      const link = document.createElement('a');
      link.href = a.href;
      link.textContent = a.textContent;
      if (a.style.color === 'rgb(31, 122, 82)' || a.style.color === '#1f7a52') {
        link.style.color = '#1f7a52';
        link.style.fontWeight = '600';
      }
      drawer.appendChild(link);
    });

    // "상담 예약" button in drawer
    const drawerCta = document.createElement('div');
    drawerCta.className = 'bv-drawer-consult';
    drawerCta.setAttribute('data-consult', '');
    drawerCta.textContent = '상담 예약';
    drawer.appendChild(drawerCta);

    // Insert toggle before the CTA group
    const navCta = nav.querySelector('.bv-nav-cta');
    if (navCta) nav.insertBefore(toggle, navCta);
    else nav.appendChild(toggle);

    nav.insertAdjacentElement('afterend', drawer);

    // Position drawer under nav
    function positionDrawer() {
      drawer.style.top = nav.getBoundingClientRect().height + 'px';
    }
    positionDrawer();

    // Toggle open/close
    function toggleDrawer(forceClose) {
      const isOpen = !forceClose && !toggle.classList.contains('open');
      toggle.classList.toggle('open', isOpen);
      toggle.setAttribute('aria-expanded', String(isOpen));
      drawer.classList.toggle('open', isOpen);
      if (isOpen) {
        positionDrawer();
        document.body.style.overflow = 'hidden';
      } else {
        document.body.style.overflow = '';
      }
    }

    toggle.addEventListener('click', () => toggleDrawer());

    // Close on any drawer link click
    drawer.querySelectorAll('a').forEach(a => {
      a.addEventListener('click', () => toggleDrawer(true));
    });

    // Close on backdrop scroll
    window.addEventListener('resize', () => {
      if (window.innerWidth > 900) toggleDrawer(true);
    });
  }

  /* ── Wire "상담 예약" buttons ────────────────────────────────── */
  function wireConsultButtons() {
    document.querySelectorAll('[data-consult]').forEach(btn => {
      btn.addEventListener('click', () => {
        // Close mobile drawer if open
        const drawer = document.querySelector('.bv-nav-drawer');
        if (drawer) {
          drawer.classList.remove('open');
          document.querySelector('.bv-nav-toggle')?.classList.remove('open');
        }
        const area = btn.getAttribute('data-consult-area') || '';
        openModal(area);
      });
    });
  }

  /* ── Init with DC-runtime retry ───────────────────────────────── */
  function init() {
    if (!document.querySelector('[data-app="bombit"]')) {
      // DC runtime hasn't rendered yet — retry
      requestAnimationFrame(() => setTimeout(init, 80));
      return;
    }
    initMobileNav();
    wireConsultButtons();
  }

  if (document.readyState === 'loading') {
    document.addEventListener('DOMContentLoaded', init);
  } else {
    init();
  }

  // Public API for external calls
  window.BombitConsult = { open: openModal };

})();
