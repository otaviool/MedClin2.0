-- Habilitar a extensão pgcrypto para geração de UUIDs
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- 1. Tabela de Profissionais
CREATE TABLE profissionais (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  nome TEXT NOT NULL,
  especialidade TEXT NOT NULL
);

-- 2. Tabela de Agendamentos (com Lock Otimista via coluna 'version')
CREATE TABLE agendamentos (
  id_agenda UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  profissional_id UUID REFERENCES profissionais(id) ON DELETE CASCADE,
  paciente_id TEXT NOT NULL,
  paciente_nome TEXT NOT NULL,
  paciente_cpf TEXT NOT NULL,
  start_time TIMESTAMPTZ NOT NULL,
  end_time TIMESTAMPTZ NOT NULL,
  status TEXT NOT NULL CHECK (status IN ('confirmado', 'atrasado', 'em_espera', 'finalizado')),
  is_emergencia BOOLEAN DEFAULT FALSE,
  timestamp_checkin TIMESTAMPTZ,
  version INTEGER DEFAULT 1
);

-- 3. Inserir profissionais de teste (Mocks)
INSERT INTO profissionais (id, nome, especialidade) VALUES 
  ('11111111-1111-1111-1111-111111111111', 'Dr. Silva', 'Cardiologia'),
  ('22222222-2222-2222-2222-222222222222', 'Dra. Souza', 'Pediatria'),
  ('33333333-3333-3333-3333-333333333333', 'Dr. Santos', 'Clínico Geral');

-- 4. Configurar RLS (Row Level Security)
-- ATENÇÃO: Para este protótipo, estamos permitindo acesso público. 
-- Em produção, você deve restringir o acesso usando auth.uid() do Supabase.
ALTER TABLE profissionais ENABLE ROW LEVEL SECURITY;
ALTER TABLE agendamentos ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Permitir leitura pública de profissionais" ON profissionais FOR SELECT USING (true);
CREATE POLICY "Permitir acesso total a agendamentos" ON agendamentos FOR ALL USING (true);
