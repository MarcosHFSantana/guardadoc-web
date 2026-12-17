import { useEffect, useState } from 'react';
import type { Session } from '@supabase/supabase-js';
import { supabase, Relatorio } from './supabase';

type Tela = 'lista' | 'novo' | 'detalhe';

function hoje(): string {
  const d = new Date();
  const mm = String(d.getMonth() + 1).padStart(2, '0');
  const dd = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${mm}-${dd}`;
}

function formatarData(iso: string): string {
  const [a, m, d] = iso.split('-');
  return `${d}/${m}/${a}`;
}

export default function App() {
  const [session, setSession] = useState<Session | null>(null);
  const [carregando, setCarregando] = useState(true);
  const [tela, setTela] = useState<Tela>('lista');
  const [selecionado, setSelecionado] = useState<Relatorio | null>(null);

  useEffect(() => {
    supabase.auth.getSession().then(({ data }) => {
      setSession(data.session);
      setCarregando(false);
    });
    const { data: sub } = supabase.auth.onAuthStateChange((_e, s) => setSession(s));
    return () => sub.subscription.unsubscribe();
  }, []);

  if (carregando) return <div className="container"><p>Carregando...</p></div>;
  if (!session) return <Login />;

  async function sair() {
    await supabase.auth.signOut();
    setTela('lista');
    setSelecionado(null);
  }

  return (
    <>
      <div className="topbar">
        <h1>GuardaDoc Web</h1>
        <button onClick={sair}>Sair</button>
      </div>
      <div className="container">
        {tela === 'lista' && (
          <Lista
            onNovo={() => setTela('novo')}
            onAbrir={(r) => { setSelecionado(r); setTela('detalhe'); }}
          />
        )}
        {tela === 'novo' && (
          <Novo userId={session.user.id} onVoltar={() => setTela('lista')} />
        )}
        {tela === 'detalhe' && selecionado && (
          <Detalhe
            relatorio={selecionado}
            onVoltar={() => { setSelecionado(null); setTela('lista'); }}
          />
        )}
      </div>
    </>
  );
}

function Login() {
  const [email, setEmail] = useState('');
  const [senha, setSenha] = useState('');
  const [erro, setErro] = useState('');
  const [enviando, setEnviando] = useState(false);

  async function entrar(e: React.FormEvent) {
    e.preventDefault();
    setErro('');
    if (!email || !senha) { setErro('Informe e-mail e senha.'); return; }
    setEnviando(true);
    const { error } = await supabase.auth.signInWithPassword({ email, password: senha });
    setEnviando(false);
    if (error) setErro('Não foi possível entrar. Confira o e-mail e a senha.');
  }

  return (
    <div className="login card">
      <h2>GuardaDoc Web</h2>
      <p className="meta">Use apenas dados fictícios nos testes.</p>
      <form onSubmit={entrar}>
        <label htmlFor="email">E-mail</label>
        <input id="email" type="email" value={email} onChange={(e) => setEmail(e.target.value)} autoComplete="username" />
        <label htmlFor="senha">Senha</label>
        <input id="senha" type="password" value={senha} onChange={(e) => setSenha(e.target.value)} autoComplete="current-password" />
        <button className="primary" type="submit" disabled={enviando}>{enviando ? 'Entrando...' : 'Entrar'}</button>
        {erro && <div className="erro">{erro}</div>}
      </form>
    </div>
  );
}

function Lista({ onNovo, onAbrir }: { onNovo: () => void; onAbrir: (r: Relatorio) => void }) {
  const [itens, setItens] = useState<Relatorio[]>([]);
  const [status, setStatus] = useState('');
  const [data, setData] = useState('');
  const [carregando, setCarregando] = useState(true);
  const [erro, setErro] = useState('');

  useEffect(() => {
    let ativo = true;
    (async () => {
      setCarregando(true);
      setErro('');
      let q = supabase.from('relatorios').select('*').order('criado_em', { ascending: false });
      if (status) q = q.eq('status', status);
      if (data) q = q.eq('data_ocorrencia', data);
      const { data: rows, error } = await q;
      if (!ativo) return;
      if (error) setErro('Não foi possível carregar os relatórios.');
      else setItens((rows ?? []) as Relatorio[]);
      setCarregando(false);
    })();
    return () => { ativo = false; };
  }, [status, data]);

  return (
    <div className="card">
      <div className="header-list">
        <h2>Relatórios</h2>
        <button className="primary" style={{ marginTop: 0 }} onClick={onNovo}>Novo relatório</button>
      </div>
      <div className="row">
        <div>
          <label htmlFor="fstatus">Status</label>
          <select id="fstatus" value={status} onChange={(e) => setStatus(e.target.value)}>
            <option value="">Todos</option>
            <option value="registrado">Registrado</option>
            <option value="revisado">Revisado</option>
          </select>
        </div>
        <div>
          <label htmlFor="fdata">Data da ocorrência</label>
          <input id="fdata" type="date" value={data} onChange={(e) => setData(e.target.value)} />
        </div>
        <div>
          <button className="secondary" style={{ marginLeft: 0, marginTop: 0 }} onClick={() => { setStatus(''); setData(''); }}>Limpar filtros</button>
        </div>
      </div>
      {erro && <div className="erro">{erro}</div>}
      {carregando ? (
        <p className="vazio">Carregando...</p>
      ) : itens.length === 0 ? (
        <p className="vazio">Nenhum relatório encontrado.</p>
      ) : (
        <table>
          <thead>
            <tr><th>Título</th><th>Data</th><th>Local</th><th>Status</th></tr>
          </thead>
          <tbody>
            {itens.map((r) => (
              <tr key={r.id} className="click" onClick={() => onAbrir(r)}>
                <td>{r.titulo}</td>
                <td>{formatarData(r.data_ocorrencia)}</td>
                <td>{r.local || '-'}</td>
                <td><span className={`chip ${r.status}`}>{r.status}</span></td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
    </div>
  );
}

function Novo({ userId, onVoltar }: { userId: string; onVoltar: () => void }) {
  const [titulo, setTitulo] = useState('');
  const [descricao, setDescricao] = useState('');
  const [local, setLocal] = useState('');
  const [dataOc, setDataOc] = useState(hoje());
  const [arquivo, setArquivo] = useState<File | null>(null);
  const [previa, setPrevia] = useState('');
  const [pathEnviado, setPathEnviado] = useState('');
  const [enviando, setEnviando] = useState(false);
  const [erro, setErro] = useState('');

  useEffect(() => {
    if (!arquivo) { setPrevia(''); return; }
    const u = URL.createObjectURL(arquivo);
    setPrevia(u);
    return () => URL.revokeObjectURL(u);
  }, [arquivo]);

  function escolher(e: React.ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0] ?? null;
    setArquivo(f);
    setPathEnviado('');
  }

  async function enviar() {
    setErro('');
    if (!titulo.trim()) { setErro('Informe o título.'); return; }
    if (!dataOc) { setErro('Informe a data.'); return; }
    if (!arquivo) { setErro('Selecione ou capture uma foto.'); return; }
    setEnviando(true);
    try {
      let path = pathEnviado;
      if (!path) {
        const ext = (arquivo.name.split('.').pop() || 'jpg').toLowerCase();
        path = `${userId}/${Date.now()}.${ext}`;
        const up = await supabase.storage.from('relatorios').upload(path, arquivo, {
          contentType: arquivo.type || 'image/jpeg',
        });
        if (up.error) throw up.error;
        setPathEnviado(path);
      }
      const ins = await supabase.from('relatorios').insert({
        titulo: titulo.trim(),
        descricao: descricao.trim() || null,
        local: local.trim() || null,
        data_ocorrencia: dataOc,
        imagem_path: path,
      });
      if (ins.error) throw ins.error;
      onVoltar();
    } catch {
      setErro('Falha no envio. Seus dados foram mantidos. Sem conexão ou servidor indisponível: verifique a internet e tente novamente.');
    } finally {
      setEnviando(false);
    }
  }

  return (
    <div className="card">
      <h2>Novo relatório</h2>
      <p className="meta">Use apenas dados fictícios nos testes.</p>
      <label htmlFor="titulo">Título *</label>
      <input id="titulo" value={titulo} onChange={(e) => setTitulo(e.target.value)} />
      <label htmlFor="descricao">Descrição</label>
      <textarea id="descricao" value={descricao} onChange={(e) => setDescricao(e.target.value)} />
      <label htmlFor="local">Local</label>
      <input id="local" value={local} onChange={(e) => setLocal(e.target.value)} />
      <label htmlFor="data">Data da ocorrência *</label>
      <input id="data" type="date" value={dataOc} onChange={(e) => setDataOc(e.target.value)} />
      <label htmlFor="foto">Foto *</label>
      <input id="foto" type="file" accept="image/*" capture="environment" onChange={escolher} />
      {previa && <img className="foto" src={previa} alt="Pré-visualização da foto" />}
      <button className="primary" onClick={enviar} disabled={enviando}>{enviando ? 'Enviando...' : 'Enviar'}</button>
      <button className="secondary" onClick={onVoltar} disabled={enviando}>Voltar</button>
      {erro && <div className="erro">{erro}</div>}
    </div>
  );
}

function Detalhe({ relatorio, onVoltar }: { relatorio: Relatorio; onVoltar: () => void }) {
  const [r, setR] = useState<Relatorio>(relatorio);
  const [url, setUrl] = useState('');
  const [erroImg, setErroImg] = useState('');
  const [erro, setErro] = useState('');
  const [ocupado, setOcupado] = useState(false);

  useEffect(() => {
    (async () => {
      if (!r.imagem_path) return;
      const { data, error } = await supabase.storage.from('relatorios').createSignedUrl(r.imagem_path, 120);
      if (error || !data) setErroImg('Imagem indisponível ou arquivo inválido.');
      else setUrl(data.signedUrl);
    })();
  }, [r.imagem_path]);

  async function revisar() {
    setErro('');
    setOcupado(true);
    const { error } = await supabase.from('relatorios').update({ status: 'revisado' }).eq('id', r.id);
    setOcupado(false);
    if (error) setErro('Não foi possível atualizar o status.');
    else setR({ ...r, status: 'revisado' });
  }

  async function excluir() {
    if (!window.confirm('Excluir este relatório? Esta ação não pode ser desfeita.')) return;
    setErro('');
    setOcupado(true);
    if (r.imagem_path) await supabase.storage.from('relatorios').remove([r.imagem_path]);
    const { error } = await supabase.from('relatorios').delete().eq('id', r.id);
    setOcupado(false);
    if (error) setErro('Não foi possível excluir.');
    else onVoltar();
  }

  return (
    <div className="card">
      <h2>{r.titulo}</h2>
      <p className="meta">Data: {formatarData(r.data_ocorrencia)} | Local: {r.local || '-'} | <span className={`chip ${r.status}`}>{r.status}</span></p>
      {r.descricao && <p>{r.descricao}</p>}
      {url && <img className="foto" src={url} alt="Foto do relatório" onError={() => { setUrl(''); setErroImg('Imagem indisponível ou arquivo inválido.'); }} />}
      {erroImg && <div className="erro">{erroImg}</div>}
      <div>
        {r.status !== 'revisado' && (
          <button className="primary" onClick={revisar} disabled={ocupado}>Marcar como revisado</button>
        )}
        <button className="danger" onClick={excluir} disabled={ocupado}>Excluir</button>
        <button className="secondary" onClick={onVoltar}>Voltar</button>
      </div>
      {erro && <div className="erro">{erro}</div>}
    </div>
  );
}
