import { escapeHtml as e } from '../shared/dom.js';
import { api } from '../services/api.js';
import { getLearner } from '../services/learner.js';
import { getSnapshot, syncProgress, getSyncStatus } from '../services/progress.js';
import { readJson, writeJson } from '../core/storage.js';
import { certificatePrograms, programProgress, CERTIFICATE_NOTICE } from '../data/certificates.js';
import { header, params } from './study-ui.js';
import { dateOnly, errorText } from './community-ui.js';

function certificateMarkup(cert) {
  return `<article class="completion-certificate" id="completion-certificate">
    <p class="certificate-brand">MANCI AI</p>
    <h2>MANCI AI completion certificate</h2>
    <p>This certificate records that</p>
    <p class="certificate-name">${e(cert.learnerName)}</p>
    <p>completed the ${cert.kind === 'Course' ? 'course' : 'learning path'}</p>
    <h3>${e(cert.title)}</h3>
    <div class="certificate-meta">
      <p><strong>Issued</strong><br>${e(dateOnly(cert.issuedAt))}</p>
      <p><strong>Certificate ID</strong><br>${e(cert.id)}</p>
    </div>
    <p class="certificate-notice">${e(CERTIFICATE_NOTICE)}</p>
  </article>`;
}

function downloadCertificate(cert) {
  const html = `<!doctype html><html lang="en-ZA"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>MANCI AI completion certificate - ${e(cert.title)}</title>
  <style>body{font-family:Georgia,serif;background:#fff;color:#111;margin:0;padding:24px}article{max-width:850px;margin:auto;padding:40px 24px;border:6px double #111;text-align:center;overflow-wrap:anywhere}h1{font-size:2rem}.name{font-size:2.4rem;margin:12px}.title{font-size:1.6rem}.notice{border-top:1px solid #111;padding-top:16px;font-family:Arial,sans-serif;font-size:.9rem}@media print{body{padding:0}@page{size:A4 landscape;margin:12mm}}</style></head>
  <body><article><h1>MANCI AI completion certificate</h1><p>This certificate records that</p><p class="name">${e(cert.learnerName)}</p><p>completed the ${cert.kind === 'Course' ? 'course' : 'learning path'}</p><p class="title">${e(cert.title)}</p><p>Issued ${e(dateOnly(cert.issuedAt))}</p><p>Certificate ID: ${e(cert.id)}</p><p class="notice">${e(CERTIFICATE_NOTICE)}</p></article></body></html>`;
  const url = URL.createObjectURL(new Blob([html], { type: 'text/html;charset=utf-8' }));
  const link = document.createElement('a');
  link.href = url;
  link.download = `erudai-certificate-${cert.programId}.html`;
  link.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

export function renderCertificates(view) {
  let disposed = false;
  const learnerId = getLearner()?.id;
  const cacheKey = `erudaiCertificates:${learnerId}`;
  const cached = readJson(cacheKey, []);
  let certificates = Array.isArray(cached) ? cached : [];
  const requested = params().get('id');

  view.innerHTML = `
    <div class="community certificate-page">
      ${header('Certificates', 'Record the courses and learning paths you have completed.')}
      <p class="dashboard-panel certificate-intro">${e(CERTIFICATE_NOTICE)} Certificates are available on every plan.</p>
      <p id="certificate-status" role="status"></p>
      <div id="certificate-content"></div>
    </div>`;
  const content = view.querySelector('#certificate-content');
  const status = view.querySelector('#certificate-status');

  const save = () => writeJson(cacheKey, certificates);

  function paint() {
    if (disposed) return;
    if (requested) {
      const cert = certificates.find(item => item.id === requested);
      content.innerHTML = `<a class="back-link certificate-controls" href="#/certificates">← All certificates</a>
        ${cert ? `${certificateMarkup(cert)}<div class="row study-gap certificate-controls"><button class="primary-button" type="button" id="certificate-print">Print or save as PDF</button><button class="outline-button" type="button" id="certificate-download">Download certificate</button></div>`
          : '<p>This certificate is not available on this device.</p>'}`;
      content.querySelector('#certificate-print')?.addEventListener('click', () => {
        document.body.classList.add('printing-certificate');
        window.print();
        document.body.classList.remove('printing-certificate');
      });
      content.querySelector('#certificate-download')?.addEventListener('click', () => downloadCertificate(cert));
      return;
    }

    const progress = getSnapshot().progress;
    content.innerHTML = `
      <section class="study-gap">
        <h2>Your certificates</h2>
        ${certificates.length ? `<div class="card-grid">${certificates.map(cert => `
          <article class="feature-card stack" data-certificate="${e(cert.id)}">
            <span class="chip">MANCI AI completion certificate</span>
            <h3>${e(cert.title)}</h3>
            <p class="muted">Issued ${e(dateOnly(cert.issuedAt))}</p>
            <a class="primary-button" href="#/certificates?id=${encodeURIComponent(cert.id)}">View certificate</a>
          </article>`).join('')}</div>` : '<p class="muted">Complete a course or learning path below to earn your first certificate.</p>'}
      </section>
      <section class="study-gap">
        <h2>Courses and learning paths</h2>
        <div class="card-grid">${certificatePrograms.map(program => {
          const state = programProgress(program, progress);
          const issued = certificates.find(cert => cert.programId === program.id);
          return `<article class="feature-card stack community-program" data-program="${e(program.id)}">
            <span class="chip">${e(program.kind)}</span>
            <h3>${e(program.title)}</h3>
            <p>${state.completed} of ${state.total} steps completed</p>
            <progress max="${state.total}" value="${state.completed}" aria-label="${e(program.title)} progress"></progress>
            <details><summary>View requirements</summary><ul class="community-requirements">${state.items.map(item => `<li><a href="${e(item.href)}">${e(item.title)}</a> · ${item.done ? 'Completed' : 'To do'}</li>`).join('')}</ul></details>
            ${issued ? `<a class="outline-button" href="#/certificates?id=${encodeURIComponent(issued.id)}">View certificate</a>`
              : `<button class="primary-button" type="button" data-issue="${e(program.id)}" ${state.eligible ? '' : 'disabled'}>Get certificate</button>`}
          </article>`;
        }).join('')}</div>
      </section>
      <form class="dashboard-panel stack study-gap" id="certificate-verify">
        <h2>Check a certificate</h2>
        <label>Certificate ID <input id="certificate-check-id" maxlength="60" required autocomplete="off" placeholder="ERU-…"></label>
        <div><button class="outline-button" type="submit">Check certificate</button></div>
        <div id="certificate-check-result" role="status"></div>
      </form>`;

    content.querySelectorAll('[data-issue]').forEach(button => button.addEventListener('click', async () => {
      button.disabled = true;
      status.textContent = 'Checking your progress…';
      try {
        if (getSyncStatus().pending) await syncProgress();
        if (getSyncStatus().pending) throw Object.assign(new Error('Your progress has not synced yet. Connect to the internet and try again.'), { status: 409 });
        const result = await api('/api/certificates', { method: 'POST', body: { programId: button.dataset.issue } });
        certificates = [result.certificate, ...certificates.filter(cert => cert.id !== result.certificate.id)];
        save();
        if (!disposed) location.hash = `#/certificates?id=${encodeURIComponent(result.certificate.id)}`;
      } catch (error) {
        if (!disposed) {
          status.textContent = errorText(error);
          button.disabled = false;
        }
      }
    }));

    content.querySelector('#certificate-verify').addEventListener('submit', async event => {
      event.preventDefault();
      const result = content.querySelector('#certificate-check-result');
      try {
        const { certificate: cert } = await api('/api/certificates/verify', {
          method: 'POST', body: { id: content.querySelector('#certificate-check-id').value }
        });
        if (!disposed) result.innerHTML = `<p><strong>Certificate found.</strong> ${e(cert.learnerName)} completed ${e(cert.title)}. Issued ${e(dateOnly(cert.issuedAt))}.</p><p class="muted">${e(CERTIFICATE_NOTICE)}</p>`;
      } catch (error) {
        if (!disposed) result.textContent = errorText(error);
      }
    });
  }

  paint();
  api('/api/certificates').then(data => {
    if (disposed) return;
    const changed = JSON.stringify(certificates) !== JSON.stringify(data.certificates);
    certificates = data.certificates;
    save();
    if (changed) paint();
  }).catch(error => {
    if (!disposed) status.textContent = `${errorText(error)} Certificates previously saved on this device are still available.`;
  });

  const afterPrint = () => document.body.classList.remove('printing-certificate');
  window.addEventListener('afterprint', afterPrint);
  return () => {
    disposed = true;
    afterPrint();
    window.removeEventListener('afterprint', afterPrint);
  };
}
