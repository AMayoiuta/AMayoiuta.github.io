const star = document.getElementById('vault-star');
const dialog = document.getElementById('vault-dialog');
const form = document.getElementById('vault-form');
const password = document.getElementById('vault-password');
const error = document.getElementById('vault-error');
const files = document.getElementById('vault-files');
const status = document.getElementById('vault-status');
const submit = form.querySelector('[type="submit"]');
const encoder = new TextEncoder();

async function fetchEncrypted(name) {
  const response = await fetch('course-vault/' + name);
  if (!response.ok) throw new Error('Fetch failed');
  return new Uint8Array(await response.arrayBuffer());
}

function decrypt(key, name, bytes) {
  return crypto.subtle.decrypt({
    name: 'AES-GCM',
    iv: bytes.subarray(0, 12),
    additionalData: encoder.encode(name)
  }, key, bytes.subarray(12));
}

function getCourseName(summary) {
  if (!summary) return '';
  if (summary.dataset && summary.dataset.course) return summary.dataset.course.trim();
  const firstSpan = summary.querySelector('span');
  return (firstSpan ? firstSpan.textContent : summary.textContent).trim();
}

function showFiles(key, entries) {
  const groups = new Map();
  for (const details of document.querySelectorAll('.course-pdfs details')) {
    const summary = details.querySelector('summary');
    const list = details.querySelector('ul');
    const name = getCourseName(summary);
    if (name && list) groups.set(name, list);
  }
  for (const [course, title, token] of entries) {
    if (!groups.has(course)) {
      const details = document.createElement('details');
      const summary = document.createElement('summary');
      summary.dataset.course = course;
      const titleSpan = document.createElement('span');
      titleSpan.textContent = course;
      const metaSpan = document.createElement('span');
      metaSpan.className = 'sum-meta';
      const plusSpan = document.createElement('span');
      plusSpan.className = 'sum-plus';
      plusSpan.textContent = '+';
      metaSpan.append(plusSpan);
      summary.append(titleSpan, metaSpan);
      const list = document.createElement('ul');
      details.append(summary, list);
      files.append(details);
      groups.set(course, list);
    }
    const row = document.createElement('li');
    const button = document.createElement('button');
    button.type = 'button';
    button.textContent = title;
    button.className = 'vault-file-button';
    button.addEventListener('click', async () => {
      button.disabled = true;
      status.textContent = '正在打开 PDF…';
      try {
        const bytes = await decrypt(key, token, await fetchEncrypted(token));
        const address = URL.createObjectURL(new Blob([bytes], { type: 'application/pdf' }));
        status.replaceChildren();
        const link = document.createElement('a');
        link.href = address;
        link.target = '_blank';
        link.rel = 'noopener';
        link.textContent = '打开 ' + title;
        window.addEventListener('pagehide', () => URL.revokeObjectURL(address), { once: true });
        button.replaceWith(link);
      } catch {
        status.textContent = 'PDF 打开失败，请重试。';
      } finally {
        button.disabled = false;
      }
    });
    row.append(button);
    groups.get(course).append(row);
  }
  files.hidden = false;
}

star.addEventListener('click', () => {
  if (!files.hidden) {
    files.scrollIntoView({ block: 'nearest' });
    return;
  }
  error.textContent = '';
  star.setAttribute('aria-expanded', 'true');
  dialog.showModal();
});
document.getElementById('vault-cancel').addEventListener('click', () => dialog.close());
dialog.addEventListener('close', () => {
  form.reset();
  star.setAttribute('aria-expanded', 'false');
});
form.addEventListener('submit', async event => {
  event.preventDefault();
  submit.disabled = true;
  error.textContent = '正在解锁…';
  try {
    const index = await fetchEncrypted('index.bin');
    const secret = await crypto.subtle.importKey('raw', encoder.encode(password.value), 'PBKDF2', false, ['deriveKey']);
    const key = await crypto.subtle.deriveKey({
      name: 'PBKDF2', salt: index.subarray(0, 16), iterations: 600000, hash: 'SHA-256'
    }, secret, { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    const entries = JSON.parse(new TextDecoder().decode(await decrypt(key, 'index.bin', index.subarray(16))));
    if (dialog.open) {
      showFiles(key, entries);
      dialog.close();
    }
  } catch (failure) {
    error.textContent = failure.name === 'OperationError' ? '密码错误。' : '无法读取课程资料，请重试。';
  } finally {
    submit.disabled = false;
  }
});
