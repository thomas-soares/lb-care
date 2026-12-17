create extension if not exists pgcrypto;

create table public.caregivers (
  id uuid primary key references auth.users (id) on delete cascade,
  full_name text not null default '',
  created_at timestamptz not null default now()
);

create table public.patients (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  birth_date date,
  is_melhor_em_casa boolean not null default false,
  melhor_em_casa_start_date date,
  melhor_em_casa_notes text not null default '',
  notes text not null default '',
  daily_water_goal_ml integer check (daily_water_goal_ml is null or daily_water_goal_ml > 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table public.caregiver_patients (
  id uuid primary key default gen_random_uuid(),
  caregiver_id uuid not null references public.caregivers (id) on delete cascade,
  patient_id uuid not null references public.patients (id) on delete cascade,
  role text not null default 'owner' check (role in ('owner', 'caregiver')),
  active boolean not null default true,
  created_at timestamptz not null default now(),
  unique (caregiver_id, patient_id)
);

create table public.medications (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  name text not null,
  dosage text not null default '',
  unit text not null default '',
  prescribing_doctor text not null default '',
  instructions text not null default '',
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, patient_id)
);

create table public.care_schedules (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  category text not null check (category in ('medication', 'enteral_diet', 'water', 'diaper', 'dressing')),
  medication_id uuid references public.medications (id) on delete set null,
  title text not null,
  target_volume_ml integer check (target_volume_ml is null or target_volume_ml > 0),
  shift text not null check (shift in ('M', 'T', 'N', 'Md')),
  target_time time,
  active boolean not null default true,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (id, patient_id),
  foreign key (medication_id, patient_id) references public.medications (id, patient_id)
);

create table public.care_logs (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  schedule_id uuid references public.care_schedules (id) on delete set null,
  category text not null check (category in ('medication', 'enteral_diet', 'water', 'diaper', 'dressing')),
  medication_id uuid references public.medications (id) on delete set null,
  shift text not null check (shift in ('M', 'T', 'N', 'Md')),
  performed_at timestamptz not null,
  performed_by_id uuid references public.caregivers (id) on delete set null,
  performed_by_name text not null,
  status text not null default 'done' check (status in ('done', 'delayed', 'skipped', 'refused')),
  notes text not null default '',
  volume_ml integer check (volume_ml is null or volume_ml >= 0),
  infusion_type text check (infusion_type is null or infusion_type in ('bolus', 'gravity', 'pump')),
  flush_water_ml integer check (flush_water_ml is null or flush_water_ml >= 0),
  diaper_type text check (diaper_type is null or diaper_type in ('urine', 'bowel', 'both', 'clean')),
  aspect text not null default '',
  location text not null default '',
  dressing_type text not null default '',
  wound_aspect text not null default '',
  created_at timestamptz not null default now(),
  foreign key (schedule_id, patient_id) references public.care_schedules (id, patient_id),
  foreign key (medication_id, patient_id) references public.medications (id, patient_id)
);

create table public.daily_observations (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  date date not null,
  shift text check (shift is null or shift in ('M', 'T', 'N', 'Md')),
  mood text not null default '',
  lucidity text not null default '',
  notes text not null default '',
  recorded_by_id uuid references public.caregivers (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.inventory_items (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  item_type text not null check (item_type in ('medication', 'diaper')),
  medication_id uuid references public.medications (id) on delete set null,
  name text not null,
  unit text not null,
  current_quantity numeric(12, 2) not null default 0 check (current_quantity >= 0),
  min_alert_quantity numeric(12, 2) not null default 0 check (min_alert_quantity >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  foreign key (medication_id, patient_id) references public.medications (id, patient_id)
);

create table public.inventory_movements (
  id uuid primary key default gen_random_uuid(),
  inventory_item_id uuid not null references public.inventory_items (id) on delete cascade,
  movement_type text not null check (movement_type in ('in', 'out', 'adjustment')),
  quantity numeric(12, 2) not null check (quantity > 0),
  source text not null check (source in ('purchased', 'sus_pickup', 'care_log_usage', 'manual')),
  occurred_at timestamptz not null default now(),
  notes text not null default '',
  recorded_by_id uuid references public.caregivers (id) on delete set null,
  created_at timestamptz not null default now()
);

create table public.clinical_events (
  id uuid primary key default gen_random_uuid(),
  patient_id uuid not null references public.patients (id) on delete cascade,
  event_type text not null check (event_type in ('home_visit', 'consultation', 'exam')),
  program_tag text,
  title text not null,
  professional_name text not null default '',
  specialty text not null default '',
  location text not null default '',
  occurred_at timestamptz not null,
  status text not null default 'completed' check (status in ('scheduled', 'completed', 'canceled')),
  summary_notes text not null default '',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index caregiver_patients_patient_active_idx on public.caregiver_patients (patient_id, active);
create index medications_patient_active_idx on public.medications (patient_id, active);
create index care_schedules_patient_active_idx on public.care_schedules (patient_id, active, shift);
create index care_logs_patient_performed_idx on public.care_logs (patient_id, performed_at desc);
create index daily_observations_patient_date_idx on public.daily_observations (patient_id, date desc);
create index inventory_items_patient_idx on public.inventory_items (patient_id, name);
create index inventory_movements_item_occurred_idx on public.inventory_movements (inventory_item_id, occurred_at desc);
create index clinical_events_patient_occurred_idx on public.clinical_events (patient_id, occurred_at desc);

create or replace function public.is_caregiver_for_patient(target_patient_id uuid)
returns boolean
language sql
stable
security definer
set search_path = public
as $$
  select exists (
    select 1
    from public.caregiver_patients
    where patient_id = target_patient_id
      and caregiver_id = auth.uid()
      and active = true
  );
$$;

create or replace function public.create_patient_for_current_caregiver(
  patient_name text,
  patient_birth_date date default null,
  patient_is_melhor_em_casa boolean default false,
  patient_melhor_em_casa_start_date date default null,
  patient_melhor_em_casa_notes text default '',
  patient_daily_water_goal_ml integer default null,
  patient_notes text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  current_caregiver_id uuid := auth.uid();
  new_patient_id uuid;
begin
  if current_caregiver_id is null then
    raise exception 'Authentication is required.';
  end if;

  insert into public.caregivers (id, full_name)
  values (current_caregiver_id, coalesce(auth.jwt() -> 'user_metadata' ->> 'full_name', ''))
  on conflict (id) do nothing;

  insert into public.patients (
    name,
    birth_date,
    is_melhor_em_casa,
    melhor_em_casa_start_date,
    melhor_em_casa_notes,
    daily_water_goal_ml,
    notes
  )
  values (
    patient_name,
    patient_birth_date,
    patient_is_melhor_em_casa,
    patient_melhor_em_casa_start_date,
    coalesce(patient_melhor_em_casa_notes, ''),
    patient_daily_water_goal_ml,
    coalesce(patient_notes, '')
  )
  returning id into new_patient_id;

  insert into public.caregiver_patients (caregiver_id, patient_id, role)
  values (current_caregiver_id, new_patient_id, 'owner');

  return new_patient_id;
end;
$$;

grant execute on function public.create_patient_for_current_caregiver(text, date, boolean, date, text, integer, text) to authenticated;

create or replace function public.create_inventory_item(
  p_patient_id uuid,
  p_item_type text,
  p_medication_id uuid,
  p_name text,
  p_unit text,
  p_initial_quantity numeric,
  p_min_alert_quantity numeric,
  p_source text
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  new_item_id uuid;
begin
  if not public.is_caregiver_for_patient(p_patient_id) then
    raise exception 'Patient access is required.';
  end if;
  if p_initial_quantity < 0 or p_min_alert_quantity < 0 then
    raise exception 'Inventory quantities cannot be negative.';
  end if;

  insert into public.inventory_items (
    patient_id,
    item_type,
    medication_id,
    name,
    unit,
    current_quantity,
    min_alert_quantity
  )
  values (
    p_patient_id,
    p_item_type,
    p_medication_id,
    p_name,
    p_unit,
    p_initial_quantity,
    p_min_alert_quantity
  )
  returning id into new_item_id;

  if p_initial_quantity > 0 then
    insert into public.inventory_movements (
      inventory_item_id,
      movement_type,
      quantity,
      source,
      recorded_by_id
    )
    values (new_item_id, 'in', p_initial_quantity, p_source, auth.uid());
  end if;

  return new_item_id;
end;
$$;

create or replace function public.record_inventory_movement(
  p_inventory_item_id uuid,
  p_movement_type text,
  p_quantity numeric,
  p_source text,
  p_notes text default ''
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  item_row public.inventory_items%rowtype;
  new_movement_id uuid;
  next_quantity numeric(12, 2);
begin
  if p_quantity <= 0 then
    raise exception 'Movement quantity must be greater than zero.';
  end if;

  select * into item_row
  from public.inventory_items
  where id = p_inventory_item_id
  for update;

  if not found or not public.is_caregiver_for_patient(item_row.patient_id) then
    raise exception 'Inventory access is required.';
  end if;

  next_quantity := case
    when p_movement_type = 'in' then item_row.current_quantity + p_quantity
    when p_movement_type = 'out' then item_row.current_quantity - p_quantity
    when p_movement_type = 'adjustment' then p_quantity
    else null
  end;

  if next_quantity is null then
    raise exception 'Invalid inventory movement type.';
  end if;
  if next_quantity < 0 then
    raise exception 'Movement would make inventory negative.';
  end if;

  update public.inventory_items
  set current_quantity = next_quantity, updated_at = now()
  where id = p_inventory_item_id;

  insert into public.inventory_movements (
    inventory_item_id,
    movement_type,
    quantity,
    source,
    notes,
    recorded_by_id
  )
  values (p_inventory_item_id, p_movement_type, p_quantity, p_source, coalesce(p_notes, ''), auth.uid())
  returning id into new_movement_id;

  return new_movement_id;
end;
$$;

grant execute on function public.create_inventory_item(uuid, text, uuid, text, text, numeric, numeric, text) to authenticated;
grant execute on function public.record_inventory_movement(uuid, text, numeric, text, text) to authenticated;

create or replace function public.record_care_log(
  p_log jsonb,
  p_inventory_item_id uuid default null,
  p_consumed_quantity numeric default null
)
returns uuid
language plpgsql
security definer
set search_path = public
as $$
declare
  target_patient_id uuid := (p_log ->> 'patient_id')::uuid;
  target_category text := p_log ->> 'category';
  target_medication_id uuid := nullif(p_log ->> 'medication_id', '')::uuid;
  inventory_row public.inventory_items%rowtype;
  new_log_id uuid;
begin
  if not public.is_caregiver_for_patient(target_patient_id) then
    raise exception 'Patient access is required.';
  end if;

  if (p_inventory_item_id is null) <> (p_consumed_quantity is null) then
    raise exception 'Inventory item and quantity must be provided together.';
  end if;

  if p_inventory_item_id is not null then
    if p_consumed_quantity <= 0 then
      raise exception 'Consumed quantity must be greater than zero.';
    end if;

    select * into inventory_row
    from public.inventory_items
    where id = p_inventory_item_id
      and patient_id = target_patient_id
    for update;

    if not found then
      raise exception 'Inventory item does not belong to this patient.';
    end if;
    if target_category = 'medication' and inventory_row.item_type <> 'medication' then
      raise exception 'A medication care log requires medication inventory.';
    end if;
    if target_category = 'diaper' and inventory_row.item_type <> 'diaper' then
      raise exception 'A diaper care log requires diaper inventory.';
    end if;
    if target_category not in ('medication', 'diaper') then
      raise exception 'This care category cannot consume inventory.';
    end if;
    if target_medication_id is not null and inventory_row.medication_id is distinct from target_medication_id then
      raise exception 'Inventory item does not match the selected medication.';
    end if;
    if inventory_row.current_quantity < p_consumed_quantity then
      raise exception 'Insufficient inventory.';
    end if;
  end if;

  insert into public.care_logs (
    patient_id,
    schedule_id,
    category,
    medication_id,
    shift,
    performed_at,
    performed_by_id,
    performed_by_name,
    status,
    notes,
    volume_ml,
    infusion_type,
    flush_water_ml,
    diaper_type,
    aspect,
    location,
    dressing_type,
    wound_aspect
  )
  values (
    target_patient_id,
    nullif(p_log ->> 'schedule_id', '')::uuid,
    target_category,
    target_medication_id,
    p_log ->> 'shift',
    (p_log ->> 'performed_at')::timestamptz,
    auth.uid(),
    p_log ->> 'performed_by_name',
    coalesce(p_log ->> 'status', 'done'),
    coalesce(p_log ->> 'notes', ''),
    nullif(p_log ->> 'volume_ml', '')::integer,
    nullif(p_log ->> 'infusion_type', ''),
    nullif(p_log ->> 'flush_water_ml', '')::integer,
    nullif(p_log ->> 'diaper_type', ''),
    coalesce(p_log ->> 'aspect', ''),
    coalesce(p_log ->> 'location', ''),
    coalesce(p_log ->> 'dressing_type', ''),
    coalesce(p_log ->> 'wound_aspect', '')
  )
  returning id into new_log_id;

  if p_inventory_item_id is not null then
    update public.inventory_items
    set current_quantity = current_quantity - p_consumed_quantity,
        updated_at = now()
    where id = p_inventory_item_id;

    insert into public.inventory_movements (
      inventory_item_id,
      movement_type,
      quantity,
      source,
      notes,
      recorded_by_id
    )
    values (
      p_inventory_item_id,
      'out',
      p_consumed_quantity,
      'care_log_usage',
      'Consumo registrado na rotina diária.',
      auth.uid()
    );
  end if;

  return new_log_id;
end;
$$;

grant execute on function public.record_care_log(jsonb, uuid, numeric) to authenticated;

create or replace function public.handle_new_caregiver()
returns trigger
language plpgsql
security definer
set search_path = public
as $$
begin
  insert into public.caregivers (id, full_name)
  values (new.id, coalesce(new.raw_user_meta_data ->> 'full_name', ''))
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute procedure public.handle_new_caregiver();

alter table public.caregivers enable row level security;
alter table public.patients enable row level security;
alter table public.caregiver_patients enable row level security;
alter table public.medications enable row level security;
alter table public.care_schedules enable row level security;
alter table public.care_logs enable row level security;
alter table public.daily_observations enable row level security;
alter table public.inventory_items enable row level security;
alter table public.inventory_movements enable row level security;
alter table public.clinical_events enable row level security;

create policy "Caregivers can read their own profile" on public.caregivers
  for select to authenticated using (id = auth.uid());
create policy "Caregivers can update their own profile" on public.caregivers
  for update to authenticated using (id = auth.uid()) with check (id = auth.uid());

create policy "Caregivers can read linked patients" on public.patients
  for select to authenticated using (public.is_caregiver_for_patient(id));
create policy "Caregivers can update linked patients" on public.patients
  for update to authenticated using (public.is_caregiver_for_patient(id)) with check (public.is_caregiver_for_patient(id));

create policy "Caregivers can read their patient links" on public.caregiver_patients
  for select to authenticated using (caregiver_id = auth.uid());

create policy "Caregivers can manage linked medications" on public.medications
  for all to authenticated using (public.is_caregiver_for_patient(patient_id))
  with check (public.is_caregiver_for_patient(patient_id));
create policy "Caregivers can manage linked schedules" on public.care_schedules
  for all to authenticated using (public.is_caregiver_for_patient(patient_id))
  with check (public.is_caregiver_for_patient(patient_id));
create policy "Caregivers can read linked care logs" on public.care_logs
  for select to authenticated using (public.is_caregiver_for_patient(patient_id));
create policy "Caregivers can manage linked observations" on public.daily_observations
  for all to authenticated using (public.is_caregiver_for_patient(patient_id))
  with check (public.is_caregiver_for_patient(patient_id));
create policy "Caregivers can read linked inventory" on public.inventory_items
  for select to authenticated using (public.is_caregiver_for_patient(patient_id));
create policy "Caregivers can manage linked clinical events" on public.clinical_events
  for all to authenticated using (public.is_caregiver_for_patient(patient_id))
  with check (public.is_caregiver_for_patient(patient_id));

create policy "Caregivers can read linked inventory movements" on public.inventory_movements
  for select to authenticated
  using (
    exists (
      select 1 from public.inventory_items
      where inventory_items.id = inventory_movements.inventory_item_id
        and public.is_caregiver_for_patient(inventory_items.patient_id)
    )
  );
