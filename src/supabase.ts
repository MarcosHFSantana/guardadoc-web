import { createClient } from '@supabase/supabase-js';

const url = import.meta.env.VITE_SUPABASE_URL as string;
const anon = import.meta.env.VITE_SUPABASE_ANON_KEY as string;

export const supabase = createClient(url, anon, {
  auth: { persistSession: true, autoRefreshToken: true },
});

export type Relatorio = {
  id: string;
  titulo: string;
  descricao: string | null;
  local: string | null;
  data_ocorrencia: string;
  status: 'registrado' | 'revisado';
  imagem_path: string | null;
  criado_por: string;
  criado_em: string;
};
