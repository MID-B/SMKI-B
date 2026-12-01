import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';
import { runInNewContext } from 'node:vm';
import ts from 'typescript';

// All Auth/profile responses are local mocks. These tests never contact Supabase.
const IT = '8113ab6f-d5cc-4c94-bbf6-e08047931fab';
const IT_POSITION = '265c9357-105c-437c-a244-6897122f17c1';
const DIRECTOR_POSITION = '0ec333af-8737-413f-adab-841a3067e485';
const profile = { id: 'profile', auth_user_id: 'user', departement_id: IT, position_id: IT_POSITION, is_active: true };
function load(file, dependencies = {}, context = {}) {
  const exports = {};
  const code = ts.transpileModule(readFileSync(new URL(`../../${file}`, import.meta.url), 'utf8'), {
    compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2022 },
  }).outputText;
  runInNewContext(code, {
    exports, Request, Response, URL, console,
    process: { env: { NEXT_PUBLIC_SUPABASE_URL: 'https://example.invalid', NEXT_PUBLIC_SUPABASE_ANON_KEY: 'test' } },
    require(name) {
      if (name === 'server-only') return {};
      assert.ok(name in dependencies, `Unexpected dependency: ${name}`);
      return dependencies[name];
    }, ...context,
  });
  return exports;
}
const access = load('lib/smki-access.ts', { './activity': { IT_DEPARTMENT_ID: IT } });
function loginHandler() {
  const source = readFileSync(new URL('../../app/login/page.tsx', import.meta.url), 'utf8');
  const ast = ts.createSourceFile('login.tsx', source, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  let handler;
  function visit(node) {
    if (ts.isVariableDeclaration(node) && node.name.getText(ast) === 'handleSubmit') handler = node.initializer.getText(ast);
    ts.forEachChild(node, visit);
  }
  visit(ast);
  assert.ok(handler);
  return ts.transpileModule(`const submit = ${handler};`, { compilerOptions: { target: ts.ScriptTarget.ES2022 } }).outputText;
}
function client({ rows = [profile], queryError = null, user = { id: 'user' }, authError = null } = {}) {
  const lookups = [];
  return {
    lookups,
    auth: { getUser: async () => ({ data: { user }, error: authError }) },
    from(table) {
      assert.equal(table, 'b2_register');
      return { select(columns) {
        assert.ok(!columns.includes('password'));
        return { eq(column, value) {
          lookups.push([column, value]);
          return { maybeSingle: async () => ({ data: rows.find(row => row[column] === value) ?? null, error: queryError }) };
        } };
      } };
    },
  };
}

test('only active stored IT department and position grant access; title, email and metadata do not', () => {
  assert.equal(access.isITProfile(profile), true);
  for (const value of [null, { ...profile, is_active: false }, { ...profile, is_active: null },
    { ...profile, position_id: DIRECTOR_POSITION }, { ...profile, position_id: null },
    { ...profile, position_id: undefined },
    { ...profile, departement_id: 'finance', position_id: '265c9357-105c-437c-a244-6897122f17c1', email: 'it@andima.co.id' },
    { user_metadata: { departement_id: IT, is_active: true } }]) assert.equal(access.isITProfile(value), false);
});
test('profile follows auth_user_id when the registration UUID differs from Auth', async () => {
  const db = client();
  assert.equal((await access.loadSmkiProfile(db, 'user')).id, 'profile');
  assert.deepEqual(db.lookups, [['auth_user_id', 'user']]);
});
test('legacy profiles fall back to id but never accept a conflicting auth_user_id', async () => {
  assert.ok(await access.loadSmkiProfile(client({ rows: [{ ...profile, id: 'user', auth_user_id: null }] }), 'user'));
  assert.equal(await access.loadSmkiProfile(client({ rows: [{ ...profile, id: 'user', auth_user_id: 'other' }] }), 'user'), null);
});
test('database errors fail closed rather than granting a fallback identity', async () => {
  await assert.rejects(access.loadSmkiProfile(client({ queryError: { code: '42501' } }), 'user'));
});

for (const [name, storedProfile, allowed] of [
  ['IT', profile, true], ['non IT', { ...profile, departement_id: 'finance' }, false],
  ['MID director in IT department', { ...profile, position_id: DIRECTOR_POSITION }, false],
  ['inactive IT', { ...profile, is_active: false }, false], ['no profile', null, false],
]) test(`actual login handler: ${name}`, async () => {
  const state = { logout: 0, loginLogs: 0, activities: 0, errors: [], destinations: [] };
  const scope = {
    isLocked: false, isPermanentlyBlocked: false, email: 'test@andima.co.id', password: 'Password123!',
    validateEmailFormat: () => true, validatePasswordStrength: () => true,
    setErrorMessage: value => state.errors.push(value), setSuccessMessage() {}, setIsSigningIn() {}, setLoginAttempts() {},
    handleFailedAttempt() { assert.fail('Unexpected authentication failure'); },
    supabase: { auth: {
      signInWithPassword: async () => ({ data: { user: { id: 'user' } }, error: null }),
      signOut: async () => { state.logout++; },
    } },
    loadSmkiProfile: async () => storedProfile, isITProfile: access.isITProfile, IT_ONLY_MESSAGE: access.IT_ONLY_MESSAGE,
    recordLogin: async () => { state.loginLogs++; }, trackActivity: () => { state.activities++; },
    getJakartaDateString: () => '2026-12-02',
    localStorage: { setItem() {} }, sessionStorage: { setItem() {}, removeItem() {} },
    router: { replace: value => state.destinations.push(value) }, window: { setTimeout: callback => callback() },
    console,
  };
  runInNewContext(loginHandler() + '\nthis.submit = submit;', scope);
  await scope.submit({ preventDefault() {} });
  assert.equal(state.logout, allowed ? 0 : 1);
  assert.equal(state.loginLogs, allowed ? 1 : 0);
  assert.equal(state.activities, allowed ? 1 : 0);
  assert.deepEqual(state.destinations, allowed ? ['/smki/dashboard'] : []);
  if (!allowed) assert.ok(state.errors.some(Boolean));
});

for (const [name, options, status] of [
  ['missing token', {}, 401], ['invalid token', { user: null }, 401],
  ['non IT', { rows: [{ ...profile, departement_id: 'finance' }] }, 403],
  ['MID director in IT department', { rows: [{ ...profile, position_id: DIRECTOR_POSITION }] }, 403],
  ['inactive IT', { rows: [{ ...profile, is_active: false }] }, 403],
  ['missing profile', { rows: [] }, 403], ['database unavailable', { queryError: { code: '42501' } }, 503],
  ['active IT', {}, 200],
]) test(`API guard: ${name}`, async () => {
  const api = load('lib/smki-api-access.ts', {
    '@supabase/supabase-js': { createClient: () => client(options) }, './smki-access': access,
  });
  let calls = 0;
  const handler = api.withITAccess(async () => { calls++; return Response.json({ ok: true }); });
  const response = await handler(new Request('https://example.invalid/api/activity', {
    headers: name === 'missing token' ? {} : { Authorization: 'Bearer test' },
  }));
  assert.equal(response.status, status);
  assert.equal(calls, status === 200 ? 1 : 0);
});

for (const [name, options, pathname, destination] of [
  ['anonymous account page', { user: null }, '/smki/account-maintain', '/login'],
  ['non IT direct page', { rows: [{ ...profile, departement_id: 'finance' }] }, '/smki/dashboard', '/login?error=it_only'],
  ['MID director direct page', { rows: [{ ...profile, position_id: DIRECTOR_POSITION }] }, '/smki/dashboard', '/login?error=it_only'],
  ['MID director login stays without redirect loop', { rows: [{ ...profile, position_id: DIRECTOR_POSITION }] }, '/login', null],
  ['non IT profile', { rows: [] }, '/profile', '/login?error=it_only'],
  ['active IT login', {}, '/login', '/smki/dashboard'],
  ['active IT detail', {}, '/smki/dashboard', null],
  ['non IT login stays without redirect loop', { rows: [] }, '/login', null],
]) test(`URL protection: ${name}`, async () => {
  const response = () => ({ headers: new Headers(), cookies: { getAll: () => [], set() {} } });
  const proxyModule = load('proxy.ts', {
    'next/server': { NextResponse: {
      next: response, redirect: url => ({ ...response(), destination: url.pathname + url.search }),
    } },
    '@supabase/ssr': { createServerClient: () => client(options) }, '@/lib/smki-access': access,
  }, { Headers });
  const result = await proxyModule.proxy({
    nextUrl: { pathname, clone: () => new URL(`https://example.invalid${pathname}`) },
    cookies: { getAll: () => [], set() {} },
  });
  assert.equal(result.destination ?? null, destination);
});
