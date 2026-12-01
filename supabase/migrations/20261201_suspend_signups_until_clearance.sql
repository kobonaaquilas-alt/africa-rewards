-- AfriReach: suspend new account creation pending data-protection clearance.
ALTER TABLE public.platform_settings
  ADD COLUMN IF NOT EXISTS signups_enabled boolean NOT NULL DEFAULT false;

CREATE OR REPLACE FUNCTION private.handle_new_user()
RETURNS trigger
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path TO ''
AS $function$
DECLARE chosen_name text; chosen_type text; requested_type text;
BEGIN
  IF NOT coalesce((SELECT signups_enabled FROM public.platform_settings WHERE id=true),false) THEN
    RAISE EXCEPTION 'AfriReach registrations are temporarily closed pending compliance clearance';
  END IF;
  IF new.raw_user_meta_data ->> 'legal_acceptance' IS DISTINCT FROM 'true' THEN
    RAISE EXCEPTION 'You must accept AfriReach terms and privacy policy before creating an account';
  END IF;
  IF new.raw_user_meta_data ->> 'age_confirmation' IS DISTINCT FROM 'true' THEN
    RAISE EXCEPTION 'AfriReach accounts are restricted to adults aged 18 or older';
  END IF;
  chosen_name := left(coalesce(nullif(btrim(new.raw_user_meta_data ->> 'display_name'), ''), split_part(coalesce(new.email, 'membre'), '@', 1)), 90);
  IF char_length(chosen_name) < 2 THEN chosen_name := 'Membre'; END IF;
  requested_type := CASE WHEN new.raw_user_meta_data ->> 'account_type' IN ('creator','advertiser') THEN new.raw_user_meta_data ->> 'account_type' ELSE 'participant' END;
  chosen_type := CASE WHEN requested_type='creator' THEN 'creator' ELSE 'participant' END;
  INSERT INTO public.profiles (id,display_name,country,account_type,requested_account_type,terms_accepted_at,privacy_accepted_at,terms_version,privacy_version,age_confirmed_at)
  VALUES (new.id,chosen_name,coalesce(nullif(btrim(new.raw_user_meta_data ->> 'country'), ''),'Togo'),chosen_type,requested_type,now(),now(),'2026-12-01','2026-12-01',now());
  RETURN new;
END;
$function$;
