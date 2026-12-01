import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { createRequire } from 'node:module';
import { runInNewContext } from 'node:vm';
import test from 'node:test';
import * as React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import ts from 'typescript';

const require = createRequire(import.meta.url);
function load(path, dependencies = {}) {
  const exports = {};
  const code = ts.transpileModule(readFileSync(new URL(path, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022, jsx: ts.JsxEmit.ReactJSX },
  }).outputText;
  runInNewContext(code, { exports, Intl, Date, require: name => dependencies[name] ?? require(name) });
  return exports;
}
const messages = load('../../lib/i18n/messages.ts');
const model = load('../../app/smki/log-activity/model.ts');
const account = {
  id: 'account-1', name: 'Nama Asli', email: 'nama@andima.co.id', departmentId: 'it',
  department: 'Information Technology', role: 'Staff', online: true, isActive: true,
  events: [{ id: 'event-1', description: 'Deskripsi sumber', createdAt: '2026-11-29T10:00:00Z' }],
  activities: [{ id: 'event-1', description: 'Deskripsi sumber', created_at: '2026-11-29T10:00:00Z', ip_address: '192.0.2.1', browser: 'Firefox 144' }],
  sessions: [{ id: 'login-1', loginAt: '2026-11-29T09:00:00Z', logoutAt: null }],
};

for (const language of ['id', 'en']) {
  for (const tab of ['activity', 'login']) {
    test(`SMKI account list and ${tab} popup follow ${language} without translating account identifiers`, () => {
      const t = text => messages.translateUi(text, language) ?? text;
      const ui = {
        useUiText: () => t,
        Text: ({ children }) => typeof children === 'string' ? t(children) : children,
        DateText: ({ value }) => value ?? '-',
        LanguageInput: props => React.createElement('input', { ...props, placeholder: props.placeholder ? t(props.placeholder) : undefined }),
      };
      const pagination = load('../../components/history-pagination.tsx', { '@/components/language': ui });
      let stateIndex = 0;
      const { default: LogActivity } = load('../../app/smki/log-activity/index.tsx', {
        react: { ...React, useEffect() {}, useState(initial) {
          const values = { 0: [account], 1: false, 8: account.id, 9: tab };
          const index = stateIndex++;
          return [Object.hasOwn(values, index) ? values[index] : initial, () => {}];
        } },
        '@/components/language': ui,
        '@/components/history-pagination': pagination,
        '@/components/filter-select': { default: ({ options }) => React.createElement('div', null, options.map(option => React.createElement('span', { key: option.value }, option.label))) },
        '@/components/page-size-select': { default: () => null },
        '@/lib/supabaseClient': { supabase: {} },
        './data': { loadAccountHistories() { throw new Error('Tests must not query the database'); } },
        './scrollbar.module.css': { default: {} },
        './model': model,
      });
      const html = renderToStaticMarkup(React.createElement(LogActivity, { active: true }));
      for (const token of language === 'id'
        ? ['NAMA KARYAWAN', 'AKTIVITAS TERAKHIR', 'TANGGAL TERAKHIR', 'Semua Departemen', 'Sesi Terakhir', 'Riwayat Login (', 'Daring', 'Halaman', 'Menampilkan']
        : ["EMPLOYEE&#x27;S NAME", 'LAST ACTIVITY', 'LAST DATE', 'All Department', 'Latest Session', 'Login History (', 'Online', 'Page', 'Showing']) {
        assert.ok(html.toLowerCase().includes(token.toLowerCase()), `Missing ${token}`);
      }
      if (tab === 'activity') assert.ok(html.includes(language === 'id' ? 'ALAMAT IP' : 'IP ADDRESS'));
      for (const token of ['Nama Asli', 'nama@andima.co.id']) assert.ok(html.includes(token));
      assert.ok(html.includes(language === 'id' ? 'Halaman berikutnya' : 'Next page'));
      assert.equal(account.name, 'Nama Asli');
      assert.equal(account.activities[0].description, 'Deskripsi sumber');
    });
  }
}

test('account confirmation, validation and success messages have reviewed translations', () => {
  for (const text of ['Yes', 'No', 'Confirm To Delete?', 'Confirm To Activate?', 'Confirm To Deactivate?', 'Invalid e-mail format.', 'Email Address must not exceed 30 characters.', 'Email must use the @andima.co.id domain.', 'The password must contain letters, numbers, and special characters.', 'Phone Number must be between 10 and 12 digits.']) {
    assert.ok(messages.translateUi(text, 'id'), text);
    assert.notEqual(messages.translateUi(text, 'id'), text);
    assert.equal(messages.translateUi(text, 'en'), text);
  }
  for (const action of ['activated', 'deactivated', 'updated']) {
    const original = `Account Nama Asli has been successfully ${action}.`;
    assert.ok(messages.translateUi(original, 'id').includes('Nama Asli'));
    assert.equal(messages.translateUi(original, 'en'), original);
  }
  assert.equal(messages.translateUi('Employee Nama Asli has been permanently deleted.', 'id'), 'Karyawan Nama Asli berhasil dihapus permanen.');
  assert.equal(messages.translateUi('Memuat Log Activity...', 'en'), 'Loading activity history...');
});
