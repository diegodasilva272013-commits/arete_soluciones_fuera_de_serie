-- Invitation redemption is private and atomic across all app instances.
CREATE TABLE IF NOT EXISTS public.autocredito_demo_redemptions (
  invitation_sha256 text PRIMARY KEY CHECK (invitation_sha256 ~ '^[a-f0-9]{64}$'),
  redeemed_at timestamptz NOT NULL DEFAULT now()
);
ALTER TABLE public.autocredito_demo_redemptions ENABLE ROW LEVEL SECURITY;
REVOKE ALL ON TABLE public.autocredito_demo_redemptions FROM PUBLIC, anon, authenticated;
GRANT INSERT ON TABLE public.autocredito_demo_redemptions TO service_role;
