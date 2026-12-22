-- Etapa 2: empresas, lojas, usuários e permissões.
-- Leitura: direto nas tabelas, filtrada pela RLS.
-- Escrita: só pelas funções deste arquivo, que conferem quem está pedindo.

create schema privado;
revoke all on schema privado from public, anon;
grant usage on schema privado to authenticated, service_role;

create type public.perfil_usuario as enum ('administrador', 'gestor', 'vendedor');

create table public.empresas (
  id uuid primary key default gen_random_uuid(),
  nome text not null check (length(btrim(nome)) between 2 and 80),
  fuso text not null default 'America/Fortaleza',
  criado_em timestamptz not null default now()
);
create unique index empresas_nome_unico on public.empresas (lower(btrim(nome)));

create table public.perfis_usuario (
  id uuid primary key references auth.users (id),
  empresa_id uuid references public.empresas (id),
  nome text not null check (length(btrim(nome)) between 2 and 80),
  email text not null check (email = lower(email)),
  perfil public.perfil_usuario not null,
  cargo text not null default '' check (length(cargo) <= 60),
  todas_lojas boolean not null default false,
  ativo boolean not null default true,
  ultimo_acesso timestamptz,
  criado_por uuid references public.perfis_usuario (id),
  criado_em timestamptz not null default now(),
  unique (id, empresa_id),
  -- Só o administrador fica fora de uma empresa.
  check ((perfil = 'administrador') = (empresa_id is null)),
  check (perfil = 'gestor' or not todas_lojas)
);
create unique index perfis_usuario_email_unico on public.perfis_usuario (email);
create index perfis_usuario_empresa on public.perfis_usuario (empresa_id);
create index perfis_usuario_criado_por on public.perfis_usuario (criado_por);

create table public.lojas (
  id uuid primary key default gen_random_uuid(),
  empresa_id uuid not null references public.empresas (id),
  nome text not null check (length(btrim(nome)) between 2 and 60),
  criado_em timestamptz not null default now(),
  unique (id, empresa_id)
);
create unique index lojas_nome_unico on public.lojas (empresa_id, lower(btrim(nome)));

-- As chaves compostas impedem ligar uma pessoa à loja de outra empresa.
create table public.gestor_lojas (
  gestor_id uuid not null,
  loja_id uuid not null,
  empresa_id uuid not null,
  criado_em timestamptz not null default now(),
  primary key (gestor_id, loja_id),
  foreign key (gestor_id, empresa_id) references public.perfis_usuario (id, empresa_id),
  foreign key (loja_id, empresa_id) references public.lojas (id, empresa_id)
);
create index gestor_lojas_loja on public.gestor_lojas (loja_id, empresa_id);
create index gestor_lojas_gestor on public.gestor_lojas (gestor_id, empresa_id);

create table public.loja_vendedores (
  id uuid primary key default gen_random_uuid(),
  loja_id uuid not null,
  vendedor_id uuid not null,
  empresa_id uuid not null,
  inicio timestamptz not null default now(),
  fim timestamptz,
  check (fim is null or fim >= inicio),
  foreign key (vendedor_id, empresa_id) references public.perfis_usuario (id, empresa_id),
  foreign key (loja_id, empresa_id) references public.lojas (id, empresa_id)
);
-- Um vendedor responsável por vez em cada loja.
create unique index loja_vendedores_um_ativo on public.loja_vendedores (loja_id) where fim is null;
create index loja_vendedores_loja on public.loja_vendedores (loja_id, empresa_id, inicio);
create index loja_vendedores_vendedor on public.loja_vendedores (vendedor_id, empresa_id);

create table public.auditoria (
  id bigint generated always as identity primary key,
  empresa_id uuid references public.empresas (id),
  ator_id uuid references public.perfis_usuario (id),
  acao text not null,
  alvo_id uuid,
  detalhes jsonb not null default '{}',
  criado_em timestamptz not null default now()
);
create index auditoria_empresa on public.auditoria (empresa_id, criado_em desc);
create index auditoria_ator on public.auditoria (ator_id);

-- ---------------------------------------------------------------- Quem vê o quê

create function privado.e_administrador(p_usuario uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (select 1 from public.perfis_usuario where id = p_usuario and ativo and perfil = 'administrador')
$$;

create function privado.lojas_de(p_usuario uuid) returns setof uuid
language sql stable security definer set search_path = '' as $$
  select l.id
  from public.perfis_usuario p
  join public.lojas l on p.perfil = 'administrador' or l.empresa_id = p.empresa_id
  where p.id = p_usuario and p.ativo and (
    p.perfil = 'administrador'
    or (p.perfil = 'gestor' and (p.todas_lojas or exists (
      select 1 from public.gestor_lojas g where g.gestor_id = p.id and g.loja_id = l.id)))
    or (p.perfil = 'vendedor' and exists (
      select 1 from public.loja_vendedores v where v.vendedor_id = p.id and v.loja_id = l.id and v.fim is null))
  )
$$;

create function privado.empresa_de(p_usuario uuid) returns uuid
language sql stable security definer set search_path = '' as $$
  select empresa_id from public.perfis_usuario where id = p_usuario and ativo
$$;

create function privado.ve_usuario(p_ator uuid, p_alvo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select exists (
    select 1
    from public.perfis_usuario a
    join public.perfis_usuario u on u.id = p_alvo
    where a.id = p_ator and a.ativo and (
      a.perfil = 'administrador'
      or a.id = u.id
      or (a.perfil = 'gestor' and u.empresa_id = a.empresa_id and (
        a.todas_lojas
        or (u.perfil = 'vendedor' and (u.criado_por = a.id or exists (
          select 1 from public.loja_vendedores v
          where v.vendedor_id = u.id and v.fim is null and v.loja_id in (select privado.lojas_de(a.id)))))
      ))
    )
  )
$$;

-- Ninguém gerencia a si mesmo. O gestor só gerencia vendedores que não atuam fora das lojas dele.
create function privado.pode_gerir_usuario(p_ator uuid, p_alvo uuid) returns boolean
language sql stable security definer set search_path = '' as $$
  select p_ator is distinct from p_alvo and privado.ve_usuario(p_ator, p_alvo) and exists (
    select 1
    from public.perfis_usuario a
    join public.perfis_usuario u on u.id = p_alvo
    where a.id = p_ator and (
      a.perfil = 'administrador'
      or (a.perfil = 'gestor' and u.perfil = 'vendedor' and not exists (
        select 1 from public.loja_vendedores v
        where v.vendedor_id = u.id and v.fim is null and v.loja_id not in (select privado.lojas_de(a.id))))
    )
  )
$$;

alter table public.empresas enable row level security;
alter table public.perfis_usuario enable row level security;
alter table public.lojas enable row level security;
alter table public.gestor_lojas enable row level security;
alter table public.loja_vendedores enable row level security;
alter table public.auditoria enable row level security;

create policy empresas_ler on public.empresas for select to authenticated
  using ((select privado.e_administrador((select auth.uid()))) or id = (select privado.empresa_de((select auth.uid()))));
-- A pessoa desativada ainda lê a própria linha, para o site explicar por que o acesso acabou.
create policy perfis_ler on public.perfis_usuario for select to authenticated
  using (id = (select auth.uid()) or privado.ve_usuario((select auth.uid()), id));
create policy lojas_ler on public.lojas for select to authenticated
  using (id in (select privado.lojas_de((select auth.uid()))));
create policy gestor_lojas_ler on public.gestor_lojas for select to authenticated
  using (loja_id in (select privado.lojas_de((select auth.uid()))) and privado.ve_usuario((select auth.uid()), gestor_id));
create policy loja_vendedores_ler on public.loja_vendedores for select to authenticated
  using (loja_id in (select privado.lojas_de((select auth.uid()))) and privado.ve_usuario((select auth.uid()), vendedor_id));
create policy auditoria_ler on public.auditoria for select to authenticated
  using ((select privado.e_administrador((select auth.uid()))));

revoke all on public.empresas, public.perfis_usuario, public.lojas, public.gestor_lojas, public.loja_vendedores, public.auditoria
  from public, anon, authenticated;
grant select on public.empresas, public.perfis_usuario, public.lojas, public.gestor_lojas, public.loja_vendedores, public.auditoria
  to authenticated;

-- ---------------------------------------------------------------- Regras de escrita

create function privado.negar(p_mensagem text) returns void
language plpgsql set search_path = '' as $$
begin
  raise exception '%', p_mensagem using errcode = '42501';
end $$;

create function privado.recusar(p_mensagem text) returns void
language plpgsql set search_path = '' as $$
begin
  raise exception '%', p_mensagem using errcode = '22023';
end $$;

create function privado.ator(p_ator uuid) returns public.perfis_usuario
language plpgsql stable security definer set search_path = '' as $$
declare v public.perfis_usuario;
begin
  select * into v from public.perfis_usuario where id = p_ator and ativo;
  if not found then perform privado.negar('Seu acesso não está ativo.'); end if;
  return v;
end $$;

create function privado.validar_usuario(
  p_ator uuid, p_perfil public.perfil_usuario, p_empresa uuid, p_todas boolean, p_lojas uuid[]
) returns void
language plpgsql stable security definer set search_path = '' as $$
declare a public.perfis_usuario := privado.ator(p_ator);
begin
  if a.perfil = 'vendedor' then perform privado.negar('Vendedor não gerencia usuários.'); end if;
  if a.perfil = 'gestor' and (p_perfil <> 'vendedor' or p_empresa is distinct from a.empresa_id) then
    perform privado.negar('O gestor só gerencia vendedores da própria empresa.');
  end if;
  if (p_perfil = 'administrador') <> (p_empresa is null) then
    perform privado.recusar('Escolha a empresa desta pessoa.');
  end if;
  if p_perfil = 'administrador' and cardinality(p_lojas) > 0 then
    perform privado.recusar('O administrador já vê todas as lojas.');
  end if;
  if p_empresa is not null and not exists (select 1 from public.empresas where id = p_empresa) then
    perform privado.recusar('Empresa não encontrada.');
  end if;
  if p_todas and p_perfil <> 'gestor' then
    perform privado.recusar('Só o gestor pode ter todas as lojas.');
  end if;
  if p_perfil = 'gestor' and not p_todas and cardinality(p_lojas) = 0 then
    perform privado.recusar('Escolha pelo menos uma loja ou marque todas.');
  end if;
  if exists (
    select 1 from unnest(p_lojas) x
    where x is null or x not in (select privado.lojas_de(p_ator))
      or not exists (select 1 from public.lojas l where l.id = x and l.empresa_id = p_empresa)
  ) then
    perform privado.negar('Uma das lojas não está no seu acesso.');
  end if;
end $$;

-- Troca o responsável da loja e guarda o período de quem saiu. Nulo deixa a loja sem vendedor.
create function privado.definir_vendedor(p_ator uuid, p_loja uuid, p_vendedor uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare
  v_empresa uuid;
  v_atual uuid;
begin
  select empresa_id into v_empresa from public.lojas where id = p_loja for update;
  select vendedor_id into v_atual from public.loja_vendedores where loja_id = p_loja and fim is null;
  if v_atual is not distinct from p_vendedor then return; end if;
  update public.loja_vendedores set fim = now() where loja_id = p_loja and fim is null;
  if p_vendedor is not null then
    insert into public.loja_vendedores (loja_id, vendedor_id, empresa_id) values (p_loja, p_vendedor, v_empresa);
  end if;
  insert into public.auditoria (empresa_id, ator_id, acao, alvo_id, detalhes)
  values (v_empresa, p_ator, 'trocar_vendedor', p_loja, jsonb_build_object('de', v_atual, 'para', p_vendedor));
end $$;

create function privado.aplicar_acesso(p_ator uuid, p_alvo uuid, p_lojas uuid[]) returns void
language plpgsql security definer set search_path = '' as $$
declare
  u public.perfis_usuario;
  v_loja uuid;
begin
  select * into u from public.perfis_usuario where id = p_alvo;
  delete from public.gestor_lojas where gestor_id = p_alvo
    and (u.perfil <> 'gestor' or u.todas_lojas or loja_id <> all (p_lojas));
  if u.perfil = 'gestor' and not u.todas_lojas then
    insert into public.gestor_lojas (gestor_id, loja_id, empresa_id)
    select p_alvo, x, u.empresa_id from unnest(p_lojas) x on conflict do nothing;
  end if;
  -- Ordem fixa das lojas, para duas trocas ao mesmo tempo não travarem uma à outra.
  for v_loja in
    select loja_id from public.loja_vendedores
    where vendedor_id = p_alvo and fim is null and (u.perfil <> 'vendedor' or loja_id <> all (p_lojas)) order by 1
  loop
    perform privado.definir_vendedor(p_ator, v_loja, null);
  end loop;
  if u.perfil = 'vendedor' then
    for v_loja in select distinct x from unnest(p_lojas) x order by 1 loop
      perform privado.definir_vendedor(p_ator, v_loja, p_alvo);
    end loop;
  end if;
end $$;

-- ------------------------------------------- Funções chamadas pelo site, com a sessão da pessoa

create function public.criar_loja(p_empresa uuid, p_nome text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare
  a public.perfis_usuario := privado.ator(auth.uid());
  v_id uuid;
begin
  if a.perfil = 'vendedor' or (a.perfil = 'gestor' and p_empresa is distinct from a.empresa_id) then
    perform privado.negar('Você não pode criar lojas nesta empresa.');
  end if;
  insert into public.lojas (empresa_id, nome) values (p_empresa, btrim(p_nome)) returning id into v_id;
  if a.perfil = 'gestor' and not a.todas_lojas then
    insert into public.gestor_lojas (gestor_id, loja_id, empresa_id) values (a.id, v_id, p_empresa);
  end if;
  insert into public.auditoria (empresa_id, ator_id, acao, alvo_id) values (p_empresa, a.id, 'criar_loja', v_id);
  return v_id;
end $$;

create function public.trocar_vendedor(p_loja uuid, p_vendedor uuid) returns void
language plpgsql security definer set search_path = '' as $$
declare a public.perfis_usuario := privado.ator(auth.uid());
begin
  if a.perfil = 'vendedor' or p_loja is null or p_loja not in (select privado.lojas_de(a.id)) then
    perform privado.negar('Você não pode trocar o vendedor desta loja.');
  end if;
  if p_vendedor is not null and not exists (
    select 1 from public.perfis_usuario u
    join public.lojas l on l.id = p_loja and l.empresa_id = u.empresa_id
    where u.id = p_vendedor and u.perfil = 'vendedor' and u.ativo and privado.ve_usuario(a.id, u.id)
  ) then
    perform privado.recusar('Escolha um vendedor ativo desta empresa.');
  end if;
  perform privado.definir_vendedor(a.id, p_loja, p_vendedor);
end $$;

create function public.editar_usuario(
  p_id uuid, p_nome text, p_cargo text, p_perfil public.perfil_usuario, p_todas boolean, p_lojas uuid[]
) returns void
language plpgsql security definer set search_path = '' as $$
declare
  a public.perfis_usuario := privado.ator(auth.uid());
  u public.perfis_usuario;
begin
  if not privado.pode_gerir_usuario(a.id, p_id) then
    perform privado.negar('Você não pode editar esta pessoa.');
  end if;
  select * into u from public.perfis_usuario where id = p_id for update;
  if (u.perfil = 'administrador') <> (p_perfil = 'administrador') then
    perform privado.recusar('O perfil de administrador não pode ser dado nem retirado pela edição.');
  end if;
  perform privado.validar_usuario(a.id, p_perfil, u.empresa_id, p_todas, p_lojas);
  update public.perfis_usuario
    set nome = btrim(p_nome), cargo = btrim(p_cargo), perfil = p_perfil, todas_lojas = p_todas where id = p_id;
  perform privado.aplicar_acesso(a.id, p_id, p_lojas);
  insert into public.auditoria (empresa_id, ator_id, acao, alvo_id, detalhes)
  values (u.empresa_id, a.id, 'editar_usuario', p_id, jsonb_build_object('perfil', p_perfil, 'todas_lojas', p_todas, 'lojas', p_lojas));
end $$;

create function public.registrar_acesso() returns void
language sql security definer set search_path = '' as $$
  update public.perfis_usuario set ultimo_acesso = now() where id = auth.uid() and ativo
$$;

-- --------------- Funções só do servidor. A Edge Function "usuarios" informa quem pediu, já autenticado.

create function public.srv_validar_usuario(p_ator uuid, p_perfil public.perfil_usuario, p_empresa uuid, p_todas boolean, p_lojas uuid[])
returns void language sql security definer set search_path = '' as $$
  select privado.validar_usuario(p_ator, p_perfil, p_empresa, p_todas, p_lojas)
$$;

create function public.srv_validar_empresa(p_ator uuid, p_nome text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  if (privado.ator(p_ator)).perfil <> 'administrador' then
    perform privado.negar('Só o administrador cria empresas.');
  end if;
  if exists (select 1 from public.empresas where lower(btrim(nome)) = lower(btrim(p_nome))) then
    perform privado.recusar('Já existe uma empresa com este nome.');
  end if;
end $$;

create function public.srv_registrar_usuario(
  p_ator uuid, p_id uuid, p_nome text, p_email text, p_cargo text,
  p_perfil public.perfil_usuario, p_empresa uuid, p_todas boolean, p_lojas uuid[]
) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.validar_usuario(p_ator, p_perfil, p_empresa, p_todas, p_lojas);
  insert into public.perfis_usuario (id, empresa_id, nome, email, perfil, cargo, todas_lojas, criado_por)
  values (p_id, p_empresa, btrim(p_nome), lower(btrim(p_email)), p_perfil, btrim(p_cargo), p_todas, p_ator);
  perform privado.aplicar_acesso(p_ator, p_id, p_lojas);
  insert into public.auditoria (empresa_id, ator_id, acao, alvo_id, detalhes)
  values (p_empresa, p_ator, 'criar_usuario', p_id, jsonb_build_object('perfil', p_perfil, 'todas_lojas', p_todas, 'lojas', p_lojas));
end $$;

create function public.srv_criar_empresa(p_ator uuid, p_nome text, p_gestor uuid, p_gestor_nome text, p_gestor_email text) returns uuid
language plpgsql security definer set search_path = '' as $$
declare v_id uuid;
begin
  perform public.srv_validar_empresa(p_ator, p_nome);
  insert into public.empresas (nome) values (btrim(p_nome)) returning id into v_id;
  insert into public.auditoria (empresa_id, ator_id, acao, alvo_id) values (v_id, p_ator, 'criar_empresa', v_id);
  perform public.srv_registrar_usuario(p_ator, p_gestor, p_gestor_nome, p_gestor_email, '', 'gestor', v_id, true, '{}');
  return v_id;
end $$;

create function public.srv_autorizar_gestao(p_ator uuid, p_alvo uuid, p_acao text) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform privado.ator(p_ator);
  if not privado.pode_gerir_usuario(p_ator, p_alvo) then
    perform privado.negar('Você não pode alterar esta pessoa.');
  end if;
  insert into public.auditoria (empresa_id, ator_id, acao, alvo_id)
  select empresa_id, p_ator, p_acao, id from public.perfis_usuario where id = p_alvo;
end $$;

create function public.srv_definir_ativo(p_ator uuid, p_alvo uuid, p_ativo boolean) returns void
language plpgsql security definer set search_path = '' as $$
begin
  perform public.srv_autorizar_gestao(p_ator, p_alvo, case when p_ativo then 'reativar_usuario' else 'desativar_usuario' end);
  update public.perfis_usuario set ativo = p_ativo where id = p_alvo;
end $$;

-- ---------------------------------------------------------------- Primeiro administrador
-- O e-mail autorizado é gravado nesta tabela direto no banco, fora do código, que é público.
-- Só vale para uma conta criada no painel do Supabase. Um cadastro feito pela internet
-- recebe e-mail de confirmação (confirmation_sent_at) e por isso nunca vira administrador.

create table privado.primeiro_administrador (email text primary key check (email = lower(email)));
revoke all on privado.primeiro_administrador from public, anon, authenticated, service_role;

create function privado.promover_primeiro_administrador() returns trigger
language plpgsql security definer set search_path = '' as $$
begin
  if new.email_confirmed_at is not null and new.confirmation_sent_at is null and new.invited_at is null
    and exists (select 1 from privado.primeiro_administrador where email = lower(new.email))
    and not exists (select 1 from public.perfis_usuario where perfil = 'administrador')
  then
    insert into public.perfis_usuario (id, nome, email, perfil) values (new.id, 'Administrador', lower(new.email), 'administrador');
    insert into public.auditoria (ator_id, acao, alvo_id) values (new.id, 'primeiro_administrador', new.id);
    delete from privado.primeiro_administrador;
  end if;
  return null;
end $$;

create trigger promover_primeiro_administrador
  after insert or update of email_confirmed_at on auth.users
  for each row execute function privado.promover_primeiro_administrador();

-- ---------------------------------------------------------------- Quem pode executar cada função

revoke all on all functions in schema privado from public, anon, authenticated, service_role;
grant execute on function privado.e_administrador(uuid), privado.empresa_de(uuid), privado.lojas_de(uuid), privado.ve_usuario(uuid, uuid)
  to authenticated;

revoke all on function
  public.criar_loja(uuid, text), public.trocar_vendedor(uuid, uuid), public.registrar_acesso(),
  public.editar_usuario(uuid, text, text, public.perfil_usuario, boolean, uuid[]),
  public.srv_validar_usuario(uuid, public.perfil_usuario, uuid, boolean, uuid[]),
  public.srv_validar_empresa(uuid, text),
  public.srv_registrar_usuario(uuid, uuid, text, text, text, public.perfil_usuario, uuid, boolean, uuid[]),
  public.srv_criar_empresa(uuid, text, uuid, text, text),
  public.srv_autorizar_gestao(uuid, uuid, text),
  public.srv_definir_ativo(uuid, uuid, boolean)
from public, anon, authenticated, service_role;

grant execute on function
  public.criar_loja(uuid, text), public.trocar_vendedor(uuid, uuid), public.registrar_acesso(),
  public.editar_usuario(uuid, text, text, public.perfil_usuario, boolean, uuid[])
to authenticated;

grant execute on function
  public.srv_validar_usuario(uuid, public.perfil_usuario, uuid, boolean, uuid[]),
  public.srv_validar_empresa(uuid, text),
  public.srv_registrar_usuario(uuid, uuid, text, text, text, public.perfil_usuario, uuid, boolean, uuid[]),
  public.srv_criar_empresa(uuid, text, uuid, text, text),
  public.srv_autorizar_gestao(uuid, uuid, text),
  public.srv_definir_ativo(uuid, uuid, boolean)
to service_role;
