-- Rollback da Migration 0013: QR Codes da Loja

DROP POLICY IF EXISTS store_qr_codes_delete_policy ON public.store_qr_codes;
DROP POLICY IF EXISTS store_qr_codes_update_policy ON public.store_qr_codes;
DROP POLICY IF EXISTS store_qr_codes_insert_policy ON public.store_qr_codes;
DROP POLICY IF EXISTS store_qr_codes_select_policy ON public.store_qr_codes;

DROP TRIGGER IF EXISTS trg_store_qr_codes_immutable_store_id ON public.store_qr_codes;
DROP FUNCTION IF EXISTS public.prevent_qr_code_store_id_change();

DROP TABLE IF EXISTS public.store_qr_codes;

DELETE FROM public.system_metadata WHERE key = 'store_qr_codes';
