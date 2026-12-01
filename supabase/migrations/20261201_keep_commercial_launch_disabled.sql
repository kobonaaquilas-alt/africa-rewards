-- AfriReach: block commercial campaigns and service-fee collection until clearance.
ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS commercial_launch_enabled boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION private.set_campaign_service_fee()
RETURNS trigger
LANGUAGE plpgsql
SET search_path TO ''
AS $function$
BEGIN
  IF tg_op='INSERT' THEN
    new.status:='draft';
    new.service_fee:=greatest(100::numeric,ceil((new.participant_reward*new.participant_slots)*0.10));
    RETURN new;
  END IF;
  IF new.participant_reward IS DISTINCT FROM old.participant_reward OR new.participant_slots IS DISTINCT FROM old.participant_slots THEN
    IF old.status<>'draft' THEN RAISE EXCEPTION 'Campaign budget and reward are locked after draft'; END IF;
    new.service_fee:=greatest(100::numeric,ceil((new.participant_reward*new.participant_slots)*0.10));
  END IF;
  IF new.status IN ('pending_fee_payment','pending_review','active')
    AND NOT coalesce((SELECT commercial_launch_enabled FROM public.platform_settings WHERE id=true),false) THEN
    RAISE EXCEPTION 'Commercial launch is disabled until legal and security checks are completed';
  END IF;
  IF new.status='pending_review' AND old.status IS DISTINCT FROM 'pending_review'
    AND NOT EXISTS (SELECT 1 FROM public.platform_fee_payments fp WHERE fp.campaign_id=new.id AND fp.status='approved') THEN
    RAISE EXCEPTION 'An approved service-fee payment is required before review';
  END IF;
  IF new.status='active' AND old.status IS DISTINCT FROM 'active' THEN
    IF old.status NOT IN ('pending_review','paused')
      OR NOT EXISTS (SELECT 1 FROM public.platform_fee_payments fp WHERE fp.campaign_id=new.id AND fp.status='approved') THEN
      RAISE EXCEPTION 'Only a reviewed campaign with approved service fees can be activated';
    END IF;
  END IF;
  RETURN new;
END;
$function$;

DROP POLICY IF EXISTS "fee_payments_insert_owner" ON public.platform_fee_payments;
CREATE POLICY "fee_payments_insert_owner" ON public.platform_fee_payments
FOR INSERT TO authenticated
WITH CHECK (
  advertiser_id=(SELECT auth.uid()) AND status='submitted' AND proof_reference IS NOT NULL
  AND coalesce((SELECT commercial_launch_enabled FROM public.platform_settings WHERE id=true),false)
  AND EXISTS (SELECT 1 FROM public.campaigns c WHERE c.id=platform_fee_payments.campaign_id
    AND c.advertiser_id=(SELECT auth.uid()) AND c.status='pending_fee_payment'
    AND c.service_fee=platform_fee_payments.amount)
  AND NOT EXISTS (SELECT 1 FROM public.platform_fee_payments fp WHERE fp.campaign_id=platform_fee_payments.campaign_id
    AND fp.status IN ('submitted','approved'))
  AND EXISTS (SELECT 1 FROM storage.objects o WHERE o.bucket_id='afriareach-proofs'
    AND o.name=platform_fee_payments.proof_reference AND (storage.foldername(o.name))[1]='fees'
    AND (storage.foldername(o.name))[2]=platform_fee_payments.campaign_id::text
    AND (storage.foldername(o.name))[3]=(SELECT auth.uid())::text)
);
