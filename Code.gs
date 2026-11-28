/**
 * Painel de Situação — SEDEC-RJ / NI²AD
 * Backend em Google Apps Script para a planilha "Painel de Situação – Base".
 *
 * Como instalar:
 *  1. Na planilha: Extensões › Apps Script. Apague o conteúdo e cole este arquivo. Salve.
 *  2. Escolha a função "setup" e clique em Executar (autorize quando pedir).
 *     Ela cria as abas, a lista dos 92 municípios e os códigos de acesso (aba ACESSO).
 *  3. Implantar › Nova implantação › Tipo: App da Web.
 *     Executar como: Eu. Quem pode acessar: Qualquer pessoa. Copie o endereço que termina em /exec.
 *  Para atualizar o código depois: Implantar › Gerenciar implantações › lápis › Versão: Nova versão.
 *  (Não use "Nova implantação" de novo: o endereço mudaria.)
 */

const ABAS = {
  EVENTOS: ['evento_id', 'nome', 'cobrade', 'descricao', 'status', 'inicio', 'fim', 'aberto_por', 'aberto_ente', 'concluido_por', 'atualizado_em'],
  EVENTO_MUNICIPIOS: ['evento_id', 'municipio', 'redec', 'status', 'adicionado_por', 'adicionado_em', 'encerrado_por', 'encerrado_em'],
  PARTICIPACOES: ['evento_id', 'ente', 'status', 'atualizado_por', 'atualizado_em'],
  LANCAMENTOS: ['lanc_id', 'evento_id', 'municipio', 'ente', 'tipo', 'hora', 'valor', 'unidade', 'texto', 'extra', 'autor', 'registrado_em', 'excluido', 'editado_em'],
  ACESSO: ['codigo', 'perfil', 'redec', 'descricao', 'ativo'],
  MUNICIPIOS: ['municipio', 'redec', 'redec_nome', 'populacao']
};

// O que cada ente pode lançar
const TIPOS = {
  CEMADEN: ['rio', 'chuva', 'vento', 'tempo', 'imprensa', 'nota'],
  CGREE: ['energia', 'imprensa', 'nota'],
  CESTAD: ['sisgeo', 'resposta', 'imprensa', 'nota'],
  REDEC: ['boletim', 'situacao', 'imprensa', 'nota'],
  ADMIN: ['rio', 'chuva', 'vento', 'tempo', 'energia', 'sisgeo', 'resposta', 'boletim', 'situacao', 'imprensa', 'nota']
};
const NOMES_ENTE = { CEMADEN: 'CEMADEN-RJ', CGREE: 'CGREE', CESTAD: 'CESTAD', FESEDEC: 'FE-SEDEC', ADMIN: 'NI²AD' };

// Alertas e alarmes: planilha da FE-SEDEC (a conta dona deste script precisa ter acesso de leitura)
const ALERTAS_ID = '1SN6hpLNlyKrSYUSu0gUlzF8OaIUeuDMA4i0Gq3bpeGY';
const ALERTAS_ABA = 'ALERTAS-MENSAGENS';

// município;redec;nome da REDEC;população (IBGE, Censo 2022)
const LISTA_MUNICIPIOS = `Rio de Janeiro;1;Capital;6211423
Belford Roxo;2;Baixada Fluminense;483087
Duque de Caxias;2;Baixada Fluminense;808152
Guapimirim;2;Baixada Fluminense;51696
Magé;2;Baixada Fluminense;228127
Mesquita;2;Baixada Fluminense;167128
Nilópolis;2;Baixada Fluminense;146774
Nova Iguaçu;2;Baixada Fluminense;785882
São João de Meriti;2;Baixada Fluminense;440962
Cachoeiras de Macacu;3;Metropolitana;56943
Itaboraí;3;Metropolitana;224267
Maricá;3;Metropolitana;197300
Niterói;3;Metropolitana;481758
São Gonçalo;3;Metropolitana;896744
Tanguá;3;Metropolitana;31086
Angra dos Reis;4;Costa Verde;167418
Mangaratiba;4;Costa Verde;41220
Paraty;4;Costa Verde;44872
Barra do Piraí;5;Sul I;92883
Barra Mansa;5;Sul I;169899
Comendador Levy Gasparian;5;Sul I;8741
Itatiaia;5;Sul I;30908
Paraíba do Sul;5;Sul I;42063
Paty do Alferes;5;Sul I;29619
Pinheiral;5;Sul I;24298
Porto Real;5;Sul I;20373
Quatis;5;Sul I;13682
Resende;5;Sul I;129612
Rio das Flores;5;Sul I;8954
Três Rios;5;Sul I;78346
Valença;5;Sul I;67753
Vassouras;5;Sul I;33976
Volta Redonda;5;Sul I;261584
Engenheiro Paulo de Frontin;6;Sul II;12242
Itaguaí;6;Sul II;116841
Japeri;6;Sul II;96289
Mendes;6;Sul II;17502
Miguel Pereira;6;Sul II;26578
Paracambi;6;Sul II;41375
Piraí;6;Sul II;27474
Queimados;6;Sul II;140523
Rio Claro;6;Sul II;17401
Seropédica;6;Sul II;80596
Areal;7;Serrana I;11828
Carmo;7;Serrana I;17198
Petrópolis;7;Serrana I;278881
São José do Vale do Rio Preto;7;Serrana I;22080
Sapucaia;7;Serrana I;17729
Sumidouro;7;Serrana I;15206
Teresópolis;7;Serrana I;165123
Bom Jardim;8;Serrana II;28102
Cantagalo;8;Serrana II;19390
Cordeiro;8;Serrana II;20783
Duas Barras;8;Serrana II;10980
Macuco;8;Serrana II;5415
Nova Friburgo;8;Serrana II;189937
Santa Maria Madalena;8;Serrana II;10232
São Sebastião do Alto;8;Serrana II;7750
Trajano de Moraes;8;Serrana II;10302
Araruama;9;Baixada Litorânea;129669
Armação dos Búzios;9;Baixada Litorânea;40006
Arraial do Cabo;9;Baixada Litorânea;30986
Cabo Frio;9;Baixada Litorânea;221987
Casimiro de Abreu;9;Baixada Litorânea;46110
Iguaba Grande;9;Baixada Litorânea;27920
Macaé;9;Baixada Litorânea;246391
Rio Bonito;9;Baixada Litorânea;56276
Rio das Ostras;9;Baixada Litorânea;156491
São Pedro da Aldeia;9;Baixada Litorânea;104029
Saquarema;9;Baixada Litorânea;89559
Silva Jardim;9;Baixada Litorânea;21352
Campos dos Goytacazes;10;Norte;483551
Carapebus;10;Norte;13847
Conceição de Macabu;10;Norte;21104
Quissamã;10;Norte;22393
São Francisco de Itabapoana;10;Norte;45059
São João da Barra;10;Norte;36573
Aperibé;11;Noroeste;11034
Bom Jesus do Itabapoana;11;Noroeste;35173
Cambuci;11;Noroeste;14616
Cardoso Moreira;11;Noroeste;12958
Italva;11;Noroeste;14073
Itaocara;11;Noroeste;22919
Itaperuna;11;Noroeste;101041
Laje do Muriaé;11;Noroeste;7336
Miracema;11;Noroeste;26881
Natividade;11;Noroeste;15074
Porciúncula;11;Noroeste;17288
Santo Antônio de Pádua;11;Noroeste;41325
São Fidélis;11;Noroeste;38939
São José de Ubá;11;Noroeste;7070
Varre-Sai;11;Noroeste;10207`;

/* ---------------- instalação ---------------- */
function setup() {
  const ss = SpreadsheetApp.getActiveSpreadsheet();
  Object.keys(ABAS).forEach(nome => {
    let sh = ss.getSheetByName(nome);
    if (!sh) sh = ss.insertSheet(nome);
    const cab = ABAS[nome];
    sh.getRange(1, 1, 1, cab.length).setValues([cab]).setFontWeight('bold');
    sh.setFrozenRows(1);
  });
  // a coluna "hora" e os ids ficam como texto, para a planilha não reinterpretar
  const la = ss.getSheetByName('LANCAMENTOS');
  la.getRange('A:A').setNumberFormat('@'); la.getRange('F:F').setNumberFormat('@');
  ss.getSheetByName('EVENTOS').getRange('A:A').setNumberFormat('@');

  const mu = ss.getSheetByName('MUNICIPIOS');
  if (mu.getLastRow() < 2) {
    const linhas = LISTA_MUNICIPIOS.trim().split('\n').map(l => { const p = l.split(';'); return [p[0], +p[1], p[2], +p[3]]; });
    mu.getRange(2, 1, linhas.length, 4).setValues(linhas);
  }
  const ac = ss.getSheetByName('ACESSO');
  // códigos de órgãos criados depois da instalação (ex.: FE-SEDEC) entram sem mexer nos existentes
  if (ac.getLastRow() >= 2) {
    const tem = ac.getRange(2, 2, ac.getLastRow() - 1, 1).getValues().map(r => String(r[0]).toUpperCase());
    if (tem.indexOf('FESEDEC') < 0) ac.appendRow([codigo_(), 'FESEDEC', '', 'FE-SEDEC: administrador (lança tudo, edita, conclui e reabre eventos)', true]);
  }
  if (ac.getLastRow() < 2) {
    const nomesRedec = {};
    LISTA_MUNICIPIOS.trim().split('\n').forEach(l => { const p = l.split(';'); nomesRedec[p[1]] = p[2]; });
    const linhas = [
      [codigo_(), 'ADMIN', '', 'NI²AD: lança tudo, edita, conclui e reabre eventos', true],
      [codigo_(), 'CEMADEN', '', 'CEMADEN-RJ: rio, chuva, vento, temperatura e umidade', true],
      [codigo_(), 'CGREE', '', 'CGREE: energia elétrica', true],
      [codigo_(), 'CESTAD', '', 'CESTAD: ocorrências SISGEO, deslocamentos e ajuda humanitária', true],
      [codigo_(), 'FESEDEC', '', 'FE-SEDEC: administrador (lança tudo, edita, conclui e reabre eventos)', true]
    ];
    for (let r = 1; r <= 11; r++) linhas.push([codigo_(), 'REDEC', r, 'REDEC ' + r + ' – ' + nomesRedec[r] + ': lança só nos próprios municípios', true]);
    ac.getRange(2, 1, linhas.length, 5).setValues(linhas);
  }
  const padrao = ss.getSheetByName('Página1') || ss.getSheetByName('Sheet1');
  if (padrao && padrao.getLastRow() === 0 && ss.getSheets().length > 1) ss.deleteSheet(padrao);
}

function codigo_() {
  const c = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'; let s = '';
  for (let i = 0; i < 8; i++) s += c.charAt(Math.floor(Math.random() * c.length));
  return s;
}

/* ---------------- leitura ---------------- */
function doGet(e) {
  const q = (e && e.parameter) || {};
  const p = q.t ? perfil_(q.t) : null;
  if (q.t && !p) return json_({ ok: false, erro: 'código de acesso inválido' });
  const eventos = ler_('EVENTOS');
  const alvo = {};
  eventos.forEach(ev => { if (ev.status !== 'Concluído') alvo[ev.evento_id] = 1; });
  if (q.evento) String(q.evento).split(',').forEach(id => { if (id) alvo[id] = 1; });
  // histórico: eventos que tocam o período pedido (de/ate em AAAA-MM-DD; vazio = sem limite)
  if (q.hist) {
    const de = q.de ? new Date(q.de + 'T00:00:00-03:00') : null;
    const ate = q.ate ? new Date(q.ate + 'T23:59:59-03:00') : null;
    eventos.forEach(ev => {
      const i = ev.inicio ? new Date(ev.inicio) : null, f = ev.fim ? new Date(ev.fim) : new Date();
      if (i && (!ate || i <= ate) && (!de || f >= de)) alvo[ev.evento_id] = 1;
    });
  }
  const doAlvo = x => alvo[String(x.evento_id)];
  const lanc = ler_('LANCAMENTOS').filter(l => doAlvo(l) && !sim_(l.excluido)).map(l => { l.extra = parse_(l.extra); return l; });
  return json_({
    ok: true,
    perfil: p ? p.perfil : '', redec: p ? p.redec : '', ente: p ? ente_(p) : '',
    gerado_em: new Date(),
    eventos: eventos.map(limpa_),
    evento_municipios: ler_('EVENTO_MUNICIPIOS').filter(doAlvo).map(limpa_),
    participacoes: ler_('PARTICIPACOES').filter(doAlvo).map(limpa_),
    lancamentos: lanc.map(limpa_),
    alertas: alertas_(q.de)
  });
}

// lê a aba de alertas da FE-SEDEC (DATA, MENSAGEM) a partir de um dia antes do período pedido
function alertas_(de) {
  try {
    const cache = CacheService.getScriptCache(), chave = 'al_' + (de || 'tudo');
    const c = cache.get(chave); if (c) return JSON.parse(c);
    const sh = SpreadsheetApp.openById(ALERTAS_ID).getSheetByName(ALERTAS_ABA);
    if (!sh) return [];
    const v = sh.getRange(2, 1, Math.max(0, sh.getLastRow() - 1), 2).getValues();
    const limite = de ? new Date(new Date(de + 'T00:00:00-03:00').getTime() - 86400000) : null;
    const out = [];
    v.forEach(r => {
      let d = r[0];
      if (!(d instanceof Date)) { const m = String(d).match(/(\d{1,2})\/(\d{1,2})\/(\d{4})\s*(\d{1,2})?:?(\d{2})?/); d = m ? new Date(+m[3], +m[2] - 1, +m[1], +(m[4] || 0), +(m[5] || 0)) : null; }
      if (!d || isNaN(d) || !r[1]) return;
      if (limite && d < limite) return;
      out.push({ data: d.toISOString(), mensagem: String(r[1]).slice(0, 3000) });
    });
    try { cache.put(chave, JSON.stringify(out), 120); } catch (_) {}
    return out;
  } catch (err) {
    return [{ erro: String(err.message || err) }];
  }
}

// rode uma vez pelo editor para autorizar a leitura da planilha de alertas
function testarAlertas() { Logger.log(alertas_('').length + ' alertas lidos'); }

/* ---------------- escrita ---------------- */
function doPost(e) {
  const lock = LockService.getScriptLock();
  try {
    const b = JSON.parse(e.postData.contents);
    const p = perfil_(b.token);
    if (!p) return json_({ ok: false, erro: 'código de acesso inválido' });
    const f = ACOES[b.acao];
    if (!f) return json_({ ok: false, erro: 'ação desconhecida' });
    lock.waitLock(25000);
    const r = f(b, p, String(b.autor || ''));
    return json_(Object.assign({ ok: true }, r || {}));
  } catch (err) {
    return json_({ ok: false, erro: String((err && err.message) || err) });
  } finally {
    try { lock.releaseLock(); } catch (_) {}
  }
}

const ACOES = {
  abrir_evento(b, p, autor) {
    const nome = String(b.nome || '').trim();
    if (!nome) throw new Error('dê um nome ao evento');
    const mus = (b.municipios || []).map(m => munOficial_(m)).filter(Boolean);
    if (!mus.length) throw new Error('escolha pelo menos um município');
    mus.forEach(m => podeMunicipio_(p, m));
    const id = 'E' + Utilities.formatDate(new Date(), 'America/Sao_Paulo', 'yyyyMMddHHmm') + codigo_().slice(0, 3);
    const agora = new Date();
    const inicio = inicio_(b.inicio, agora);
    anexar_('EVENTOS', { evento_id: id, nome: nome, cobrade: b.cobrade || '', descricao: b.descricao || '', status: 'Aberto', inicio: inicio, fim: '', aberto_por: autor, aberto_ente: ente_(p), concluido_por: '', atualizado_em: agora });
    mus.forEach(m => anexar_('EVENTO_MUNICIPIOS', { evento_id: id, municipio: m, redec: redecDe_(m), status: 'Ativo', adicionado_por: autor || ente_(p), adicionado_em: agora, encerrado_por: '', encerrado_em: '' }));
    participacao_(id, ente_(p), 'Ativo', autor);
    return { evento_id: id };
  },

  editar_evento(b, p) {
    const ev = evento_(b.evento_id);
    if (!adm_(p) && ev.aberto_ente !== ente_(p)) throw new Error('só o NI²AD, a FE-SEDEC ou quem abriu o evento pode editar');
    const novo = { atualizado_em: new Date() };
    ['nome', 'cobrade', 'descricao'].forEach(k => { if (b[k] !== undefined) novo[k] = b[k]; });
    if (b.inicio) novo.inicio = inicio_(b.inicio, new Date());
    atualizar_('EVENTOS', ev._linha, novo);
    return {};
  },

  add_municipio(b, p, autor) {
    const ev = eventoAberto_(b.evento_id);
    const m = munOficial_(b.municipio);
    if (!m) throw new Error('município não reconhecido');
    podeMunicipio_(p, m);
    const ja = ler_('EVENTO_MUNICIPIOS').find(x => x.evento_id === ev.evento_id && x.municipio === m);
    if (ja) { if (ja.status !== 'Ativo') atualizar_('EVENTO_MUNICIPIOS', ja._linha, { status: 'Ativo', encerrado_por: '', encerrado_em: '' }); return {}; }
    anexar_('EVENTO_MUNICIPIOS', { evento_id: ev.evento_id, municipio: m, redec: redecDe_(m), status: 'Ativo', adicionado_por: autor || ente_(p), adicionado_em: new Date(), encerrado_por: '', encerrado_em: '' });
    return {};
  },

  municipio_status(b, p, autor) {
    const ev = evento_(b.evento_id);
    const m = munOficial_(b.municipio);
    if (!adm_(p)) { if (p.perfil !== 'REDEC') throw new Error('só a REDEC do município, o NI²AD ou a FE-SEDEC encerram um município'); podeMunicipio_(p, m); }
    if (ev.status === 'Concluído') throw new Error('evento já concluído');
    const ja = ler_('EVENTO_MUNICIPIOS').find(x => x.evento_id === ev.evento_id && x.municipio === m);
    if (!ja) throw new Error('município não está no evento');
    const enc = b.status === 'Encerrado';
    atualizar_('EVENTO_MUNICIPIOS', ja._linha, { status: enc ? 'Encerrado' : 'Ativo', encerrado_por: enc ? (autor || ente_(p)) : '', encerrado_em: enc ? new Date() : '' });
    return {};
  },

  participacao(b, p, autor) {
    const ev = evento_(b.evento_id);
    if (ev.status === 'Concluído') throw new Error('evento já concluído');
    let ente = ente_(p);
    if (b.ente && b.ente !== ente) { if (!adm_(p)) throw new Error('você só encerra a participação do seu órgão'); ente = b.ente; }
    participacao_(ev.evento_id, ente, b.status === 'Encerrado' ? 'Encerrado' : 'Ativo', autor);
    return {};
  },

  concluir_evento(b, p, autor) {
    if (!adm_(p)) throw new Error('só o NI²AD ou a FE-SEDEC concluem eventos');
    const ev = evento_(b.evento_id);
    const agora = new Date();
    atualizar_('EVENTOS', ev._linha, { status: 'Concluído', fim: agora, concluido_por: autor || 'NI²AD', atualizado_em: agora });
    return {};
  },

  reabrir_evento(b, p) {
    if (!adm_(p)) throw new Error('só o NI²AD ou a FE-SEDEC reabrem eventos');
    const ev = evento_(b.evento_id);
    atualizar_('EVENTOS', ev._linha, { status: 'Aberto', fim: '', concluido_por: '', atualizado_em: new Date() });
    return {};
  },

  // lote de lançamentos (a fila do aparelho manda vários de uma vez)
  lancar(b, p, autor) {
    const itens = b.lancamentos || [];
    const existentes = {};
    ler_('LANCAMENTOS').forEach(l => existentes[l.lanc_id] = 1);
    const eventos = {};
    ler_('EVENTOS').forEach(ev => eventos[ev.evento_id] = ev);
    const munEv = ler_('EVENTO_MUNICIPIOS');
    const aceitos = [], recusados = [];
    itens.forEach(it => {
      try {
        const id = String(it.lanc_id || '');
        if (!id) throw new Error('lançamento sem identificador');
        if (existentes[id]) { aceitos.push(id); return; } // já recebido antes: não duplica
        const ev = eventos[it.evento_id];
        if (!ev) throw new Error('evento não encontrado');
        if (ev.status === 'Concluído') throw new Error('evento já concluído pelo NI²AD');
        const tipo = String(it.tipo || '');
        if ((TIPOS[adm_(p) ? 'ADMIN' : p.perfil] || []).indexOf(tipo) < 0) throw new Error('o seu código não lança "' + tipo + '"');
        const m = munOficial_(it.municipio);
        if (!m) throw new Error('município não reconhecido');
        podeMunicipio_(p, m);
        if (!munEv.find(x => x.evento_id === ev.evento_id && x.municipio === m)) {
          const novo = { evento_id: ev.evento_id, municipio: m, redec: redecDe_(m), status: 'Ativo', adicionado_por: autor || ente_(p), adicionado_em: new Date(), encerrado_por: '', encerrado_em: '' };
          anexar_('EVENTO_MUNICIPIOS', novo); munEv.push(novo);
        }
        anexar_('LANCAMENTOS', {
          lanc_id: id, evento_id: ev.evento_id, municipio: m, ente: ente_(p), tipo: tipo,
          hora: String(it.hora || new Date().toISOString()), valor: it.valor === '' || it.valor === null || it.valor === undefined ? '' : Number(it.valor),
          unidade: it.unidade || '', texto: String(it.texto || '').slice(0, 5000), extra: JSON.stringify(it.extra || {}),
          autor: autor, registrado_em: new Date(), excluido: false, editado_em: ''
        });
        existentes[id] = 1;
        participacao_(ev.evento_id, ente_(p), 'Ativo', autor, true);
        aceitos.push(id);
      } catch (err) {
        recusados.push({ lanc_id: it.lanc_id, erro: String(err.message || err) });
      }
    });
    return { aceitos: aceitos, recusados: recusados };
  },

  editar_lancamento(b, p) {
    const l = ler_('LANCAMENTOS').find(x => x.lanc_id === String(b.lanc_id));
    if (!l) throw new Error('lançamento não encontrado');
    if (!adm_(p) && l.ente !== ente_(p)) throw new Error('você só corrige lançamentos do seu órgão');
    const novo = { editado_em: new Date() };
    if (b.valor !== undefined) novo.valor = b.valor === '' ? '' : Number(b.valor);
    if (b.texto !== undefined) novo.texto = String(b.texto);
    if (b.hora !== undefined) novo.hora = String(b.hora);
    if (b.extra !== undefined) novo.extra = JSON.stringify(b.extra);
    atualizar_('LANCAMENTOS', l._linha, novo);
    return {};
  },

  excluir_lancamento(b, p) {
    const l = ler_('LANCAMENTOS').find(x => x.lanc_id === String(b.lanc_id));
    if (!l) return {};
    if (!adm_(p) && l.ente !== ente_(p)) throw new Error('você só exclui lançamentos do seu órgão');
    atualizar_('LANCAMENTOS', l._linha, { excluido: true, editado_em: new Date() });
    return {};
  }
};

/* ---------------- regras ---------------- */
// início informado pelo órgão (pode ser no passado; no futuro, no máximo 1 hora, para tolerar relógio adiantado)
function inicio_(v, padrao) {
  if (!v) return padrao;
  const d = new Date(v);
  if (isNaN(d)) throw new Error('data de início inválida');
  if (d.getTime() > Date.now() + 3600000) throw new Error('o início não pode ser no futuro');
  return d;
}
// NI²AD e FE-SEDEC têm permissão de administrador
function adm_(p) { return p.perfil === 'ADMIN' || p.perfil === 'FESEDEC'; }
function ente_(p) { return p.perfil === 'REDEC' ? 'REDEC ' + p.redec : (NOMES_ENTE[p.perfil] || p.perfil); }

function perfil_(token) {
  const t = String(token || '').trim().toUpperCase();
  if (!t) return null;
  const a = ler_('ACESSO').find(x => String(x.codigo).trim().toUpperCase() === t && x.ativo !== false && String(x.ativo).toUpperCase() !== 'FALSE');
  return a ? { perfil: String(a.perfil).toUpperCase(), redec: a.redec === '' ? '' : Number(a.redec) } : null;
}

function podeMunicipio_(p, m) {
  if (p.perfil !== 'REDEC') return;
  if (Number(redecDe_(m)) !== Number(p.redec)) throw new Error(m + ' não é da REDEC ' + p.redec);
}

function evento_(id) {
  const ev = ler_('EVENTOS').find(x => x.evento_id === String(id));
  if (!ev) throw new Error('evento não encontrado');
  return ev;
}
function eventoAberto_(id) {
  const ev = evento_(id);
  if (ev.status === 'Concluído') throw new Error('evento já concluído');
  return ev;
}

function participacao_(evento, ente, status, autor, soSeNova) {
  const ja = ler_('PARTICIPACOES').find(x => x.evento_id === evento && x.ente === ente);
  if (ja) {
    if (soSeNova && ja.status === 'Ativo') return;
    atualizar_('PARTICIPACOES', ja._linha, { status: status, atualizado_por: autor, atualizado_em: new Date() });
  } else {
    anexar_('PARTICIPACOES', { evento_id: evento, ente: ente, status: status, atualizado_por: autor, atualizado_em: new Date() });
  }
}

let MUN_CACHE = null;
function municipios_() {
  if (!MUN_CACHE) {
    MUN_CACHE = {};
    LISTA_MUNICIPIOS.trim().split('\n').forEach(l => { const p = l.split(';'); MUN_CACHE[sem_(p[0])] = { nome: p[0], redec: +p[1] }; });
  }
  return MUN_CACHE;
}
function sem_(s) { return String(s || '').normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim(); }
function munOficial_(m) { const x = municipios_()[sem_(m)]; return x ? x.nome : ''; }
function redecDe_(m) { const x = municipios_()[sem_(m)]; return x ? x.redec : ''; }

/* ---------------- planilha ---------------- */
function aba_(nome) { return SpreadsheetApp.getActiveSpreadsheet().getSheetByName(nome); }

function ler_(nome) {
  const sh = aba_(nome);
  if (!sh || sh.getLastRow() < 2) return [];
  const v = sh.getRange(1, 1, sh.getLastRow(), sh.getLastColumn()).getValues();
  const cab = v[0].map(String);
  const out = [];
  for (let i = 1; i < v.length; i++) {
    if (v[i].every(c => c === '' || c === null)) continue;
    const o = { _linha: i + 1 };
    cab.forEach((c, j) => { o[c] = v[i][j]; });
    ['evento_id', 'lanc_id', 'municipio', 'ente', 'status', 'tipo'].forEach(k => { if (k in o) o[k] = String(o[k]); });
    out.push(o);
  }
  return out;
}

function anexar_(nome, obj) {
  const sh = aba_(nome);
  const cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  sh.appendRow(cab.map(c => (obj[c] === undefined ? '' : obj[c])));
}

function atualizar_(nome, linha, obj) {
  const sh = aba_(nome);
  const cab = sh.getRange(1, 1, 1, sh.getLastColumn()).getValues()[0].map(String);
  const atual = sh.getRange(linha, 1, 1, cab.length).getValues()[0];
  const novo = cab.map((c, j) => (obj[c] === undefined ? atual[j] : obj[c]));
  sh.getRange(linha, 1, 1, cab.length).setValues([novo]);
}

function sim_(v) { return v === true || String(v).toUpperCase() === 'TRUE'; }
function parse_(s) { if (!s) return {}; if (typeof s === 'object') return s; try { return JSON.parse(s); } catch (_) { return {}; } }
function limpa_(o) { const c = Object.assign({}, o); delete c._linha; return c; }
function json_(o) { return ContentService.createTextOutput(JSON.stringify(o)).setMimeType(ContentService.MimeType.JSON); }
