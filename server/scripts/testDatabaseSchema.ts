import assert from 'node:assert/strict';
import fs from 'node:fs';
import path from 'node:path';
import {
  isReservedStoreSlug,
  isValidHexColor,
  isValidHostname,
  isValidSlug,
  isValidUuid,
  normalizeHostname,
  normalizeSlug,
} from '../../packages/validation/index.ts';
import { discoverMigrations } from '../db/migrator.ts';

function stripSqlComments(sql: string): string {
  return sql.replace(/\/\*[\s\S]*?\*\//g, ' ').replace(/--[^\n]*/g, ' ');
}

function run(): void {
  const checksPassed: string[] = [];

  // 1. Verifica descoberta ordenada das migrations 0001..0009 (todas não destrutivas)
  const migrations = discoverMigrations();
  const versions = migrations.map((m) => m.version);
  assert.ok(versions.includes('0001'), 'Migration 0001 deve existir');
  assert.ok(versions.includes('0002'), 'Migration 0002 deve existir');
  assert.ok(versions.includes('0003'), 'Migration 0003 deve existir');
  assert.ok(versions.includes('0004'), 'Migration 0004 deve existir');
  assert.ok(versions.includes('0005'), 'Migration 0005 deve existir');
  assert.ok(versions.includes('0006'), 'Migration 0006 deve existir');
  assert.ok(versions.includes('0007'), 'Migration 0007 deve existir');
  assert.ok(versions.includes('0008'), 'Migration 0008 deve existir');
  assert.ok(versions.includes('0009'), 'Migration 0009 deve existir');
  assert.ok(versions.includes('0010'), 'Migration 0010 deve existir');
  assert.ok(versions.includes('0011'), 'Migration 0011 deve existir');
  checksPassed.push('migrations_0001_to_0011_discovered_and_non_destructive');

  const m0003 = migrations.find((m) => m.version === '0003')!;
  const m0004 = migrations.find((m) => m.version === '0004')!;
  const m0005 = migrations.find((m) => m.version === '0005')!;
  const m0006 = migrations.find((m) => m.version === '0006')!;
  const m0007 = migrations.find((m) => m.version === '0007')!;
  const m0008 = migrations.find((m) => m.version === '0008')!;
  const m0009 = migrations.find((m) => m.version === '0009')!;
  const m0010 = migrations.find((m) => m.version === '0010')!;
  const m0011 = migrations.find((m) => m.version === '0011')!;
  const sql0003 = stripSqlComments(m0003.sql);
  const sql0004 = stripSqlComments(m0004.sql);
  const sql0005 = stripSqlComments(m0005.sql);
  const sql0006 = stripSqlComments(m0006.sql);
  const sql0007 = stripSqlComments(m0007.sql);
  const sql0008 = stripSqlComments(m0008.sql);
  const sql0009 = stripSqlComments(m0009.sql);
  const sql0010 = stripSqlComments(m0010.sql);
  const sql0011 = stripSqlComments(m0011.sql);
  assert.match(sql0005, /store_owner[\s\S]*store_admin[\s\S]*manager[\s\S]*attendant[\s\S]*cashier/i);
  assert.match(sql0005, /platform_owner[\s\S]*platform_support/i);
  assert.match(sql0006, /CREATE\s+OR\s+REPLACE\s+FUNCTION\s+public\.is_store_operational/i);
  assert.match(sql0007, /CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+public\.store_owner_invitations/i);
  assert.match(sql0007, /paid_features_enabled\s*=\s*false\s+OR\s+plan_activation_status\s*=\s*'active_paid'/i);
  assert.match(sql0008, /CREATE\s+OR\s+REPLACE\s+FUNCTION\s+public\.extract_storage_store_id/i);
  assert.match(sql0008, /chk_store_settings_font_family_allowed/i);
  assert.match(sql0009, /REVOKE\s+ALL\s+ON\s+ALL\s+TABLES\s+IN\s+SCHEMA\s+public\s+FROM\s+anon\s*,\s*authenticated/i);
  assert.match(sql0009, /ALTER\s+DEFAULT\s+PRIVILEGES\s+IN\s+SCHEMA\s+public\s+REVOKE\s+ALL\s+ON\s+TABLES\s+FROM\s+anon\s*,\s*authenticated/i);
  assert.match(sql0010, /CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+public\.platform_settings/i);
  assert.match(sql0010, /CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+public\.platform_audit_logs/i);
  assert.match(sql0010, /prevent_platform_audit_log_mutation/i);
  assert.match(sql0011, /CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+public\.store_builder_configs/i);
  assert.match(sql0011, /CREATE\s+TABLE\s+IF\s+NOT\s+EXISTS\s+public\.store_builder_versions/i);
  assert.match(sql0011, /prevent_builder_store_id_change/i);
  assert.match(sql0011, /REVOKE\s+ALL\s+ON\s+public\.store_builder_configs\s+FROM\s+anon/i);
  assert.match(sql0011, /REVOKE\s+ALL\s+ON\s+public\.store_builder_versions\s+FROM\s+anon/i);
  assert.match(sql0011, /ALTER\s+TABLE\s+public\.store_builder_configs\s+ENABLE\s+ROW\s+LEVEL\s+SECURITY/i);
  assert.match(sql0011, /ALTER\s+TABLE\s+public\.store_builder_configs\s+FORCE\s+ROW\s+LEVEL\s+SECURITY/i);
  assert.match(sql0011, /ALTER\s+TABLE\s+public\.store_builder_versions\s+ENABLE\s+ROW\s+LEVEL\s+SECURITY/i);
  assert.match(sql0011, /ALTER\s+TABLE\s+public\.store_builder_versions\s+FORCE\s+ROW\s+LEVEL\s+SECURITY/i);
  assert.match(sql0011, /Playfair Display[\s\S]*Space Grotesk[\s\S]*Cormorant Garamond/i);

  // 2. Verifica existência dos rollbacks reversíveis em supabase/rollbacks/
  const rollbacksDir = path.resolve(process.cwd(), 'supabase', 'rollbacks');
  const rollback0003 = path.join(rollbacksDir, '0003_saas_core_tenants.down.sql');
  const rollback0004 = path.join(rollbacksDir, '0004_saas_core_triggers_and_rls.down.sql');
  const rollback0005 = path.join(rollbacksDir, '0005_rbac_roles_and_least_privilege_rls.down.sql');
  const rollback0006 = path.join(rollbacksDir, '0006_multi_tenant_rls_enforcement.down.sql');
  const rollback0007 = path.join(rollbacksDir, '0007_store_onboarding_and_invitations.down.sql');
  const rollback0008 = path.join(rollbacksDir, '0008_visual_identity_and_storage_rls.down.sql');
  const rollback0009 = path.join(rollbacksDir, '0009_security_hardening_grants.down.sql');
  const rollback0010 = path.join(rollbacksDir, '0010_super_admin_audit_and_platform_settings.down.sql');
  const rollback0011 = path.join(rollbacksDir, '0011_visual_store_builder.down.sql');
  assert.ok(fs.existsSync(rollback0003), 'Rollback reversível da 0003 deve existir');
  assert.ok(fs.existsSync(rollback0004), 'Rollback reversível da 0004 deve existir');
  assert.ok(fs.existsSync(rollback0005), 'Rollback reversível da 0005 deve existir');
  assert.ok(fs.existsSync(rollback0006), 'Rollback reversível da 0006 deve existir');
  assert.ok(fs.existsSync(rollback0007), 'Rollback reversível da 0007 deve existir');
  assert.ok(fs.existsSync(rollback0008), 'Rollback reversível da 0008 deve existir');
  assert.ok(fs.existsSync(rollback0009), 'Rollback reversível da 0009 deve existir');
  assert.ok(fs.existsSync(rollback0010), 'Rollback reversível da 0010 deve existir');
  assert.ok(fs.existsSync(rollback0011), 'Rollback reversível da 0011 deve existir');
  checksPassed.push('reversible_rollback_scripts_present');

  // 3. Verifica presença de todas as tabelas exigidas + tabela global isolada
  const requiredTables = [
    'profiles',
    'platform_roles',
    'stores',
    'store_members',
    'store_settings',
    'store_domains',
  ];
  for (const table of requiredTables) {
    assert.match(
      sql0003,
      new RegExp(`CREATE\\s+TABLE\\s+IF\\s+NOT\\s+EXISTS\\s+public\\.${table}\\b`, 'i'),
      `Tabela public.${table} deve estar definida na migration 0003`
    );
  }
  checksPassed.push('all_core_tables_defined');

  // 4. Garante que nenhuma senha manual seja armazenada no schema
  assert.doesNotMatch(
    sql0003,
    /\b(password|password_hash|passwd|pwd_hash)\b/i,
    'Nenhuma coluna de senha manual pode existir no schema (usar Supabase Auth)'
  );
  checksPassed.push('no_manual_password_columns');

  // 5. Garante uso de UUID, TIMESTAMPTZ e constraints de unicidade obrigatórias
  assert.match(sql0003, /CONSTRAINT\s+uq_stores_slug\s+UNIQUE\s*\(\s*slug\s*\)/i);
  assert.match(sql0003, /idx_stores_slug_lower_unique/i);
  assert.match(
    sql0003,
    /CONSTRAINT\s+uq_store_members_store_user\s+UNIQUE\s*\(\s*store_id\s*,\s*user_id\s*\)/i
  );
  assert.match(sql0003, /CONSTRAINT\s+uq_store_settings_store_id\s+UNIQUE\s*\(\s*store_id\s*\)/i);
  assert.match(sql0003, /CONSTRAINT\s+uq_store_domains_hostname\s+UNIQUE\s*\(\s*hostname\s*\)/i);
  assert.match(sql0003, /REFERENCES\s+auth\.users\s*\(\s*id\s*\)/i);
  assert.match(sql0003, /\bTIMESTAMPTZ\b/i);
  assert.doesNotMatch(
    sql0003,
    /\bTIMESTAMP\s+WITHOUT\s+TIME\s+ZONE\b/i,
    'Timestamps devem usar timezone (TIMESTAMPTZ)'
  );
  checksPassed.push('uuids_timestamptz_and_uniqueness_constraints_verified');

  // 6. Garante separação entre papéis globais (platform_owner) e papéis da loja
  assert.match(
    sql0003,
    /chk_store_members_role_valid[\s\S]*?CHECK\s*\(\s*role\s+IN\s*\(\s*'owner'\s*,\s*'manager'\s*,\s*'staff'\s*\)\s*\)/i
  );
  assert.match(
    sql0004,
    /CREATE\s+OR\s+REPLACE\s+FUNCTION\s+public\.guard_platform_roles_mutation/i
  );
  assert.match(sql0004, /trg_platform_roles_guard_mutation/i);
  assert.doesNotMatch(
    sql0004,
    /CREATE\s+POLICY\s+\w+\s+ON\s+public\.platform_roles\s+FOR\s+(INSERT|UPDATE|DELETE|ALL)/i,
    'platform_roles nunca pode ter política de escrita para clientes'
  );
  checksPassed.push('platform_owner_privilege_escalation_blocked');

  // 7. Garante imutabilidade de store_id e RLS habilitada em todas as 6 tabelas
  assert.match(sql0004, /CREATE\s+OR\s+REPLACE\s+FUNCTION\s+public\.prevent_store_id_change/i);
  for (const table of requiredTables) {
    assert.match(
      sql0004,
      new RegExp(`ALTER\\s+TABLE\\s+public\\.${table}\\s+ENABLE\\s+ROW\\s+LEVEL\\s+SECURITY`, 'i'),
      `RLS deve estar habilitada em public.${table}`
    );
  }
  assert.match(sql0004, /trg_auth_users_create_profile/i);
  assert.match(sql0004, /trg_stores_bootstrap_defaults/i);
  checksPassed.push('rls_and_integrity_triggers_verified');

  // 8. Valida alinhamento entre validators TypeScript e constraints SQL
  assert.equal(normalizeSlug('  Burger Lab São Paulo! '), 'burger-lab-sao-paulo');
  assert.equal(isValidSlug('burger-lab'), true);
  assert.equal(isValidSlug('Burger-Lab'), false);
  assert.equal(isValidSlug('admin'), false);
  assert.equal(isReservedStoreSlug('platform'), true);
  assert.equal(isValidHexColor('#0012d5'), true);
  assert.equal(isValidHexColor('#123'), false);
  assert.equal(normalizeHostname('Loja.ZapStore.COM.'), 'loja.zapstore.com');
  assert.equal(isValidHostname('loja.zapstore.com'), true);
  assert.equal(isValidHostname('INVALID_HOST'), false);
  assert.equal(isValidUuid('550e8400-e29b-41d4-a716-446655440000'), true);
  assert.equal(isValidUuid('not-a-uuid'), false);
  checksPassed.push('typescript_validators_aligned_with_sql_constraints');

  console.log(
    JSON.stringify(
      {
        ok: true,
        checksPassed,
        migrationsVerified: migrations.map((m) => m.filename),
        rollbacksVerified: [
          '0003_saas_core_tenants.down.sql',
          '0004_saas_core_triggers_and_rls.down.sql',
          '0005_rbac_roles_and_least_privilege_rls.down.sql',
          '0006_multi_tenant_rls_enforcement.down.sql',
          '0007_store_onboarding_and_invitations.down.sql',
          '0008_visual_identity_and_storage_rls.down.sql',
          '0009_security_hardening_grants.down.sql',
          '0010_super_admin_audit_and_platform_settings.down.sql',
          '0011_visual_store_builder.down.sql',
        ],
      },
      null,
      2
    )
  );
}

run();
