-- Optional columns for redemption tracking on loyalty_ledger.
-- Run in the project SQL editor if these fields are missing.

alter table public.loyalty_ledger
  add column if not exists points_redeemed integer not null default 0;

alter table public.loyalty_ledger
  add column if not exists discount_amount numeric(12, 2) not null default 0;
