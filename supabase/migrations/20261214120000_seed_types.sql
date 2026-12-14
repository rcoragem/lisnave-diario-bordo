-- Default types so the entry form isn't empty on first use (TYPE-01).
insert into public.types (name, color) values
  ('Manutenção', '#2563eb'),
  ('Inspeção', '#16a34a'),
  ('Reparação', '#ea580c'),
  ('Limpeza', '#0891b2'),
  ('Outro', '#64748b')
on conflict (lower(name)) do nothing;
