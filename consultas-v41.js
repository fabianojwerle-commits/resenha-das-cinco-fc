// v4.1: painéis de consulta; nenhuma escrita no banco.
export function criarConsultas({db,check,row,money,date,hoje,campo,action,atual}) {
 const rpc=async(n,p={})=>check(await db.rpc(n,p));
 const nomes=async()=>new Map(check(await db.from('jogadores').select('id,nome').order('nome')).map(j=>[j.id,j.nome]));
 const texto=(v)=>v==null?'—':String(v);
 const nome=(map,id)=>map.get(id)||'Jogador não identificado';
 const vazio=(a)=>{if(!a.length)row('Nenhum registro','');};
 return async function consultar(v,box,epoch){
  if(v==='financeiro'){
   const inicio=document.createElement('input'),fim=document.createElement('input');
   inicio.type=fim.type='date';inicio.value=hoje().slice(0,7)+'-01';fim.value=hoje();
   campo(box,'Início',inicio);campo(box,'Fim',fim);
   const saida=document.createElement('div');box.append(saida);
   action(box,'Consultar recebimentos',async()=>{
    if(!inicio.value||!fim.value||inicio.value>fim.value)throw Error('Período inválido.');
    const dados=await rpc('resumo_recebimentos',{p_inicio:inicio.value,p_fim:fim.value});
    if(!atual(epoch))return;saida.replaceChildren();
    for(const forma of ['pix','copa']){
     const itens=dados.filter(d=>d.forma===forma);
     const h=document.createElement('h3');h.textContent=forma==='pix'?'Pix':'Copa';saida.append(h);
     for(const d of itens){const p=document.createElement('p');p.textContent=d.origem+' • Recebido '+money(d.recebido)+' • Conciliado '+money(d.conciliado)+' • A conferir '+money(d.pendente_conciliacao);saida.append(p);}
     const p=document.createElement('strong');p.textContent='Total recebido: '+money(itens.reduce((s,d)=>s+Number(d.recebido),0));saida.append(p);
    }
    const aviso=document.createElement('p');aviso.textContent='Recebimentos do período, não saldo de caixa. Não inclui despesas nem saldo inicial.';saida.append(aviso);
   });return;
  }
  if(v==='disponibilidade'){
   const partidas=check(await db.from('partidas').select('id,data,status').eq('status','aberta').order('data'));
   if(!atual(epoch))return;
   const sel=document.createElement('select');sel.add(new Option('Selecione a partida',''));
   for(const p of partidas)sel.add(new Option(date(p.data),p.id));campo(box,'Partida',sel);
   const saida=document.createElement('div');box.append(saida);
   action(box,'Consultar disponibilidade',async()=>{
    if(!sel.value)throw Error('Selecione uma partida.');
    const dados=await rpc('consultar_previa_lista',{p_partida_id:sel.value});
    if(!atual(epoch))return;saida.replaceChildren();
    for(const d of dados){const p=document.createElement('article');p.textContent=d.nome+' • '+d.categoria+' • '+(d.liberado?'Liberado':'Impedido')+' • '+texto(d.status_lista)+(d.motivos?.length?' • '+d.motivos.join(', '):'')+(d.liberacao_financeira?' • Liberação '+date(d.liberacao_financeira):'');saida.append(p);}
    if(!dados.length)saida.textContent='Nenhum registro.';
   });return;
  }
  const map=await nomes();if(!atual(epoch))return;
  if(v==='multas'){
   const dados=await rpc('consultar_saldos_multas');if(!atual(epoch))return;
   for(const d of dados)row(nome(map,d.jogador_id),texto(d.situacao)+' • Valor '+money(d.valor)+' • Recebido '+money(d.recebido)+' • Abonado '+money(d.abonado)+' • Saldo '+money(d.saldo));vazio(dados);
  }else if(v==='suspensoes'){
   const dados=await rpc('consultar_suspensoes');if(!atual(epoch))return;
   for(const d of dados)row(nome(map,d.jogador_id),date(d.data_partida)+' • '+texto(d.situacao)+' • '+texto(d.motivo));vazio(dados);
  }else if(v==='disciplina'){
   const sel=document.createElement('select');sel.add(new Option('Selecione o jogador',''));for(const [id,n] of map)sel.add(new Option(n,id));campo(box,'Jogador',sel);
   const ano=document.createElement('input');ano.type='number';ano.min='2027';ano.max='9999';ano.value=String(Math.max(2027,Number(hoje().slice(0,4))));campo(box,'Ano',ano);
   const saida=document.createElement('div');box.append(saida);
   action(box,'Consultar ocorrências',async()=>{
    const y=Number(ano.value);if(!sel.value||!Number.isInteger(y)||y<2027||y>9999)throw Error('Informe jogador e ano a partir de 2027.');
    const [dados,contagem]=await Promise.all([rpc('consultar_ocorrencias',{p_jogador_id:sel.value,p_ano:y}),rpc('consultar_contagem_disciplinar',{p_jogador_id:sel.value,p_ano:y})]);
    if(!atual(epoch))return;saida.replaceChildren();
    for(const d of dados){const c=contagem.find(x=>x.ocorrencia_id===d.id);const p=document.createElement('article');p.textContent=date(d.data_ocorrencia)+' • '+d.tipo+(d.cancelado_em?' • Cancelada':c?' • Nº '+c.numero+' • '+c.medida:'')+' • '+texto(d.justificativa);saida.append(p);}
    if(!dados.length)saida.textContent='Nenhuma ocorrência.';
   });
  }
 };
}
