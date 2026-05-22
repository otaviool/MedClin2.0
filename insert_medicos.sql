-- Script para inserir novos médicos diretamente via SQL no Supabase
-- Execute este script no SQL Editor do Supabase caso queira popular o banco manualmente.

INSERT INTO profissionais (nome, especialidade) VALUES 
  ('Dra. Ana Clara', 'Dermatologia'),
  ('Dr. Roberto Gomes', 'Ortopedia'),
  ('Dra. Fernanda Lima', 'Ginecologia'),
  ('Dr. Paulo Mendes', 'Oftalmologia'),
  ('Dra. Juliana Costa', 'Endocrinologia');
