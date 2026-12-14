-- Replace placeholder seed types with the real Lisnave work-authorization types.
delete from public.types
where lower(name) in ('manutenção', 'inspeção', 'reparação', 'limpeza', 'outro')
  and not exists (select 1 from public.tasks where tasks.type_id = types.id);

insert into public.types (name, color) values
  ('Autorização de trabalhos a fogo', '#dc2626'),
  ('Aprovação de andaime', '#ea580c'),
  ('Consignação', '#2563eb'),
  ('Desconsignação', '#7c3aed'),
  ('Pesquisa de gases', '#16a34a'),
  ('Outros', '#64748b')
on conflict (lower(name)) do nothing;
