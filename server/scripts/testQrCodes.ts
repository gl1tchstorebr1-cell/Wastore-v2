import assert from 'node:assert/strict';
import fs from 'node:fs';
import http from 'node:http';
import path from 'node:path';
import type { AddressInfo } from 'node:net';
import type { QrBodyStyle, QrBorderPreset, QrEyeBallStyle, QrEyeFrameStyle } from '../../packages/shared-types/qrcode.ts';
import type { Coupon, Product, StoreSettings } from '../../packages/shared-types/domain.ts';
import {
  applyBorderPresetToDesign,
  buildInstagramUrl,
  buildStoreVCard,
  buildWhatsAppQrUrl,
  computeCrc16Ccitt,
  createDefaultQrDesignConfig,
  generatePixBrCode,
  getContrastRatio,
  getQrRoleCapabilities,
  isCouponSelectableForQr,
  resolveQrCodeContent,
  sanitizeSvgMarkup,
  validatePixKey,
  validateQrCodeConfiguration,
} from '../../src/lib/qrcodes/qrContentBuilders.ts';
import { buildQrSvg } from '../../src/lib/qrcodes/qrRenderer.ts';
import { QR_BUSINESS_TEMPLATES } from '../../src/lib/qrcodes/qrTemplates.ts';
import { createApiApp } from '../app.ts';
import { isSafeHttpUrl } from '../services/qrCodeService.ts';
import type { SqlQueryable } from '../services/authService.ts';

async function runTests(): Promise<void> {
  console.log('▶ Executando suíte automatizada de QR Codes da Loja...');

  // 1. Validação PIX EMVCo BR Code + CRC16-CCITT + validação de chaves
  assert.equal(validatePixKey('11144477735', 'cpf').valid, true, 'CPF válido deve passar');
  assert.equal(validatePixKey('11111111111', 'cpf').valid, false, 'CPF repetido deve falhar');
  assert.equal(validatePixKey('11222333000181', 'cnpj').valid, true, 'CNPJ válido deve passar');
  assert.equal(validatePixKey('11222333000199', 'cnpj').valid, false, 'CNPJ inválido deve falhar');
  assert.equal(validatePixKey('loja@exemplo.com.br', 'email').valid, true, 'E-mail PIX válido');
  assert.equal(validatePixKey('11999998888', 'phone').valid, true, 'Telefone PIX válido');
  assert.equal(
    validatePixKey('123e4567-e89b-12d3-a456-426614174000', 'random').valid,
    true,
    'EVP aleatória válida'
  );

  const pixResult = generatePixBrCode({
    pixKey: 'loja@exemplo.com.br',
    pixKeyType: 'email',
    merchantName: 'Loja Exemplo Ltda',
    merchantCity: 'São Paulo',
    amount: '49,90',
    txId: 'PEDIDO123',
    description: 'Pagamento balcao',
  });
  assert.equal(pixResult.valid, true, 'BR Code PIX deve ser gerado com sucesso');
  assert.ok(pixResult.payload, 'Payload PIX não pode ser vazio');
  const payloadWithoutCrc = pixResult.payload.slice(0, -4);
  const embeddedCrc = pixResult.payload.slice(-4);
  assert.equal(
    computeCrc16Ccitt(payloadWithoutCrc),
    embeddedCrc,
    'CRC16-CCITT do BR Code PIX deve bater exatamente'
  );
  assert.ok(pixResult.payload.includes('540549.90'), 'Valor 49.90 deve constar no campo 54 EMV');

  const badPix = generatePixBrCode({
    pixKey: 'loja@exemplo.com.br',
    pixKeyType: 'email',
    merchantName: 'Loja',
    merchantCity: 'SP',
    amount: '-10',
  });
  assert.equal(badPix.valid, false, 'Valor negativo de PIX deve ser bloqueado');

  // 2. Instagram & WhatsApp URL builders
  const igOk = buildInstagramUrl({ username: '@minha_loja.oficial' });
  assert.equal(igOk.valid, true);
  assert.equal(igOk.url, 'https://instagram.com/minha_loja.oficial');
  assert.equal(
    buildInstagramUrl({ url: 'https://evil.com/phish' }).valid,
    false,
    'Domínio fora do Instagram bloqueado'
  );

  const waOk = buildWhatsAppQrUrl({
    countryCode: '55',
    phone: '(11) 98765-4321',
    intent: 'place_order',
  });
  assert.equal(waOk.valid, true);
  assert.ok(waOk.url.startsWith('https://wa.me/5511987654321?text='), 'URL wa.me deve incluir DDI 55');
  assert.equal(
    buildWhatsAppQrUrl({ countryCode: '55', phone: '123', intent: 'support' }).valid,
    false,
    'Telefone curto deve falhar'
  );

  // 3. vCard 3.0
  const vcardRes = buildStoreVCard({
    storeName: 'Minha Loja Teste',
    whatsapp: '11999998888',
    email: 'contato@loja.com',
    website: 'https://minhaloja.com.br',
    address: 'Rua A, 100',
    hours: 'Seg a Sex 9h-18h',
    instagram: '@minhaloja',
  });
  assert.equal(vcardRes.valid, true);
  assert.ok(
    vcardRes.vcard.includes('BEGIN:VCARD') &&
      vcardRes.vcard.includes('VERSION:3.0') &&
      vcardRes.vcard.includes('END:VCARD')
  );
  assert.ok(vcardRes.vcard.includes('FN:Minha Loja Teste'));

  // 4. Cupons expirados/inativos bloqueados e produto removido avisado
  const expiredCoupon: Coupon = {
    id: 'c-exp',
    name: 'Expirado',
    description: '',
    code: 'OLD10',
    discountType: 'percentage',
    discountValue: 10,
    quantity: 100,
    usedCount: 0,
    validUntilDate: '2020-01-01',
    validUntilTime: '23:59',
    active: true,
  };
  assert.equal(isCouponSelectableForQr(expiredCoupon).ok, false, 'Cupom expirado deve ser bloqueado');

  const inactiveCoupon: Coupon = { ...expiredCoupon, id: 'c-off', validUntilDate: '2099-12-31', active: false };
  assert.equal(isCouponSelectableForQr(inactiveCoupon).ok, false, 'Cupom inativo deve ser bloqueado');

  const activeCoupon: Coupon = { ...expiredCoupon, id: 'c-ok', validUntilDate: '2099-12-31', active: true };
  assert.equal(isCouponSelectableForQr(activeCoupon).ok, true, 'Cupom ativo e válido deve passar');

  const dummySettings = {
    id: 's1',
    name: 'Loja Teste',
    subdomain: 'loja-teste',
    whatsapp: '11988887777',
    primaryColor: '#1D4ED8',
    secondaryColor: '#0F172A',
    logoUrl: '',
    pixKey: 'loja@teste.com',
    pixType: 'email',
  } as StoreSettings;

  const missingProductRes = resolveQrCodeContent({
    qrType: 'product',
    mode: 'static',
    payloadConfig: { productId: 'prod-inexistente', productAction: 'open_product' },
    sources: {
      storeSlug: 'loja-teste',
      storeName: 'Loja Teste',
      settings: dummySettings,
      products: [] as Product[],
      categories: [],
      coupons: [activeCoupon],
      orders: [],
      fallbackOrigin: 'https://zapstore.app',
    },
  });
  assert.equal(missingProductRes.isDestinationAvailable, false);
  assert.ok(missingProductRes.contentErrors.length > 0, 'Produto removido deve gerar alerta/erro');

  // 5. Contraste WCAG + validador de legibilidade
  assert.ok(getContrastRatio('#000000', '#FFFFFF') >= 20, 'Preto sobre branco deve ter contraste ~21:1');
  const baseDesign = createDefaultQrDesignConfig({ primaryColor: '#1D4ED8', secondaryColor: '#0F172A' });
  const goodVal = validateQrCodeConfiguration({
    encodedContent: 'https://loja.exemplo.com.br',
    design: { ...baseDesign, fgColor: '#0F172A', bgColor: '#FFFFFF' },
  });
  assert.equal(goodVal.status, 'excellent');
  assert.equal(goodVal.isValid, true);

  const unreadableContrastVal = validateQrCodeConfiguration({
    encodedContent: 'https://loja.exemplo.com.br',
    design: { ...baseDesign, fgColor: '#CBD5E1', bgColor: '#FFFFFF' },
  });
  assert.equal(unreadableContrastVal.status, 'invalid', 'Contraste < 2:1 deve ser bloqueado como inválido');

  const lowContrastVal = validateQrCodeConfiguration({
    encodedContent: 'https://loja.exemplo.com.br',
    design: { ...baseDesign, fgColor: '#7B8FA6', bgColor: '#FFFFFF' },
  });
  assert.equal(lowContrastVal.status, 'warning_low_contrast', 'Contraste intermediário deve emitir aviso');

  const invertedBlockedVal = validateQrCodeConfiguration({
    encodedContent: 'https://loja.exemplo.com.br',
    design: { ...baseDesign, fgColor: '#FFFFFF', bgColor: '#0F172A', allowInvertedColors: false },
  });
  assert.equal(invertedBlockedVal.isValid, false, 'Cores invertidas sem override devem bloquear');

  const largeLogoVal = validateQrCodeConfiguration({
    encodedContent: 'https://loja.exemplo.com.br',
    design: {
      ...baseDesign,
      fgColor: '#0F172A',
      bgColor: '#FFFFFF',
      logoUrl: 'data:image/png;base64,iVBORw0KGgo=',
      logoSource: 'upload',
      logoSizePercent: 28,
    },
  });
  assert.equal(largeLogoVal.status, 'warning_large_logo');
  assert.equal(largeLogoVal.effectiveEcc, 'H', 'Logo ativa deve forçar ECC H');

  // 6. Sanitização de SVG malicioso (XSS)
  assert.equal(
    sanitizeSvgMarkup('<svg><script>alert(1)</script></svg>').ok,
    false,
    'SVG com <script> deve ser bloqueado'
  );
  assert.equal(
    sanitizeSvgMarkup('<svg onload="fetch(1)"><rect width="10" height="10"/></svg>').ok,
    false,
    'SVG com onload= deve ser bloqueado'
  );
  assert.equal(
    sanitizeSvgMarkup('<svg><foreignObject><div>x</div></foreignObject></svg>').ok,
    false,
    'SVG com foreignObject deve ser bloqueado'
  );
  assert.equal(
    sanitizeSvgMarkup('<svg viewBox="0 0 10 10"><circle cx="5" cy="5" r="4"/></svg>').ok,
    true,
    'SVG estático limpo deve ser aceito'
  );

  // 7. Renderização SVG para todos os 11 estilos de corpo, 6 olhos, 8 bordas, gradientes e logo ECC H
  const allBodies: QrBodyStyle[] = [
    'classic_square',
    'rounded_square',
    'dots',
    'circles',
    'soft_dots',
    'diamonds',
    'hexagons',
    'rounded_pixel',
    'organic',
    'minimalist',
    'geometric',
  ];
  for (const bodyStyle of allBodies) {
    const svg = buildQrSvg('https://minhaloja.com.br', { ...baseDesign, bodyStyle }, 400);
    assert.ok(svg.svgMarkup.startsWith('<svg') && svg.svgMarkup.endsWith('</svg>'), `Falha no estilo ${bodyStyle}`);
  }

  const allEyeFrames: QrEyeFrameStyle[] = ['square', 'rounded', 'circle', 'leaf', 'cushion', 'inset'];
  const allEyeBalls: QrEyeBallStyle[] = ['square', 'rounded', 'circle', 'diamond', 'leaf', 'star'];
  for (let i = 0; i < allEyeFrames.length; i++) {
    const svg = buildQrSvg(
      'https://minhaloja.com.br',
      {
        ...baseDesign,
        eyeFrameStyle: allEyeFrames[i],
        eyeBallStyle: allEyeBalls[i],
        gradientType: i % 2 === 0 ? 'linear' : 'radial',
        applyGradientToEyes: i % 2 === 0,
      },
      400
    );
    assert.ok(svg.svgMarkup.includes('<defs>'), 'Gradiente deve gerar <defs> no SVG');
  }

  const allBorders: QrBorderPreset[] = [
    'none',
    'square',
    'slightly_rounded',
    'rounded',
    'full_rounded',
    'capsule',
    'soft_shadow',
    'brand_color',
  ];
  for (const preset of allBorders) {
    const withPreset = applyBorderPresetToDesign(baseDesign, preset, '#1D4ED8');
    const svg = buildQrSvg('https://minhaloja.com.br', { ...withPreset, labelEnabled: true, labelText: 'Escaneie' }, 400);
    assert.ok(svg.svgMarkup.includes('Escaneie'), `Label CTA deve aparecer no preset ${preset}`);
  }

  const withLogoSvg = buildQrSvg(
    'https://minhaloja.com.br',
    {
      ...baseDesign,
      errorCorrectionLevel: 'L',
      logoUrl: 'data:image/png;base64,iVBORw0KGgo=',
      logoSource: 'upload',
    },
    400
  );
  assert.equal(withLogoSvg.effectiveEcc, 'H', 'buildQrSvg deve elevar ECC automaticamente para H com logo');

  // 8. Todos os 13 templates prontos de negócio
  assert.equal(QR_BUSINESS_TEMPLATES.length, 13, 'Devem existir exatamente 13 templates de negócio');
  for (const tpl of QR_BUSINESS_TEMPLATES) {
    const built = tpl.build({
      storeName: 'Loja Demo',
      storeSlug: 'loja-demo',
      primaryColor: '#1D4ED8',
      secondaryColor: '#0F172A',
      logoUrl: '',
      whatsapp: '11999998888',
      instagramUrl: 'https://instagram.com/lojademo',
      facebookUrl: '',
      email: 'oi@lojademo.com',
      address: 'Rua 1',
      city: 'SAO PAULO',
      pixKey: 'oi@lojademo.com',
      pixType: 'email',
      firstProductId: 'p1',
      firstProductName: 'Produto 1',
      firstCategoryName: 'Destaques',
      firstActiveCouponId: 'c1',
      firstActiveCouponCode: 'BEMVINDO10',
    });
    assert.ok(built.name.length > 0, `Template ${tpl.id} deve gerar nome`);
  }

  // 9. Matriz RBAC dos 5 papéis
  const ownerCaps = getQrRoleCapabilities(null, 'store_owner');
  assert.equal(ownerCaps.canDelete, true);
  assert.equal(ownerCaps.allowedReadTypes, 'all');

  const adminCaps = getQrRoleCapabilities(null, 'store_admin');
  assert.equal(adminCaps.canCreate && adminCaps.canEdit && adminCaps.canDelete, true);

  const managerCaps = getQrRoleCapabilities(null, 'manager');
  assert.equal(managerCaps.canCreate && managerCaps.canEdit && managerCaps.canDuplicate, true);
  assert.equal(managerCaps.canDelete, false, 'Gerente NÃO pode excluir QR Codes');

  const attendantCaps = getQrRoleCapabilities(null, 'attendant');
  assert.equal(attendantCaps.canView && attendantCaps.canDownload, true);
  assert.equal(attendantCaps.canCreate || attendantCaps.canEdit || attendantCaps.canDelete, false);

  const cashierCaps = getQrRoleCapabilities(null, 'cashier');
  assert.equal(cashierCaps.canView && cashierCaps.canDownload, true);
  assert.equal(cashierCaps.canCreate || cashierCaps.canEdit || cashierCaps.canDelete, false);
  assert.deepEqual(cashierCaps.allowedReadTypes, ['pix', 'product', 'tracking']);

  // 10. Proteção contra URLs perigosas e teste HTTP Express (/api/stores/:id/qrcodes e /api/public/qrcodes/:shortCode)
  assert.equal(isSafeHttpUrl('https://loja.com.br/produto/1'), true);
  assert.equal(isSafeHttpUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpUrl('data:text/html,<script>alert(1)</script>'), false);

  let scanIncrements = 0;
  const makeResult = <T,>(rows: T[]) => ({
    rows,
    rowCount: rows.length,
    command: 'SELECT',
    oid: 0,
    fields: [],
  });

  const mockDb: SqlQueryable = {
    async query(sql: string, params?: unknown[]) {
      if (sql.includes('FROM public.store_qr_codes q')) {
        const code = String(params?.[0] || '');
        if (code === 'ativo123') {
          return makeResult([
            {
              id: 'qr-1',
              short_code: 'ativo123',
              name: 'Cardápio Mesa 1',
              qr_type: 'site',
              is_active: true,
              target_url: 'https://minhaloja.com.br',
              store_name: 'Loja Demo',
              store_slug: 'loja-demo',
              store_status: 'active',
            },
          ]) as never;
        }
        if (code === 'pausado9') {
          return makeResult([
            {
              id: 'qr-2',
              short_code: 'pausado9',
              name: 'Campanha Pausada',
              qr_type: 'site',
              is_active: false,
              target_url: 'https://minhaloja.com.br',
              store_name: 'Loja Demo',
              store_slug: 'loja-demo',
              store_status: 'active',
            },
          ]) as never;
        }
        return makeResult([]) as never;
      }
      if (sql.includes('SET scan_count = scan_count + 1')) {
        scanIncrements += 1;
        return makeResult([]) as never;
      }
      return makeResult([]) as never;
    },
  };

  const { app } = createApiApp({ db: mockDb });
  const server = http.createServer(app);
  await new Promise<void>((resolve) => server.listen(0, '127.0.0.1', resolve));
  const { port } = server.address() as AddressInfo;
  const baseUrl = `http://127.0.0.1:${port}`;

  try {
    // Sem token -> 401
    const unauthRes = await fetch(`${baseUrl}/api/stores/store-1/qrcodes`);
    assert.equal(unauthRes.status, 401, 'Endpoint protegido de QR Codes deve exigir autenticação');

    // QR dinâmico ativo -> 200 e incrementa scan_count
    const publicOk = await fetch(`${baseUrl}/api/public/qrcodes/ativo123`);
    assert.equal(publicOk.status, 200);
    const okJson = (await publicOk.json()) as { ok: boolean; data: { targetUrl: string } };
    assert.equal(okJson.ok, true);
    assert.equal(okJson.data.targetUrl, 'https://minhaloja.com.br');
    assert.equal(scanIncrements, 1, 'Leitura pública deve incrementar scan_count');

    // QR dinâmico pausado -> 410
    const publicPaused = await fetch(`${baseUrl}/api/public/qrcodes/pausado9`);
    assert.equal(publicPaused.status, 410, 'QR Code pausado deve retornar 410 Gone');

    // QR inexistente -> 404
    const publicMissing = await fetch(`${baseUrl}/api/public/qrcodes/naoexiste`);
    assert.equal(publicMissing.status, 404, 'QR Code inexistente deve retornar 404');
  } finally {
    await new Promise<void>((resolve) => server.close(() => resolve()));
  }

  // 11. Verificação estática da Migration 0013 + Rollback
  const migrationPath = path.resolve(process.cwd(), 'supabase/migrations/0013_store_qr_codes.sql');
  const rollbackPath = path.resolve(process.cwd(), 'supabase/rollbacks/0013_store_qr_codes.down.sql');
  assert.equal(fs.existsSync(migrationPath), true, 'Migration 0013 deve existir');
  assert.equal(fs.existsSync(rollbackPath), true, 'Rollback 0013 deve existir');
  const sqlText = fs.readFileSync(migrationPath, 'utf8');
  assert.ok(sqlText.includes('ENABLE ROW LEVEL SECURITY'));
  assert.ok(sqlText.includes('FORCE ROW LEVEL SECURITY'));
  assert.ok(sqlText.includes('REVOKE ALL ON public.store_qr_codes FROM anon'));
  assert.ok(sqlText.includes("qr_type IN ('pix', 'product', 'tracking')"));
  assert.ok(sqlText.includes('prevent_qr_code_store_id_change'));

  console.log('✔ Todos os testes da área "QR Codes da Loja" passaram com sucesso!');
}

runTests().catch((err) => {
  console.error('✖ Falha na suíte de testes de QR Codes:', err);
  process.exit(1);
});
