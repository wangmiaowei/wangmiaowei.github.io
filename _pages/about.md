---
layout: about
title: About
permalink: /
subtitle: PhD Candidate · Researcher · Engineer · Tutor
# <a href='#'>Affiliations</a>. Address. Contacts. Motto. Etc.

profile:
  align: right
  image: prof_pic.jpg
  avatar4d: /assets/img/avatar4d_poster.jpg # pre-rendered first frame, shown until the 3D avatar is ready
  image_circular: false # crops the image to make it circular
  more_info: >
    <style>
      .profile-more-info p { margin-bottom: 0.6rem; line-height: 1.4; }
    </style>
    <div class="profile-more-info">
      <div class="mb-2">Pronouns: He/Him/His</div>
      <div class="mb-1"><a href="mailto:wangmiaowei20@gmail.com" style="color: inherit;">wangmiaowei20@gmail.com</a></div>
      <div class="mb-2">University of Edinburgh</div>
      <div style="display: flex; gap: 1rem; justify-content: center;">
        <a href="#" onclick="openCvModal(); return false;" class="profile-action-link" style="font-size: 0.95rem;">
          <i class="fas fa-paper-plane"></i> Request CV
        </a>
        <a href="https://www.linkedin.com/in/miaowei-michael-wang-10127620a/" target="_blank" class="profile-action-link" style="font-size: 0.95rem;">
          <i class="fab fa-linkedin"></i> LinkedIn
        </a>
      </div>
    </div>


selected_papers: true # includes a list of papers marked as "selected={true}"
mentoring: true # includes a mentoring section
social: false # social icons are now shown globally in the footer

announcements:
  enabled: true # includes a list of news items
  scrollable: true # adds a vertical scroll bar if there are more than 3 news items
  limit: 100 # leave blank to include all the news in the `_news` folder

latest_posts:
  enabled: false
---

<div style="border-left: 4px solid var(--global-theme-color); background: var(--global-card-bg-color); padding: 0.7rem 1rem; margin-bottom: 1.2rem; border-radius: 0 6px 6px 0;">
🔍 <strong>I am on the job market!</strong> I am looking for <strong>full-time researcher positions</strong> in both <strong>industry and academia</strong>. <a href="#" onclick="openCvModal(); return false;">Request my CV</a> and it will be sent to your inbox.
</div>

<p>Miaowei is a PhD candidate at the <a href="https://informatics.ed.ac.uk/">School of Informatics</a>, <a href="https://www.ed.ac.uk/">University of Edinburgh</a> (since October 2023), advised by <a href="https://avaxman.github.io/">Prof. Amir Vaxman</a> and <a href="https://homepages.inf.ed.ac.uk/omacaod/">Prof. Oisin Mac Aodha</a>. His research centers on <strong>4D representations</strong> for <strong>simulation, reconstruction, and generation</strong> of dynamic scenes and objects.</p>

<p>Before Edinburgh, he completed his graduate studies at the <a href="https://eecs.engin.umich.edu/">Department of Electrical Engineering and Computer Science</a>, <a href="https://umich.edu/">University of Michigan</a>, under the supervision of <a href="https://web.eecs.umich.edu/~jjcorso/">Prof. Jason Corso</a>, and collaborated with <a href="https://www.egr.msu.edu/~dmorris/">Prof. Daniel Morris</a> at <a href="https://msu.edu/">Michigan State University</a> on 3D point cloud research.</p>

<p>He also brings industrial experience in computer vision, graphics, and machine learning from <a href="https://www.lightspeed-studios.com/">Tencent LightSpeed</a>, <a href="https://www.sensetime.com/en">SenseTime</a>, <a href="https://manycoretech.com/">ManyCore</a>, <a href="https://www.kuaishou.com/en">Kuaishou</a>, etc.</p>

<p>He is always happy to collaborate. Feel free to get in touch!</p>

<small style="color: var(--global-text-color-light); font-style: italic;">Profile image photographed at <a href="https://www.nationalgalleries.org">National Galleries Scotland</a>, March 2025.</small>

<div id="cv-modal" class="cv-modal" hidden>
  <div class="cv-dialog" role="dialog" aria-modal="true" aria-labelledby="cv-title">
    <button type="button" class="cv-close" aria-label="Close" onclick="closeCvModal()">&times;</button>
    <h3 id="cv-title">Request my CV</h3>
    <p class="cv-sub">Leave your organization and e-mail, and my CV will be sent to you from <b>wangmiaowei20@gmail.com</b>.</p>
    <form id="cv-form" novalidate>
      <label>Organization<input name="org" required maxlength="120" placeholder="e.g. Example AI Lab"></label>
      <label>E-mail<input name="email" type="email" required maxlength="120" placeholder="you@example.com"></label>
      <input name="website" tabindex="-1" autocomplete="off" class="cv-hp" aria-hidden="true">
      <button type="submit" class="cv-send">Send me the CV</button>
      <div class="cv-msg" aria-live="polite"></div>
    </form>
  </div>
</div>

<style>
  .cv-modal { position: fixed; inset: 0; z-index: 2000; display: flex; align-items: center; justify-content: center;
    background: rgba(0,0,0,.45); padding: 16px; }
  .cv-modal[hidden] { display: none; }
  .cv-dialog { position: relative; width: 100%; max-width: 420px; background: var(--global-bg-color); color: var(--global-text-color);
    border: 1px solid var(--global-divider-color); border-radius: 12px; padding: 1.4rem 1.5rem 1.2rem; box-shadow: 0 12px 40px rgba(0,0,0,.25); }
  .cv-dialog h3 { margin: 0 0 .4rem; font-size: 1.25rem; }
  .cv-sub { font-size: .92rem; color: var(--global-text-color-light); margin-bottom: 1rem; }
  .cv-dialog label { display: block; font-size: .9rem; font-weight: 600; margin-bottom: .8rem; }
  .cv-dialog input { display: block; width: 100%; margin-top: .3rem; padding: .5rem .65rem; font-size: .95rem; font-weight: 400;
    border: 1px solid var(--global-divider-color); border-radius: 6px; background: var(--global-card-bg-color); color: var(--global-text-color); }
  .cv-dialog input:focus { outline: 2px solid var(--global-theme-color); outline-offset: 0; }
  .cv-hp { position: absolute !important; left: -9999px !important; width: 1px !important; height: 1px !important; }
  .cv-send { width: 100%; padding: .55rem; border: 0; border-radius: 6px; font-weight: 600; color: #fff; background: var(--global-theme-color); cursor: pointer; }
  .cv-send:disabled { opacity: .6; cursor: default; }
  .cv-close { position: absolute; top: .5rem; right: .7rem; border: 0; background: none; font-size: 1.5rem; line-height: 1; color: var(--global-text-color-light); cursor: pointer; }
  .cv-msg { font-size: .9rem; margin-top: .7rem; min-height: 1.2em; }
</style>

<script>
  // Google Apps Script web app that sends the CV (see cv_mailer/Code.gs); empty = not deployed yet.
  const CV_MAILER_URL = "https://script.google.com/macros/s/AKfycbxHsQ9-jywsBkg3UzsW7R38exXC3n4AHKryG8Ch4RiRSQdt8u0PsrG5mK9QUezk3ByA/exec";
  function openCvModal() { const m = document.getElementById("cv-modal"); m.hidden = false; m.querySelector("input[name=org]").focus(); }
  function closeCvModal() { document.getElementById("cv-modal").hidden = true; }
  document.getElementById("cv-modal").addEventListener("click", (e) => { if (e.target.id === "cv-modal") closeCvModal(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") closeCvModal(); });
  const cvFromHash = () => { if (location.hash === "#request-cv") openCvModal(); };
  window.addEventListener("hashchange", cvFromHash); window.addEventListener("load", cvFromHash);
  document.getElementById("cv-form").addEventListener("submit", async (e) => {
    e.preventDefault();
    const f = e.target, msg = f.querySelector(".cv-msg"), btn = f.querySelector(".cv-send");
    const org = f.org.value.trim(), email = f.email.value.trim();
    if (!org) { msg.textContent = "Please enter your organization."; return; }
    if (!/^[^\s@<>,;]+@[^\s@<>,;]+\.[a-z]{2,}$/i.test(email)) { msg.textContent = "Please enter a valid e-mail address."; return; }
    if (!CV_MAILER_URL) { msg.textContent = "The CV service is temporarily unavailable. Please contact wangmiaowei20@gmail.com."; return; }
    btn.disabled = true; msg.textContent = "Sending...";
    try {
      await fetch(CV_MAILER_URL, { method: "POST", mode: "no-cors", body: new URLSearchParams({ org, email, website: f.website.value }) });
      msg.textContent = "Thank you! My CV will arrive at " + email + " within a few minutes (please also check your spam folder).";
      f.reset();
    } catch (err) {
      msg.textContent = "Sorry, something went wrong. Please e-mail wangmiaowei20@gmail.com directly.";
    } finally { btn.disabled = false; }
  });
</script>

<script>
  // Align the profile card with the text column: same top as the first block, same bottom as the last paragraph.
  (function () {
    // Incremental: measure the current offsets and only touch styles when something actually moved (no reset -> no flicker).
    const fit = () => {
      const card = document.querySelector(".profile"), col = document.querySelector(".clearfix");
      if (!card || !col) return;
      const av = card.querySelector(".av4d"), img = av || card.querySelector("img");
      if (window.innerWidth < 768) { card.style.marginTop = ""; if (img) img.style.height = ""; return; }
      const blocks = [...col.children].filter((e) => e.offsetHeight > 0 && !card.contains(e) && e !== card);
      if (!blocks.length) return;
      const dTop = blocks[0].getBoundingClientRect().top - card.getBoundingClientRect().top;
      if (Math.abs(dTop) > 1) card.style.marginTop = (parseFloat(getComputedStyle(card).marginTop) + dTop) + "px";
      if (img) {
        const extra = blocks[blocks.length - 1].getBoundingClientRect().bottom - card.getBoundingClientRect().bottom;
        if (Math.abs(extra) > 1) {
          img.style.height = Math.max(220, img.getBoundingClientRect().height + extra) + "px";
          if (!av) { img.style.objectFit = "cover"; img.style.objectPosition = "center top"; }
        }
      }
    };
    fit();                                                           // before the first paint
    window.addEventListener("DOMContentLoaded", fit);
    window.addEventListener("load", fit);
    if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
    window.addEventListener("resize", () => { clearTimeout(fit.t); fit.t = setTimeout(fit, 150); });
  })();
</script>

<style>
  .av4d { position: relative; width: 100%; height: 330px; border-radius: 6px; overflow: hidden; box-shadow: 0 2px 8px rgba(0,0,0,.15); background: #cfe0ee; }
  .av4d canvas { display: block; width: 100% !important; height: 100% !important; touch-action: none; cursor: grab; }
  .av4d-ui { position: absolute; left: 6px; right: 6px; bottom: 6px; display: flex; align-items: center; gap: 6px; padding: 3px 6px;
    background: rgba(255,255,255,.75); backdrop-filter: blur(4px); border-radius: 6px; font-size: 11px; color: #222; }
  .av4d-ui { opacity: 0; transform: translateY(4px); transition: opacity .25s, transform .25s; pointer-events: none; }
  .av4d.show-ui .av4d-ui, .av4d:has(.av4d-ui :focus-visible) .av4d-ui { opacity: 1; transform: none; pointer-events: auto; }
  .av4d-play { border: 0; background: none; cursor: pointer; font-size: 11px; width: 18px; padding: 0; color: #222; }
  .av4d-t { flex: 1; min-width: 0; height: 4px; accent-color: #2f7bff; }
  .av4d-lbl { font-variant-numeric: tabular-nums; width: 50px; text-align: right; }
  .av4d-hint { position: absolute; top: 6px; left: 8px; font-size: 10.5px; color: #fff; text-shadow: 0 1px 2px rgba(0,0,0,.55); transition: opacity .4s; pointer-events: none; }
  .av4d-toggle { display: block; margin: 0.4rem auto 0; border: 1px solid var(--global-divider-color); background: var(--global-card-bg-color);
    color: var(--global-text-color); border-radius: 999px; font-size: 0.78rem; padding: 2px 10px; cursor: pointer; }
</style>

<script type="module">
  // Interactive 4D avatar: the poster (same viewpoint as the first 3D frame) is shown until WebGL is ready.
  const box = document.querySelector(".profile .av4d");
  if (box && window.WebGLRenderingContext) {
    try {
      const { mountAvatar } = await import("/assets/js/avatar4d.js");
      mountAvatar(box);
      const showUi = (ms) => { box.classList.add("show-ui"); clearTimeout(box._t); box._t = setTimeout(() => box.classList.remove("show-ui"), ms); };
      box.addEventListener("pointermove", (e) => { if (e.pointerType === "mouse") showUi(2000); });
      box.addEventListener("pointerleave", (e) => { if (e.pointerType === "mouse") { clearTimeout(box._t); box.classList.remove("show-ui"); } });
      box.addEventListener("touchstart", () => showUi(3000), { passive: true });
    } catch (e) { /* keep the poster */ }
    window.dispatchEvent(new Event("resize"));
  }
</script>
